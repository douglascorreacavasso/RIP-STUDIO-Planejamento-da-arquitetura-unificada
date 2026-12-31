"""Local reviewed-pair learning via the verified NEURONA ADAPTATIVA candidate.
No raw paths, document contents, or images are used as training labels. Never authorizes removal.
"""
import json,hashlib,math
from neurona_adaptativa import executar

def features(e,kind):
    def clip(x):return min(1.,max(0.,float(x)))
    if kind=='images':
        a=e['ota_appearance'];sharp=e['ocrota_sharpness'];ratio=abs(sharp[0]-sharp[1])/max(sharp) if all(v is not None for v in sharp) and max(sharp)>0 else 0.
        return [clip(e['dhash_distance']/64),clip(e['normalized_pixel_mae']),clip(a['color_mae']/255),clip(a['band_relative_error']),clip(a['orientation_l1']/2),clip(a['edge_relative_error']),clip(ratio)]
    if kind=='videos':
        ds=e['duration_seconds'];return [clip(x/64) for x in e['sample_distances']]+[clip(abs(ds[0]-ds[1])/max(ds[0],ds[1],.001))]
    a,b=e['words'];return [float(not e['normalized_text_identical']),clip(e['simhash_distance']/64),clip(abs(a-b)/max(a,b,1))]

class Feedback:
    def __init__(self,db,kind):
        self.db=db;self.kind=kind;self.scope='megavisi-'+kind;self.dim={'images':7,'videos':6,'documents':3}[kind]
        db.execute('CREATE TABLE IF NOT EXISTS feedback(id TEXT PRIMARY KEY, y INTEGER, x TEXT)');db.execute('CREATE TABLE IF NOT EXISTS model(k TEXT PRIMARY KEY, data TEXT)');db.commit()
    def _run(self,op,**kwargs):
        r=executar({'op':op,'scope':self.scope,**kwargs});
        if 'erro' in r:raise ValueError(r['erro'])
        return r
    def state(self):
        row=self.db.execute("SELECT data FROM model WHERE k='accepted'").fetchone();return json.loads(row[0]) if row else None
    def predict(self,x):
        s=self.state();return None if not s else self._run('predict',state=s,x=x)['probabilities'][1]
    def add(self,pair_key,x,y):
        if type(y) is not int or y not in (0,1) or len(x)!=self.dim or not all(math.isfinite(v) and 0<=v<=1 for v in x):raise ValueError('invalid reviewed sample')
        identifier=hashlib.sha256(pair_key.encode()).hexdigest();self.db.execute('INSERT OR REPLACE INTO feedback VALUES(?,?,?)',(identifier,y,json.dumps(x)));self.db.commit();return self.train()
    def train(self):
        # Unique vectors prevent exact replay leakage, labels that conflict are held out of training.
        rows=self.db.execute('SELECT y,x FROM feedback ORDER BY id LIMIT 256').fetchall();unique={};conflicts=set()
        for y,x in rows:
            key=json.dumps(json.loads(x),separators=(',',':'))
            if key in unique and unique[key]!=y:conflicts.add(key)
            unique[key]=y
        train=[];hold=[]
        for k,y in unique.items():
            if k in conflicts:continue
            e={'x':json.loads(k),'y':y};(hold if int(hashlib.sha256(k.encode()).hexdigest(),16)%5==0 else train).append(e)
        counts=lambda rows:{i:sum(e['y']==i for e in rows) for i in (0,1)}
        info={'train':len(train),'validation':len(hold),'conflicted':len(conflicts),'accepted':False}
        if min(counts(train).values())<8 or min(counts(hold).values())<3:return info
        old=self._run('init',dim=self.dim,classes=2,hidden=8,capacity=128,seed=17)['state'];candidate=self._run('fit',state=old,examples=train,epochs=8,replay_count=1,lr=.12)['state']
        # Evaluate against the existing accepted model also on the same independent validation set.
        current=self.state() or old
        try:r=self._run('compare',state=current,candidate=candidate,examples=hold)
        except ValueError:return dict(info,reason='validation overlaps replay; no publication')
        info.update(accepted=r['accepted'],baseline=r['baseline'],candidate=r['candidate'])
        if r['accepted']:
            self.db.execute("INSERT OR REPLACE INTO model VALUES('accepted',?)",(json.dumps(r['state'],allow_nan=False),));self.db.commit()
        return info
