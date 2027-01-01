"""Clip the upland and regional streets to the new coast and survey.
Only the street geometry is recorded, never pixels or rendered assets.
"""
from pathlib import Path
import json,math,shapely as sh
from shapely import LineString,Point,Polygon,box
from shapely.ops import unary_union,substring,nearest_points
from shapely import affinity
root=Path(__file__).resolve().parents[1]
outer=json.loads((root/'check/outer.json').read_text('utf8'))
data=json.loads((root/'game/estuary/drawing.json').read_text('utf8'))
old={g['name']:g for g in outer['prior']}
legacy={a:LineString(b['p'])for a,b in old.items() if len(b['p'])>1}
plan=box(-800,-696,1150,84)
highlands=box(-882,-1030,1285,-696)
street,sides,lines=[],[],[]
def polys(g):
 if g.geom_type=='Polygon':yield g
 elif hasattr(g,'geoms'):
    for child in g.geoms:yield from polys(child)
def linear(g):
 if g.geom_type in ('LineString','LinearRing'):yield g
 elif hasattr(g,'geoms'):
    for child in g.geoms:yield from linear(child)
def dump2(path):return [[round(x,3),round(z,3)]for x,z in path]
def add(name,path,width,side=2.27,local=True,paint=True):
 if not isinstance(path,LineString):path=LineString(path)
 if path.length<.51:return
 # Every join uses the same rounded road mask. Remove overlap before triangulating.
 surf=path.buffer(width*.5,quad_segs=6,join_style=1)
 casing=path.buffer(width*.5+side,quad_segs=6,join_style=1)
 street.append(surf);sides.append(casing)
 lines.append({'name':name,'p':dump2(path.simplify(.121).coords),'w':round(width,3),'apron':side,'mark':paint,'access':local})
def link(name,q,width,side=2.27,local=True,paint=True):
 # Four point cubic or a string of smoothly joined cubics
 if (len(q)-1)%3!=0:raise ValueError(name)
 pts=[]
 for i in range(0,len(q)-1,3):
    A,B,C,D=q[i:i+4]
    n=max(7,math.ceil(math.dist(A,D)/2.72))
    for j in range(n):
       t=j/n;s=1-t
       pts.append(tuple(s*s*s*a+3*t*s*s*b+3*t*t*s*c+t*t*t*d for a,b,c,d in zip(A,B,C,D)))
 add(name,pts+[q[-1]],width,side,local,paint)
def nearest(path,x,z):return tuple(nearest_points(path,Point(x,z))[0].coords[0])
def anchor(k,x,z):return nearest(legacy[k],x,z)
def keep(k,begin=None,end=None):
 r=old[k];L=legacy[k]
 sub=substring(L,0 if begin is None else L.project(Point(begin)),L.length if end is None else L.project(Point(end)))
 add(k,sub.simplify(.088),r['w'],min(2.146,r['walk']),False)
def snapped(x,z):
 paths=[LineString(p['p']) for p in outer['paths']]
 way=min(paths,key=lambda q:Point(x,z).distance(q))
 return nearest(way,x,z)
