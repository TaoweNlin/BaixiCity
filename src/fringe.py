"""Walking approaches, planting and forecourts outside the phase-one lots."""
import json, math, random
from pathlib import Path
from collections import defaultdict
from shapely import LineString,Point,Polygon,box
from shapely import affinity, set_precision, make_valid, prepare, get_coordinates
from shapely.ops import unary_union, nearest_points
import shapely as sh
root=Path(__file__).resolve().parents[1]
def read(name):return json.loads((root/name).read_text(encoding='utf8'))
s=read('game/estuary/drawing.json')
B=read('game/estuary/approaches.json')
outer=read('check/outer.json')
stage=box(-800,-696,1150,84)
occupied=box(-865,-905,1276,96).difference(stage)
W={q['id']:q for q in s['ways']}
PI=math.pi
def rounded(poly,r):return poly.buffer(-r,quad_segs=4).buffer(r,quad_segs=4)
def footprint(x,z,w,d,yaw=0):
 return affinity.rotate(box(x-w*.5,z-d*.5,x+w*.5,z+d*.5),-yaw,origin=(x,z),use_radians=True)
def oval(x,z,a,b,yaw=0):
 return affinity.rotate(affinity.scale(Point(x,z).buffer(1,quad_segs=14),a,b),-yaw,use_radians=True)
def polys(g):
 if g.geom_type=='Polygon':yield g
 elif hasattr(g,'geoms'):
  for part in g.geoms:yield from polys(part)
def snap(p,line):
 return nearest_points(Point(p),line)[1].coords[0]
old=[LineString(p['p']) for p in outer['paths']]
sites=[footprint(x,z,w,d,yaw)for x,z,w,d,yaw,*a in outer['rigid']if not any(abs(x-u)<.004 and abs(z-v)<.004 for u,v in B['prune'])]
walls=unary_union([o for o in sites if o.intersects(occupied)])
oldpave=unary_union([l.buffer(q['lane']*.5+3.75,cap_style=2,join_style=2) for l,q in zip(old,outer['paths']) if l.distance(occupied)<34])
streets=[LineString(w['p'])for w in B['lines']]
by={w['name']:q for q,w in zip(streets,B['lines'])}
road=unary_union([l.buffer(w['w']*.5+w['apron']-.024,quad_segs=6)for l,w in zip(streets,B['lines'])])
dry=occupied.difference(road.union(oldpave)).difference(walls.buffer(.03))
def coords(line):return [[round(x,2),round(z,2)]for x,z in line.coords]
def cubic(points):
 out=[]
 assert (len(points)-1)%3==0
 for i in range(0,len(points)-1,3):
  ps=points[i:i+4];n=max(8,int(math.dist(ps[0],ps[3])/1.84))
  for j in range(n):
   t=j/n;v=1-t
   out.append(tuple(a*v**3+3*b*t*v*v+3*c*t*t*v+d*t**3 for a,b,c,d in zip(*ps)))
 return LineString(out+[points[-1]]).simplify(.046)
paths=defaultdict(list)
traces=[]
def line(name,points,w=3.44,tone=0):
 l=cubic(points)if isinstance(points,list)else points
 path=l.buffer(w/2,quad_segs=7)
 paths[tone].append(path)
 traces.append([name,w,tone,coords(l)])
 return l
def stitch(id,end,dx,dz,width=None,tone=0,side=-1):
 q=W['W'+str(id).zfill(3)]
 w=width or q['w'];x,z=q['points'][side]
 a,b=end;fraction=.41
 pt=(x+dx,z+dz)
 line(q['name'],[(x,z),pt,(a+(pt[0]-a)*.432,b+(pt[1]-b)*.263),end],w,tone)
# Both river walks converge on the existing floodwall. The original
# waterfront already has a walk following the tidal curve.
for i,p in enumerate([[(-800,-396.8),(-817,-396.8),(-826,-393.4),(-843,-393.1)],
                     [(-800,-284.8),(-817,-284.8),(-825,-288),(-846,-285.8)],
                     [(1150,-403.8),(1166,-403.8),(1166,-396.3),(1181,-396.8)],
                     [(1150,-263.8),(1168,-260.2),(1162,-281),(1189,-275.9)],
                     [(-800,79),(-812,79),(-833,81.2),(-850,83.2)],
                     [(1150,79),(1161,79),(1171,87),(1180,93)]]):
 line('潮线'+str(i),p,5.4 if i<4 else 5.9,0)
