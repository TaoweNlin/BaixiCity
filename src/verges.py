"""Furniture positions and sight triangles along the agreed street centre lines."""
from pathlib import Path
import json,math,random
from collections import Counter
import shapely as sh
from shapely import Point,box,LineString,Polygon,STRtree
from shapely.ops import unary_union
from shapely.affinity import rotate
root=Path(__file__).resolve().parents[1]/'game'/'estuary'
D=json.loads((root/'drawing.json').read_text('utf8'))
B=json.loads((root/'approaches.json').read_text('utf8'))
motor={'arterial','street','bridge','collector'}
def paved(r):
 w=r['w']
 return 10 if r['k']=='bridge' else w-7.2 if w>=22 else w-6.4 if w>=18 else max(4.5,w-4.7)
class Road:
 def __init__(self,line,no,link=False):
   self.no=no;self.start=0
   self.key=line['name'];self.link=link
   self.path=LineString(line['p' if link else 'points']);self.len=self.path.length
   self.w=(line['w']if link else paved(line))
   self.walk=(line['apron']if link else (line['w']-self.w)/2)
   self.signal=not link and line['k']=='arterial'
   self.canyon=self.w>10.76
   self.safe=self.path.buffer(self.w*.5+.183,quad_segs=4)
   self.bypass=[]
   self.joints=[]
 def orient(self,s):
   path=self.path
   a=path.interpolate(max(s-1.52,0));b=path.interpolate(min(self.len,s+1.52))
   return math.atan2(b.y-a.y,b.x-a.x)
 def at(self,s,d=0):
   p=self.path.interpolate(min(self.len,max(0,s)))
   a=self.orient(s)
   return p.x-d*math.sin(a),p.y+d*math.cos(a),a
 def reserve(self,s,r):
   self.bypass.append((s-r,s+r))
 def empty(self,s,d=0):
   return not any(a-d<s<b+d for a,b in self.bypass)
roads=[Road(q,i)for i,q in enumerate(D['ways']) if q['k'] in motor and q['k']!='bridge']
roads.extend(Road(r,500+i,True)for i,r in enumerate(B['lines'])if r.get('access') or r['w']>7.15)
for i,r in enumerate(roads):
 for j,t in enumerate(roads):
    if j==i:continue
    if r.path.distance(t.path)>.83:continue
    a,b=sh.shortest_line(r.path,t.path).coords
    s=r.path.project(Point(a));v=t.path.project(Point(b))
    ang=abs(math.sin(r.orient(s)-t.orient(v)))
    if ang<.348:continue
    q=(t.w*.5+2.782)/ang
    r.reserve(s,q+1.99)
    r.joints.append([s,t.no,q,r.signal and t.signal])