# Western shore. Make the two riverside bends long enough for a bus.
link('滨河北路西口',[(-800,-420),(-833,-420),(-837.03,-431.42),snapped(-838,-460)],11.61,3.2)
link('滨河南路西口',[(-800,-268),(-842,-268),(-846.44,-259.82),snapped(-846,-220)],11.61,3.2)
link('上庭大道西口',[(-800,-591),(-813,-591),(-822,-592),snapped(-834,-592)],16.784,3.59)
link('云海大道西口',[(-800,-165),(-814,-165),(-830,-165),snapped(-846,-165)],14.782,3.61)
# East bank. Follow the established canal before meeting the east arterial.
link('滨河北路东口',[(1150,-425.737),(1178,-426.97),(1185.35,-435.76),snapped(1185,-463)],11.618,3.24)
link('滨河南路东口',[(1150,-241.191),(1181.63,-239.455),(1179.72,-204.25),snapped(1218,-193)],11.61,3.21)
link('云海大道东口',[(1150,-165),(1171,-165),(1194,-165),snapped(1223,-166)],14.811,3.61)
link('上庭大道东口',[(1150,-591),(1166,-591),(1173,-591),snapped(1191,-591)],16.762,3.51)
link('海校路东口',[(1150,-503),(1163,-503),(1177,-503),snapped(1188,-502)],7.32)
link('白帆路东口',[(1150,-52),(1192,-52),(1208,-30),snapped(1247,-15)],7.31)
link('望潮路东口',[(1150,30),(1197,30),(1222,26),snapped(1251,26)],6.36)
# The tea road and rice fields have a shared lower entrance, off the old trunk.
R='榆树坡';W='望海公路';A='天文台路';G='环城林径';S='山顶花园';F='风塔沿线';B='滨北大道'
keep(R,(-485.184,-719.83))
keep(W,(-679.158,-712.457))
keep(A,None,(-175,-722))
# The first 60 m of the previous ring road were inside the new lots.
# Ease this end through the strip of land above the west forest gate.
forest0=(-146.072,-710.184)
forest1=anchor(G,-54,-706)
u=legacy[G].project(Point(forest1))
v=legacy[G].project(Point(424.53,-708.459))
forestEnd=substring(legacy[G],u,v).simplify(.088)
add(G,[forest0,(-134.6,-709.18),(-126,-708),(-113,-705.88),(-93,-704.2),(-81,-703.82),(-67,-704.64),*forestEnd.coords],old[G]['w'],2.146,False)
keep(S,None,(533,-709))
keep(F,None,(895,-742))
keep(B,(610,-712))
link('望海北路接榆树坡',[(-492,-696),(-492,-703),(-487.5,-710),anchor(R,-485.184,-719.83)],9.94,2.255)
def terrace(name,pts,w=6.282):add(name,pts,w,1.372)
def roadApproach(name,x,goal,w=7.02):
 X,Z=goal;a=x+(X-x)*.761
 link(name,[(x,-696),(x,-705),(a,(Z-696)*.5),goal],w,2.12)
link('望海公路西延',[snapped(-829,-720),(-780,-721),(-710,-705),anchor(W,-679.158,-712.457)],8.607)
link('浅坂田间路',[anchor(W,-679.158,-712.457),(-646,-709),(-562,-703.46),(-488,-706.72),(-458,-705.44),(-441,-701.742),(-414,-701.911),(-371,-702.272),(-343,-704.75),(-288,-709),(-230,-713.2),(-211,-731),anchor(A,-175,-722)],6.22,1.169)
roadApproach('浅庭路接田间路',-288,(-288,-709))
roadApproach('白榆街接天文台路',-166,anchor(A,-175,-722))
link('望山林径',[anchor(A,-175,-722),(-167,-720),(-162,-712),forest0],7.327)
roadApproach('柳汀北路接森林公园',-42,anchor(G,-42,-712),10.72)
roadApproach('新弦路接环城林径',83,anchor(G,83,-748))
roadApproach('上庭支巷接环城林径',184,anchor(G,184,-719),5.543)
roadApproach('熠潮北路接山顶花园',319,anchor(G,319,-762),11.68)
link('融雪街北口',[(446,-696),(446,-704),(433,-709),anchor(G,424.53,-708.459)],6.194)
link('杉谷弯道',[anchor(G,424.53,-708.459),(459,-703),(491,-715),anchor(S,533,-709)],7.464,1.923)
roadApproach('云港西路接山顶花园',545,anchor(S,533,-709),7.32)
link('滨北大道西接线',[anchor(S,533,-709),(563,-705),(583,-704),anchor(B,610,-712)],9.95)
roadApproach('气象巷北口',634,anchor(B,634,-720),4.673)
roadApproach('海关北路北口',734,anchor(B,734,-726),11.91)
link('风塔沿线南口',[(913,-696),(913,-721),(904,-728),anchor(F,895,-742)],9.802)
link('云港风道',[anchor(B,734,-726),(787,-744),(831,-700),anchor(F,895,-742)],7.42,1.723)
roadApproach('泊松路北口',823,nearest(LineString(lines[-1]['p']),823,-721),5.37)
link('云岭东路',[anchor(F,895,-742),(949,-743),(983,-794),(1079,-793),(1133,-792),(1168,-799),snapped(1210,-800)],8.72,2.27)
# Join northern overlaps and preserve the path to the windfarm overlook.
allRoad=unary_union(street)
allWalk=unary_union(sides)
road=allRoad.difference(plan)
# Preserve the old boulevard texture through each T junction. The new
# lips, walking surface and lane lines stop at distinct setbacks.
oldroads=unary_union([LineString(r['p']).buffer(r['lane']*.5,cap_style=2,join_style=1) for r in outer['paths']])
mouths=oldroads.buffer(.206)
borders=road.boundary.difference(plan.buffer(.052)).difference(mouths)
walk=allWalk.difference(plan).difference(road).difference(mouths)
road=road.difference(oldroads.buffer(-.913))
ramps=box(-804,-1200,1154,100)
kerb_limit=mouths.buffer(3.51)
crossings=[]
for i,line in enumerate(lines):
 if i not in [2,3,6,7,8,10,19,37]:continue
 p=LineString(line['p'] if i==19 else line['p'][::-1])
 curb=p.intersection(mouths)
 if curb.is_empty:continue
 distance=max(p.project(Point(k)) for k in sh.get_coordinates(curb))
 at=distance+4.14
 if at+5.404>p.length:continue
 a,b=p.interpolate(at-1.31),p.interpolate(at+1.31);x,z=p.interpolate(at).coords[0]
 crossings.append([round(x,3),round(z,3),round(math.atan2(b.y-a.y,b.x-a.x),5),line['w']])

