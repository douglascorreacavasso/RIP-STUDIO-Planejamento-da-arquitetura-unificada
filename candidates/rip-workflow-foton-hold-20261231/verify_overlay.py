#!/usr/bin/env python3
"""Verify source-only overlay without modifying any baseline or installation."""
import base64, hashlib, json, pathlib, re, sys
HERE=pathlib.Path(__file__).resolve().parent

def sha(b): return hashlib.sha256(b).hexdigest()
def safe(root,relative):
    if not isinstance(relative,str) or not re.fullmatch(r'[A-Za-z0-9_.\-/]+',relative): raise ValueError('invalid path')
    if any(x in ('','.','..','.git','node_modules') for x in relative.split('/')):raise ValueError('invalid component')
    root=root.resolve(strict=True)
    f=root.joinpath(*relative.split('/'))
    if f.resolve(strict=False)!=f or f.is_symlink() or root not in f.parents:raise ValueError('redirected path')
    return f

def reconstruct(before,patch):
    if sha(before)!=patch['before']:raise ValueError('baseline mismatch')
    cursor=0;out=[]
    for s in patch['splices']:
        start,end=s['start'],s['end']
        if type(start) is not int or type(end) is not int or not cursor<=start<=end<=len(before):raise ValueError('invalid splice')
        if sha(before[start:end])!=s['removed_sha256']:raise ValueError('splice mismatch')
        out.extend([before[cursor:start],base64.b64decode(s['insert_base64'],validate=True)]);cursor=end
    out.append(before[cursor:]);data=b''.join(out)
    if len(data)!=patch['size'] or sha(data)!=patch['after']:raise ValueError('result mismatch')
    return data

def audit(base):
    manifest=json.loads((HERE/'MANIFEST.json').read_text());result=[]
    for e in manifest['files']:
        artifact=safe(HERE,e['artifact'])
        if e['before'] is None:
            payload=artifact.read_bytes();assert len(payload)==e['size'] and sha(payload)==e['after']
            status='payload_verified'
        else:
            patch=json.loads(artifact.read_text());assert all(patch[k]==e[k] for k in ('path','before','after','size'))
            f=safe(base,e['path'])
            if not f.exists():status='baseline_missing'
            elif sha(f.read_bytes())!=e['before']:status='baseline_divergent'
            else:reconstruct(f.read_bytes(),patch);status='patch_verified'
        result.append({'path':e['path'],'status':status})
    return result
if __name__=='__main__':
    if len(sys.argv)!=2:raise SystemExit('usage: verify_overlay.py <isolated source root>')
    print(json.dumps(audit(pathlib.Path(sys.argv[1])),ensure_ascii=False,indent=2))
