from fabric import *
import numpy as np
def ramp(a,b,t):
 u=max(0,min(1,(t-a)/(b-a)))
 return u*u*(3-2*u)
def ground(x,z):
 # On this board the northwestern hillside is the only nonzero terrain.
 # Exact world/datum.js grade up to the northern boundary.
 return ramp(509,706,-z)*26.672*(1-ramp(-303,120,x))
def front(g,target):
 q=list(sh.orient_polygons(g,exterior_cw=True).exterior.coords)
 bounds=g.bounds
 mid=((bounds[2]+bounds[0])/2,(bounds[1]+bounds[3])/2)
 side={'S':(0,1),'N':(0,-1),'E':(1,0),'W':(-1,0)}.get(str(target))
 doors=[]
 for a,b in zip(q,q[1:]):
  v=(b[0]-a[0],b[1]-a[1]);l=math.hypot(*v)
  if l<.06:continue
  n=(-v[1]/l,v[0]/l)
  t=LineString([a,b]);d=t.project(Point(mid if side else target))
  fixed=max(min(l*.5,1.3),min(l-min(l*.5,1.3),d))
  tests=[fixed,l*.5]
  if l>12:tests.extend([l*.19,l*.81])
  for s in tests:
   x,z=t.interpolate(s).coords[0]
   if side:
    score=(1-n[0]*side[0]-n[1]*side[1])*28+abs((x-mid[0])*side[1]+(z-mid[1])*side[0])*.65-((x-mid[0])*side[0]+(z-mid[1])*side[1])*.3
   else:score=math.dist(target,(x,z))*4
   score+=max(0,3.2-l)*1.6
   doors.append((score,(x,z),n))
 return sorted(doors)
def approaches(d):
 # Public rights-of-way are continuous. Additional entrance paths are
 # only accepted with a clear envelope to that connected network.
 ways=[w for w in d.ways if not(w.k=='deck' and w.name not in ('杉池回廊','灯塔木栈道'))]
 wayindex=sh.STRtree([r.surf for r in ways])
 avoid=[h.g for h in d.houses]+[wet]+[s.g for s in d.icons if s.k in ['silo','tank','crane','sculpture','fountain','pool','container','stall']]+[s.g for s in d.spaces if s.k=='pool']
 blockindex=sh.STRtree(avoid)
 skipped=[]
 for j,h in enumerate(d.houses):
  opts=[]
  doors=front(h.g,h.door)
  for value,pt,n in doors:
   if opts and value>min(opts)[0]+1:break
   p=Point(pt);x,z=pt
   start=(x+1*n[0],z+1*n[1])
   s=LineString([pt,start])
   if h.g.intersection(s).length>.05 or not dry.covers(s):continue
   nearest=wayindex.query(Point(start),predicate='dwithin',distance=56)
   for k in nearest:
    w=ways[k]
    if w.k=='steps':continue
    q=nearest_points(Point(start),w.surf)[1]
    if p.distance(q)>53:continue
    end=q.coords[0]
    ip=w.g.interpolate(w.g.project(q))
    ext=ip.coords[0]
    v=(ext[0]-end[0],ext[1]-end[1])
    l=math.hypot(*v)or 1
    dest=(end[0]+v[0]*.3/l,end[1]+v[1]*.3/l)
    options=[(pt,start,dest)]
    if p.distance(q)>6:
     adv=(x+2.4*n[0],z+2.4*n[1])
     options.extend([(pt,adv,(adv[0],dest[1]),dest),(pt,adv,(dest[0],adv[1]),dest)])
    for i,xy in enumerate(options):
     ln=LineString(xy).simplify(.12)
     if h.g.intersection(ln).length>.04 or not dry.covers(ln):continue
     if ln.length>56:continue
     sc=value+ln.length*.75+max(0,ln.length-14)*.25+(1.4 if w.k in motor else 0)+i*.3
     if opts and sc>=min(opts)[0]:continue
     hits=blockindex.query(ln,predicate='dwithin',distance=.76)
     if any(c!=j for c in hits):continue
     opts.append((sc,w.id,list(ln.coords),n,w.name))
     break
  if opts:
   score,h.link,h.approach,h.normal,h.linkname=min(opts)
   h.entry=h.approach[0]
  else:
   skipped.append(h.name)
   h.entry=doors[0][1];h.normal=doors[0][2];h.link='';h.approach=[];h.linkname=''
  h.y=ground(*h.entry)
 if skipped:print('No entry',len(skipped),skipped[:15])
 return skipped
def packxy(pts):
 return [[round(x,3),round(z,3)]for x,z in pts]
def shape(g):
 x,z,X,Z=g.bounds
 return dict(outline=packxy(g.exterior.coords[:-1]),holes=[packxy(l.coords[:-1])for l in g.interiors],x=round((x+X)/2,3),z=round((z+Z)/2,3))
def obj(h):
 f=shape(h.g);f.update(id=h.id,name=h.name,source=h.owner)
 if hasattr(h,'use'):
  f.update(zone=h.zone,use=h.use,floors=h.floors,h=h.h,y=round(h.y,3),roof=h.roof,entry=packxy([h.entry])[0],normal=packxy([h.normal])[0],approach=packxy(h.approach),link=h.link)
 else:f.update(k=h.k,y=round(ground(f['x'],f['z']),3))
 return f
def export(d):
 rec=dict(houses=[obj(b)for b in d.houses],icons=[obj(s)for s in d.icons],spaces=[obj(a)for a in d.spaces],ways=[dict(id=w.id,name=w.name,k=w.k,w=w.w,points=packxy(w.g.coords))for w in d.ways],trees=[[round(x,2),round(z,2),r,k]for x,z,r,k in d.trees],inlet=shape(cove)['outline'],river=shape(river)['outline'])
 (root/'game/estuary/drawing.json').write_text(json.dumps(rec,ensure_ascii=False,separators=(',',':')),encoding='utf8')
if __name__=='__main__':
 d=load();skipped=approaches(d);export(d)
 print('road count',len(d.ways),'buildings',len(d.houses))
 print('conflicts',collisions(d)[:10])
 print('longest paths',sorted([(round(LineString(h.approach).length),h.name)for h in d.houses if h.approach],reverse=True)[:6])
