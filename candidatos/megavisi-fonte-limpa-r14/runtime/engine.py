"""Independent, local-only photo duplicate index. No old binary or source used."""
from pathlib import Path
import hashlib, os, sqlite3, stat, time
from PIL import Image, ImageOps

EXT={'.jpg','.jpeg','.png','.bmp','.webp','.gif','.tif','.tiff','.heic'}
IMG_LIMIT=50_000_000

def safe(path):
    st=os.stat(path,follow_symlinks=False)
    if getattr(st,'st_file_attributes',0)&1024 or stat.S_ISLNK(st.st_mode):
        raise ValueError('link/reparse point')
    return st

def digest(path):
    before=safe(path); h=hashlib.sha256()
    with open(path,'rb') as f:
        for b in iter(lambda:f.read(1024*1024),b''): h.update(b)
    after=safe(path)
    if (before.st_size,before.st_mtime_ns,before.st_ino)!=(after.st_size,after.st_mtime_ns,after.st_ino): raise ValueError('changed during read')
    return h.hexdigest()

def fingerprint(path,rotate=False):
    before=safe(path)
    with Image.open(path) as im:
        if im.width*im.height>IMG_LIMIT: raise ValueError('image exceeds safe pixel limit')
        gray=ImageOps.exif_transpose(im).convert('L')
        def hash_one(img):
            q=img.resize((9,8),Image.Resampling.LANCZOS);a=list(q.get_flattened_data() if hasattr(q,'get_flattened_data') else q.getdata());x=0
            for y in range(8):
                for col in range(8):x=(x<<1)|int(a[y*9+col]>a[y*9+col+1])
            return x
        if rotate:
            gray.thumbnail((256,256));values=[]
            for q in (gray,ImageOps.mirror(gray)):
                for i in range(4):
                    values.append(hash_one(q));q=q.transpose(Image.Transpose.ROTATE_90)
            x=min(values) # bounded invariant candidate key; not comprehensive perceptual equivalence
        else:x=hash_one(gray)
    after=safe(path)
    if (before.st_size,before.st_mtime_ns,before.st_ino)!=(after.st_size,after.st_mtime_ns,after.st_ino): raise ValueError('changed during read')
    return f'{x:016x}'