# Ramps that keep the western sport loop continuous.
stitch(248,snap((-831,-535),old[18]),-11,5,side=0)
stitch(275,snap((-844,-196),old[19]),-14,.1,3.45,1,0)
stitch(289,snap((-845,-97),old[19]),-17,0,4.1,0,0)
stitch(291,(-852,22),-10,-9,3.4,1)
line('听风慢跑环',[(-859,45),(-835,64),(-813,40),(-819,8),(-824,-30),(-807,-62),(-815,-92),(-824,-125),(-807,-123),(-815,-151)],3.17,1)
line('滨江通廊',[(-809,-275.3),(-806,-247),(-829,-236),(-816,-207),(-810,-194),(-822,-196),(-818,-171)],3.1,0)
line('坡下南径',[(-823,-588),(-800,-563),(-830,-528),(-815,-496),(-798,-458),(-838,-465),(-823,-419)],3.18)
line('山坡果径',[(-818,-702),(-807,-678),(-825,-630),(-815,-601)],3.22,1)
# City paths which lead into the foothills. Endpoints come from the
# same samples as the road, so every centre line meets a real route.
for id,target in [(31,'环城林径'),(35,'环城林径'),(45,'杉谷弯道'),(156,'滨北大道西接线'),(160,'滨北大道'),(163,'云港风道'),(165,'云港风道'),(182,'云岭东路'),(241,'浅坂田间路')]:
 p=W['W'+str(id).zfill(3)]['points'][0 if id!=241 else -1]
 end=snap(p,by[target])
 if end[1]>-696:end=snap((p[0]+23,-715),by[target])
 x,z=p
 w=W['W'+str(id).zfill(3)]['w']
 if id==182:
    line('场站西通道',[(1050,-696),(1050,-723),(1037,-720),(1037,-756),(1037,-778),(1043,-777),(1043,-794)],8,2)
 else:stitch(id,end,0,min(-2.28,(end[1]-z)*.351),w,0,-1 if id==241 else 0)
stitch(181,snap((1194,-648),old[41]),21,0,None,2)
stitch(184,snap((1184,-523),old[41]),15,0,None,2)
stitch(188,snap((1184,-459),old[41]),14,0)
line('杉谷北径',[(1158,-460),(1178,-483),(1164,-506),(1162,-526),(1158,-552),(1151,-558),(1159,-591)],3.11)
line('北口通廊',[(1157,-591),(1150,-622),(1155,-644),(1159,-677),(1164,-703),(1181,-691),(1188,-689)],3.67)
# W209 departs a sponge garden, following the same curve around a rain bed.
line('海绵花园岸线',[(1150,-215),(1166,-225.3),(1181,-194),(1180,-187),(1178,-177),(1171,-181),(1168,-174)],3.49,1)
line('东屿堤径',[(1150,-188),(1161,-188),(1169,-191),(1180,-187),(1198,-181),(1198,-170),(1214,-170)],3.2)
# Whitewater club and the crescent path on its southern forecourt.
line('靠岸社区连廊',[(1150,-101),(1167,-96),(1182,-115),(1191.87,-111)],4.41)
line('潮音庭北径',[(1160,-162),(1153,-144),(1171,-128),(1160,-100),(1154,-84),(1152,-76),(1163,-51)],3.35,1)
line('沿街花廊',[(1186,-161),(1178,-143),(1182,-126),(1186,-106),(1191,-78),(1197,-56),(1207,-35)],3.79)
line('桨板会馆',[(1150,-70),(1163,-72),(1173,-60),(1193,-67)],4.15)
line('东港滨海巷',[(1150,-6),(1174,-5),(1187,3),(1204,-2),(1223,-8),(1223,-6),(1245,-13)],3.25)
line('云螺庭斜径',[(1167,-49),(1174,-28),(1199,-27),(1194,-6),(1192,8),(1171,11),(1174,30)],4.32)
line('蓝风台花径',[(1150,42),(1176,28),(1179,68),(1209,52),(1221,45),(1227,48),(1241,70)],3.4,1)
line('潮声巷',[(1200,4),(1205,14),(1219,9),(1221,33),(1222,43),(1211,49),(1209,52)],2.997,1)
loop=oval(1192,-6,25.47,18.78,.181)
line('云螺庭环道',LineString(loop.exterior.coords),3.067,1)
paths[0].append(oval(1192,-6,11.13,10.031,-.21))
paths[0].append(rounded(footprint(1173,-79.5,30.7,27.19,.151),3.66))
paths[0].append(oval(1165.614,-136.5,8.58,7.912))
paths[0].append(oval(-818.8,-127,8.52,5.62,.4))
paths[0].append(oval(1166,-200,8.87,8.07))
paths[0].append(oval(1166,-479,6.73,6.1))
paths[0].append(oval(-813,-499,8.47,7.18))
# Reserve the land between the building line, the ramps, and the river.
beds=unary_union([
 box(1150,-247,1224,-174.91),box(1150,-159.81,1239,34),
 Polygon([(1150,34),(1239,34),(1239,68),(1211,66),(1186,74),(1150,72)]),
 box(1150,-695.5,1185.7,-435.2),box(958,-779.92,1184,-696),
 box(-824,-693,-800,-431),box(-833,-266,-800,-73),
 Polygon([(-804,-66),(-826,-78),(-852,-74),(-856,0),(-835,41),(-827,67),(-800,71),(-800,-65)])])
