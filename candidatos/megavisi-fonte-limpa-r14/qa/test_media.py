from contextlib import closing
import tempfile,unittest,sqlite3,hashlib,json,zipfile,os
from pathlib import Path
import numpy as np,cv2
from PIL import Image,ImageDraw,ImageFilter
from engine import Index,fingerprint
from media_engines import image_compare,video_signature,document_signature,compare_pair,document_text
from feedback import Feedback,features
from app import validate_folder

class TestMedia(unittest.TestCase):
    def setUp(self):self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name)/'source';self.root.mkdir();self.db=Path(self.tmp.name)/'cp.sqlite'
    def tearDown(self):self.tmp.cleanup()
    def image(self,name,blur=False):
        a=Image.new('RGB',(96,96),'white');d=ImageDraw.Draw(a)
        for i in range(0,96,8):d.rectangle((i,0,i+3,96),fill='black')
        if blur:a=a.filter(ImageFilter.GaussianBlur(2))
        p=self.root/name;a.save(p);return p
    def video(self,name,variant=False):
        p=self.root/name;w=cv2.VideoWriter(str(p),cv2.VideoWriter_fourcc(*'MJPG'),10,(80,60));self.assertTrue(w.isOpened())
        try:
            for i in range(24):
                f=np.zeros((60,80,3),np.uint8);cv2.rectangle(f,(i,5),(i+20,45),(120,255,60),-1)
                if variant:f=cv2.flip(f,1)
                w.write(f)
        finally:w.release()
        return p
    def test_real_embedded_engines(self):
        a=self.image('a.png');b=self.image('b.png',True);same=image_compare(a,a);diff=image_compare(a,b);self.assertEqual(same['normalized_pixel_mae'],0);self.assertEqual(same['ota_appearance']['color_mae'],0);self.assertEqual(same['gemeo_visual']['estado'],'miniatura_igual');self.assertFalse(same['gemeo_visual']['autoriza_exclusao']);self.assertGreater(diff['normalized_pixel_mae'],0);self.assertGreater(diff['ocrota_sharpness'][0],diff['ocrota_sharpness'][1]);self.assertEqual(len(features(diff,'images')),7)
    def test_pixel_identity_different_encoding(self):
        a=self.image('a.png');b=self.root/'b.bmp'
        with Image.open(a) as im:im.save(b)
        self.assertNotEqual(a.read_bytes(),b.read_bytes());e=image_compare(a,b);self.assertTrue(e['decoded_rgba_identical']);self.assertFalse(e['gemeo_visual']['autoriza_exclusao'])
    def test_rotations_and_angular(self):
        a=self.root/'asym.png';b=self.root/'turned.png';im=Image.new('RGB',(90,60),'white');d=ImageDraw.Draw(im);d.rectangle((0,0,34,23),fill='black');d.ellipse((48,30,74,54),fill='red');im.save(a);im.transpose(Image.Transpose.ROTATE_90).save(b);self.assertEqual(fingerprint(a,True),fingerprint(b,True));e=image_compare(a,b,3);self.assertFalse(e['decoded_rgba_identical']);self.assertEqual(e['espelho_angular']['estado'],'candidato_rotacao');self.assertFalse(e['espelho_angular']['autoriza_exclusao'])
        idx=Index(self.db,self.root,rotate=True)
        try:idx.scan();idx.hash_exact();idx.visual(threshold=0);self.assertEqual(len(idx.visual_pairs()),1);self.assertEqual(idx.stats()['grupos_exatos'],0)
        finally:idx.close()
    def test_document_content(self):
        a=self.root/'a.txt';b=self.root/'b.md';a.write_text('Café    com   pão',encoding='utf8');b.write_text('CAFÉ com PÃO\n',encoding='utf8');e=compare_pair(a,b,'documents');self.assertTrue(e['normalized_text_identical']);self.assertFalse(e['eco_documental']['autoriza_exclusao']);self.assertEqual(e['simhash_distance'],0);self.assertEqual(len(features(e,'documents')),3)
    def test_docx(self):
        a=self.root/'a.docx';ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';xml=f'<w:document xmlns:w="{ns}"><w:body><w:p><w:r><w:t>Teste civil</w:t></w:r></w:p></w:body></w:document>'
        with zipfile.ZipFile(a,'w') as z:z.writestr('word/document.xml',xml)
        self.assertEqual(document_text(a),'teste civil')
    def test_docx_blocks_entity(self):
        a=self.root/'a.docx'
        with zipfile.ZipFile(a,'w') as z:z.writestr('word/document.xml','<!DOCTYPE r [<!ENTITY x "foo">]><r>&x;</r>')
        self.assertRaises(ValueError,document_text,a)
    def test_video_sample(self):
        a=self.video('a.avi');b=self.video('b.avi',True);_,sig,preview=video_signature(a);self.assertEqual(len(sig['fingerprints']),5);self.assertEqual(preview.shape,(144,256,3));e=compare_pair(a,a,'videos');self.assertEqual(e['sample_distances'],[0]*5);self.assertEqual(e['trilha_de_quadros']['casamentos_ordenados'],5);self.assertFalse(e['trilha_de_quadros']['equivalencia_integral_comprovada']);self.assertTrue(any(compare_pair(a,b,'videos')['sample_distances']));self.assertEqual(len(features(e,'videos')),6)
    def test_three_separate_checkpoints(self):
        a=self.image('a.png');b=self.video('a.avi');c=self.root/'a.txt';c.write_text('test');
        for kind in ('images','videos','documents'):
            db=Path(self.tmp.name)/(kind+'.sqlite');idx=Index(db,self.root,kind)
            try:idx.scan();idx.hash_exact();idx.visual();self.assertEqual(idx.stats()['fotos'],1);self.assertEqual(idx.stats()['erros_fotos'],0)
            finally:idx.close()
        self.assertRaises(ValueError,Index,Path(self.tmp.name)/'images.sqlite',self.root,'videos')
    def test_folder_validation(self):
        self.assertEqual(validate_folder('"'+str(self.root)+'"'),self.root);self.assertRaises(ValueError,validate_folder,str(self.root/'missing'));self.assertRaises(ValueError,validate_folder,'')
    def test_feedback_cold(self):
        with closing(sqlite3.connect(self.db)) as db:
            f=Feedback(db,'images');x=[.1]*7;self.assertIsNone(f.predict(x));r=f.add('pair1',x,1);self.assertFalse(r['accepted']);self.assertIsNone(f.predict(x))
    def test_feedback_learning(self):
        with closing(sqlite3.connect(self.db)) as db:
            f=Feedback(db,'images')
            for y in (0,1):
                for i in range(80):
                    x=[(i+1)/1000+(.72 if y==0 else .02)]*7;db.execute('INSERT INTO feedback VALUES(?,?,?)',(str(y)+'-'+str(i),y,json.dumps(x)))
            db.commit();r=f.train();self.assertTrue(r['accepted'],r);self.assertGreater(f.predict([.05]*7),f.predict([.77]*7));self.assertGreaterEqual(r['candidate']['accuracy'],r['baseline']['accuracy']);self.assertLess(r['candidate']['log_loss'],r['baseline']['log_loss'])
    def test_feedback_labels_conflict(self):
        with closing(sqlite3.connect(self.db)) as db:
            f=Feedback(db,'documents');x=[.1,.2,.3];f.add('pair1',x,1);r=f.add('pair2',x,0);self.assertEqual(r['conflicted'],1);self.assertIsNone(f.predict(x))
    def test_large_exact_group(self):
        idx=Index(self.db,self.root)
        try:
            idx.db.executemany('INSERT INTO photos(path,size,mtime,identity,sha) VALUES(?,?,?,?,?)',[(str(self.root/f'{i:05}.png'),1,1,str(i),'d'*64) for i in range(5000)]);idx.db.commit();self.assertEqual(idx.stats()['grupos_exatos'],1);self.assertEqual(len(idx.exact_pairs(100,4900)),99);self.assertEqual(len(idx.exact_pairs(100,4999)),0)
        finally:idx.close()

if __name__=='__main__':unittest.main(verbosity=2)

