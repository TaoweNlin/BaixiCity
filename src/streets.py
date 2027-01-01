from scenery import *
from access import ground,approaches
from shapely.ops import substring
def paved(w):
 if w.k=='bridge':return 10
 if w.w>=22:return w.w-7.2
 if w.w>=18:return w.w-6.4
 return max(4.5,w.w-4.7)
def curveat(g,t):
 a=g.interpolate(max(.0,t-.8));b=g.interpolate(min(g.length,t+.8))
 return math.degrees(math.atan2(b.y-a.y,b.x-a.x))
def tram(d):
 # Single elevated guideway. Short terminal stubs allow a reversible shuttle.
 sail=next(v.g for v in d.ways if v.name=='帆影路')
 q=substring(sail,sail.project(Point(-618,32)),sail.length)
 return LineString([(-34,-665),*arc(-76,-12,42,0,90),*list(q.coords)[::-1]])
def stations():
 return [(-34,-639,'上庭'),(-34,-465,'柳汀'),(-34,-17,'霓湾'),(-327,22,'白帆'),(-587,32,'海棠')]
def tram_layer(p,d):
 p.group('tram')
 rail=tram(d)
 p.line(shift(rail,2.3,3.9),'#20436d',6,a='opacity=".24"')
 p.line(rail,'#254669',5.8)
 p.line(rail,'#fff',5.1)
 p.line(rail,'#058bd1',3.3)
 p.line(rail,'#68edff',1.15)
 for n,(x,z,name)in enumerate(stations()):
  u=rail.project(Point(x,z))
  x,z=rail.interpolate(u).coords[0]
  a=curveat(rail,u)
  p.loc(x,z,a)
  p.rect(-18,-5.8,36,11.6,'#fff',ink,.3,3)
  p.rect(-17,-4.8,34,9.6,'url(#glass)',k=2.5)
  for j in range(-14,17,4):p.line([(j,-4.5),(j,4.5)],'#d3fcff',.63)
  p.rect(-17,-1.1,34,2.2,'#0467bc',k=1)
  p.end()
 for t in (311,789):
  for i in range(3):
   v=t+i*11
   p.loc(*rail.interpolate(v).coords[0],curveat(rail,v))
   p.rect(-5,-1.86,10,3.72,'#e2faff','#00499b',.38,1.4)
   p.rect(-4.3,-1.16,8.6,2.32,blue,k=.9)
   p.rect(-3.5,-.7,7,1.4,'white',k=.45)
   p.end()
 p.end()
def prepare(d):
 moves=[w for w in d.ways if w.k in motor]
 base=unary_union([w.surf for w in moves]).intersection(site)
 d.road=base
 # Round the street kerbs at junctions. The designated total ROW is invariant.
 asphalt=unary_union([tube(w.g,paved(w))for w in moves])
 d.asphalt=asphalt.buffer(3.4,quad_segs=4).buffer(-3.4,quad_segs=4).intersection(base)
 d.walk=unary_union([w.surf for w in d.ways if w.k not in motor]).intersection(site).difference(d.road)
 d.outwalk=unary_union([strip(h.approach,1.75)for h in d.houses if h.approach]).intersection(dry).difference(d.road.union(d.walk))
 d.junctions=[]
 seen=set()
 d.stripes=[];d.cars=[]
 for w in moves:
  others=[k for k in moves if w!=k and w.g.dwithin(k.g,1)]
  distances={0.,w.g.length}
  stops=[]
  for v in others:
   for point in w.g.intersection(v.g).geoms if w.g.intersection(v.g).geom_type=='MultiPoint'else [w.g.intersection(v.g)]:
    q=point if point.geom_type=='Point'and not point.is_empty else nearest_points(w.g,v.g)[0]
    if not site.covers(q):continue
    u=w.g.project(q);distances.add(u)
    if w.k=='bridge' or v.k=='bridge':continue
    key=round(q.x),round(q.y)
    a=curveat(w.g,u);diff=abs(math.sin(math.radians(a-curveat(v.g,v.g.project(q)))))
    if diff<.53:continue
    if not key in seen:d.junctions.append(key);seen.add(key)
    cut=(paved(v)*.5+2.7)/max(.75,diff)
    for t in [u-cut,u+cut]:
     if t<1.8 or t>w.g.length-1.8:continue
     if any(abs(t-n)<7 for n in stops):continue
     if w.w<=11 and v.w<15:continue
     stops.append(t)
     d.stripes.append((*w.g.interpolate(t).coords[0],curveat(w.g,t),paved(w)-.6))
  rng1=rng(w.name+'traffic')
  for u in np.arange(10,w.g.length,22):
   if min(abs(u-t)for t in distances)<17 or rng1.random()>.36:continue
   a=curveat(w.g,u);rad=math.radians(a)
   dx,dz=w.g.interpolate(u).coords[0]
   for off in [1,-1]:
    if rng1.random()<.34:continue
    pos=(paved(w)*.25)*off
    d.cars.append((dx-pos*math.sin(rad),dz+pos*math.cos(rad),a+(180 if off<0 else 0),rng1.choice(cars),rng1.uniform(.9,1.1)))
 for j in moves:
  clips=[g.surf.buffer(.34)for g in moves if g!=j and g.k!='bridge' and j.k!='bridge'and j.surf.dwithin(g.surf,1)]
  j.ink=j.g.difference(unary_union(clips))if clips else j.g
 return d
