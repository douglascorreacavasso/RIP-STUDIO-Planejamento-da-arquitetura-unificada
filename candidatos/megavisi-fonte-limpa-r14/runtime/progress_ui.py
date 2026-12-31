"""Truthful UI projection from a committed Index; no data mutations."""
from math import ceil

def checkpoint_snapshot(idx,phase,include,threshold):
    stats=idx.stats();db=idx.db
    # Scope remains the selected Index. Only counts are measured at the current checkpoint.
    out={'phase':phase,'stats':stats,'include':bool(include),'threshold':threshold,'pairs':[],'visual_current':False}
    if phase in ('hash','wait_content','fingerprint','compare','paused','complete'):
        total=db.execute("SELECT COUNT(*) FROM photos WHERE error IS NULL AND size IN (SELECT size FROM photos GROUP BY size HAVING COUNT(*)>1)").fetchone()[0]
        pending=db.execute("SELECT COUNT(*) FROM photos WHERE sha IS NULL AND error IS NULL AND size IN (SELECT size FROM photos GROUP BY size HAVING COUNT(*)>1)").fetchone()[0]
        out.update(hash_total=total,hash_pending=pending)
    if include and phase in ('fingerprint','compare','paused','complete'):
        out['fingerprint_pending']=db.execute("SELECT COUNT(*) FROM photos WHERE ph IS NULL AND error IS NULL").fetchone()[0]
        current=db.execute("SELECT v FROM meta WHERE k='threshold'").fetchone()
        out['visual_current']=current is not None and current[0]==str(threshold)
        if out['visual_current']:
            out['compare_pending']=db.execute("SELECT COUNT(*) FROM photos WHERE ph IS NOT NULL AND path NOT IN (SELECT path FROM paired)").fetchone()[0]
    # Restrict scrolling and partial images to 6 pairs. Exact groups are byte hash results
    # from committed batches, not a promise of eligibility for file moves.
    rows=[];similar=False
    if phase not in ('scan','reconcile') and stats['grupos_exatos']:rows=idx.exact_pairs(6)
    elif phase in ('compare','complete','paused') and out['visual_current'] and stats['pares_visuais']:rows=idx.visual_pairs(6);similar=True
    from engine import safe
    for a,b,e in rows:
        try:
            # Do not open an out-of-scope or stale file automatically for a thumbnail.
            for path in (a,b):
                idx._validate_path(path);st=safe(path)
                expected=db.execute("SELECT size,mtime,identity FROM photos WHERE path=? AND error IS NULL",(path,)).fetchone()
                if expected!=(st.st_size,st.st_mtime_ns,f'{st.st_dev}:{st.st_ino}'):raise ValueError('stale partial')
            out['pairs'].append((a,b,e,similar))
        except (OSError,ValueError):continue
    return out

def measure(done,total,unit,batch=None):
    total=max(0,int(total));done=max(0,min(int(done),total));pending=total-done
    percent=(100*done/total if total else 100)
    label=f"{done:,}/{total:,} {unit} · {percent:.1f}%"
    if batch:label+=f" · {ceil(pending/batch):,} lotes restantes (até {batch})"
    return {'percent':percent,'label':label}