class Index:
    def __init__(self, db, root, kind="images", recursive=True, min_px=0, max_px=0, rotate=False):
        raw=list(root) if isinstance(root,(list,tuple)) else [root]; ordered=sorted(set(Path(x).absolute() for x in raw),key=lambda x:(len(x.parts),str(x).casefold())); self.roots=[]
        for path in ordered:
            if '..' in path.parts or not path.is_dir():raise ValueError('Pasta inválida')
            for ancestor in (path,*path.parents):safe(ancestor)
            if not recursive or not any(path.is_relative_to(y) for y in self.roots):self.roots.append(path)
        if not self.roots:raise ValueError('Nenhuma pasta selecionada')
        self.root=self.roots[0];self.kind=kind;self.recursive=bool(recursive);self.min_px=int(min_px);self.max_px=int(max_px);self.rotate=bool(rotate and kind=="images")
        if self.min_px<0 or self.max_px<0 or (self.max_px and self.min_px>self.max_px):raise ValueError('Limites de resolução inválidos')
        if kind not in ("images","videos","documents"):raise ValueError("unsupported media kind")
        if kind=="images":self.extensions=EXT
        else:
            from media_engines import EXTENSIONS
            self.extensions=EXTENSIONS[kind]
        self.db=sqlite3.connect(db,timeout=15); self.db.execute('PRAGMA journal_mode=WAL')
        self.db.executescript('''CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v TEXT); CREATE TABLE IF NOT EXISTS dirs(path TEXT PRIMARY KEY,state TEXT DEFAULT 'pending',error TEXT); CREATE TABLE IF NOT EXISTS photos(path TEXT PRIMARY KEY,size INTEGER,mtime INTEGER,identity TEXT,sha TEXT,ph TEXT,error TEXT); CREATE INDEX IF NOT EXISTS sizes ON photos(size); CREATE INDEX IF NOT EXISTS hashes ON photos(sha); CREATE TABLE IF NOT EXISTS bands(b INTEGER,v TEXT,path TEXT,PRIMARY KEY(b,v,path)); CREATE TABLE IF NOT EXISTS similar(a TEXT,b TEXT,d INTEGER,PRIMARY KEY(a,b)); CREATE TABLE IF NOT EXISTS paired(path TEXT PRIMARY KEY,threshold INTEGER);''')
        import json
        scope=json.dumps({'roots':[str(x) for x in self.roots],'recursive':self.recursive,'min_px':self.min_px,'max_px':self.max_px,'rotate':self.rotate},sort_keys=True); saved_scope=self.db.execute("SELECT v FROM meta WHERE k='scope'").fetchone()
        if saved_scope and saved_scope[0]!=scope:
            prior=json.loads(saved_scope[0]);prior.setdefault('rotate',False)
            if prior!=json.loads(scope):self.db.close();raise ValueError('Checkpoint de outra seleção ou carregador')
            self.db.execute("UPDATE meta SET v=? WHERE k='scope'",(scope,))
        self.db.execute('INSERT OR IGNORE INTO meta VALUES(?,?)',('scope',scope)); old=self.db.execute("SELECT v FROM meta WHERE k='root'").fetchone(); old_kind=self.db.execute("SELECT v FROM meta WHERE k='kind'").fetchone()
        if old_kind and old_kind[0]!=kind:self.db.close();raise ValueError('checkpoint kind mismatch')
        self.db.execute('INSERT OR IGNORE INTO meta VALUES(?,?)',('kind',kind))
        if old and old[0]!=str(self.root):
            self.db.close(); raise ValueError('checkpoint belongs to another root')
        self.db.execute("CREATE TABLE IF NOT EXISTS quarantine(id INTEGER PRIMARY KEY, original TEXT NOT NULL, destination TEXT NOT NULL UNIQUE, keeper TEXT NOT NULL, sha TEXT NOT NULL, state TEXT NOT NULL)"); self.db.execute('CREATE INDEX IF NOT EXISTS photo_ph ON photos(ph,path)'); self.db.execute('CREATE TABLE IF NOT EXISTS saturated(path TEXT PRIMARY KEY,n INTEGER)'); self.db.execute('CREATE TABLE IF NOT EXISTS selection(copy TEXT PRIMARY KEY,keeper TEXT NOT NULL,sha TEXT NOT NULL,state TEXT NOT NULL,reason TEXT)');self.db.execute('CREATE TABLE IF NOT EXISTS loader_filtered(path TEXT PRIMARY KEY,reason TEXT)'); self.db.execute('INSERT OR IGNORE INTO meta VALUES(?,?)',('root',str(self.root))); self.db.executemany('INSERT OR IGNORE INTO dirs(path) VALUES(?)',[(str(x),) for x in self.roots]);self.db.commit()
    def close(self):self.db.close()
    def refresh_index(self):
        self.db.execute("UPDATE dirs SET state='pending',error=NULL"); self.db.execute('UPDATE photos SET error=NULL'); self.db.execute('DELETE FROM paired'); self.db.execute('DELETE FROM similar'); self.db.execute('DELETE FROM saturated'); self.db.commit()
    def reconcile_missing(self,cancel=lambda:False):
        last=''
        while not cancel():
            rows=self.db.execute('SELECT path FROM photos WHERE path>? ORDER BY path LIMIT 128',(last,)).fetchall()
            if not rows:break
            for (p,) in rows:
                if cancel():self.db.commit();return
                last=p
                try:safe(p)
                except FileNotFoundError:self._drop(p)
                except (OSError,ValueError):continue
            self.db.commit()
    def _drop(self,p):
        self.db.execute('DELETE FROM photos WHERE path=?',(p,));self.db.execute('DELETE FROM bands WHERE path=?',(p,));self.db.execute('DELETE FROM similar WHERE a=? OR b=?',(p,p));self.db.execute('DELETE FROM paired WHERE path=?',(p,));self.db.execute('DELETE FROM saturated WHERE path=?',(p,))
    def root_for(self,path):
        p=Path(path).absolute()
        if '..' in p.parts:return None
        return next((r for r in sorted(self.roots,key=lambda x:-len(x.parts)) if p.is_relative_to(r) and p!=r),None)
    def _validate_path(self,path):
        p=Path(path).absolute();root=self.root_for(p)
        if root is None:raise ValueError('outside root')
        if not self.recursive and p.parent!=root:raise ValueError('outside root')
        for x in (p,*p.parents):safe(x)
        return p
    def scan(self, cancel=lambda:False, notify=lambda *a:None):
        while not cancel():
            row=self.db.execute("SELECT path FROM dirs WHERE state='pending' ORDER BY path LIMIT 1").fetchone()
            if not row:break
            p=row[0]
            try:
                safe(p)
                with os.scandir(p) as items:
                    for i,e in enumerate(items):
                        if cancel(): self.db.commit();return
                        try:
                            s=safe(e.path)
                            if stat.S_ISDIR(s.st_mode):
                                if self.recursive and e.name not in ('.MegaVisi_Quarentena','$RECYCLE.BIN','System Volume Information'): self.db.execute('INSERT OR IGNORE INTO dirs(path) VALUES(?)',(e.path,))
                            elif stat.S_ISREG(s.st_mode) and Path(e.name).suffix.lower() in self.extensions:
                                if self.kind=='images' and (self.min_px or self.max_px):
                                    try:
                                        with Image.open(e.path) as picture:w,h=picture.size
                                        if (self.min_px and min(w,h)<self.min_px) or (self.max_px and max(w,h)>self.max_px):self._drop(e.path);self.db.execute('INSERT OR REPLACE INTO loader_filtered VALUES(?,?)',(e.path,'resolução'));continue
                                    except (OSError,ValueError):self._drop(e.path);self.db.execute('INSERT OR REPLACE INTO loader_filtered VALUES(?,?)',(e.path,'formato'));continue
                                self.db.execute('DELETE FROM loader_filtered WHERE path=?',(e.path,))
                                id=f'{s.st_dev}:{s.st_ino}'
                                old=self.db.execute('SELECT size,mtime,identity FROM photos WHERE path=?',(e.path,)).fetchone()
                                if old!=(s.st_size,s.st_mtime_ns,id):
                                    self.db.execute('DELETE FROM bands WHERE path=?',(e.path,));self.db.execute('DELETE FROM similar WHERE a=? OR b=?',(e.path,e.path));self.db.execute('DELETE FROM paired WHERE path=?',(e.path,));self.db.execute('DELETE FROM saturated WHERE path=?',(e.path,));self.db.execute('INSERT OR REPLACE INTO photos(path,size,mtime,identity) VALUES(?,?,?,?)',(e.path,s.st_size,s.st_mtime_ns,id))
                        except (OSError,ValueError): pass
                        if i%128==0:self.db.commit()
                self.db.execute("UPDATE dirs SET state='done',error=NULL WHERE path=?",(p,))
            except (OSError,ValueError) as exc:self.db.execute("UPDATE dirs SET state='error',error=? WHERE path=?",(str(exc),p))
            self.db.commit();notify('pastas',p)
    def hash_exact(self,cancel=lambda:False,notify=lambda *a:None):
        while not cancel():
            rows=self.db.execute('SELECT path,size,mtime,identity FROM photos WHERE sha IS NULL AND error IS NULL AND size IN (SELECT size FROM photos GROUP BY size HAVING COUNT(*)>1) LIMIT 64').fetchall()
            if not rows:break
            for p,size,mtime,id in rows:
                if cancel():self.db.commit();return
                try:
                    s=safe(p)
                    if (s.st_size,s.st_mtime_ns,f'{s.st_dev}:{s.st_ino}')!=(size,mtime,id):raise ValueError('file changed; rescan required')
                    self.db.execute('UPDATE photos SET sha=? WHERE path=?',(digest(p),p))
                except (ValueError,OSError) as exc:self.db.execute('UPDATE photos SET error=? WHERE path=?',(str(exc),p))
            self.db.commit();notify('hashes',len(rows))
    def visual(self,cancel=lambda:False,notify=lambda *a:None,threshold=5):
        if not 0<=threshold<=7:raise ValueError('threshold 0..7')
        while not cancel():
            rows=self.db.execute('SELECT path,size,mtime,identity FROM photos WHERE ph IS NULL AND error IS NULL LIMIT 64').fetchall()
            if not rows:break
            for p,size,mtime,id in rows:
                if cancel():self.db.commit();return
                try:
                    s=safe(p)
                    if (s.st_size,s.st_mtime_ns,f'{s.st_dev}:{s.st_ino}')!=(size,mtime,id):raise ValueError('file changed; rescan required')
                    
                    if self.kind=='images':h=fingerprint(p,self.rotate)
                    else:
                        from media_engines import media_fingerprint
                        h,_=media_fingerprint(p,self.kind)
                    now=safe(p)
                    if (now.st_size,now.st_mtime_ns,f'{now.st_dev}:{now.st_ino}')!=(size,mtime,id):raise ValueError('changed during content indexing')
                    self.db.execute('UPDATE photos SET ph=? WHERE path=?',(h,p)); keeper=self.db.execute('SELECT MIN(path) FROM photos WHERE ph=?',(h,)).fetchone()[0]; self.db.execute('DELETE FROM paired WHERE path=?',(keeper,));self.db.executemany('INSERT OR IGNORE INTO bands VALUES(?,?,?)',[(i,h[2*i:2*i+2],p) for i in range(8)])
                except Exception as exc:self.db.execute('UPDATE photos SET error=? WHERE path=?',(str(exc),p))
            self.db.commit();notify('visuais',len(rows))
        # Streaming candidate comparison; no full in-memory photo list. Each pair is unique.
        last=self.db.execute("SELECT v FROM meta WHERE k='threshold'").fetchone()
        if last and last[0]!=str(threshold):self.db.execute('DELETE FROM paired');self.db.execute('DELETE FROM similar');self.db.execute('DELETE FROM saturated')
        self.db.execute("INSERT OR REPLACE INTO meta VALUES('threshold',?)",(str(threshold),));self.db.commit();notify('comparacao_inicio',0)
        while not cancel():
            row=self.db.execute('SELECT path,ph FROM photos WHERE ph IS NOT NULL AND path NOT IN (SELECT path FROM paired) ORDER BY path LIMIT 1').fetchone()
            if not row:break
            p,h=row
            keeper=self.db.execute('SELECT MIN(path) FROM photos WHERE ph=?',(h,)).fetchone()[0]
            if p!=keeper:
                a,b=sorted((p,keeper));self.db.execute('INSERT OR IGNORE INTO similar VALUES(?,?,0)',(a,b));self.db.execute('INSERT OR REPLACE INTO paired VALUES(?,?)',(p,threshold));self.db.commit();notify('comparações',p);continue
            # Compare one representative per fingerprint. A saturated candidate bucket is explicitly incomplete.
            cursor=self.db.execute('SELECT MIN(q.path),q.ph FROM bands p JOIN bands b ON p.b=b.b AND p.v=b.v JOIN photos q ON q.path=b.path WHERE p.path=? AND q.ph<>? GROUP BY q.ph ORDER BY q.ph LIMIT 501',(p,h))
            n=0
            for other,oh in cursor:
                n+=1
                if n>500:self.db.execute('INSERT OR REPLACE INTO saturated VALUES(?,?)',(p,n));break
                if cancel():self.db.commit();return
                d=(int(h,16)^int(oh,16)).bit_count()
                if d<=threshold:
                    a,b=sorted((p,other));self.db.execute('INSERT OR IGNORE INTO similar VALUES(?,?,?)',(a,b,d))
            self.db.execute('INSERT OR REPLACE INTO paired VALUES(?,?)',(p,threshold));self.db.commit();notify('comparações',p)
    def stats(self):
        return {k:self.db.execute(q).fetchone()[0] for k,q in {'pastas':'SELECT COUNT(*) FROM dirs','pendentes':"SELECT COUNT(*) FROM dirs WHERE state='pending'",'erros_pastas':"SELECT COUNT(*) FROM dirs WHERE state='error'",'fotos':'SELECT COUNT(*) FROM photos','erros_fotos':'SELECT COUNT(*) FROM photos WHERE error IS NOT NULL','grupos_exatos':'SELECT COUNT(*) FROM (SELECT sha FROM photos WHERE sha IS NOT NULL GROUP BY sha HAVING COUNT(DISTINCT identity)>1)','pares_visuais':'SELECT COUNT(*) FROM similar','grupos_visuais_incompletos':'SELECT COUNT(*) FROM saturated','conteudo_indexado':'SELECT COUNT(*) FROM photos WHERE ph IS NOT NULL','comparados':'SELECT COUNT(*) FROM paired','filtrados_carregador':'SELECT COUNT(*) FROM loader_filtered'}.items()}
    def auto_select(self,policy='older',priority=None,cancel=lambda:False,notify=lambda *a:None):
        """Revalidate exact-copy candidates before marking. Batch cancel preserves prior marks."""
        choices={'older':'mtime,path','shorter':'length(path),path','alphabetical':'path','folder_priority':'path'}
        if policy not in choices:raise ValueError('Critério de seleção inválido')
        params=[];order=choices[policy]
        if policy=='folder_priority':
            values=[str(Path(x).absolute()).rstrip('\\/')+os.sep for x in (priority or self.roots)]
            clauses=[]
            for i,prefix in enumerate(values):clauses.append(f'WHEN substr(path,1,?)=? THEN {i}');params.extend((len(prefix),prefix))
            order='CASE '+' '.join(clauses)+' ELSE 999 END,mtime,path'
        count=skipped=examined=0;group=None;keeper=None
        def verify(p,size,mtime,identity,sha):
            self._validate_path(p)
            st=safe(p)
            if not stat.S_ISREG(st.st_mode) or (st.st_size,st.st_mtime_ns,f'{st.st_dev}:{st.st_ino}')!=(size,mtime,identity):
                raise ValueError('file changed; rescan required')
            if digest(p)!=sha:raise ValueError('file changed; rescan required')
            now=safe(p)
            if (now.st_size,now.st_mtime_ns,f'{now.st_dev}:{now.st_ino}',now.st_nlink)!=(size,mtime,identity,st.st_nlink):
                raise ValueError('file changed; rescan required')
            return now
        # No irreversible action; one atomic database transaction, with streaming candidate rows.
        with self.db:
            self.db.execute("DELETE FROM selection WHERE state IN ('selected','held')")
            sql="""SELECT path,size,mtime,identity,sha FROM photos WHERE error IS NULL AND sha IN
                (SELECT sha FROM photos WHERE error IS NULL AND sha IS NOT NULL GROUP BY sha HAVING COUNT(DISTINCT identity)>1)
                AND path NOT IN (SELECT path FROM loader_filtered) ORDER BY sha,"""+order
            for p,size,mtime,identity,sha in self.db.execute(sql,params):
                if cancel():raise InterruptedError('selection cancelled')
                examined+=1
                if sha!=group:group=sha;keeper=None
                try:st=verify(p,size,mtime,identity,sha)
                except (OSError,ValueError):skipped+=1;continue
                if keeper is None:keeper=(p,identity);continue
                if identity==keeper[1] or st.st_nlink!=1:skipped+=1;continue
                self.db.execute("INSERT OR REPLACE INTO selection(copy,keeper,sha,state,reason) VALUES(?,?,?,'selected',?)",(p,keeper[0],sha,policy))
                count+=1
                if examined%64==0:notify(examined,count,skipped)
            if cancel():raise InterruptedError('selection cancelled')
        self.last_selection_stats=dict(examined=examined,marked=count,skipped=skipped)
        return self.selected_count()
    def selected_count(self):return self.db.execute("SELECT COUNT(*) FROM selection WHERE state='selected'").fetchone()[0]
    def selected_pairs(self,limit=100,offset=0):
        if not 1<=limit<=500 or offset<0:raise ValueError('Página inválida')
        return self.db.execute("SELECT keeper,copy,sha FROM selection WHERE state='selected' ORDER BY sha,keeper,copy LIMIT ? OFFSET ?",(limit,offset)).fetchall()
    def clear_selection(self):self.db.execute("DELETE FROM selection WHERE state IN ('selected','held')");self.db.commit()
    def unselect(self,paths):
        self.db.executemany("DELETE FROM selection WHERE copy=? AND state='selected'",[(p,) for p in paths]);self.db.commit()
    def quarantine_selected(self,limit=100):
        if not 1<=limit<=100:raise ValueError('Lote inválido')
        rows=self.selected_pairs(limit);moved=held=0
        for keep,copy,sha in rows:
            try:
                if digest(keep)!=sha or digest(copy)!=sha:raise ValueError('Arquivo mudou desde a seleção')
                self.quarantine_exact(keep,copy);self.db.execute("UPDATE selection SET state='moved' WHERE copy=?",(copy,));moved+=1
            except (OSError,ValueError) as exc:self.db.execute("UPDATE selection SET state='held',reason=? WHERE copy=?",(str(exc),copy));held+=1
            self.db.commit()
        return {'movidas':moved,'retidas':held,'pendentes':self.selected_count()}
    def exact_pairs(self,limit=100,offset=0):
        if not 1<=limit<=500 or offset<0:raise ValueError('invalid page')
        return self.db.execute('SELECT a.path,b.path,a.sha FROM (SELECT sha,MIN(path) AS keeper FROM photos WHERE sha IS NOT NULL GROUP BY sha HAVING COUNT(DISTINCT identity)>1) g JOIN photos a ON a.path=g.keeper JOIN photos b ON b.sha=g.sha AND b.path<>a.path AND a.identity<>b.identity ORDER BY a.sha,a.path,b.path LIMIT ? OFFSET ?',(limit,offset)).fetchall()
    def visual_pairs(self,limit=100,offset=0):
        if not 1<=limit<=500 or offset<0:raise ValueError('invalid page')
        return self.db.execute('SELECT a,b,d FROM similar ORDER BY d,a,b LIMIT ? OFFSET ?',(limit,offset)).fetchall()
    def quarantine_exact(self,keep,remove):
        # Only exact copies, same volume, unchanged, never the last copy. No permanent deletion.
        keep=Path(keep).absolute(); remove=Path(remove).absolute()
        if keep==remove or self.root_for(keep) is None or self.root_for(remove) is None:raise ValueError('outside selection')
        self._validate_path(keep); self._validate_path(remove); a,b=safe(keep),safe(remove)
        if (a.st_dev,a.st_ino)==(b.st_dev,b.st_ino) or b.st_nlink!=1:raise ValueError('unsafe file identity')
        sha=digest(keep)
        if sha!=digest(remove):raise ValueError('not exact duplicates')
        for p,s in ((keep,a),(remove,b)):
            n=safe(p)
            if (s.st_dev,s.st_ino,s.st_size,s.st_mtime_ns)!=(n.st_dev,n.st_ino,n.st_size,n.st_mtime_ns):raise ValueError('changed before move')
        q=self.root_for(remove)/'.MegaVisi_Quarentena';q.mkdir(exist_ok=True);safe(q)
        if safe(q).st_dev!=b.st_dev:raise ValueError('quarantine not same volume')
        dest=q/(sha[:12]+'-'+str(time.time_ns())+'-'+remove.name)
        # Hard-link atomically then validate before unlink; neither destination overwrites nor data loss on interruption.
        row=self.db.execute("INSERT INTO quarantine(original,destination,keeper,sha,state) VALUES(?,?,?,?,'prepared')",(str(remove),str(dest),str(keep),sha)); qid=row.lastrowid;self.db.commit()
        os.link(remove,dest); linked=safe(dest)
        if (linked.st_dev,linked.st_ino)!=(b.st_dev,b.st_ino) or digest(dest)!=sha or digest(keep)!=sha:
            dest.unlink();raise ValueError('verification failed')
        if safe(remove).st_ino!=linked.st_ino: raise ValueError('source changed; both copies preserved')
        self.db.execute("UPDATE quarantine SET state='linked' WHERE id=?",(qid,));self.db.commit()
        remove.unlink();self._drop(str(remove));self.db.execute("UPDATE quarantine SET state='moved' WHERE id=?",(qid,));self.db.commit();return str(dest)
    def quarantine_items(self,limit=100,offset=0):
        return self.db.execute('SELECT id,original,destination,state FROM quarantine ORDER BY id DESC LIMIT ? OFFSET ?',(limit,offset)).fetchall()
    def restore(self,qid):
        row=self.db.execute('SELECT original,destination,sha,state FROM quarantine WHERE id=?',(qid,)).fetchone()
        if not row:raise ValueError('receipt not found')
        original,destination,sha,state=row; original=Path(original);destination=Path(destination)
        if state not in ('moved','linked','prepared'):raise ValueError('not restorable')
        self._validate_path(destination)
        root=self.root_for(original)
        if original.exists() or root is None:raise ValueError('original occupied; no overwrite')
        for x in (original.parent,*original.parent.parents):
            safe(x)
            if x==root:break
        if digest(destination)!=sha:raise ValueError('quarantine hash mismatch')
        os.link(destination,original)
        if digest(original)!=sha:raise ValueError('restore verify failure; copies preserved')
        destination.unlink(); self.db.execute("UPDATE quarantine SET state='restored' WHERE id=?",(qid,));self.refresh_index();return str(original)



