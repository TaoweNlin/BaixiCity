"""Shared Baixi drafting primitives. All plans use metres and original X, Z, positive Z south."""
from pathlib import Path
from types import SimpleNamespace as Item
from collections import Counter,defaultdict
import json,csv,math,hashlib,sys
import shapely as sh
from shapely.geometry import Point, LineString, Polygon, box, MultiPoint
from shapely.ops import unary_union, nearest_points
from shapely import affinity as af
from importlib import import_module
here=Path(__file__).resolve().parent
root=here.parent
for d in ('plates','check','data'): (root/d).mkdir(exist_ok=True)
data=json.loads((here/'site.json').read_text(encoding='utf8'))
anchors=data['places']
aaxes=list(csv.reader((here/'A2-lines.csv').open(encoding='utf-8-sig')))[1:]
def axis(i):return sh.from_wkt(aaxes[i][-1])
def ps(g):
 if not g.is_empty:
  if g.geom_type=='Polygon':yield g
  elif hasattr(g,'geoms'):
   for v in g.geoms:yield from ps(v)
def ls(g):
 if not g.is_empty:
  if g.geom_type in ('LineString','LinearRing'):yield g
  elif hasattr(g,'geoms'):
   for v in g.geoms:yield from ls(v)
def poly(p):
 if hasattr(p,'geom_type'):return p
 return Polygon(p)
def line(q):return q if hasattr(q,'geom_type') else LineString(q)
def tube(g,w):return g.buffer(w/2,cap_style=2,join_style=1,quad_segs=4)
def at(g,x):return g.intersection(LineString([(x,-1200),(x,500)])).y
def smooth(q,n=2):
 q=list(q)
 for _ in range(n):
  q=[q[0]]+[(x*i+a*(1-i),y*i+b*(1-i))for (x,y),(a,b) in zip(q,q[1:]) for i in (.75,.25)]+[q[-1]]
 return q
def oval(x,z,rx,rz,rot=0):
 g=af.scale(Point(x,z).buffer(1,quad_segs=12),rx,rz)
 return af.rotate(g,rot)if rot else g
def roundbox(x,z,r,b,k):
 return box(x+k,z+k,r-k,b-k).buffer(k,quad_segs=5)
def strip(pts,w):return tube(line(pts),w)
def arc(cx,cy,r,a,b,n=32):
 return [(cx+math.cos(math.radians(a+(b-a)*i/n))*r,cy+math.sin(math.radians(a+(b-a)*i/n))*r)for i in range(n+1)]
def sector(cx,cy,r,R,a,b):
 return Polygon(arc(cx,cy,r,a,b)+arc(cx,cy,R,b,a))
def crop(g):return g.intersection(site)
site=box(-800,-696,1150,84)
cross=data['cross']
riverAll=Polygon([(x,n)for x,_,n,_ in cross]+[(x,s)for x,_,_,s in reversed(cross)])
sea=Polygon([(x,t)for x,t,n,s in cross]+[(cross[-1][0],1800),(cross[0][0],1800)])
river=crop(riverAll)
inlet=Polygon([(162,150),(162,-56),(172,-97),(190,-107),(228,-107),(253,-90),(253,150)])
cove=crop(inlet)
wet=river.union(cove)
dry=site.difference(wet)
north=Polygon([(-800,-696),(1150,-696)]+[(x,n)for x,w,n,s in reversed(cross)if -800<=x<=1150])
south=dry.difference(north)
# District seams follow local distributor centrelines and the middle of the new inlet.
spans=[('QS','浅坂郊野',-800,-288,north),('BL','白鹭北岸',-288,545,north),('YG','云港北岸',545,1150,north),('BF','白帆海岸',-800,-236,south),('NW','霓湾',-236,210,south),('DY','东屿 · 杏花里',210,576,south),('JG','旧港船坞',576,1150,south)]
zones={code:g.intersection(box(a,-696,b,84))for code,name,a,b,g in spans}
zoneNames={c:n for c,n,*_ in spans}
def getzone(g):
 q=g.representative_point()
 for c,v in zones.items():
  if v.covers(q):return c
 return min(zones,key=lambda c:zones[c].distance(q))