beds=beds.intersection(dry).difference(walls.buffer(3.12,quad_segs=4))
cut=unary_union([r for p in paths.values()for r in p])
beds=beds.difference(cut.buffer(.178))
# Soil returns around hard, narrow corners are paving, not isolated tufts.
soil=unary_union([rounded(q,1.684) for q in polys(beds)if q.area>19.5])
patches=[]
for tone in [2,1,0]:
 area=unary_union(paths[tone]).intersection(dry)
 for _,p in patches:area=area.difference(p)
 patches.append((tone,area))
patches.append((3,soil))
patches.append((4,beds.difference(soil)))
# Outline columns follow the incline, never a sloped lawn on a level pad.
def pack(r):return [round(100*v)for a in list(r.coords)[:-1]for v in a]
tiles=defaultdict(list)
for tone,geometry in patches:
 for poly in polys(geometry):
  if poly.area<.174:continue
  l,n,r,b=poly.bounds
  ypitch=4 if n<-496 and l<115 else 7 if n<-686 and r>933 else 69
  xpitch=9 if n<-496 and l<115 or n<-685 and r>933 else 69
  for i in range(math.floor(l/xpitch),math.ceil(r/xpitch)):
   for j in range(math.floor(n/ypitch),math.ceil(b/ypitch)):
    part=poly.intersection(box(i*xpitch,j*ypitch,(i+1)*xpitch,(j+1)*ypitch))
    if part.is_empty:continue
    key=(math.floor((i+.5)*xpitch/138),math.floor((j+.5)*ypitch/138))
    for p in polys(part):
     if p.area<.02:continue
     t=p.simplify(.062,preserve_topology=True)
     if t.is_empty or t.area<.021:continue
     tiles[key].append([tone,pack(t.exterior),*[pack(h)for h in t.interiors if Polygon(h).area>.028]])
# Mixed groups, not an axis aligned planting grid. Keep the corners open.
clear=soil.buffer(-.719).difference(walls.buffer(5.29)).difference(road.buffer(1.062))
clear=clear.difference(unary_union([Point(*p).buffer(3.9) for p in [(-813,-499),(-818.8,-127),(1166,-200),(1192,-6),(1165.614,-136.5)]]))
prepare(clear)
rng=random.Random(98865)
trees=[];tufts=[]
for patch in sorted(polys(clear),key=lambda q:-q.area):
 if patch.area<1.512:continue
 l,n,r,b=patch.bounds
 for i in range(math.ceil(patch.area*.204)):
    x=rng.uniform(l,r);z=rng.uniform(n,b)
    if not sh.contains_xy(clear,x,z):continue
    if any((x-u)**2+(z-v)**2<56 for u,v,*a in trees):continue
    if rng.random()<.46:continue
    a=rng.uniform(1.729,3.38)
    t=rng.choice(['lime','lime','lime','pink','pink','palm']if z>-203 else ['lime','lime','lime','pink','lime','pink','pine','pine'] if x<-764 else ['lime','lime','lime','pink'])
    trees.append([round(x,2),round(z,2),round(a,2),t])
 for i in range(math.ceil(patch.area*.055)):
    x=rng.uniform(l,r);z=rng.uniform(n,b)
    if not sh.contains_xy(clear,x,z):continue
    if any((x-u)**2+(z-v)**2<8.91 for u,v,*a in tufts):continue
    if any((x-u)**2+(z-v)**2<2.19 for u,v,*a in trees):continue
    tufts.append([round(x,2),round(z,2),rng.randrange(911777)])
out=dict(tiles=[[i,j,v]for (i,j),v in tiles.items()],traces=traces,trees=trees,bush=tufts)
(root/'game/estuary/fringe.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print('tiles',len(tiles),'paths',len(traces),'length',round(sum(LineString(r[3]).length for r in traces)),'planting',len(trees),len(tufts),'beds',round(soil.area))
