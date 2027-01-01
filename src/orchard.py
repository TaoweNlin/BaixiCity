from streets import *
def planting(d):
 areaTrees=[a for a in d.spaces if a.k in ('park','grove','garden','campus','orchard')]
 other=[a.g for a in d.spaces if a.k in ('pool','courtball','pitch','parking','yard','play','paving','dock','field','plaza','terrace','platform')]
 index=sh.STRtree([i.g for i in d.icons]+[i.g for i in d.houses]+[d.asphalt,wet,tram(d).buffer(1.2)]+other)
 fixed=sh.STRtree([i.g for i in d.houses]+[d.asphalt,wet,tram(d).buffer(1)]+[a.g for a in d.spaces if a.k in ('pool','pitch','courtball','parking')]+[i.g for i in d.icons if i.k not in ('planter','bench')])
 walks=sh.STRtree([i.surf for i in d.ways if i.k not in motor]+[line(i.approach).buffer(.7)for i in d.houses if i.approach])
 trees=[];grid=defaultdict(list)
 def put(x,z,r,k,f=False,avenue=False):
  key=(math.floor(x/9),math.floor(z/9))
  if x<-798 or x>1148 or z<-694 or z>82:return
  pt=Point(x,z)
  if len((fixed if f else index).query(pt,predicate='dwithin',distance=.46 if f else r*(.44 if avenue else .68))):return
  if len(walks.query(pt,predicate='dwithin',distance=.15 if f else .54)):return
  for a in range(key[0]-1,key[0]+2):
   for b in range(key[1]-1,key[1]+2):
    for X,Z,R in grid[a,b]:
     if math.hypot(X-x,Z-z)<(r+R)*.88:return
  grid[key].append((x,z,r));trees.append([round(x,2),round(z,2),round(r,2),k])
 for x,z,r,k in d.trees:put(x,z,r,k,True)
 r=rng('Eglantine')
 for road in d.ways:
  if road.k not in motor or road.k=='bridge' or road.w<11.5:continue
  for side in [1,-1]:
   for j in np.arange(6.4,road.g.length-1,12.4 if road.w>=18 else 15.1):
    pos=road.g.interpolate(j)
    a=math.radians(curveat(road.g,j))
    off=(road.w/2-.86)*side
    x=pos.x-math.sin(a)*off;z=pos.y+math.cos(a)*off
    if any(abs(x-m)<11 and abs(z-n)<11 for m,n in d.junctions):continue
    typ='pink' if 255<x<552 and z>-280 else 'palm'if z>9 else 'pine'if x<-340 and z<-517 else 'tree'
    put(x,z,r.uniform(2.3,3.6),typ,avenue=True)
 for x in np.arange(-792,1146,10.4):
  k=round((x+1150)/10)
  for z in [cross[k][2]-13,cross[k][3]+11.3,73.1]:
   if any(abs(x-b)<11 for b in bridges)or z>40 and 623<x<815:continue
   put(x,z,r.uniform(2.1,3.55),'pink'if 111<x<534 and z<0 else 'palm'if z>0 else 'tree')
 for a in areaTrees:
  mn,q,mx,b=a.g.bounds
  orch=a.k=='orchard'
  step=7.7 if orch else 5.55
  for x0 in np.arange(mn+2,mx,step):
   for z0 in np.arange(q+2,b,step):
    if not orch and r.random()<.26:continue
    x=x0 if orch else x0+r.uniform(-2,2);z=z0 if orch else z0+r.uniform(-2,2)
    if not a.g.contains(Point(x,z)):continue
    k='pink'if 367<x<576 and z>-265 else 'pine'if x<-350 and z<-493 else r.choice(['tree','tree','tree','pink','pine'])
    put(x,z,r.uniform(2.35,3.1)if orch else r.uniform(2.3,4.7),k)
 # Only plant a small fraction of non-paved pockets, keep yards clear.
 for h in d.houses:
  if h.use in ('工业','交通','设施')or h.g.area<100:continue
  for i in range(min(13,int(h.g.length/12))):
   u=h.g.exterior.interpolate(r.random(),normalized=True);x=u.x+r.uniform(-8,8);z=u.y+r.uniform(-8,8)
   put(x,z,r.uniform(1.8,3.7),'pink'if (247<x<560 and z>-266) or i%7==0 else 'tree')
 d.forest=trees
 return trees