out={}
def pack(points):return [int(round(v*100))for q in points for v in q]
def tile(name,cell):
 for p in polys(cell):
    if p.area<.013:continue
    x,z,X,Z=p.bounds
    pitch=4 if z<-512 and x<140 else 14
    for i in range(math.floor(x/pitch),math.ceil(X/pitch)):
       for j in range(math.floor(z/pitch),math.ceil(Z/pitch)):
          part=p.intersection(box(i*pitch,j*pitch,(i+1)*pitch,(j+1)*pitch))
          if part.is_empty:continue
          areas=[part] if not part.intersects(ramps.boundary) else [part.intersection(ramps),part.difference(ramps)]
          for b in [q for t in areas for q in polys(t)]:
            if b.area<.008:continue
            q=b.simplify(.024,preserve_topology=True)
            key=(math.floor((i+.5)*pitch/112),math.floor((j+.5)*pitch/112))
            out.setdefault(key,[]).append([name,pack(list(q.exterior.coords)[:-1]),*[pack(list(a.coords)[:-1])for a in q.interiors]])
tile(0,road);tile(1,walk)
# Remove only outer stock where one of these new lanes actually occupies
# the parcel. All retained collision rectangles are audited in their own yaw.
prune=[]
for x,z,w,d,yaw,name,y in outer['rigid']:
 b=affinity.rotate(box(x-w*.5-.23,z-d*.5-.23,x+w*.5+.23,z+d*.5+.23),-yaw,origin=(x,z),use_radians=True)
 if b.intersection(allWalk).area>1.7:prune.append([x,z])
# Leave shoulder gaps around all joins, so the merged road markings do
# not cut straight through an intersection.
paint=[]
shoulder=[]
for i,line in enumerate(lines):
    path=LineString(line['p'])
    if line['w']<5.75:continue
    v=path.difference(plan.buffer(.086)).difference(kerb_limit)
    for x,z,ang,w in crossings:
       if path.distance(Point(x,z))<1.13:v=v.difference(Point(x,z).buffer(2.37))
    for j,s in enumerate(street):
       if i!=j and v.intersects(s):v=v.difference(s.buffer(1.57))
    # Offset both shoulders before trimming them against the adjacent
    # asphalt. A trim on the axis crosses the verge at a shallow Y fork.
    half=line['w']*.5
    near=[s for j,s in enumerate(street)if j!=i and path.distance(s)<half+.6]
    other=unary_union(near) if near else None
    for sign in [-1,1]:
       rim=path.offset_curve(sign*(half-.259),quad_segs=6,join_style=1)
       rim=rim.difference(plan.buffer(.112)).difference(kerb_limit)
       if other is not None:rim=rim.difference(other.buffer(.476))
       for x,z,ang,w in crossings:
          if path.distance(Point(x,z))<1.13:rim=rim.difference(Point(x,z).buffer(half+2.2))
       for g in linear(rim):
          if g.length<2.672:continue
          shoulder.append(pack(g.simplify(.039).coords))
    for g in linear(v):
       if g.length<4.2:continue
       a=g.simplify(.086)
       paint.append([line['w'],pack(a.coords)])
result=dict(tiles=[[i,j,a]for (i,j),a in out.items()],curbs=[pack(q.simplify(.068).coords) for q in linear(borders) if q.length>.093],paint=paint,shoulder=shoulder,lines=lines,prune=prune,crossings=crossings)
(root/'game/estuary/approaches.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print('Connectors',len(lines),'tiles',len(out),'m2',round(road.area),'regional relocation',len(prune),'paint',len(paint))
