"""Terraces and space reserved for mechanical plant. Coordinates are centimetres."""
import json,math,pathlib,hashlib,random
from shapely import Polygon,box,Point,affinity,oriented_envelope,maximum_inscribed_circle
from shapely.ops import split
from shapely.geometry import LineString
from collections import Counter
root=pathlib.Path(__file__).resolve().parents[1]/'game'/'estuary'
data=json.loads((root/'drawing.json').read_text('utf8'))
def family(h):
 u,z,n=h['use'],h['zone'],h['name']
 if h['id'] in ['BL046','BL047']:return 'spinnaker'
 if h['roof']=='dome':return 'shell'
 if h['roof']=='shed' or u=='工业' or '机修' in n or '车间' in n:return 'shed'
 if u in ['设施','交通']:return 'utility'
 if u=='办公' or h['floors']>=16:return 'crystal'
 if u=='旅馆':return 'veranda'
 if u in ['住宅','商住']:return 'flats'
 if h['roof'] in ('gable','hip'):return 'villa'
 if u=='文教':return 'campus'
 if u=='公共':return 'gallery'
 return 'terrace' if h['floors']>=3 else 'parade'
def encode(p):
 def loop(ln):
    return [int(round(k*100))for pt in list(ln.coords)[:-1] for k in pt]
 return [loop(p.exterior)]+[loop(g)for g in p.interiors]
def largest(g):
 if g.is_empty:return None
 if g.geom_type=='Polygon':return g
 q=[p for p in g.geoms if p.geom_type=='Polygon']
 return max(q,key=lambda p:p.area) if q else None
