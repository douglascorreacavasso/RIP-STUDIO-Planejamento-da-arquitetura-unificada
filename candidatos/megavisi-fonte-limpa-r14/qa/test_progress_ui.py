import tempfile,unittest,json,hashlib
from pathlib import Path
from PIL import Image
from engine import Index
from progress_ui import checkpoint_snapshot,phase_view,recover_selection,measure

class ProgressTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name)/'input';self.root.mkdir();self.base=Path(self.tmp.name)/'profile';(self.base/'checkpoints').mkdir(parents=True)
        self.a=self.root/'a.png';Image.new('RGB',(64,64),'#28a546').save(self.a)
        self.b=self.root/'b.png';self.b.write_bytes(self.a.read_bytes())
        self.opts=(True,0,0,False);self.key=hashlib.sha256(json.dumps(['images',[str(self.root).casefold()],self.opts]).encode()).hexdigest()[:24]
        self.db=self.base/'checkpoints'/('images-'+self.key+'.sqlite')
    def index(self):return Index(self.db,[self.root],'images',*self.opts)
    def test_scanning_never_claims_matching(self):
        idx=self.index()
        try:
            idx.scan();v=checkpoint_snapshot(idx,'scan',True,1)
            self.assertEqual(v['stats']['fotos'],2);self.assertEqual(v['stats']['conteudo_indexado'],0);self.assertEqual(v['pairs'],[])
            _,info,compare=phase_view(v);self.assertIn('pastas conhecidas',info['label']);self.assertEqual(compare['percent'],0)
        finally:idx.close()
    def test_hash_batch_and_partial_pairs(self):
        idx=self.index()
        try:
            idx.scan();v=checkpoint_snapshot(idx,'hash',True,3);self.assertEqual(v['hash_pending'],2);self.assertIn('1 lotes restantes',phase_view(v)[1]['label']);self.assertFalse(v['pairs'])
            idx.hash_exact();v=checkpoint_snapshot(idx,'hash',True,3)
            self.assertEqual(v['hash_pending'],0);self.assertEqual(v['stats']['grupos_exatos'],1);self.assertEqual(len(v['pairs']),1);self.assertIs(v['pairs'][0][3],False)
        finally:idx.close()
    def test_reconcile_and_wait_are_indeterminate(self):
        idx=self.index()
        try:
            idx.scan()
            self.assertIsNone(phase_view(checkpoint_snapshot(idx,'reconcile',True,3))[1]['percent'])
            self.assertIsNone(phase_view(checkpoint_snapshot(idx,'wait_content',True,3))[2]['percent'])
        finally:idx.close()
    def test_comparison_threshold_proof(self):
        idx=self.index()
        try:
            idx.scan();idx.hash_exact();v=checkpoint_snapshot(idx,'fingerprint',True,1);self.assertEqual(v['fingerprint_pending'],2);self.assertFalse(v['visual_current'])
            callbacks=[];idx.visual(notify=lambda *a:callbacks.append(a[0]),threshold=1)
            self.assertIn('comparacao_inicio',callbacks);self.assertIn('comparações',callbacks)
            v=checkpoint_snapshot(idx,'complete',True,1);self.assertTrue(v['visual_current']);self.assertEqual(v['compare_pending'],0)
            v2=checkpoint_snapshot(idx,'complete',True,7);self.assertFalse(v2['visual_current'])
        finally:idx.close()
    def test_restore_only_the_previous_selection(self):
        idx=self.index();idx.scan();idx.close()
        before=self.db.read_bytes();r=recover_selection(self.base,'images',[str(self.root)])
        self.assertEqual(r['roots'],[str(self.root)]);self.assertEqual(r['files'],2)
        self.assertIsNone(recover_selection(self.base,'images',['C:/unrelated']))
        self.assertEqual(before,self.db.read_bytes())
    def test_partial_preview_ignores_stale(self):
        idx=self.index()
        try:
            idx.scan();idx.hash_exact();self.assertEqual(len(checkpoint_snapshot(idx,'hash',False,3)['pairs']),1)
            self.b.write_bytes(b'changed after checkpoint')
            self.assertEqual(checkpoint_snapshot(idx,'hash',False,3)['pairs'],[])
        finally:idx.close()
    def test_measure_denominator_and_batch(self):
        self.assertEqual(measure(0,65,'arquivos',64)['percent'],0);self.assertIn('2 lotes',measure(0,65,'arquivos',64)['label'])
        self.assertIn('0 lotes',measure(65,65,'arquivos',64)['label'])
if __name__=='__main__':unittest.main()
