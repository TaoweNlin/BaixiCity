from orchard import *
def shadows(p,d):
 p.group('shade')
 # Short ambient shadows keep the map orthographic, including at high buildings.
 for b in d.houses:
  dx=min(5.6,b.h*.155)
  p.area(shift(b.g.buffer(.63,quad_segs=2),dx,dx*1.35),'#344f83',a='opacity=".22"')
  p.area(shift(b.g,.76,.95),'#1f4067',a='opacity=".36"')
 p.end()
def architecture(p,d,detail=True):
 p.group('buildings')
 for i,b in enumerate(d.houses):
  g=b.g;r=rng(b.id+'sky')
  p.group(b.id,f'data-zone="{b.zone}" data-name="{escape(b.name)}" data-use="{b.use}" data-levels="{b.floors}" data-roof="{b.roof}" data-h="{b.h}" class="unit"')
  p.add(f'<title>{b.id} · {escape(b.name)}   /   {b.floors} 层   /   {b.h:g} m</title>')
  glow=types[b.use];col=fills[b.use]
  if '橙翼' in b.name:glow='#ff7633'
  p.area(g,col,'#25486d',.64,'class="shell"')
  inset=g.buffer(-.88,quad_segs=2,join_style=2)
  p.area(inset,glow,'#466376',.22,'class="accent"')
  inner=g.buffer(-1.72,quad_segs=2,join_style=2)
  if detail and not inner.is_empty:
   x,z,l,w,a=block_fit(g)
   p.group('','class="roof"')
   if b.roof in ('hip','shed','gable'):
    rc=r.choice(['#69bad4','#f7bf6c','#fc8c67','#68c3cd','#fda973','#94abd0'])
    if b.use=='工业':rc=r.choice(['#b5d6f6','#89accc','#d2e4ef'])
    p.area(inset,rc,'#486080',.32)
    p.clip(b.id,inset)
    p.loc(x,z,a)
    if b.roof=='shed':
     n=math.ceil(l/6.5);step=l/n
     for j in range(n):
      t=-l/2+j*step
      p.rect(t,-w*.5,step*.58,w,'#fff',a='opacity=".43"')
      p.rect(t+step*.7,-w*.5,step*.3,w,'#1354a1',a='opacity=".27"')
      p.line([(t,-w*.5),(t,w*.5)],'#fff',.24)
    else:
     p.rect(-l*.5,0,l,w*.5,'#293d88',a='opacity=".24"')
     for off in [-1,1]:
      if b.roof=='hip':
       for sign in [-1,1]:p.line([((l-w)*.5*off,0),(l*.5*off,w*.5*sign)],'#fff2d4',.28)
     p.line([(-l/2,0),(l/2,0)],'white',.53)
    p.end();p.end()
   elif b.roof=='dome':
    p.area(inner,'url(#glass)')
    for j in range(1,3):p.area(inner.buffer(-j*w*.12),'none','white',.38)
    p.dot(x,z,1.7,'#dbfbff',blue,.38)
   else:
    skin={'tower':'#ecf7ff','flat':'url(#cover)','green':'url(#greenroof)','glass':'url(#glass)'}.get(b.roof,col)
    p.area(inner,skin,'white',.45)
    p.clip(b.id,inner)
    p.loc(x,z,a)
    if b.roof=='glass':
     for j in np.arange(-l*.5,l*.5,3.35):
      p.line([(j,-w*.5),(j,w*.5)],'#c2f1ff',.36)
     p.area([(-.42*l,-.5*w),(-.28*l,-.5*w),(-.14*l,.5*w),(-.31*l,.5*w)],'white',a='opacity=".28"')
    if b.roof=='green':
     p.line([(-l*.5,-w*.24),(-l*.175,w*.12),(l*.29,-w*.15),(l*.5,-w*.02)],'white',1.2)
     for j in range(max(2,round(l*.24))):
      dx=r.uniform(-l*.47,l*.47);dz=r.choice([-.26,.26])*w+r.uniform(-1.5,1.5)
      p.dot(dx,dz,r.uniform(.76,1.67),r.choice(['#54b779','#43c690','#b0ea5c','#d0eb7e','#ffd4bb']),'#62b889',.2)
    if b.roof=='tower' or '百货'in b.name:
     p.rect(-l*.34,-w*.31,l*.67,w*.62,'#85b2d3',ink,.25,min(w*.14,3))
     p.rect(-l*.34,-w*.37,l*.61,w*.60,'#fff',blue,.35,min(w*.13,3))
     p.rect(-l*.27,-w*.32,l*.48,w*.45,'url(#glass)',k=w*.11)
     p.line([(-.17*l,-w*.14),(.18*l,-w*.14)],'#ccfcff',.35)
    if b.roof=='flat' and w>8:
     p.rect(-.26*l,-.26*w,.31*l,.25*w,'#bac7db','#7497a6',.14,.28)
     for j in range(max(1,int(l*.19))):
      p.rect(-.26*l+1.6*j,-.27*w,1.35,.18*w,'#516d91','#fff',.16)
     if b.use not in ('工业','设施'):p.rect(.10*l,-.1*w,l*.21,w*.28,'#f5f9fa','#557286',.25,.73)
    if max(w,l)>11 and '钟楼'not in b.name:
     j=min(3,max(1,round(l/25)))
     for k in range(j):
      u=l*.26-k*2.4;v=w*.19
      p.rect(u-1,v-1,2.04,2.1,'#e7f2fa','#50799a',.18,.19)
      p.dot(u,v,.64,'#7092aa','#cbf1fa',.15)
    p.end();p.end()
   if '钟楼' in b.name:
    p.dot(x,z,min(w*.44,5),'#1f7a9f','white',.6)
    p.dot(x,z,min(w*.25,3),'#11d8e6','#265582',.3)
    p.dot(x,z,.8,'#ffe298','#fff',.28)
   if b.name.startswith('橙翼'):
    for j in range(3):
     t=-9+j*9;pt=(x+t,z)
     if not g.contains(Point(pt)):continue
     p.loc(x+t,z,-23+t*2)
     p.area('M-5 -9 Q0 -3 5 -7 L5 9 Q0 5 -5 9Z','url(#canopy)','white',.5)
     p.line([(-5,-9),(5,9)],'#fff',.36)
     p.end()
   p.end()
  p.end()
 p.end()
 p.group('doors')
 for b in d.houses:
  a,bz=b.entry;dx,dz=b.normal
  p.loc(a,bz,math.degrees(math.atan2(-dx,dz)))
  p.rect(-1.72,-.16,3.44,.8,ink,k=.12)
  p.area([(-1.42,2.45),(0,.5),(1.42,2.45)],'#f54b21','white',.3)
  p.end()
 p.end()
def cityart(d):
 p=Pen()
 sea_layer(p,d);terrain(p,d)
 harbour(p,d);street_layer(p,d);walk_layer(p,d)
 shadows(p,d);icons(p,d);trees(p,d);architecture(p,d)
 # The commercial LED sail sits proud of the white volumes.
 p.group('signage')
 for s in d.icons:
  if '虎鲸'in s.name:p.area(s.g,'#0977e4','#beffff',.4)
  if '橘翼'in s.name:p.area(s.g,'url(#canopy)','#fff',.37)
 p.end()
 decks(p,d);tram_layer(p,d)
 return p
if __name__=='__main__':
 d=load();approaches(d);prepare(d);planting(d)
 p=cityart(d)
 p.save(root/'check/proto.svg',3950,1730,'-810 -706 1975 865')
 print(len(d.houses),len(d.forest),len(p.v))
