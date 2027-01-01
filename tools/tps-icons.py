"""Project the authored triangle faces onto the HUD vector plane."""
from pathlib import Path
import gzip,json
import cv2
import numpy as np
root=Path(__file__).resolve().parents[1]
out={}
for code in ('02','08','09','36','41'):
    stem=root.parent/'models-01'/'dist'/code/code
    md=json.loads(stem.with_suffix('.json').read_text('utf8'))
    raw=gzip.decompress(stem.with_suffix('.qmesh.gz').read_bytes())
    n=md['vertices']
    xy=np.frombuffer(raw,dtype='<f4',count=n*7).reshape(-1,7)[:,:2].copy()
    xy[:,1]*=-1
    if code=='41':xy[:,0]*=-1
    xy-=xy.min(axis=0)
    xy*=420/xy[:,0].max()
    xy=np.rint(xy+2).astype('i4')
    plane=np.zeros((int(xy[:,1].max())+3,425),'u1')
    indices=np.frombuffer(raw,dtype='<u4',offset=n*28)
    for face in xy[indices].reshape(-1,3,2):
        cv2.fillConvexPoly(plane,face,1)
    outlines,_=cv2.findContours(plane,cv2.RETR_LIST,cv2.CHAIN_APPROX_SIMPLE)
    paths=[]
    for loop in outlines:
        if cv2.contourArea(loop)<70:continue
        points=cv2.approxPolyDP(loop,1.75,True)[:,0,:]
        paths.append('M'+' '.join(str(i)+','+str(j) for i,j in points)+'Z')
    out[code]=[int(plane.shape[0]),''.join(paths)]
(root/'game/tps/bank/icons.js').write_text('// Side silhouettes projected from the in-game meshes.\nexport const icons='+json.dumps(out,separators=(',',':'))+'\n',encoding='utf8')

