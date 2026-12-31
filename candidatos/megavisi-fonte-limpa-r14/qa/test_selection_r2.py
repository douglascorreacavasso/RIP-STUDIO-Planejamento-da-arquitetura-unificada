import tempfile,unittest,os,sys,sqlite3
from pathlib import Path
from PIL import Image,ImageDraw
from engine import Index,digest
from app import validate_folder
class Selection(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.base=Path(self.tmp.name);self.root=self.base/'images';self.root.mkdir();self.idx=Index(self.base/'fixture.sqlite',self.root)
    def tearDown(self):self.idx.close();self.tmp.cleanup()
    def pair(self,extra=False):
        a=self.root/'a.png';im=Image.new('RGB',(72,72),'white');ImageDraw.Draw(im).rectangle((4,4,25,25),fill='blue');im.save(a);b=self.root/'b.png';b.write_bytes(a.read_bytes())
        if extra:(self.root/'c.png').write_bytes(a.read_bytes())
        self.idx.scan();self.idx.hash_exact();return a,b
    def test_changed_copy(self):
        a,b=self.pair();b.write_bytes(b'changed')
        self.assertEqual(self.idx.auto_select(),0);self.assertTrue(a.exists() and b.exists())
    def test_changed_same_metadata(self):
        a,b=self.pair();st=b.stat();raw=b.read_bytes();b.write_bytes(raw[:-1]+bytes([raw[-1]^1]));os.utime(b,ns=(st.st_atime_ns,st.st_mtime_ns))
        self.assertEqual(b.stat().st_size,st.st_size);self.assertEqual(b.stat().st_mtime_ns,st.st_mtime_ns);self.assertEqual(self.idx.auto_select(),0)
    def test_missing_file(self):
        a,b=self.pair();b.unlink();self.assertEqual(self.idx.auto_select(),0);self.assertTrue(a.exists())
    def test_indexed_error(self):
        a,b=self.pair();self.idx.db.execute('UPDATE photos SET error=? WHERE path=?',('error',str(b)));self.idx.db.commit();self.assertEqual(self.idx.auto_select(),0)
    def test_filtered_file(self):
        a,b=self.pair();self.idx.db.execute('INSERT INTO loader_filtered VALUES(?,?)',(str(b),'resolução'));self.idx.db.commit();self.assertEqual(self.idx.auto_select(),0)
    def test_similar_distinct_and_exact(self):
        a,b=self.pair();c=self.root/'c.png';im=Image.open(a).convert('RGB');im.putpixel((0,0),(254,254,254));im.save(c);self.idx.refresh_index();self.idx.scan();self.idx.hash_exact();self.idx.visual(threshold=7)
        self.assertEqual(self.idx.auto_select('alphabetical'),1);self.assertEqual(self.idx.selected_pairs()[0][:2],(str(a),str(b)));self.assertTrue(all(x.exists() for x in (a,b,c)))
    def test_alternate_keeper(self):
        a,b=self.pair(True);a.write_bytes(b'different');c=self.root/'c.png';self.assertEqual(self.idx.auto_select('alphabetical'),1);self.assertEqual(self.idx.selected_pairs()[0][:2],(str(b),str(c)))
    def test_cancel_rollback(self):
        a,b=self.pair();self.idx.auto_select('alphabetical');prior=self.idx.selected_pairs()
        with self.assertRaises(InterruptedError):self.idx.auto_select('shorter',cancel=lambda:True)
        self.assertEqual(prior,self.idx.selected_pairs())
    def test_hardlink_copy(self):
        a,b=self.pair();outside=self.base/'alias.png';os.link(b,outside);self.assertEqual(self.idx.auto_select('alphabetical'),0);self.assertTrue(b.exists() and outside.exists())
    def test_outside_index_row(self):
        a,b=self.pair();outside=self.base/'other.png';outside.write_bytes(a.read_bytes());st=outside.stat();self.idx.db.execute('INSERT INTO photos VALUES(?,?,?,?,?,?,?)',(str(outside),st.st_size,st.st_mtime_ns,f'{st.st_dev}:{st.st_ino}',digest(outside),None,None));self.idx.db.commit();self.assertEqual(self.idx.auto_select('alphabetical'),1);self.assertEqual(self.idx.selected_pairs()[0][1],str(b))
    def test_invalid_paths(self):
        a,b=self.pair();self.assertEqual(validate_folder(str(self.root)),self.root);self.assertEqual(validate_folder('"'+str(self.root)+'"'),self.root)
        with self.assertRaises(ValueError):validate_folder(str(a))
        with self.assertRaises(ValueError):validate_folder(str(self.root/'not-existent'))
        (self.base/'outside.png').write_bytes(a.read_bytes())
        with self.assertRaises(ValueError):self.idx._validate_path(self.root/'..'/'outside.png')
        with self.assertRaises(ValueError):validate_folder(str(self.root/'..'))
    def test_inaccessible_marker(self):
        from unittest.mock import patch
        import engine
        a,b=self.pair();orig=engine.safe
        def blocked(path):
            if Path(path)==b:raise PermissionError('fixture denied')
            return orig(path)
        with patch.object(engine,'safe',side_effect=blocked):self.assertEqual(self.idx.auto_select('alphabetical'),0)
        self.assertTrue(a.exists() and b.exists())
    def test_reorder_policy(self):
        a,b=self.pair();other=self.base/'other';other.mkdir();c=other/'c.png';c.write_bytes(a.read_bytes());self.idx.close();self.idx=Index(self.base/'multi.sqlite',[self.root,other]);self.idx.scan();self.idx.hash_exact();self.assertEqual(self.idx.auto_select('folder_priority',[other,self.root]),2);self.assertEqual({r[0] for r in self.idx.selected_pairs()},{str(c)});self.assertEqual(self.idx.auto_select('folder_priority',[self.root,other]),2);self.assertEqual({r[0] for r in self.idx.selected_pairs()},{str(a)})
if __name__=='__main__':unittest.main()
