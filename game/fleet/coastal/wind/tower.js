import {K,pi,tau,seq,both,mix,shift,arc,guard,ice,ink,cream,coral,turquoise} from '../tour/kit.js'
const {cos,sin}=Math
const {paint,accent,black,graphite,metal,inlay,chrome,warm,stop,rubber}=K
const body=0xf2f5ed
const caution=0xffb539
const radius=y=>1.627-.01436*y
function tower(b){
 const n=b.steps(72,32,14)
 const line=(y,u,d=0)=>[(radius(y)+d)*sin(u),y,(radius(y)+d)*cos(u)]
 const hoop=(y,d=0)=>seq(n,t=>line(y,t*tau,d))
 const profile=[
  [.304,1.174,paint],[1.174,3.646,0x51b8aa],[3.646,4.613,0x8dd6c4],[4.613,5.427,0xc1e1d6],
  [5.427,12.861,body],[12.861,24.614,body],[24.614,37.868,body],[37.868,46.848,body],
  [46.848,47.621,coral],[47.621,48.011,body],[48.011,48.117,coral],[48.117,50.346,body]
 ]
 for(const [y0,y1,tone] of profile)b.grid([hoop(y0),hoop(y1)],tone)
 b.post(0,50.32,0,1.053,.286,ink,b.steps(36,23,11))
 b.post(0,50.524,0,1.129,.284,inlay,b.steps(36,23,11))
 b.post(0,50.687,0,1.204,.116,paint,b.steps(42,23,11))
 if(b.far)return
 for(const y of [5.427,12.861,24.614,37.868,48.117]){
  b.grid([hoop(y-.039,.006),hoop(y-.012,.029),hoop(y+.036,.028),hoop(y+.049,.006)],0xc1cdd1)
  b.tube(hoop(y,.026),.012,metal,5)
  if(!b.rich)continue
  for(let j=0;j<18;j++){
   const a=tau*(j+.5)/18
   b.rod(line(y,a,.024),line(y,a,.036),.016,inlay,6)
  }
 }
 for(const a of [-.27,.27,pi-.35,pi+.35]){
  b.tube(seq(6,t=>line(mix(5.447,12.829,t),a)),.005,0xe4e9e7,4)
 }
 // Cable lift eyelets and shaft vents on the shaded face.
 for(const s of both){
  const p=(a,y,z)=>line(y,s*(pi*.61+a),z)
  b.grid([1.32,2.27].map(y=>seq(12,t=>p((t-.5)*.386,y,.012))),inlay)
  b.grid([1.367,2.222].map(y=>seq(9,t=>p((t-.5)*.324,y,.021))),ink)
  for(let j=0;j<8;j++){
   const y=1.428+.104*j
   b.grid([0,1].map(t=>seq(6,u=>p((u-.5)*.319,y+.082*t,.086-.056*t))),0xbcd6d6)
  }
  b.post(.527*s,50.017,-.753,.084,.691,metal,9)
 }
 // Curved mast stripes lead naturally into a service plaque on the door.
 b.tube(seq(28,t=>line(4.811,mix(-1.013,1.013,t))),.031,0xe0f8db,7)
 b.box(0,7.116,1.541,1.632,.657,.084,ice,.031)
 b.endSign('windBay',0,7.116,1.588,1.576,.556)
 b.box(0,6.686,1.547,1.312,.156,.092,paint,.011)
 for(const s of both){
  for(const y of [7.357,6.863])b.rod([s*.684,y,1.358],[s*.684,y,1.528],.021,metal,6)
 }
}
function ladder(b){
 const x=.081,z=-5.391,y=50.581
 const at=(u,v,d=0)=>[x+u,y+v,z+d]
 // Walkway along the underside of the nacelle, with an open span for
 // the ladder. The enclosed transfer hatch is behind the lower handrail.
 b.box(0,y-.091,-3.373,1.302,.164,4.77,ink)
 b.box(0,y+.002,-3.373,1.286,.043,4.708,graphite)
 b.box(0,y-.109,-5.749,1.313,.127,.044,caution)
 for(const s of both){
  b.tube([at(.294*s,.018),at(.294*s,3.489),at(.294*s,3.879,.087),
   at(.294*s,3.919,.516),at(.294*s,3.248,.628)],.035,metal,8)
  for(const h of [.31,1.432,2.719])b.rod(at(.291*s,h),at(.291*s,h,.426),.031,inlay,7)
  b.rod(at(.513*s,-.158,.153),at(.463*s,-.616,4.739),.058,metal,7)
  b.rod(at(.513*s,-.158,.153),at(.541*s,.781,.532),.042,metal,7)
  b.rod(at(.513*s,.199,.513),at(.513*s,-.406,2.128),.041,inlay,6)
 }
 for(let j=0;j<12;j++){
  const h=.197+.263*j
  b.rod(at(-.294,h),at(.294,h),.023,j%4?chrome:caution,7)
 }
 if(!b.rich)return
 for(const h of [1.288,1.96,2.671]){
  b.tube(seq(19,t=>at(.423*cos(pi*t),h,-.467*sin(pi*t))),.021,inlay,6)
  for(const s of both)b.rod(at(s*.417,h),at(s*.414,h,.361),.021,inlay,6)
 }
 for(const t of [.189,.5,.811]){
  const p=h=>at(.423*cos(pi*t),h,-.467*sin(pi*t))
  b.rod(p(1.292),p(2.674),.013,inlay,6)
 }
}
function machine(b){
 const shape=[
  [-5.194,1.224,51.053,53.482,.211],[-5.056,1.394,50.924,53.644,.231],
  [-4.702,1.456,50.828,53.724,.292],[-3.821,1.487,50.746,53.781,.31],
  [-1.238,1.508,50.734,53.796,.312],[.869,1.482,50.764,53.711,.302],
  [1.728,1.357,50.813,53.503,.306],[2.226,1.168,50.937,53.272,.333],
  [2.613,.873,51.124,52.911,.334]
 ]
 const profile=b.far?shape.filter((_,i)=>[0,2,5,7,8].includes(i)):shape
 b.loft(profile,ice,b.steps(5,3,1))
 b.rod([0,52.027,2.308],[0,52.008,2.891],.957,ink,b.steps(27,13,6),.931)
 b.box(0,53.822,-3.486,2.086,.111,2.067,ink,.051)
 b.box(0,53.909,-3.552,1.763,.113,1.796,paint,.037)
 for(const s of both){
  const p=(i,y,d=0)=>[s*(profile[i][1]+d),y,profile[i][0]]
  b.grid(profile.map((r,i)=>[p(i,r[2]+.318,.014),p(i,r[2]+.561,.014)]),paint)
  b.grid(profile.map((r,i)=>[p(i,r[2]+.59,.016),p(i,r[2]+.661,.016)]),accent)
  if(b.far)continue
  for(const j of [2,4,5]){
   b.rod(p(j,51.058,.012),p(j,53.35,.012),.013,metal,7)
  }
  b.box(1.53*s,52.573,-1.079,.067,1.272,3.651,body,.033)
  b.sideSign('windBay',s*1.571,52.55,-1.079,3.47,1.163)
  b.box(1.486*s,52.51,-3.891,.067,1.242,1.157,metal,.022)
  b.box(1.522*s,52.508,-3.891,.032,1.157,1.063,ink)
  for(let j=0;j<9;j++){
   b.box(s*1.548,52.046+j*.12,-3.896,.051,.061,1.016,inlay,0,[0,0,-s*.38])
  }
  b.box(s*1.087,53.797,-.112,.123,.174,1.973,metal,.024)
  if(b.rich){
   for(const z of [-1.042,.866]){
    b.tube([[s*.768,53.691,z],[s*.768,53.983,z],[s*1.141,53.973,z],[s*1.141,53.589,z]],.041,inlay,7)
   }
   for(const z of [-4.723,-3.144,-.472,1.301]){
    b.box(s*1.491,51.638,z,.073,.221,.422,ice,.018)
    b.box(s*1.535,51.63,z,.028,.081,.261,ink,.006)
   }
  }
 }
 // Synchronised low-power obstruction lights. Present even at long range.
 for(const s of both){
  b.post(.871*s,53.574,-4.017,.067,.726,graphite,9)
  b.post(.871*s,54.276,-4.017,.163,.072,black,10)
  const lens=b.rich?.132:b.mid?.207:.287
  b.post(.871*s,54.342,-4.017,lens,b.rich?.237:b.mid?.346:.426,stop,13)
  if(b.rich)b.post(.871*s,54.568,-4.017,.119,.032,metal,11)
 }
 if(b.far)return
 b.box(0,52.32,-5.217,1.917,1.629,.062,ink)
 for(let j=0;j<12;j++)b.box(0,51.647+j*.123,-5.261,1.851,.068,.051,inlay,0,[.411,0,0])
 b.box(.747,53.327,-5.213,.544,.291,.068,ink,.016)
 b.endSign('windGrid',.747,53.327,-5.256,.524,.219,-1)
 b.post(.812,53.678,-2.134,.049,1.297,inlay)
 b.post(-.812,53.679,-2.134,.058,1.113,inlay)
 b.tube([[-.812,54.773,-1.851],[-.812,54.773,-2.663]],.027,graphite,8)
 b.face([[-.812,54.862,-2.671],[-.812,54.654,-2.671],[-.812,54.776,-2.331]],coral)
 const fence=(p,q)=>guard(b,[p,shift(p,0,0,(q[2]-p[2])*.5),q],.931,{cables:1,rail:caution,paint:inlay})
 for(const s of both){
  fence([1.126*s,53.744,-4.481],[1.126*s,53.745,.514])
  b.tube([[1.126*s,54.674,-4.481],[.563*s,54.674,-4.481],[.563*s,53.759,-4.481]],.029,caution,6)
 }
 guard(b,[[-1.13,53.741,.521],[0,53.741,.521],[1.13,53.741,.521]],.931,{cables:1,rail:caution})
 ladder(b)
}
export function mast(b){tower(b);machine(b)}
