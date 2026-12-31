import tempfile,time,json,sys,hashlib
from pathlib import Path
from PIL import Image
import app
def wait(gui,predicate):
    deadline=time.monotonic()+20
    while time.monotonic()<deadline:
        gui.update()
        if predicate():return
        time.sleep(.025)
    raise AssertionError('native timeout')
with tempfile.TemporaryDirectory(prefix='megavisi-r2-ui-') as tmp:
    base=Path(tmp);root=base/'inputs';root.mkdir();app.BASE=base/'checkpoints';a=root/'a.png';b=root/'b.png';c=root/'c.png';Image.new('RGB',(64,64),'white').save(a);b.write_bytes(a.read_bytes());c.write_bytes(a.read_bytes())
    gui=app.App();gui.withdraw()
    try:
        m=gui.mesas['images']
        m.path.set(str(root));m.choose();assert m.selected_roots==[root]
        m.path.set(str(root/'..'));m.choose();assert m.selected_roots==[root]
        m.start();wait(gui,lambda:not m.busy());wait(gui,lambda:'Rodada concluída' in m.status.cget('text'))
        c.write_bytes(b'changed since scan');before={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in (a,b,c)}
        m.policy.current(2);m.auto_select();wait(gui,lambda:not m.busy());wait(gui,lambda:m.marked and len(m.rows)==1)
        assert m.rows[0][:2]==(str(a),str(b));assert '1 retidas' in m.status.cget('text')
        m.clear_marks();assert len(m.rows)==0
        assert before=={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in (a,b,c)}
        print(json.dumps(dict(native_hidden_tk=True,worker_actual=True,valid_folder_selected=True,traversal_rejected=True,stale_c_not_marked=True,exact_b_marked=True,cleared=True,files_preserved=True)))
    finally:gui.destroy()
