from paper import *
def sea_layer(p,d):
 p.group('sea')
 p.rect(-1200,-950,2750,1300,'#cfe7e5')
 p.area(sea.union(inlet),'url(#lagoon)')
 p.area(riverAll,'#36c4e2')
 for v in [sea.union(inlet),riverAll]:
  for k,A in [(9,.33),(21,.26),(28,.12)]:
   p.area(v.difference(v.buffer(-k)),'#b7fef1',a=f'opacity="{A}"')
  p.line(v.exterior,'#daffff',2)
  p.line(v.buffer(-3).boundary,'#dcfffe',.4,a='opacity=".85"')
  p.line(v.buffer(1.2).boundary,'#459da9',1.25)
 r=rng('朝汐');waves=[[]for _ in range(4)]
 for k in range(4100):
  x=r.uniform(-905,1252);z=r.uniform(-392,-265)if k<1830 else r.uniform(84,175)if k<3800 else r.uniform(-104,80)
  if 3800<=k:x=r.uniform(168,245)
  a=r.uniform(.6,6);b=r.randrange(4)
  if not any(g.contains(Point(x,z))for g in (riverAll,sea,inlet)):continue
  waves[b].append(f'M{fmt(x)} {fmt(z)}l{fmt(a)} {fmt(r.uniform(-.5,.4))}')
 for c,w,v in zip(['#ffffff','#c2fff8','#028fae','#f6fff6'],[.3,.42,.5,.8],waves):p.line(''.join(v),c,w,a='opacity=".48"')
 # Stone revetments. Break the cove and slipway clear of the pedestrian edge.
 for q in [2,3]:
  pts=[(x,row[q])for row in cross for x in [row[0]]]
  p.line(pts,'#43798b',1.05);p.line(pts,'#ecfffe',.46)
 p.area(dry,'#edf0ed','#24677e',.7)
 p.area(south.intersection(box(-800,20,620,84)),'#f8edde')
 p.area(north.intersection(box(-800,-696,-285,-422)),'#d9f1ce')
 p.area(south.intersection(box(620,-268,918,84)),'#e0e8ed')
 p.line([(-800,84),(162,84)],'#6b8d99',1.2)
 p.line([(253,84),(943,84)],'#6b8d99',1.2)
 p.line(inlet.exterior.intersection(site),'#306680',1.6)
 p.end()
def terrain(p,d):
 p.group('public-spaces')
 fill={'garden':'#ade3b6','park':'#b3e9b1','sand':'url(#sand)','play':'#ffce7e','terrace':'url(#terrazzo)','campus':'#d5eee2','court':'url(#plaza)','square':'url(#terrazzo)','plaza':'url(#plaza)','parking':'#adc5ce','yard':'url(#work)','field':'url(#field)','orchard':'#a6d58b','grove':'#94d49c','pool':'url(#pool)','pitch':'#5cc98e','courtball':'#ff9d60','platform':'#d1dfea','paving':'url(#pave)','dock':'url(#pier)'}
 for j,item in enumerate(d.spaces):
  g,k=item.g.intersection(dry),item.k
  if g.is_empty:continue
  p.area(g,fill[k],'#469787' if k in ('park','garden','field','grove')else '#94abb1',.28)
  if k=='terrace':
   for n in [1,1.7,2.4]:p.area(g.buffer(-n),'none','#c3a583',.18)
  elif k=='play':
   p.area(g.buffer(-1),'#ffc96b','#fff8c2',.5)
   p.area(g.buffer(-3),'#fa816c','#f9a075',1)
   for point in ps(g.buffer(-3.5)):
    x,z=point.representative_point().coords[0];p.dot(x,z,1.7,'#82dcf7','white',.5)
  elif k=='pool':p.area(g.buffer(-.85),'none','#ddffff',.45)
  elif k in ('courtball','pitch'):playfield(p,g,k)
  elif k=='parking':parking(p,item)
 p.end()
def playfield(p,g,k):
 if g.area<20:return
 p.area(g,'#ff9964'if k=='courtball'else '#53c788','#fff',.45)
 x,z,l,w,a=block_fit(g);l-=1.7;w-=1.7
 if w<=0:return
 p.loc(x,z,a)
 p.rect(-l/2,-w/2,l,w,'none','#fff',.33)
 p.line([(0,-w/2),(0,w/2)],'#fff',.33)
 p.dot(0,0,w*.135,'none','#fff',.29)
 for off in [0,180]:
  p.loc(0,0,off)
  p.rect(-l/2,-w*.19,l*.165,w*.38,'#2fa3ba'if k=='courtball'else '#82da99','#fff',.29)
  if k=='courtball':
   p.dot(-l*.335,0,w*.085,'none','#fff',.28)
   p.line(arc(-l*.5,0,w*.419,-90,90,21),'#fff',.3)
  else:p.rect(-l*.5-.25,-w*.09,.75,w*.18,'#effeff',ink,.2)
  p.end()
 p.end()
def car(p,x,z,ang=0,color='#fff',size=1):
 p.loc(x,z,ang,size)
 p.rect(-1.7,-.42,4.35,1.98,'#30476a',k=.6,a='opacity=".26"')
 p.rect(-2.15,-.94,4.3,1.88,color,'#3b5370',.16,.46)
 p.rect(-1.74,-.79,2.93,1.58,'#34628a',k=.37)
 p.rect(-1.25,-.69,1.77,1.38,color,k=.28)
 p.line([(.76,-.64),(.98,.28)],'#78d5e6',.21)
 p.end()