def street_layer(p,d):
 p.group('streets')
 p.area(d.road,'#f8f5ef','#a6bbca',.4)
 p.area(d.asphalt.buffer(.48),'#94a4b1')
 p.area(d.asphalt,'#61738b','#faf9ec',.31)
 for j in d.ways:
  if j.k not in motor:continue
  if j.k in ('bridge','arterial'):
   p.line(j.ink,'#f7d474',.7)
   p.line(j.ink,'#424e6b',.27)
   for side in [-1,1]:
    if paved(j)>11:
     for q in ls(j.ink):p.line(q.offset_curve(paved(j)*.25*side),'#dce8ee',.23,'3 5')
    p.line(j.g.offset_curve((paved(j)/2+1.45)*side),'#aeb6bc',.14,'1 1')
  elif j.w>=10:p.line(j.ink,'#ecf5ff',.22,'2 4')
 for x,z,a,w in d.stripes:
  p.loc(x,z,a)
  k=int(w/.88)
  for j in range(k):
   p.rect(-1.63,(j-k*.5)*w/k,3.26,w/k*.49,'#fffdf3')
  p.end()
 for x,z,a,c,w in d.cars:car(p,x,z,a,c,w)
 for x,name in bridges.items():
  for i in (-1,1):
   for z in [-387,-369,-355,-329,-315,-297]:p.rect(x+i*6.35-.72,z-.9,1.44,1.8,'#eaf3fa',ink,.27)
   p.line([(x+6.82*i,-392),(x+6.82*i,-292)],'#295271',.83)
   if x==-492:p.line([(x+i*6.2,-380),(x+i*6.2,-304)],'#ffc343',1)
   if x==319:
    for z in [-363,-321]:
     p.rect(x+i*6.6-1.3,z-2.2,2.6,4.4,'#ff7049',ink,.25,.3)
     for k in range(3):
      for sign in (-1,1):p.line([(x+i*6.6,z),(x+i*10.5,z+sign*(5+6*k))],'#ff8157',.4)
  if x==734:
   for i in (-1,1):
    p.line([(x+i*8,-393),(x+i*8,-290)],'#8ccbd4',1)
    p.line([(x+i*(8 if j%2==0 else 6.4),-392+j*5)for j in range(21)],'#2e6381',.47)
 p.end()
def walk_layer(p,d):
 p.group('walks')
 p.area(d.outwalk,'#fcf6e6','#c7c5b9',.19)
 for a in d.ways:
  k=a.k
  if k in motor or k=='deck':continue
  surf=a.surf.difference(d.road)
  col={'cycle':'#75d2c4','ramp':'#f6d5ac','service':'#becbd4','walk':'#fdf7ed','steps':'#e4b989','trail':'#ffeece','alley':'#f8f2e7'}.get(k,'#fef6e0')
  p.area(surf,col,'#9aa9af',.22)
  if k in ('steps','ramp'):
   for t in np.arange(.4,a.g.length,.56 if k=='steps' else 2.1):
    pt=a.g.interpolate(t)
    if d.road.contains(pt):continue
    ang=math.radians(curveat(a.g,t))
    dx=math.sin(ang)*a.w*.45;dz=-math.cos(ang)*a.w*.45
    p.line([(pt.x-dx,pt.y-dz),(pt.x+dx,pt.y+dz)],'#907961' if k=='steps'else 'white',.19)
  elif k=='service':p.line(a.g.difference(d.road),'#f5faff',.2,'1.7 3')
 p.end()
def decks(p,d):
 p.group('skywalks')
 for j in d.ways:
  if j.k!='deck':continue
  a=j.g
  p.area(shift(j.surf,2.3,3.2),'#05417b',a='opacity=".35"')
  p.line(a,'#174470',j.w+.75);p.line(a,'white',j.w+.13)
  p.line(a,'#6cbce5',j.w-1.1)
  p.line(a,'#d7edfb',j.w-2.35)
  p.line(a,'#fff',.23,'2 1')
  for s in [-1,1]:
   if j.name in ['映潮桥','回声桥']:
    x,z=a.interpolate(.5,normalized=True).coords[0]
    p.line(smooth([(x-46,z+s*2.54),(x-20,z+s*4.2),(x,z+s*4.6),(x+20,z+s*4.2),(x+46,z+s*2.54)]),'#228ad0',1.65)
    p.line(smooth([(x-46,z+s*2.54),(x-20,z+s*4.2),(x,z+s*4.6),(x+20,z+s*4.2),(x+46,z+s*2.54)]),'white',.85)
 p.end()
