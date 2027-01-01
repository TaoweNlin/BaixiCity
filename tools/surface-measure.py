"""Numerical checks for render pairs, no post-treatment of screenshots."""
from pathlib import Path
import json,sys,statistics
import numpy as np
from PIL import Image
root=Path(sys.argv[1])
def load(key):
    return np.array(Image.open(root/(key+'.png')).convert('RGB'),dtype=np.int16)
def luminance(key):
    return np.mean(load(key),axis=2,dtype=np.float32)
def metric(a,b):
    diff=b-a
    d=np.abs(diff)
    return {k:round(float(v),3) for k,v in dict(mean=d.mean(),signed=diff.mean(),p95=np.percentile(d,95),p99=np.percentile(d,99),max=d.max(),over3=(d>3).sum(),over12=(d>12).sum(),darker5=(diff< -5).sum()).items()}
p=json.loads((root/'paired.json').read_text(encoding='utf8'))
result={}
for name,v in p.items():
    if not name.endswith('-on'):continue
    key=name[:-3]
    before=luminance(key+'-off')
    after=luminance(name)
    diff=after-before
    i,j=np.unravel_index(np.argmin(diff),diff.shape)
    same=luminance(key+'-repeat') if key+'-repeat' in p else None
    if not np.array_equal(p[key+'-off']['eye'],v['eye']) or p[key+'-off']['time']!=v['time']: raise AssertionError('camera or actor time drifted')
    q={'change':metric(before,after),'peak':[int(j),int(i)],'repeat':metric(after,same) if same is not None else None}
    result[key]=q
    for variant in ['-on','-off']:
        gpu=p[key+variant]['frames'][2:]
        q[variant] = {k:round(statistics.median([f[k]for f in gpu if k in f]),4)for k in ['total','geometry','localShadow','lighting','output','actors'] if any(k in f for f in gpu)}
    print(key, 'MAE',q['change']['mean'],'repeat', q['repeat']['mean'] if same is not None else '-','P95', q['change']['p95'],'>3',int(q['change']['over3']),'>12',int(q['change']['over12']), 'darkest',list(map(int,[j,i])),q['-on'])
(root/'isolated.json').write_text(json.dumps(result,indent=2),encoding='utf8')
