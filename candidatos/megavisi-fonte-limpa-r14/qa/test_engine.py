import os, tempfile, unittest
from pathlib import Path
from PIL import Image,ImageDraw
from engine import Index,digest,fingerprint

class Test(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name)/'photos';self.root.mkdir();self.db=Path(self.tmp.name)/'cp.sqlite';self.idx=Index(self.db,self.root)
    def tearDown(self):self.idx.close();self.tmp.cleanup()
    def photo(self,n,kind=0,size=(100,100)):
        p=self.root/n;im=Image.new('RGB',size,'white');d=ImageDraw.Draw(im)
        if kind==0:d.rectangle((0,0,size[0]//2,size[1]),fill='black')
        else:d.rectangle((size[0]//2,0,size[0],size[1]),fill='black')
        im.save(p);return p
    def test_exact_and_visual(self):
        a=self.photo('a.png');b=self.root/'b.png';b.write_bytes(a.read_bytes());c=self.photo('c.png',size=(200,200));d=self.photo('d.png',1)
        self.idx.scan();self.idx.hash_exact();self.idx.visual(threshold=5)
        self.assertEqual(1,self.idx.stats()['grupos_exatos']);self.assertEqual(1,len(self.idx.exact_pairs()));self.assertTrue(any({x,y}=={str(a),str(c)} for x,y,_ in self.idx.visual_pairs()));self.assertNotEqual(digest(a),digest(c));self.assertNotEqual(fingerprint(a),fingerprint(d))
    def test_checkpoint(self):
        for n in range(10):self.photo(f'{n}.png')
        calls=[0]
        def stop():calls[0]+=1;return calls[0]>4
        self.idx.scan(stop);self.assertGreater(self.idx.stats()['pendentes'],0);self.idx.close();self.idx=Index(self.db,self.root);self.idx.scan();self.idx.hash_exact();self.assertEqual(self.idx.stats()['fotos'],10);self.assertEqual(self.idx.stats()['pendentes'],0)
    def test_move_exact(self):
        a=self.photo('a.png');b=self.root/'b.png';b.write_bytes(a.read_bytes());self.idx.scan();self.idx.hash_exact();out=Path(self.idx.quarantine_exact(a,b));self.assertTrue(a.exists());self.assertFalse(b.exists());self.assertEqual(digest(a),digest(out));self.assertTrue(out.is_relative_to(self.root/'.MegaVisi_Quarentena'))
    def test_reject_different(self):
        a=self.photo('a.png');b=self.photo('b.png',1);self.assertRaises(ValueError,self.idx.quarantine_exact,a,b);self.assertTrue(b.exists())
    def test_reject_outside(self):
        a=self.photo('a.png');b=Path(self.tmp.name)/'outside.png';b.write_bytes(a.read_bytes());self.assertRaises(ValueError,self.idx.quarantine_exact,a,b);self.assertTrue(b.exists())
    def test_wrong_root(self):
        new=Path(self.tmp.name)/'other';new.mkdir();self.assertRaises(ValueError,Index,self.db,new)
    def test_hardlink(self):
        a=self.photo('a.png');b=self.root/'b.png';os.link(a,b);self.idx.scan();self.idx.hash_exact();self.assertFalse(self.idx.exact_pairs());self.assertRaises(ValueError,self.idx.quarantine_exact,a,b)
    def test_corrupt_file(self):
        p=self.root/'bad.png';p.write_bytes(b'not an image');self.idx.scan();self.idx.visual();self.assertEqual(self.idx.stats()['erros_fotos'],1)
    def test_changed_before_move(self):
        a=self.photo('a.png');b=self.root/'b.png';b.write_bytes(a.read_bytes());self.idx.scan();self.idx.hash_exact();b.write_bytes(b'changed');self.assertRaises(ValueError,self.idx.quarantine_exact,a,b);self.assertTrue(a.exists());self.assertTrue(b.exists())

    def test_rescan_modified_missing_added(self):
        a=self.photo('a.png'); b=self.root/'b.png';b.write_bytes(a.read_bytes());self.idx.scan();self.idx.hash_exact();self.assertEqual(len(self.idx.exact_pairs()),1)
        b.unlink(); self.photo('c.png',1);self.idx.refresh_index();self.idx.scan();self.idx.reconcile_missing();self.idx.hash_exact();self.assertEqual(self.idx.stats()['fotos'],2);self.assertFalse(self.idx.exact_pairs())
    def test_pagination(self):
        a=self.photo('a.png')
        for i in range(5):(self.root/f'x{i}.png').write_bytes(a.read_bytes())
        self.idx.scan();self.idx.hash_exact();x=self.idx.exact_pairs(3,0);y=self.idx.exact_pairs(3,3);self.assertEqual(len(x),3);self.assertEqual(len(y),2);self.assertFalse(set(x)&set(y))
    def test_receipt_restore(self):
        a=self.photo('a.png');b=self.root/'b.png';b.write_bytes(a.read_bytes());self.idx.scan();self.idx.hash_exact();out=Path(self.idx.quarantine_exact(a,b));qid,*_=self.idx.quarantine_items()[0];self.assertEqual(str(b),self.idx.restore(qid));self.assertTrue(b.exists());self.assertFalse(out.exists());self.assertEqual(digest(a),digest(b));self.assertEqual(self.idx.quarantine_items()[0][-1],'restored')
    def test_restore_no_overwrite(self):
        a=self.photo('a.png');b=self.root/'b.png';b.write_bytes(a.read_bytes());self.idx.scan();self.idx.hash_exact();out=Path(self.idx.quarantine_exact(a,b));qid,*_=self.idx.quarantine_items()[0];b.write_bytes(b'new');self.assertRaises(ValueError,self.idx.restore,qid);self.assertEqual(b.read_bytes(),b'new');self.assertTrue(out.exists())

    def test_exact_group_linear(self):
        a=self.photo('a.png')
        for i in range(80):(self.root/f'x{i}.png').write_bytes(a.read_bytes())
        self.idx.scan();self.idx.hash_exact();self.idx.visual();self.assertEqual(len(self.idx.exact_pairs(500)),80);self.assertEqual(len(self.idx.visual_pairs(500)),80)

    def test_auto_selection_keep_one(self):
        a=self.photo('long_original.png');b=self.root/'b.png';c=self.root/'c.png';b.write_bytes(a.read_bytes());c.write_bytes(a.read_bytes());self.idx.scan();self.idx.hash_exact();self.assertEqual(self.idx.auto_select('shorter'),2);rows=self.idx.selected_pairs();self.assertEqual({Path(x[0]).name for x in rows},{'b.png'});self.assertTrue(all(p.exists() for p in (a,b,c)));self.idx.unselect([str(c)]);self.assertEqual(self.idx.selected_count(),1);r=self.idx.quarantine_selected(10);self.assertEqual(r['movidas'],1);self.assertTrue(b.exists());self.assertTrue(c.exists());self.assertFalse(a.exists())
    def test_auto_selection_changed_keep(self):
        a=self.photo('a.png');b=self.root/'b.png';b.write_bytes(a.read_bytes());self.idx.scan();self.idx.hash_exact();self.idx.auto_select('alphabetical');a.write_bytes(b'changed');r=self.idx.quarantine_selected();self.assertEqual(r['retidas'],1);self.assertTrue(a.exists());self.assertTrue(b.exists());self.idx.clear_selection();self.assertEqual(self.idx.selected_count(),0)

    def test_multi_folder_cross_group(self):
        a=self.photo('a.png');other=Path(self.tmp.name)/'other';other.mkdir();b=other/'b.png';b.write_bytes(a.read_bytes());self.idx.close();self.idx=Index(Path(self.tmp.name)/'multi.sqlite',[self.root,other]);self.idx.scan();self.idx.hash_exact();self.assertEqual(self.idx.stats()['fotos'],2);self.assertEqual(len(self.idx.exact_pairs()),1);self.assertEqual(self.idx.auto_select('folder_priority',[other,self.root]),1);self.assertEqual(self.idx.selected_pairs()[0][0],str(b));self.idx.clear_selection();out=Path(self.idx.quarantine_exact(a,b));self.assertTrue(a.exists());self.assertTrue(out.is_relative_to(other/'.MegaVisi_Quarentena'));self.assertEqual(self.idx.restore(self.idx.quarantine_items()[0][0]),str(b));self.assertTrue(b.exists())
    def test_loader_recursion_and_size(self):
        self.photo('a.png',size=(100,100));self.photo('small.png',size=(20,20));child=self.root/'child';child.mkdir();(child/'b.png').write_bytes((self.root/'a.png').read_bytes());self.idx.close();self.idx=Index(Path(self.tmp.name)/'loader.sqlite',self.root,recursive=False,min_px=50,max_px=200);self.idx.scan();self.assertEqual(self.idx.stats()['fotos'],1)
    def test_regulator_changes_candidates(self):
        # Synthetic fingerprint table: one bit of difference, one group of 7 shared bands.
        a,b=str(self.root/'a.png'),str(self.root/'b.png');self.idx.db.executemany('INSERT INTO photos(path,size,mtime,identity,ph) VALUES(?,?,?,?,?)',[(a,1,1,'a','0000000000000000'),(b,1,1,'b','0000000000000001')]);self.idx.db.executemany('INSERT INTO bands VALUES(?,?,?)',[(i,'00',a) for i in range(8)]+[(i,'00' if i<7 else '01',b) for i in range(8)]);self.idx.db.commit();self.idx.visual(threshold=0);self.assertFalse(self.idx.visual_pairs());self.idx.visual(threshold=1);self.assertEqual(len(self.idx.visual_pairs()),1)

    def test_nested_explicit_nonrecursive(self):
        a=self.photo('a.png');child=self.root/'child';child.mkdir();(child/'b.png').write_bytes(a.read_bytes());self.idx.close();self.idx=Index(Path(self.tmp.name)/'nested.sqlite',[self.root,child],recursive=False);self.idx.scan();self.idx.hash_exact();self.assertEqual(self.idx.stats()['fotos'],2);self.assertEqual(len(self.idx.exact_pairs()),1)

if __name__=='__main__':unittest.main(verbosity=2)

