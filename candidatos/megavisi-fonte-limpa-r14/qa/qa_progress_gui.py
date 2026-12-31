"""Native GUI fixture with real worker/checkpoint; never reads production paths."""
import tempfile,time,json,threading,hashlib,sys,ctypes,os
from pathlib import Path
from PIL import Image,ImageDraw,ImageGrab
from unittest.mock import patch
import app
from engine import Index
def wait(gui,predicate,seconds=15):
    deadline=time.monotonic()+seconds
    while not predicate():
        gui.update();time.sleep(.025)
        if time.monotonic()>deadline:raise AssertionError('native GUI wait timed out')
    gui.update()
def main():
    with tempfile.TemporaryDirectory(prefix='megavisi-progress-fixture-') as t:
        base=Path(t);source=base/'synthetic-input';source.mkdir();app.BASE=base/'profile'
        for i in range(8):
            d=source/('folder-'+str(i));d.mkdir()
            im=Image.new('RGB',(180,120),'#1d5240');dr=ImageDraw.Draw(im)
            dr.rectangle((20,10,90+i*4,90),fill='#b5fb36');dr.ellipse((100,20,160,95),fill='#50a5b6');p=d/'reference.png';im.save(p);(d/'copy.png').write_bytes(p.read_bytes())
        before={str(p.relative_to(source)):hashlib.sha256(p.read_bytes()).hexdigest() for p in source.rglob('*.png')}
        gui=app.App();gui.withdraw();gui.update_idletasks();m=gui.mesas['images']
        m.path.set(str(source));m.choose();gate=threading.Event();committed=threading.Event();native=Index.hash_exact
        def delayed(self,cancel=lambda:False,notify=lambda *a:None):
            native(self,cancel,notify);notify('hashes',len(before));committed.set()
            # Keep actual worker pending after real exact-hash commit, for rendering and pause assertions.
            gate.wait(8)
        try:
            with patch.object(Index,'hash_exact',delayed):
                m.start();assert m.busy()
                assert m._start_btn.instate(['disabled'])
                assert all(x.instate(['!disabled']) for x in m._pause_controls)
                assert all(sub.entrycget(i,'state')=='disabled' for sub,i,name in gui.menu_actions if name!='Pausar')
                wait(gui,lambda:committed.is_set() and m.last_snapshot and m.last_snapshot['stats']['grupos_exatos']>=1)
                wait(gui,lambda:bool(m.rows))
                assert m.busy() and m.rows and all(not r[3] for r in m.rows)
                assert 'checkpoint' in m.results_message.cget('text')
                assert m.meter.winfo_exists() and m.phase_label.cget('text')=='Confirmando SHA-256'
                proof_path=Path(__file__).parent/'MEGAVISI-R14-progresso-parcial.png'
                if '--proof' in sys.argv:
                    gui.deiconify();gui.lift();gui.update_idletasks();gui.update()
                    u=ctypes.windll.user32;from ctypes import wintypes as W
                    u.GetAncestor.argtypes=[W.HWND,W.UINT];u.GetAncestor.restype=W.HWND
                    h=u.GetAncestor(gui.winfo_id(),2) or gui.winfo_id();pid=W.DWORD();u.GetWindowThreadProcessId(h,ctypes.byref(pid));assert pid.value==os.getpid()
                    assert gui._caption_removed and gui.icon_status=='native_loaded'
                    ImageGrab.grab(window=h).save(proof_path)
                    gui.withdraw()
                m.request_stop();assert m.stop.is_set()
                gate.set();wait(gui,lambda:not m.busy())
                assert m.phase=='paused';assert m._start_btn.instate(['!disabled'])
            saved=m.db_path;assert saved.is_file()
            m.start();wait(gui,lambda:not m.busy(),30)
            assert m.phase=='complete' and m.db_path==saved
            idx=Index(saved,[source],'images',*m.opts)
            try:stats=idx.stats();assert stats['fotos']==16 and stats['grupos_exatos']==8 and stats['conteudo_indexado']==16;assert idx.selected_count()==0
            finally:idx.close()
            assert before=={str(p.relative_to(source)):hashlib.sha256(p.read_bytes()).hexdigest() for p in source.rglob('*.png')}
            assert m._start_btn.instate(['!disabled']) and all(x.instate(['disabled']) for x in m._pause_controls)
            print(json.dumps({'checks':12,'real_worker':True,'partial_exact_pairs':True,'pause_resume_same_db':True,'stats':stats,'actual_files_changed':0,'caption_removed':getattr(gui,'_caption_removed',False),'icon_native':gui.icon_status,'proof':proof_path.name if proof_path.exists() else None},ensure_ascii=True))
        finally:gate.set();gui.destroy()
if __name__=='__main__':main()
