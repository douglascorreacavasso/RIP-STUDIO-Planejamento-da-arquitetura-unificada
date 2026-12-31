import pathlib,sys,sqlite3,tempfile,time,hashlib,json,shutil
from unittest.mock import patch
from PIL import Image,ImageDraw,ImageFont,PngImagePlugin
D=pathlib.Path(__file__).parent;sys.path.insert(0,str(D.parent/'runtime'))
import app,rank_order
from engine import Index,digest
from trecho_visual import signature
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def snapshot(db):
 c=sqlite3.connect(pathlib.Path(db).as_uri()+'?mode=ro',uri=True)
 try:return '\n'.join(c.iterdump())
 finally:c.close()
def render_fixture(root):
 im=Image.new('RGB',(260,200),'#cbe6db');d=ImageDraw.Draw(im)
 for i in range(4):d.rectangle((12+i*45,10,40+i*45,170),outline='#243948',width=5)
 d.rectangle((35,60,220,120),fill='#f8f3c9');d.text((43,66),'TQ-2684',font=ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf',28),fill='#152533')
 d.rectangle((241,180,252,192),fill='#a72b36')
 a=root/'a.png';im.save(a);im.save(root/'other.jpg',quality=62)
 im.resize((169,130)).save(root/'resize.png');im.copy().transpose(Image.Transpose.FLIP_LEFT_RIGHT).save(root/'mirror.png')
 variant=im.copy();ImageDraw.Draw(variant).ellipse((241,180,252,192),fill='#a72b36');variant.save(root/'other-origin.png')
 info=PngImagePlugin.PngInfo();info.add_text('origin','synthetic distinct');im.save(root/'same-pixels.png',pnginfo=info)
 variant.crop((8,12,230,173)).save(root/'hidden-crop.png');shutil.copy2(a,root/'exact.png')
 return a
def wait_gui(w,m,timeout=35):
 end=time.monotonic()+timeout
 while time.monotonic()<end:
  w.update();time.sleep(.03)
  if not m.busy():w.update();time.sleep(.2);w.update();return
 raise AssertionError('GUI fixture timeout')
def main():
 with tempfile.TemporaryDirectory(prefix='vizi-ui-r3-') as t:
  p=pathlib.Path(t);root=p/'images';root.mkdir();base=render_fixture(root);db=p/'test.sqlite';app.BASE=p/'profile'
  idx=Index(db,[root],'images',True,0,0,True);idx.scan();idx.hash_exact();idx.visual(threshold=7);idx.auto_select('alphabetical')
  native=[(*r,True) for r in idx.visual_pairs(24)]
  assert native and idx.selected_count()>=1
  # Adversarial fixture ensures specific ambiguous pairs appear; this admission is test-only.
  for name in ('same-pixels.png','hidden-crop.png','other-origin.png'):
   a,b=sorted((str(base),str(root/name)));idx.db.execute('INSERT OR IGNORE INTO similar(a,b,d) VALUES(?,?,?)',(a,b,7))
  idx.db.commit();rows=[(*r,True) for r in idx.visual_pairs(24)];marks=idx.selected_count();idx.close()
  file_hashes={x.name:sha(x) for x in root.iterdir() if x.is_file()};before=snapshot(db);before_bytes=sha(db)
  result=rank_order.rank(rows,db,[root],(True,0,0,True))
  assert result['state']=='ranked' and sorted(r for r,_,_ in result['rows'])==sorted(rows)
  assert result['autoriza_exclusao'] is False and result['auto_select'] is False
  amb=[why for r,s,why in result['rows'] if 'same-pixels.png' in (pathlib.Path(r[0]).name,pathlib.Path(r[1]).name)]
  assert 'pixels iguais: origem incerta' in amb
  with patch.object(rank_order,'PIN_SHA','0'*64):
   f=rank_order.rank(rows,db,[root],(True,0,0,True));assert f['state']=='fallback' and [r for r,_,_ in f['rows']]==rows
  original_sha=rank_order.sha
  def missing_model(path):
   if path.name=='rank-state-research-only.json':raise FileNotFoundError('fixture missing model')
   return original_sha(path)
  with patch.object(rank_order,'sha',missing_model):
   f=rank_order.rank(rows,db,[root],(True,0,0,True));assert f['state']=='fallback' and [x[0] for x in f['rows']]==rows
  f=rank_order.rank(rows,db,[root],(True,0,0,True),lambda:True);assert f['state']=='fallback'
  f=rank_order.rank([(rows[0][0],rows[0][1],rows[0][2],False)],db,[root],(True,0,0,True));assert f['state']=='fallback'
  assert snapshot(db)==before and sha(db)==before_bytes
  checks=[]
  def ck(n,b):
   assert b,n;checks.append(n)
  a=rows[0]
  invalid=[('duplicate',[a,a]),('reverse duplicate',[a,(a[1],a[0],a[2],True)]),('canonical case duplicate',[a,(a[0].upper(),a[1].upper(),a[2],True)]),('same file',[(a[0],a[0],a[2],True)]),('nonbool similar',[(a[0],a[1],a[2],'yes')]),('bool distance',[(a[0],a[1],True,True)]),('distance out of range',[(a[0],a[1],8,True)]),('relative path',[('relative.png',a[1],a[2],True)]),('null row',[None]),('invalid row length',[(a[0],a[1])]),('no iterable',None),('list row',[list(a)])]
  for name,rr in invalid:
   with patch.object(rank_order.sqlite3,'connect',side_effect=AssertionError('invalid input must not open DB')) as spy:
    r=rank_order.rank(rr,db,[root],(True,0,0,True));ck(name,r['state']=='fallback' and not spy.called and [x[0] for x in r['rows']]==(rr if isinstance(rr,list) else []))
  mismatch=rank_order.rank([(a[0],a[1],(a[2]+1)%8,True)],db,[root],(True,0,0,True));ck('distance mismatch original fallback',mismatch['state']=='fallback')
  stale=p/'stale.sqlite';c=sqlite3.connect(stale);c.execute('CREATE TABLE meta(k TEXT PRIMARY KEY,v TEXT)');c.commit();c.close();stale_bytes=sha(stale);stale_dump=snapshot(stale)
  stale_r=rank_order.rank(rows,stale,[root],(True,0,0,True));ck('stale schema abstention and exact unchanged',stale_r['state']=='fallback' and sha(stale)==stale_bytes and snapshot(stale)==stale_dump)
  try:rank_order.readonly_marks(stale,[root],(True,0,0,True),rows);raise AssertionError('stale marks accepted')
  except ValueError:ck('stale marks no migration',sha(stale)==stale_bytes and snapshot(stale)==stale_dump)
  ck('wrong permutation rejected',not rank_order.validated_permutation(rows,result['rows'][:-1]))
  ck('bad score rejected',not rank_order.validated_permutation(rows,[(result['rows'][0][0],float('nan'),'ordem consultiva experimental')]+result['rows'][1:]))
  ck('arbitrary reason rejected',not rank_order.validated_permutation(rows,[(result['rows'][0][0],.9,'delete')]+result['rows'][1:]))
  ck('RO legitimate marks',len(rank_order.readonly_marks(db,[root],(True,0,0,True),rows))<=marks and sha(db)==before_bytes and snapshot(db)==before)
  w=app.App();w.withdraw();w.update_idletasks()
  try:
   m=w.mesas['images'];assert not m.consultive_order.get();assert m.slider.cget('from')==0 and m.slider.cget('to')==7
   assert w.icon_status=='native_loaded'
   m.root_path=[root];m.db_path=db;m.opts=(True,0,0,True);m.active_threshold=7;m.threshold.set(7);m.refresh(True);w.update()
   orig=list(m.rows);m.suggested={0:True};marked_row=orig[0]
   m.tree.selection_set('0');w.update();m.tree.selection_remove('0');w.update()
   m.consultive_order.set(True);m.toggle_consultive();m.rank_page();wait_gui(w,m)
   assert m.consultive_original==orig and sorted(m.rows)==sorted(orig)
   assert m.suggested=={m.rows.index(marked_row):True}
   m.consultive_order.set(False);m.toggle_consultive();w.update()
   assert m.rows==orig and m.suggested=={0:True}
   assert snapshot(db)==before
   # Reorder/restore must not call RW native Index, even with a selection event pending.
   with patch.object(m,'index',side_effect=AssertionError('RW Index during consultive render')) as rw:
    m.tree.selection_set('0')
    current=list(m.rows)
    assert m.apply_consultive_rows(result['rows'])
    w.update();w.update_idletasks()
    assert m.apply_consultive_rows([(x,None,'ordem original') for x in current],restore=True)
    w.update();w.update_idletasks()
    ck('RO reorder restore no native Index and exact DB',not rw.called and sha(db)==before_bytes and snapshot(db)==before)
   prior=list(m.rows);m.consultive_order.set(True);m.consultive_original=None
   m.show_consultive_rank(m.token,prior,{'state':'ranked','rows':result['rows'][:-1],'auto_select':False,'autoriza_exclusao':False})
   ck('UI false permutation no success snapshot',m.rows==prior and m.consultive_original is None and 'abstido' in m.status.cget('text').lower())
   m.show_consultive_rank(m.token,prior,{'state':'ranked','rows':result['rows'],'auto_select':True,'autoriza_exclusao':False})
   ck('UI no true auto select authority',m.rows==prior and m.consultive_original is None)
   m.consultive_order.set(False)
   # UI fallback remains untouched, no hidden selection.
   m.consultive_order.set(True);m.toggle_consultive()
   with patch.object(rank_order,'PIN_SHA','0'*64):
    m.rank_page();wait_gui(w,m)
    assert m.rows==orig and m.suggested=={0:True} and m.consultive_original is None
   assert snapshot(db)==before and all(sha(root/n)==v for n,v in file_hashes.items())
  finally:w.destroy()
  out=dict(native_pairs=len(native),fixture_pairs=len(rows),ranked_scorable=sum(v is not None for _,v,_ in result['rows']),abstained=sum(v is None for _,v,_ in result['rows']),ambiguous_pixel_case=True,pin_fallback=True,missing_model_fallback=True,cancel_preserved=True,exact_view_rejected=True,db_bytes_unchanged_sha_before_render=True,logical_db_unchanged_after_ui=True,original_marks=marks,all_image_bytes_unchanged=True,native_icon=True,slider_0_7=True,default_original=True,restore_original=True,suggested_mark_remapped=True,hidden_ui=True,auto_select=False,delete_authorized=False)
  out['r3b_checks']=checks;out['r3b_check_count']=len(checks);out['read_only_reorder_exact_db']=True
  (D/'PROOF.json').write_text(json.dumps(out,indent=2),encoding='utf8');print(json.dumps(out))
if __name__=='__main__':main()
