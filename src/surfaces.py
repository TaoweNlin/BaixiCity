"""Exact clipped street and ground outlines for the standalone runtime. No baked artwork."""
from roof import *
from access import packxy
import pickle,numpy as np
d=pickle.loads((root/'check/plandata.bin').read_bytes())
raw={}
def build():
 groups={}
 def clean(g):
  g=sh.make_valid(g)if not g.is_valid else g
  if not g.is_valid:raise ValueError(g.bounds)
  return sh.set_precision(g,.01)
 def mark(name,p):
  if p.is_empty:return
  groups[name]=clean(p)
 # Close acute hairline wedges where two cut lanes meet. At the
 # 17 bus turning point the gap extends right across the tyre path.
 plug=box(318.973,29.874,319.135,33.568)
 # Miter road ends into their receiving streets. In particular a rotated
 # seafront egress must not leave a triangle of sidewalk over the lane.
 survey=box(-800,-696,1150,84)
 mouths=[]
 for r in json.loads((root/'game/estuary/approaches.json').read_text('utf8'))['lines']:
   x,z=r['p'][0]
   if x not in (-800,1150) and z!=-696:continue
   half=r['w']*.5
   if z==-696:
     mouths.append(box(x-half,z,x+half,z+1.626))
   else:
     k=1 if x<0 else -1
     mouths.append(box(min(x,x+2.36*k),z-half,max(x,x+2.36*k),z+half))
 lips=unary_union(mouths)
 asphalt=clean(d.asphalt.union(plug).union(lips))
 ways=clean(d.road.union(asphalt))
 mark('kerb',ways.difference(asphalt))
 mark('road',asphalt.difference(riverAll))
 # Separate ground paths from the raised walkways. A lower service lane
 # remains visible under every elevated walkway.
 raised={'船台观景廊','云帆天廊','白光廊桥','连接翼桥','映潮桥','回声桥','飞轮桥','青少年轮滑坡道'}
 solid=clean(dry.difference(ways))
 def eat(name,geom):
  nonlocal solid
  q=clean(geom)
  mark(name,solid.intersection(q))
  solid=solid.difference(q)
 def patches(what):return unary_union([w.g for w in d.spaces if w.k in what])
 def paths(what):return unary_union([w.surf for w in d.ways if w.k in what and w.name not in raised])
 eat('fleet',paths(['service']))
 eat('trail',paths(['trail','cycle']))
 eat('walk',paths(['alley','walk','steps','ramp','deck']).union(d.outwalk))
 eat('garden',patches(['garden','grove','park','field','orchard']))
 eat('service',patches(['parking','yard']))
 eat('deck',patches(['dock']))
 eat('terrace',patches(['terrace','square','play']))
 eat('quay',box(-800,38,1150,84))
 eat('metal',box(620,-255,1150,84).union(box(749,-711,1150,-407)))
 eat('rural',box(-800,-700,-290,-202))
 mark('stone',solid)
 # The four bridge meshes span the water, below ground data is land only.
 tables=defaultdict(list)
 def store(name,g,path):
  if g.area<.055 or g.is_empty:return
  g=g.simplify(.027)
  if g.is_empty or not g.is_valid:return
  for p in ps(g):
   if p.area<.052:continue
   flat=lambda ring:[round(c*100) for q in ring.coords[:-1]for c in q]
   tables[path].append([name,flat(p.exterior),*[flat(v)for v in p.interiors]])
 def tile(g):
  if g.is_empty:return
  a,b,c,f=g.bounds
  for i in range(math.floor(a/110),math.ceil(c/110)):
   for j in range(math.floor(b/110),math.ceil(f/110)):
    rect=box(i*110,j*110,i*110+110,j*110+110)
    if not g.intersects(rect):continue
    part=g.intersection(rect)
    for q in ps(part):
     if q.area<.05:continue
     if i<=1 and j<=-5 and q.bounds[1]<-508:
      # Terrain sheets get smaller triangles where slope changes rapidly.
      left,top,right,base=q.bounds
      for x in range(math.floor(left/10),math.ceil(right/10)):
       for z in range(math.floor(top/5),math.ceil(base/5)):
        t=box(x*10,z*5,x*10+10,z*5+5)
        if not q.intersects(t):continue
        store(name,q.intersection(t),(i,j))
     else:store(name,q,(i,j))
 for name,g in groups.items():
  for h in ps(g):tile(h)
 out=[[i,j,v]for (i,j),v in tables.items()]
 (root/'game/estuary/terrain.json').write_text(json.dumps(out,separators=(',',':')),encoding='utf8')
 print('Terrain',len(out),sum(len(a[2])for a in out),sum(len(q[1])for a in out for q in a[2]))
 # Paint lines are cut around intersections at design time.
 lines=[]
 for s in d.ways:
  if s.k not in motor or s.k=='bridge':continue
  for g in ls(s.ink):
   if g.length<5:continue
   lines.append([s.w,packxy(g.simplify(.04).coords)])
 rims=[]
 for g in ls(asphalt.boundary.difference(survey.boundary.buffer(.092))):
  if g.length<.5:continue
  rims.append(packxy(g.simplify(.074).coords))
 (root/'game/estuary/paint.json').write_text(json.dumps([lines,rims],separators=(',',':')),encoding='utf8')
 print('Centre marks',len(lines),'rims',len(rims))
build()