def unknown(label):return {'percent':None,'label':label}
def inactive(label):return {'percent':0,'label':label}
def phase_view(view):
    stats=view['stats'];phase=view['phase'];include=view['include']
    # No global percentage while the tree is discovering new directories.
    dirs=measure(stats['pastas']-stats['pendentes'],stats['pastas'],'pastas conhecidas')
    dirs['label']+=f" · {stats['pendentes']:,} pastas restantes"
    if phase=='scan':return 'Indexando pastas',dirs,inactive('Comparação: ainda não iniciada')
    if phase=='reconcile':return 'Conferindo arquivos já indexados',unknown('Verificação de existência em curso; total não medido'),inactive('Comparação: aguardando')
    if phase=='hash':
        t=view['hash_total'];return 'Confirmando SHA-256',measure(t-view['hash_pending'],t,'candidatos por tamanho',64),inactive('Comparação de conteúdo: aguardando' if include else 'Conteúdo desmarcado')
    if phase=='wait_content':return 'Aguardando vaga de conteúdo',dirs,unknown('Hash exato salvo; fila de análise independente')
    if phase=='fingerprint':
        t=stats['conteudo_indexado']+view['fingerprint_pending'];return 'Indexando conteúdo',measure(stats['conteudo_indexado'],t,'conteúdos',64),inactive('Comparação dos índices: aguardando')
    if phase=='compare':
        pending=view.get('compare_pending')
        sec=measure(stats['comparados'],stats['comparados']+pending,'conteúdos comparados') if pending is not None else unknown('Preparando limiar de comparação')
        if pending is not None:sec['label']+=f" · {pending:,} verificações restantes"
        return 'Comparando conteúdo',dirs,sec
    if phase=='paused':return 'Pausado · checkpoint salvo',dirs,inactive('Retome para atualizar a etapa de comparação')
    if phase=='complete':
        sec=measure(stats['comparados'],stats['comparados']+view.get('compare_pending',0),'conteúdos comparados') if include and view['visual_current'] else inactive('Comparação não solicitada' if not include else 'Comparação não comprovada')
        return 'Rodada concluída (veja erros)',dirs,sec
    return phase,unknown('Aguardando'),inactive('Sem nova comparação')
def progress_text(view):
    s=view['stats'];label,main,secondary=phase_view(view)
    return f"{label} · {main['label']} | Arquivos carregados: {s['fotos']:,} | Hash no checkpoint: {s['grupos_exatos']:,} grupos | Conteúdo indexado: {s['conteudo_indexado']:,} | Comparados: {s['comparados']:,} | Pares candidatos: {s['pares_visuais']:,} | Erros: {s['erros_pastas']+s['erros_fotos']:,}"

def recover_selection(base,kind,recent):
    """Re-open previous *selection*, not an index write or auto-run. Only matching own last checkpoint."""
    from pathlib import Path
    import sqlite3,json,hashlib,os,re
    root=Path(base)/'checkpoints'
    if not root.is_dir() or not recent:return None
    known={str(x).casefold() for x in recent}
    paths=[]
    for p in root.glob(kind+'-*.sqlite'):
        try:
            st=p.lstat()
            if p.is_symlink() or getattr(st,'st_file_attributes',0)&0x400 or not re.fullmatch(kind+r'-[a-f0-9]{24}\.sqlite',p.name):continue
            if any(Path(str(p)+suffix).exists() for suffix in ('-wal','-shm','-journal')):continue
            paths.append((st.st_mtime_ns,p))
        except OSError:continue
    for _,p in sorted(paths,reverse=True)[:4]:
        db=None
        try:
            db=sqlite3.connect(p.as_uri()+'?mode=ro&immutable=1',uri=True,timeout=1)
            meta=dict(db.execute("SELECT k,v FROM meta WHERE k IN ('scope','kind')"))
            if meta.get('kind')!=kind:continue
            scope=json.loads(meta['scope']);roots=scope['roots']
            if not isinstance(roots,list) or not roots or len(roots)>12 or any(not isinstance(r,str) or not Path(r).is_absolute() or r.casefold() not in known for r in roots):continue
            opts=(bool(scope['recursive']),int(scope['min_px']),int(scope['max_px']),bool(scope.get('rotate',False)))
            if min(opts[1:])<0 or opts[2] and opts[1]>opts[2]:continue
            key=hashlib.sha256(json.dumps([kind,sorted(r.casefold() for r in roots),opts]).encode()).hexdigest()[:24]
            if p.name!=kind+'-'+key+'.sqlite':continue
            directories=db.execute("SELECT COUNT(*) FROM dirs").fetchone()[0]
            pending=db.execute("SELECT COUNT(*) FROM dirs WHERE state='pending'").fetchone()[0]
            count=db.execute("SELECT COUNT(*) FROM photos").fetchone()[0]
            return {'roots':roots,'opts':opts,'directories':directories,'pending':pending,'files':count}
        except (OSError,sqlite3.Error,ValueError,TypeError,KeyError):continue
        finally:
            if db is not None:db.close()
    return None