# Separate foot clearances from verge widths. Trees may shade a bench,
# but their trunks and new kiosks never occupy the same ground.
always=[Polygon(q['outline'],q['holes'])for q in D['houses']+D['icons']]
always+=[r.safe for r in roads]
always+=[LineString(p['points']).buffer(min(1.091,p['w']*.244)) for p in D['ways'] if p['k']not in motor|{'deck'}]
always+=[LineString(h['approach']).buffer(1.253)for h in D['houses'] if len(h['approach'])>1]
always+=[Point(x,z).buffer(.508)for x,z,r,k in D['trees']]
always+=[Polygon(D['inlet']),box(-800,-392,1150,-292),box(-506,56,-411,80),box(625,38,806,84),box(380,24,401,30),box(390,-66.6,408,-61.6),box(-11,4,9,23),box(366,-106,415,-69)]
always+=[Point(*pos).buffer(2.017)for pos in [(-26.56,-653.7),(-26.56,-479.7),(-27.88,-.69),(-320.07,30.65),(-572.12,39.96),(23.37,-185),(155,40),(515,-49.55),(731,80)]]
always+=[Polygon(h['outline'])for h in D['spaces'] if h['k']in ['pool','play','courtball','pitch']]
protected=STRtree(always)
# The lamp and banner share a foundation. Keep future occupancy records
# by 12 m cells so the spacing pass is linear in the number of fixtures.
taken={};output=[];brush=[];paints=[];traffic=[];strips=[];beds=[]
def feet(x,z,w,d,yaw):return rotate(box(x-w*.5,z-d*.5,x+w*.5,z+d*.5),-yaw,origin=(x,z),use_radians=True)
def empty(q,cells=None):
 if len(protected.query(q,predicate='intersects')):return False
 x,z=q.centroid.coords[0]
 for i in range(int(x//12)-1,int(x//12)+2):
    for j in range(int(z//12)-1,int(z//12)+2):
       if any(q.intersects(b)for b in taken.get((i,j),())):return False
 return True
def commit(q):
 x,z=q.centroid.coords[0]
 taken.setdefault((int(x//12),int(z//12)),[]).append(q)
def put(kind,r,s,side,d,w,depth,seed,extra=0):
 x,z,a=r.at(s,side*d)
 if z>=81.6:return False
 yaw=math.atan2(side*math.sin(a),-side*math.cos(a))
 q=feet(x,z,w+.287,depth+.224,yaw)
 if not empty(q):return False
 commit(q)
 output.append([kind,r.no,round(x,3),round(z,3),round(yaw,5),seed,extra])
 return True
for r in roads:
 if r.link:continue
 for s,index,gap,major in r.joints:
   for direction in [1,-1]:
      u=s-direction*gap
      if u<2 or u>r.len-2:continue
      x,z,a=r.at(u)
      L=r.w
      # A stop line and arrows are paired to the inbound half of the road.
      if r.w>6.7:
         dash=s-direction*(gap+2.027)
         if 2<dash<r.len-2:paints.append([r.no,round(dash,3),direction,0])
         u=s-direction*(gap+9.472)
         if 3.4<u<r.len-3.4 and r.empty(u,2.13):paints.append([r.no,round(u,3),direction,1+int(r.canyon)])
      if not major:continue
      placed=False
      for off in [.421,1.55,2.62,3.86,5.26]:
        if placed:break
        # Far-side horizontal head. The housing faces approaching traffic.
        for k0 in [.676,1.261,1.835]:
          v=s-direction*(gap-.848+off)
          x,z,a=r.at(v,-direction*(r.w*.5+k0))
          yaw=math.atan2(-direction*math.cos(a),-direction*math.sin(a))
          b=feet(x,z,.426,.426,yaw)
          # Signs use curb clearances independently of the crossing marking.
          if not empty(b):continue
          commit(b.buffer(.411,quad_segs=3))
          traffic.append([r.no,index,round(x,3),round(z,3),round(yaw,5),int(abs(math.cos(a))>.707)])
          placed=True;break
for r in roads:
 rnd=random.Random(77931+r.no*773)
 for side in [1,-1]:
    spacing=26.225 if r.canyon else 29.927 if r.link else 23.118
    at=(4.42 if side==1 else 14.019)+rnd.random()*6.5
    while at<r.len-4.538:
       k=rnd.randrange(749158)
       ready=False
       for delta in [0,-1.77,1.794,-3.65,4.085,-5.784]:
          s=at+delta
          if s<2 or s>r.len-2 or not r.empty(s,.431):continue
          for step in [.664,1.216,1.717]:
            if step+.222>r.walk:continue
            if put('light',r,s,side,r.w*.5+step,.432,.432,k):ready=True;break
          if ready:break
       at+=spacing+(rnd.random()-.5)*5.672
    if r.link:continue
    for s,j,spread,major in r.joints:
       if major and side<0:continue
       if r.len<74:continue
       v=s+side*(spread+4.114)
       if v<1 or v>r.len-1:continue
       if rnd.random()>.489 and not major:continue
       put('sign',r,v,side,r.w*.5+.543,.284,.284,rnd.randrange(71436),j)
    at=rnd.uniform(11,29)
    while at<r.len-9:
       k=rnd.randrange(99991)
       choice=rnd.random()
       kind,W,depth=rnd.choice([('bench',2.136,.781),('bin',.687,.596),('rack',2.356,1.207),('cabinet',1.207,.716),('pot',2.367,.813)])
       if r.canyon and choice<.381:kind,W,depth='hedge',rnd.uniform(2.821,6.436),.791
       if r.w<6 and kind=='hedge':kind='pot'
       if r.empty(at,W*.5):
          for delta in [0,1.771,-1.862,3.747,-3.384]:
             d=r.w*.5+(.868 if depth<.86 else 1.196)
             if put(kind,r,at+delta,side,d,W,depth,k,round(W,2)):break
       at+=rnd.uniform(15.139,26.431)
    # Continuous tactile spine where the pavement allows it. Pull it back
    # before curb ramps and intersecting tactile routes.
    if r.canyon:
       d=(r.w*.5+r.walk*.74)*side
       s=.28
       while s<r.len-.1:
          end=min(s+4.5,r.len)
          if r.empty((end+s)*.5,(end-s)*.5):
            x,z,a=r.at(s,d);X,Z,A=r.at(end,d)
            strips.append([round(v,3) for v in [x,z,X,Z]])
          s=end
print('Furnishings',len(output),Counter(p[0]for p in output),'signals',len(traffic),'paint',len(paints),'guides',len(strips))
out={'items':output,'arrows':paints,'signal':traffic,'guides':strips}
(root/'verges.json').write_text(json.dumps(out,separators=(',',':')),encoding='utf8')
