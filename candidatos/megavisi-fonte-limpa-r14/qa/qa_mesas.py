"""QA integrado GUI, com três pastas artificiais, sem fotos ou documentos do usuário."""
import tempfile,time,json,sys
from pathlib import Path
import numpy as np,cv2
from PIL import Image
import app
from engine import Index

def main():
    with tempfile.TemporaryDirectory() as tmp:
        base=Path(tmp);app.BASE=base/'checkpoints-app';root=base/'entradas';root.mkdir();im=root/'imagens';vi=root/'videos';do=root/'documentos';im.mkdir();vi.mkdir();do.mkdir()
        a=im/'a.png';pic=Image.new('RGB',(320,220),'#13251b');from PIL import ImageDraw;dr=ImageDraw.Draw(pic);dr.rectangle((20,20,150,190),fill='#b5fb36');dr.ellipse((150,25,305,198),fill='#129c9a');pic.save(a);(im/'b.png').write_bytes(a.read_bytes())
        v=vi/'a.avi';w=cv2.VideoWriter(str(v),cv2.VideoWriter_fourcc(*'MJPG'),10,(80,60));assert w.isOpened()
        try:
            for i in range(20):w.write(np.full((60,80,3),i*8,np.uint8))
        finally:w.release()
        (vi/'b.avi').write_bytes(v.read_bytes());(do/'a.txt').write_text('documento de teste',encoding='utf8');(do/'b.txt').write_bytes((do/'a.txt').read_bytes())
        gui=app.App();gui.withdraw();gui.update_idletasks();folders={'images':im,'videos':vi,'documents':do}
        for k,m in gui.mesas.items():m.path.set(str(folders[k]));m.choose();m.start()
        deadline=time.monotonic()+30
        while any(m.busy() for m in gui.mesas.values()) and time.monotonic()<deadline:gui.update();time.sleep(.02)
        assert not any(m.busy() for m in gui.mesas.values())
        result={}
        for k,m in gui.mesas.items():
            idx=Index(m.db_path,m.root_path,k,*m.opts)
            try:result[k]=idx.stats();assert result[k]['fotos']==2 and result[k]['grupos_exatos']==1; assert idx.auto_select()==1
            finally:idx.close()
            m.show_marks();assert len(m.rows)==1;assert m.rows[0][0]!=m.rows[0][1]
        assert len({str(m.db_path) for m in gui.mesas.values()})==3;assert all(len(list(x.iterdir()))==2 for x in folders.values());
        if '--visual' in sys.argv:
            gui.title('MegaVisi — DEMONSTRAÇÃO SINTÉTICA');gui.deiconify();gui.notebook.select(gui.mesas['images']);gui.mesas['images'].tree.selection_set('0');gui.after(90000,gui.destroy);gui.mainloop()
        else:gui.destroy()
        print(json.dumps({'gui':'3 mesas executaram e marcaram uma cópia cada, sem remover arquivo','stats':result},ensure_ascii=False))
if __name__=='__main__':main()