def store(h):
 tag=h['id']
 seed=int.from_bytes(hashlib.blake2b(tag.encode('utf8'),digest_size=4).digest(),'little')
 rand=random.Random(seed)
 n,hgt=h['floors'],h['h'];k=family(h);style=rand.randint(0,11)
 p=Polygon(h['outline'],h['holes'])
 assert p.is_valid,tag
 U,V=h['normal']
 mat=[V,-U,U,V,0,0];inv=[V,U,-U,V,0,0]
 def local(p):return affinity.affine_transform(p,mat)
 def world(p):return affinity.affine_transform(p,inv)
 box0=local(p).bounds
 wide,deep=(box0[i+2]-box0[i] for i in [0,1])
 sm=min(wide,deep)
 crown= k in ('crystal','spinnaker','veranda') and n>6 or n>=12
 terrace=k in ('terrace','veranda','gallery','campus','flats')
 # Podium proportions in metres. A setback is a geometric operation, so
 # the physical street line survives even on concave and rounded plots.
 ledge=min(hgt*.081,.86)
 if k=='shed':ledge=min(hgt*.247,min(3.6,1.114+sm*.088))
 elif k=='villa':ledge=min(hgt*.252,sm*.201)
 elif k=='shell':ledge=min(hgt*.312,sm*.226)
 elif crown:ledge=min(hgt*(.105 if k=='spinnaker' else .073),8.69)
 elif hgt>10:ledge=1.07 if h['roof']=='green' else .891
 top=hgt-ledge
 base=top if n==1 else max(3.22,min(4.791,top/n*1.132))
 if n<=2 and k=='shed':base=top
 def rise(f):return top if f==n else base+(top-base)*(f-1)/max(1,n-1)
 # Architectural families use a common kit of reveals and planted ledges.
 stages=[]
 q=p
 count=0
 def cut(previous,amount,clip):
    nonlocal count
    body=largest(previous.buffer(-amount,quad_segs=3,join_style='mitre',mitre_limit=1.35))
    if body is None:return previous
    # Recess the first residential storey or the side of an office tower
    # on a different compass face for each parcel. Preserve outdoor courts.
    if clip>.05:
       old=body
       g=local(body);left,near,right,far=g.bounds
       a=rand.randint(0,3) if k!='veranda' else 3
       loop=[left-1,near-1,right+1,far+1]
       loop[a]=[left+clip,near+clip,right-clip,far-clip][a]
       r=largest(g.intersection(box(*loop)))
       if r is not None and r.area>g.area*.52:body=world(r)
    body=body.simplify(.043,preserve_topology=True)
    if body.area<p.area*.235 or not body.is_valid or body.difference(p).area>.04 or body.minimum_clearance<.029:return previous
    count+=1
    return body
 splits=[]
 if n>=2 and k in ['parade','villa','gallery','campus','flats','veranda','terrace','crystal','spinnaker']:
    a=.27 if n==2 else .63
    b=0
    if k=='flats':a=.88
    if k=='villa':a=.228
    if k=='parade' and style%3==1:b=.984
    if k in ['terrace','gallery','campus'] and style%4!=0:
       a=.571;b=min(sm*.148,2.82)
    if crown:a=.725;b=min(3.12,sm*.119)
    if k=='spinnaker':a=1.46;b=0
    splits.append((2 if n>=6 and style%3==0 else 1,a,b))
    if n>=6 or n>=3 and terrace and style%2==0:
       splits.append((n-1 if n<7 else n-2,.637 if crown else .346,min(3.37,sm*.116)))
    if n>=11 and style%3!=1:
       splits.insert(1,(max(3,int(n*.56)),.33,min(sm*.11,2.8)))
 if k=='spinnaker':splits=[(3,1.34,0),(n-3,.965,0)]
 if k=='utility' and n>=3:splits=[(n-1,.564,1.668)]
 if n==1 or k=='shed':splits=[]
 last=0
 for f,recess,clip in splits:
    r=cut(q,recess,clip)
    if r==q or f<=last:continue
    stages.append([f,round(rise(f),3),None if last==0 else encode(q)])
    last=f;q=r
 stages.append([n,round(top,3),None if last==0 else encode(q)])
 center=maximum_inscribed_circle(q,tolerance=.121)
 point=center.coords[0]
 space=center.length-.17
 # Real cross sections of the roof define pitched edges clipped to the
 # plan. Each glazing strip ends exactly at the parapet.
 facets=[]
 if k in ['shed','villa']:
    g=local(q);left,near,right,far=g.bounds
    w=right-left;L=far-near
    bays=1 if k=='villa' else max(1,min(5,round(w/10.3)))
    for j in range(bays):
        x0=left+w*j/bays;x1=left+w*(j+1)/bays
        ridge=x0+(x1-x0)*(.5 if k=='villa' else .731)
        for side,(a,b)in enumerate([(x0,ridge),(ridge,x1)]):
            portion=g.intersection(box(a,near-.75,b,far+.75))
            copies=[portion] if portion.geom_type=='Polygon' else list(portion.geoms)
            for cell in copies:
               if cell.geom_type!='Polygon' or cell.area<.02:continue
               facets.append([side,round(a,4),round(b,4),encode(world(cell))])
 return dict(seed=seed,k=k,style=style,stages=stages,crown=[round(t,3)for t in [*point,space]],facets=facets)
def generate():
 files={h['id']:store(h)for h in data['houses']}
 for h in data['houses']:
    bottom=0
    item=files[h['id']]
    for f,y,ring in item['stages']:
        assert y>bottom,h['id']
        bottom=y
        if ring:
           def points(g):return list(zip(g[::2],g[1::2]))
           q=Polygon(points(ring[0]),[points(t)for t in ring[1:]])
           assert q.is_valid,(h['id'],q.area)
 (root/'profiles.json').write_text(json.dumps(files,separators=(',',':')),encoding='utf8')
 print('Classes',Counter(h['k']for h in files.values()))
 print('Terraces',sum(len(h['stages'])-1 for h in files.values()),'roof sections',sum(len(h['facets'])for h in files.values()))
if __name__=='__main__':generate()
