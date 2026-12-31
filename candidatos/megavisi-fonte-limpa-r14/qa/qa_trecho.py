"""Native Tk handlers via a hidden synthetic fixture, no desktop capture."""
import tempfile,time,json,sys
from pathlib import Path
from unittest.mock import patch
from PIL import Image,ImageDraw
import numpy as np,cv2
import app
from engine import Index,digest
def wait(gui,pred):
    deadline=time.monotonic()+12
    while not pred() and time.monotonic()<deadline:gui.update();time.sleep(.025)
    assert pred()
def main(out_dir):
    proof=Path(out_dir)
    with tempfile.TemporaryDirectory(prefix='p12-native-fixture-') as tmp:
        root=Path(tmp)/'input';root.mkdir();app.BASE=Path(tmp)/'checkpoints'
        rng=np.random.default_rng(201);arr=rng.integers(0,256,(192,240,3),dtype=np.uint8);arr=cv2.GaussianBlur(arr,(5,5),0)
        for i in range(23):
            x,y=map(int,rng.integers(0,145,2));cv2.rectangle(arr,(x,y),(x+30,y+25),tuple(map(int,rng.integers(0,256,3))),-1)
        a,b,e=[root/(n+'.png') for n in ('a','crop','exact')]
        Image.fromarray(arr).save(a);Image.fromarray(arr[45:140,70:170]).save(b);e.write_bytes(a.read_bytes())
        gui=app.App();gui.withdraw()
        try:
            m=gui.mesas['images'];m.path.set(str(root));m.choose();m.start();wait(gui,lambda:not m.busy())
            # Wait for native status queue before exercising the new tool.
            for _ in range(20):gui.update();time.sleep(.02)
            idx=m.index()
            try:
                assert idx.stats()['fotos']==3 and idx.stats()['grupos_exatos']==1;assert idx.auto_select()==1
                before=idx.selected_pairs()
            finally:idx.close()
            native=app.tk.Toplevel;popups=[]
            def hidden(*args,**kw):
                w=native(*args,**kw);w.withdraw();popups.append(w);return w
            with patch.object(app.tk,'Toplevel',side_effect=hidden),patch.object(app.filedialog,'askopenfilename',side_effect=[str(a),str(b)]):
                m.choose_excerpt();wait(gui,lambda:getattr(m,'last_excerpt',None) is not None)
                assert m.last_excerpt['state']=='candidato_trecho' and m.last_excerpt['authorized_to_move'] is False
                assert len(popups)==1 and len(popups[0].images)==2
                assert all(p.exists() for p in (a,b,e))
                idx=m.index()
                try:
                    assert idx.selected_pairs()==before
                    # Native preview assets used by actual popup, assembled into proof only.
                    from trecho_visual import previews
                    left,right=previews(idx,a,b,m.last_excerpt)
                    canvas=Image.new('RGB',(660,310),'#101d17');draw=ImageDraw.Draw(canvas);draw.text((15,10),'VIZI - MegaVisi | synthetic preview assets',fill='#b5fb36')
                    canvas.paste(left,(15,45));canvas.paste(right,(350,45));draw.text((15,285),'A: localized crop',fill='#e6f9e7');draw.text((350,285),'B: selected excerpt',fill='#e6f9e7');canvas.save(proof/'P12-preview-assets.png')
                finally:idx.close()
                popups[0].destroy()
            receipt=dict(native_tk=True,actual_handlers=True,hidden_fixture=True,preview_images=2,files_preserved=True,selection_unchanged=True,excerpt=m.last_excerpt)
            print(json.dumps(receipt,ensure_ascii=False,indent=2))
        finally:gui.destroy()
if __name__=='__main__':main(sys.argv[1])

