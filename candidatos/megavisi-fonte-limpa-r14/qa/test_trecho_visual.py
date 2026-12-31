import unittest,tempfile,json,hashlib
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np,cv2
from engine import Index,digest
from trecho_visual import compare_indexed,previews
class TestExcerpt(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup);self.base=Path(self.temp.name);self.root=self.base/'allowed';self.root.mkdir()

    def ix(self,kind):
        ix=Index(self.base/(kind+'.db'),self.root,kind);self.addCleanup(ix.close);ix.scan();ix.hash_exact();return ix
    def image(self):
        rng=np.random.default_rng(714);arr=rng.integers(0,256,(192,240,3),dtype=np.uint8);arr=cv2.GaussianBlur(arr,(5,5),0)
        # Unique synthetic graphics with textured details.
        for i in range(28):
            x,y=rng.integers(0,190),rng.integers(0,145)
            cv2.rectangle(arr,(int(x),int(y)),(int(x+35),int(y+25)),tuple(map(int,rng.integers(0,256,3))),-1)
        a,b,c,d=[self.root/(n+'.png') for n in ('a','crop','different','blank')]
        Image.fromarray(arr).save(a);Image.fromarray(arr[54:150,70:170]).save(b)
        Image.fromarray(np.roll(arr,70,axis=0)[:,:,::-1]).save(c);Image.new('RGB',(48,48),'gray').save(d)
        return a,b,c,d
    def test_crop_localized(self):
        a,b,c,d=self.image();ix=self.ix('images');ev=compare_indexed(ix,a,b)
        self.assertEqual(ev['state'],'candidato_trecho');self.assertEqual(ev['container'],'A');self.assertAlmostEqual(ev['rect'][0],70/240,places=2);self.assertAlmostEqual(ev['rect'][1],54/192,places=2);self.assertFalse(ev['authorized_to_move']);self.assertEqual(len(previews(ix,a,b,ev)),2);self.assertEqual(ix.selected_count(),0)
    def test_unrelated_blank_rejected(self):
        a,b,c,d=self.image();ix=self.ix('images');self.assertEqual(compare_indexed(ix,a,d)['state'],'inconclusivo');self.assertEqual(compare_indexed(ix,b,c)['state'],'inconclusivo')
    def test_unindexed_outside_same_changed(self):
        a,b,c,d=self.image();ix=self.ix('images')
        z=self.base/'out.png';z.write_bytes(a.read_bytes());e=self.root/'new.png';e.write_bytes(b.read_bytes())
        for q in (z,e,a):
            with self.assertRaises(ValueError):compare_indexed(ix,a,q)
        b.write_bytes(a.read_bytes())
        with self.assertRaises(ValueError):compare_indexed(ix,a,b)
    def test_native_quarantine_restore_and_nonmatch(self):
        a,b,c,d=self.image();e=self.root/'exact.png';e.write_bytes(a.read_bytes());ix=self.ix('images')
        self.assertEqual(ix.auto_select(),1);before=digest(a)
        with self.assertRaises(ValueError):ix.quarantine_exact(a,b)
        self.assertTrue(b.exists());dest=ix.quarantine_exact(a,e);self.assertFalse(e.exists());self.assertEqual(digest(dest),before);rows=ix.quarantine_items();self.assertEqual(rows[0][-1],'moved')
        e.write_text('occupied')
        with self.assertRaises(ValueError):ix.restore(rows[0][0])
        self.assertEqual(e.read_text(),'occupied');e.unlink();ix.restore(rows[0][0]);self.assertEqual(digest(e),before);self.assertEqual(ix.quarantine_items()[0][-1],'restored')
    def test_text_excerpt(self):
        a=self.root/'a.txt';b=self.root/'b.txt';c=self.root/'c.txt'
        words=' '.join('token'+str(i) for i in range(36));a.write_text('header '+words+' footer',encoding='utf8');b.write_text(words,encoding='utf8');c.write_text(' '.join('other'+str(i) for i in range(36)),encoding='utf8');ix=self.ix('documents')
        self.assertEqual(compare_indexed(ix,a,b)['state'],'candidato_trecho');self.assertEqual(compare_indexed(ix,a,c)['state'],'inconclusivo')
    def test_video_segment(self):
        rng=np.random.default_rng(301);frames=[]
        for i in range(20):
            im=rng.integers(0,256,(64,96,3),dtype=np.uint8);im=cv2.GaussianBlur(im,(7,7),0);cv2.rectangle(im,(i*3,4),(i*3+20,35),(i*9,230,40),-1);frames.append(im)
        a,b,c=[self.root/(n+'.avi') for n in ('whole','segment','other')]
        for p,ff in ((a,frames),(b,frames[5:13]),(c,frames[12:20][::-1])):
            w=cv2.VideoWriter(str(p),cv2.VideoWriter_fourcc(*'MJPG'),2,(96,64));self.assertTrue(w.isOpened())
            try:
                for f in ff:w.write(f)
            finally:w.release()
        ix=self.ix('videos');ev=compare_indexed(ix,a,b);self.assertEqual(ev['state'],'candidato_trecho');self.assertEqual(ev['inicio_s'],2.5);self.assertEqual(compare_indexed(ix,a,c)['state'],'inconclusivo')
if __name__=='__main__':unittest.main(verbosity=2)