cars=['#fff','#d9f0fb','#fb7f54','#b9d7e6','#547bb0','#fbfcff','#ceebf4','#edbf51','#f64b71']
def parking(p,obj):
 g=obj.g;x,z,l,w,ang=block_fit(g);r=rng(obj.name)
 if l<4 or w<2:return
 p.loc(x,z,ang)
 for t in [-w/2+2.8,w/2-2.8] if w>15 else [0]:
  for j in range(int(l/2.8)):
   xc=-l/2+1.5+2.8*j
   p.line([(xc-1.35,t-2.35),(xc-1.35,t+2.35),(xc+1.32,t+2.35)],'#f5fbff',.19)
   if r.random()<.60:car(p,xc,t,r.choice([90,-90]),r.choice(cars),.93)
 p.end()
def boat(p,x,z,length=14,w=4,ang=0,colour='#35b7d0',ferry=False):
 p.loc(x,z,ang)
 p.loc(length*.037,w*.22)
 p.area([(-length*.49,-w*.46),(0,-w*.53),(length*.5,0),(0,w*.5),(-length*.49,w*.5)],'#006b9c',a='opacity=".38"')
 p.end()
 p.area([(-length*.5,-w*.45),(-length*.45,-w*.5),(length*.22,-w*.5),(length*.41,-w*.28),(length*.5,0),(length*.41,w*.28),(length*.22,w*.5),(-length*.45,w*.5),(-length*.5,w*.45)],'#f7fcff','#2d729b',.34)
 p.rect(-length*.43,-w*.37,length*.64,w*.74,colour,k=w*.16)
 p.rect(-length*.27,-w*.34,length*.50,w*.68,'#295c83',k=w*.14)
 p.rect(-length*.25,-w*.30,length*.37,w*.60,'#f4feff',k=w*.08)
 if ferry:
  for q in [-.17,-.05,.07]:p.rect(q*length,-w*.225,length*.065,w*.45,colour,k=.4)
 else:p.line([(-length*.14,-w*.28),(-length*.14,w*.28)],'#87eaf6',.31)
 p.end()
def harbour(p,d):
 p.group('maritime')
 for a,b in [(-558,-394),(-40,0),(664,784),(796,869)]:p.rect(a,83,b-a,4,'#d0dbda','#6c959f',.5)
 # Open fairway in the centre of the inlet and mooring fingers at the sides.
 for x,z,w,h in [(162,-46,3.5,94),(249.5,-45,3.5,89),(162,-49,17,3),(236,-48,17,3)]:
  p.rect(x,z,w,h,'url(#pier)','#458393',.5,.4)
 for i,z in enumerate([-27,-6,19,38]):
  for x,sign in [(165,1),(250,-1)]:
   p.rect(x if sign>0 else x-15,z,15,1.7,'#eed6ae','#5c8d9f',.34,.6)
   if not(sign==1 and i==1):boat(p,x+8.2*sign,z-3.8,12.8,3.9,-90*(sign-1),['#fc8851','#398fc4','#ffb64b','#46cbdd'][i])
   if sign<0 and i%2==1:boat(p,x-8,z+3.9,11,3,180)
 boat(p,201,15,10.4,3.8,100,'#ff7248')
 # The external piers are only context, outside the counted study site.
 for x,dep in [(-458.5,37),(825,34),(-12,27),(510,31),(-560,24)]:
  p.rect(x-3,82,6,dep,'url(#pier)',ink,.45)
  p.rect(x-14,81+dep,28,5,'#fff2d5','#547383',.55,.6)
  for a in [-12,12]:p.dot(x+a,83+dep,.72,orange)
 boat(p,-457,128,29,7.2,5,'#ffad3f',True)
 boat(p,818,128,43,10,0,teal,True)
 boat(p,847,115,19,6,-50,blue)
 for x in [-39,-27,2,16]:boat(p,x,100,16,4.2,-90,orange if x==-27 else '#4acbe6')
 for x in [677,691]:p.rect(x-1,84,2,27,'#496b87','#284470',.28)
 boat(p,684,104,23,8.2,90,orange,True)
 p.rect(706,86,76,6,'#adb8ce',ink,.4)
 boat(p,744,106,76,16,0,'#057f9a',True)
 for j in range(6):
  for k in range(3):
   p.rect(724+j*6.7,101+k*3.5,6.2,3,['#e77748','#155f97','#f9b948','#3fc4bc'][(j+k)%4],ink,.23)
 for x in [-584,131,534,943]:
  p.rect(x-13,-395,26,6,'#9eb8c7','#477f98',.45)
  p.rect(x-2,-391,4,9,'#ffedcc','#6496a0',.45)
  p.rect(x-13,-384,26,4,'url(#pier)','#277486',.35)
 for x,z,a in [(-338,-339,2),(72,-369,174),(572,-321,-3),(876,-364,182)]:
  boat(p,x,z,26,6.3,a,orange if a<10 else '#148add',True)
  q=1 if a<10 else -1
  for s in (-1,1):
   for j in range(2):
    p.line([(x-13*q,z+s*2),(x-21*q,z+s*(5+j)),(x-32*q,z+s*(5.5+j+1)),(x-49*q,z+s*(7+2*j))],'#e6fffb',.8-j*.45,a='opacity=".75"')
 p.end()