bridges={-492:'月帆桥',-42:'柳汀桥',319:'熠潮桥',734:'海关桥'}
heights={'住宅':3.05,'商住':3.2,'商业':4.35,'办公':4.05,'文教':4.15,'公共':4.5,'旅馆':3.35,'工业':5.5,'交通':5.0,'设施':3.7}
class Draft:
 def __init__(self):
  self.houses=[];self.ways=[];self.spaces=[];self.trees=[];self.icons=[];self.owner='shared'
 def b(self,name,use,floors,poly,roof='flat',door='S',h=None):
  g=globals()['poly'](poly)
  assert g.is_valid and g.geom_type=='Polygon' and g.area>1,(name,sh.is_valid_reason(g))
  assert use in heights and isinstance(floors,int)and floors>0,(name,use,floors)
  if h is None:
   h=floors*heights[use]+(2.2 if roof in ('gable','hip','shed')else 1.1)+(1.2 if use=='商住'else 0)
  b=Item(name=name,g=g,use=use,floors=floors,h=round(h,1),roof=roof,door=door,zone=getzone(g),owner=self.owner)
  self.houses.append(b);return b
 def street(self,name,width,points):return self.path(name,'street',width,points)
 def path(self,name,kind,width,points):
  g=line(points)
  assert g.is_valid and g.length>0 and width>0,name
  r=Item(name=name,g=g,k=kind,w=width,surf=tube(g,width),owner=self.owner)
  self.ways.append(r);return r
 def area(self,name,kind,poly):
  g=globals()['poly'](poly)
  assert g.is_valid and g.area>0,(name,sh.is_valid_reason(g))
  a=Item(name=name,g=g,k=kind,owner=self.owner)
  self.spaces.append(a);return a
 def tree(self,x,z,r=2.6,kind='tree'):self.trees.append((x,z,r,kind))
 def symbol(self,name,kind,poly):
  g=globals()['poly'](poly);a=Item(name=name,g=g,k=kind,owner=self.owner)
  self.icons.append(a);return a
 def ids(self):
  for c in zones:
   items=sorted([h for h in self.houses if h.zone==c],key=lambda b:(round(b.g.centroid.y/45),b.g.centroid.x,b.name))
   for j,b in enumerate(items,1):b.id=f'{c}{j:03}'
  for tag,arr in [('R',[r for r in self.ways if r.k in motor]),('W',[r for r in self.ways if r.k not in motor]),('P',self.spaces),('S',self.icons)]:
   for j,it in enumerate(arr,1):it.id=f'{tag}{j:03}'
motor={'arterial','bridge','street','collector'}
def core(d):
 for i,name in [(4,'滨河北路'),(5,'滨河南路'),(26,'上庭大道'),(28,'云海大道')]:
  d.path(name,'arterial',int(float(aaxes[i][1])),axis(i))
 for x,tag in zip(bridges,['望海','柳汀','熠潮','海关']):
  d.path(tag+'北路','arterial',20,[(x,-696),(x,-392)])
  d.path(bridges[x],'bridge',14,[(x,-392),(x,-292)])
  d.path(tag+'南路','arterial',20,[(x,-292),(x,30)])
 for x,n in [(-288,'浅庭路'),(545,'云港西路')]:
  d.path(n,'collector',12,[(x,-696),(x,at(axis(4),x))])
 for x,n in [(-236,'白帆东街'),(576,'船厂西街')]:
  d.path(n,'collector',12,[(x,at(axis(5),x)),(x,30)])
 for i,n,dz in [(2,'北岸水庭步道',-5.8),(3,'南岸柳堤步道',6.2)]:
  d.path(n,'walk',5.4,[(x,row[i]+dz)for row in cross for x in [row[0]] if -800<=x<=1150])
 for x,n in [(-732,'茶坡'),(-508,'月帆'),(-251,'西堤'),(-58,'柳汀'),(114,'水院'),(303,'熠潮'),(459,'展廊'),(718,'海关'),(892,'蓝湾'),(1023,'东堤')]:
  q=min(cross,key=lambda a:abs(a[0]-x))
  for i,m,tag,dz in [(2,4,'北',-5.8),(3,5,'南',6.2)]:
   d.path(n+tag+'阶','walk',3.8,[(x,q[i]+dz),(x,at(axis(m),x))])
 d.path('白帆至霓湾滨海步道','walk',6,[(-800,79),(150,79),(150,64)])
 d.path('东屿滨海步道','walk',6,[(266,64),(266,79),(630,79)])
 d.path('船台观景廊','deck',6,[(630,79),(630,42),(785,42),(785,79)])
 d.path('白浪滨海步道','walk',6,[(785,79),(1150,79)])
 for z in (-392,-292):
  for x,n in bridges.items():
   sign=-1 if z==-392 else 1
   for off in (-1,1):
    d.area(n+'桥台','plaza',box(x+off*7,min(z,z+sign*11),x+off*17,max(z,z+sign*11)).buffer(1))
 d.area('北岸滨水绿带','garden',north.intersection(river.buffer(38)))
 d.area('南岸滨水绿带','park',south.intersection(river.buffer(24)))
def load(teams=('north','heart','east','west')):
 d=Draft();core(d)
 for m in teams:
  d.owner=m;import_module(m).design(d)
 d.ids()
 return d
def collisions(d):
 out=[];ob=[*d.houses,*d.ways]
 index=sh.STRtree([a.surf if hasattr(a,'surf')else a.g for a in ob])
 for i,h in enumerate(d.houses):
  g=h.g
  if not dry.covers(g):out.append((h.name,'outside',round(g.difference(dry).area,3)))
  for j in index.query(g,predicate='intersects'):
   if j<=i:continue
   k=ob[j];surf=k.surf if hasattr(k,'surf') else k.g
   v=g.intersection(surf).area
   if v>.001:out.append((h.name,k.name,round(v,3)))
 return out
if __name__=='__main__':
 d=load(sys.argv[1:])
 e=collisions(d)
 print('Buildings',len(d.houses),'streets & paths',len(d.ways),'spaces',len(d.spaces),'symbols',len(d.icons))
 print('Conflicts',len(e),e[:40])