def trees(p,d):
 p.group('canopy')
 r=rng('色相')
 for x,z,R,k in d.forest:
  n={'pink':2,'palm':3,'pine':5}.get(k,r.choice([0,1,4]))
  p.add(f'<use xlink:href="#tree{n}" transform="translate({x} {z}) scale({R})"/>')
 p.end()
def icons(p,d):
 p.group('fixtures')
 r=rng('fixtures')
 for j in d.icons:
  g=j.g;k=j.k
  x,z,l,w,angle=block_fit(g)
  p.area(shift(g,.73,1),'#284570',a='opacity=".25"')
  if k in ('pergola','stall','container','bus'):
   c='#ff8136' if '橘翼'in j.name else '#38b5e4'if k=='bus' else r.choice(['#ffa142','#ff6b67','#46bcd3','#6d93ee','#fbd053','#f26b9f'])
   if k=='bus'and '泊位'in j.name:
    p.loc(x,z,angle)
    p.rect(-l/2,-w/2,l,w,c,ink,.34,.81);p.rect(-l*.39,-w*.425,l*.79,w*.85,'#ecfafa',k=.44)
    p.rect(-l*.2,-w*.26,l*.22,w*.51,'#788da3',k=.2)
    p.line([(l*.34,-w*.36),(l*.34,w*.36)],'#175584',.54);p.end()
   else:
    p.area(g,c,'#375169',.32)
    p.area(g.buffer(-.34),'none','#fff',.21)
    if k=='container' or k=='stall':
     p.loc(x,z,angle)
     for t in np.arange(-l/2+.36,l/2-.21,.52 if k=='container'else 1.12):p.line([(t,-w*.43),(t,w*.43)],'#fff',.15 if k=='container'else .53,a='opacity=".8"')
     p.end()
  elif k in ('silo','fountain','pool','tank','planter'):
   c={'silo':'#ff7440','fountain':'#3bd6fd','pool':'#3ac7e9','tank':'#acbbc8','planter':'#5cca7d'}[k]
   p.area(g,c,ink,.38);p.area(g.buffer(-.55),'none','white',.22)
   if k=='fountain':
    p.dot(x,z,w*.21,'#d4faff','white',.25)
    for i in range(8):p.dot(x+w*.32*math.sin(i*.785),z+w*.32*math.cos(i*.785),.45,'white')
  elif k=='courtball':playfield(p,g,k)
  elif k=='wheel':
   p.loc(x,z,angle)
   p.rect(-l*.5,-w*.19,l,w*.38,'#ffffff',ink,.44,2)
   for offset in [-1,1]:
    p.line([(-l*.26,w*.46*offset),(0,0),(l*.26,w*.46*offset)],orange,2)
    p.line([(-l*.5,w*.12*offset),(l*.5,w*.12*offset)],'#ff6a28',.8)
   for i in range(17):p.rect(-l*.49+(l*.98/16)*i-1,-1.55,2,3.1,['#ff7739','#ffad36','#fb7654','#39cfe4'][i%4],ink,.17,.55)
   p.dot(0,0,2.5,'white',orange,.9);p.end()
  elif k=='crane':
   p.area(g,'#e98143',ink,.56)
   for i in [-1,1]:p.line([(x+i*3,z-12),(x+i*1.7,z+38)],'#ff8b40',1.7)
   p.rect(x-4,z-13,8,16,'#fff1cb',ink,.39,1)
   for t in range(9):p.line([(x-1.6,z+4+t*3),(x+1.6,z+4+t*3)],'#d14023',.78)
  elif k=='sculpture':
   p.area(g,'#faf8ff',ink,.33)
   p.area(g.buffer(-.5),'url(#canopy)')
  else:p.area(g,{'stage':'#157cd0','pier':'#6f8aa2','bench':'#b7865a','bleacher':'#fff3da'}.get(k,'#cb956d'),'#546980',.3)
 p.end()
