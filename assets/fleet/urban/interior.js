import {K,pi,hp,tau} from '../surface.js'
import {seq,shift,mix,cubic} from '../detail.js'
import {driver} from '../motors.js'

const {black,graphite,metal,chrome,slate,paint,marker,accent,vinyl,amber,rim,guide,warm,rubber}=K
const ends=[-1,1],ice=0xe6e9da,frame=0x315063,grip=0xecaa42
// The cushion and the back share the same bent plywood seat pan. The cover
// has separate turned edges, piping, grab rail and a concealed cross-member.
function bucket(b,x,z,yBase,orientation,priority,raised=false){
 const dense=b.high,hero=dense&&(priority||Math.abs(z-.412)<.03),steps=hero?24:dense?14:6
 const p=(u,v,d)=>[x+u,yBase+v,z+orientation*d]
 const cover=priority?K.fabricRed:K.fabricSea
 const shape=[
  [.326,.352,.189,.014],[.368,.407,.211,.026],[.431,.411,.214,.036],[.455,.393,.214,.041],
  [.451,.339,.214,.041],[.435,.174,.216,.037],[.428,.095,.217,.036],[.45,.064,.217,.036],
  [.531,.047,.216,.037],[.721,.042,.218,.047],[.81,-.012,.212,.052],[.891,-.016,.194,.046],[.925,-.027,.167,.026]
 ]
 const evalP=([y,d,w,k],t,inner)=>{
  const u=t*2-1,s=Math.sin(hp*u)
  const height=k*(1-Math.cos(hp*u)),tilt=Math.min(1,Math.max(0,(y-.464)/.107))
  const lower=.044+.012*tilt
  return p(s*w,y+(height-(inner?0:lower))*(1-tilt),d+(height-(inner?0:lower))*tilt)
 }
 const rowAt=t=>{
  const seg=t*(shape.length-1),k=Math.min(shape.length-2,Math.floor(seg)),u=seg-k
  const x0=Math.max(0,k-1),x3=Math.min(shape.length-1,k+2)
  return shape[k].map((a,i)=>{
   const last=shape[x0][i],next=shape[k+1][i],after=shape[x3][i]
   return a+.5*u*(next-last+u*(2*last-5*a+4*next-after+u*(-last+3*a-3*next+after)))
  })
 }
 const rows=dense?seq(hero?36:20,rowAt):shape.filter((p,k)=>[0,1,3,5,7,8,10,12].includes(k))
 const surface=(row,t,front)=>{
  const p=evalP(row,t,front)
  if(front&&dense){
   const lift=(row[0]-.41)/.19,back=Math.min(1,Math.max(0,lift))
   const fold=Math.sin(pi*t)**2*(.009+.003*Math.cos(pi*t*12))
   const rim=Math.sin(pi*t)**16*.004
   p[1]+=(fold-rim)*(1-back)
   p[2]+=(fold-rim)*back*orientation
  }
  return p
 }
 const front=rows.map(row=>seq(steps,t=>surface(row,t,true)))
 const rear=rows.map(row=>seq(steps,t=>surface(row,t,false)))
 const outer=frame
 b.grid(front,cover,orientation>0)
 b.grid(rear,outer,orientation<0)
 for(const idx of [0,steps]){
  const edge=front.map((v,j)=>[v[idx],rear[j][idx]])
  b.grid(edge,outer)
  if(dense){
   b.wire(edge.map(p=>p[0]),.0051,priority?0xff9c82:0x48adaf,hero?6:4)
   const lateral=idx>0?.182:.818
   b.wire(rows.map(row=>shift(surface(row,lateral,true),0,.0016,orientation*.0014)),.0018,priority?0xbd5566:0x22657b,4)
   if(hero){
    for(let j=0;j<17;j++){
     const t=.36+j*.036
     const seam=u=>shift(surface(rowAt(t+u),lateral+.011,true),0,.0024,orientation*.0016)
     b.rod(seam(0),seam(.016),.0013,priority?0xfc9c9b:0x6ca9ad,4)
    }
   }
  }
 }
 for(const i of [0,rows.length-1])b.grid([front[i],rear[i]],outer)
 b.box(...p(0,.319,.157),.338,.049,.302,slate)
 if(!raised)b.box(...p(0,.154,.146),.036,.308,.064,metal)
 if(dense&&!raised){
  b.box(...p(0,.012,.146),.111,.022,.184,frame,.006)
  for(const s of ends)b.box(...p(s*.134,.289,.158),.025,.051,.302,graphite)
 }
 const handle=[]
 for(const s of ends){
  const elbow=seq(hero?9:dense?5:2,t=>p(s*(.102+.052*Math.cos(t*hp)),.958+.055*Math.sin(t*hp),-.048))
  const wing=[p(s*.156,.858,-.041),p(s*.154,.937,-.046),...elbow]
  if(s<0)handle.push(...wing)
  else handle.push(...wing.reverse())
 }
 b.wire(handle,.014,priority?grip:metal,hero?12:dense?8:4)
 if(dense){
  b.rod(p(-.098,1.013,-.048),p(.098,1.013,-.048),.019,priority?grip:frame,hero?15:8)
  b.box(...p(0,.581,-.017),.301,.057,.045,frame)
  if(priority){
   b.box(...p(0,.707,-.048),.268,.119,.02,graphite,.008)
   b.endSign('cloth',x,yBase+.706,z-orientation*.061,.243,.086,-orientation)
  }
  for(const s of ends){
   b.rod(p(s*.102,1.013,-.048),p(s*.091,1.013,-.048),.0196,metal,10)
   b.rod(p(s*.155,.844,-.043),p(s*.155,.913,-.043),.022,frame,9)
   if(hero){
    b.rod(p(s*.155,.912,-.043),p(s*.155,.918,-.043),.023,chrome,10)
    b.rod(p(s*.123,.849,-.041),p(s*.123,.849,-.073),.0095,metal,9)
    for(let j=0;j<6;j++)b.rod(p(s*(.029+.011*j),1.013,-.048),p(s*(.031+.011*j),1.013,-.048),.0196,priority?0xe4a344:slate,12)
   }
  }
 }
}

function stanchion(b,x,z,start,ceiling=2.374){
 const at=y=>[x,y,z]
 b.rod(at(start),at(ceiling),.018,grip,b.high?12:7)
 for(const y of [start+.037,ceiling-.034]){
  b.rod(at(y-.032),at(y+.032),.033,graphite,b.high?10:6)
  if(b.high)b.rod(at(y-.008),at(y+.008),.036,chrome,9)
 }
}
function strap(b,x,z,y){
 const at=(t,d=0)=>[x+.039*Math.sin(1.177*z)*t,y-t,z+d]
 b.wire([at(.018),at(.109),at(.199,-.067),at(.218,-.058),at(.218,.052),at(.2,.069),at(.11)],.012,grip,b.high?6:4)
 b.box(...at(.069),.026,.128,.044,slate)
 b.box(...at(.005),.049,.041,.067,metal)
 if(b.high)b.rod(at(.216,-.05),at(.216,.053),.014,K.vinyl,8)
}
function cab(b,g,variant){
 const x=.644,seat=3.592,base=.921
 const wheel=[x+.013,1.266,4.251]
 b.box(.654,.412,3.928,1.049,.171,1.463,slate,.033)
 b.box(.644,.627,seat+.203,.273,.341,.311,graphite,.028)
 b.box(x,.943,seat+.199,.494,.163,.486,vinyl,.054)
 b.box(x,1.221,seat-.02,.496,.686,.143,vinyl,.044,[-.138,0,0])
 b.box(x,1.621,seat-.066,.312,.178,.166,graphite,.055)
 b.box(x,.638,4.579,.926,.421,.219,graphite)
 b.box(x,1.093,4.576,.956,.322,.478,slate,.046)
 b.box(x,1.237,4.534,.604,.208,.266,graphite,.034,[-.147,0,0])
 b.endSign('speed',x,1.248,4.387,.401,.117,-1,true)
 b.rod([wheel[0],.647,4.419],wheel,.058,rubber,10)
 const ring=(u,rad=.196,off=0)=>[wheel[0]+Math.cos(u)*rad,wheel[1]+Math.sin(u)*rad*.671+off,wheel[2]+Math.sin(u)*rad*.741]
 b.wire(seq(b.high?44:20,t=>ring(t*tau)),.017,rubber,b.high?11:6)
 for(const a of [pi,0,1.5*pi])b.rod(wheel,ring(a),.023,graphite,9)
 b.box(...wheel,.141,.073,.079,vinyl,.021,[-.557,0,0])
 if(b.high){
  for(const s of ends){
   for(let j=0;j<5;j++){
    const X=x+s*(.323+.034*(j%2)),z=4.494+.034*j
    b.box(X,1.262,z,.03,.018,.023,j===0?K.red:slate,.004)
   }
   b.rod([x+s*.231,1.031,seat+.069],[x+s*.231,1.03,seat+.338],.039,vinyl,12)
   const hip=[x+s*.127,base+.153,seat+.16],knee=[x+s*.151,.901,seat+.574]
   b.rod(hip,knee,.098,0x344764,16,.082)
   b.rod(knee,[x+s*.136,.563,seat+.643],.076,0x28394e,16,.036)
   b.box(x+s*.133,.55,seat+.729,.115,.103,.193,rubber,.027)
  }
 }
 driver(b,seat,base,4.54,1.27,variant,true,x)
 // A divider behind the operator, with upper glass and a timetable.
 b.box(.687,.918,3.317,1.047,1.111,.038,frame,.012)
 g.face([[.183,1.447,3.311],[1.167,1.447,3.311],[1.167,2.29,3.311],[.183,2.29,3.311]],slate)
 b.endSign('portal',.683,1.176,3.29,.716,.221,-1,true)
 b.box(.672,2.311,3.313,1.032,.041,.039,metal)
 stanchion(b,.168,3.311,.364)
 b.wire([[.149,.439,3.352],[.149,1.169,3.352],[.151,1.19,3.581],[.153,1.19,3.995],[.154,.384,4.001]],.019,grip,9)
 // Card reader with a raised NFC pad on the boarding side.
 b.rod([-.121,.333,4.187],[-.121,1.209,4.187],.036,metal,11)
 b.box(-.117,1.195,4.187,.169,.289,.244,grip,.038)
 b.box(-.199,1.261,4.184,.029,.122,.181,graphite,.011)
 b.sideSign('portal',-.215,1.266,4.183,.157,.059,true)
 b.rod([-.197,1.133,4.184],[-.211,1.133,4.184],.051,black,18)
 b.rod([-.209,1.133,4.184],[-.214,1.133,4.184],.034,marker,16)
 b.rod([-.215,1.133,4.184],[-.218,1.133,4.184],.026,black,14)
 // Interior mirror and camera in the upper corner of the windscreen.
 b.rod([.311,2.46,4.513],[.311,2.193,4.608],.017,black,8)
 b.box(.311,2.155,4.61,.353,.118,.049,graphite,.022,[.114,-.216,0])
 b.box(.311,2.153,4.589,.326,.093,.016,K.mirror,.009,[.114,-.216,0])
}

export function outfitBus(b,g,{axle,ports,edge,variant}){
 // Keep the loading plane out of both tyre envelopes, including the
 // full front steering lock. Aisle centre and side wings are independent.
 const frontFloor=.35,rearFloor=.631
 b.box(0,.323,1.338,1.108,.054,6.968,K.coachFloor)
 b.box(0,.534,-3.464,1.122,.192,2.885,K.coachFloor)
 for(const [a,d,y] of [[-4.88,-3.159,rearFloor],[-1.997,1.98,frontFloor],[3.151,4.74,frontFloor]]){
  for(const s of ends)b.box(s*.86,y-.034,(a+d)*.5,.617,.068,d-a,K.coachFloor)
 }
 if(b.high){
  for(const s of ends)for(const t of [0,1]){
   const x=s*(.417-.016*t)
   b.box(x,.351,.899,.008,.003,5.124,metal)
   b.box(x,.632,-3.423,.008,.003,2.838,metal)
  }
 }
 b.box(0,.406,-1.857,1.209,.179,.269,metal)
 for(const [y,z] of [[.497,-1.745],[.636,-1.992]])b.box(0,y,z,1.206,.012,.057,grip)
 for(const s of ends){
  for(const z of [axle,-axle]){
   b.box(s*.573,.689,z,.046,.691,1.177,graphite,.013)
   b.box(s*.883,1.004,z,.661,.084,1.187,graphite,.026)
   for(const k of ends)b.box(s*.88,.688,z+k*.564,.653,.662,.048,graphite,.013)
   b.box(s*.883,1.046,z,.673,.041,1.193,frame,.016)
   b.rod([s*.753,1.054,z],[s*.753,1.098,z],.029,metal,8)
  }
  const spans=s>0?[[-edge,edge]]:[[-edge,ports[0]-.603],[ports[0]+.603,ports[1]-.584],[ports[1]+.58,edge]]
  for(const [a,d] of spans){
   const mid=.5*(a+d)
   const cut=[a,...ends.map(k=>axle*k).filter(z=>z>a&&z<d).flatMap(z=>[z-.545,z+.545]),d]
   for(let j=0;j<cut.length;j+=2){
    const L=cut[j],R=cut[j+1]
    b.box(1.172*s,.72,(L+R)*.5,.086,.73,R-L,frame)
   }
   b.box(1.164*s,1.074,mid,.102,.059,d-a,metal)
   b.rod([1.135*s,1.221,a],[1.135*s,1.221,d],.018,chrome,7)
   b.box(1.209*s,1.086,mid,.023,.047,d-a,black)
  }
  b.box(s*.911,2.411,0,.332,.079,8.732,ice,.023)
  b.box(s*.762,2.367,0,.058,.028,8.436,warm)
  b.box(s*.651,2.399,0,.181,.054,8.531,slate)
  b.box(s*.569,2.356,0,.029,.031,8.43,guide)
  if(b.high){
   for(let i=0;i<11;i++){
    const z=-3.724+i*.731
    b.box(s*.802,2.358,z,.066,.015,.623,slate)
    for(let j=0;j<6;j++)b.box(s*.803,2.35,z-.23+.092*j,.044,.012,.055,metal)
    b.box(s*.982,2.366,z,.006,.014,.674,rim)
    if(i%2===0){
     const p=y=>[s*.982,y,z+.213]
     b.rod(p(2.368),p(2.352),.056,metal,19)
     b.rod(p(2.352),p(2.346),.043,graphite,17)
     for(let k=-2;k<=2;k++)b.box(s*.982,2.345,z+.213+.013*k,.059,.003,.005,metal)
    }
   }
   b.box(1.069*s,2.378,0,.011,.013,8.611,chrome)
   for(const [a,d] of spans)b.box(1.117*s,1.104,.5*(a+d),.017,.014,d-a,metal)
  }
  b.rod([s*.424,2.27,-3.926],[s*.424,2.27,3.322],.019,chrome,b.high?11:6)
  for(const z of [-3.674,-1.719,.119,1.806,3.135]){
   b.wire([[s*.409,2.481,z],[s*.416,2.311,z],[s*.424,2.27,z]],.019,slate,6)
   if(b.high)b.box(s*.833,2.371,z,.149,.019,.711,graphite)
  }
  for(let i=0;i<(b.high?10:6);i++)strap(b,s*.424,-1.589+(b.high?.437:.73)*i,2.27)
  for(const z of [-1.528,1.712,3.103])stanchion(b,s*.499,z,.372)
  b.box(s*.152,2.448,0,.219,.063,8.971,ice)
  // Raised rear bench, paired seats just behind the axle, two priority
  // seats near the rear portal and longitudinal space for a wheelchair.
  for(const x of [.456,.926])bucket(b,s*x,-4.553,.648,1,false)
  for(const x of [.519,.954])bucket(b,s*x,-3.737,.648,1,false)
  for(const x of [.517,.959])bucket(b,s*x,-2.988,.695,1,false,true)
  // A low luggage rack over the forward wheels opens the sight line
  // from the boarding step and priority row to the windscreen.
  b.box(.886*s,1.078,axle,.574,.033,1.049,K.coachFloor,.012)
  b.wire([[.601*s,1.083,axle-.493],[.601*s,1.171,axle-.493],[.601*s,1.187,axle-.466],[.601*s,1.187,axle+.461],[.601*s,1.171,axle+.49],[.601*s,1.079,axle+.49]],.015,grip,9)
  for(const k of ends)b.rod([.602*s,1.159,axle+.457*k],[1.139*s,1.159,axle+.457*k],.013,chrome,b.high?12:6)
  if(b.high)for(let j=0;j<8;j++)b.box(.889*s,1.091,axle-.41+.117*j,.434,.016,.028,rubber,.006)
  bucket(b,s*.904,1.211,.371,1,false)
  bucket(b,s*.904,.412,.371,1,true)
  if(s>0)for(const z of [-1.388,-.573])bucket(b,s*.889,z,.371,1,true)
  b.endSign('bay17',0,2.272,-1.793+s*.033,.637,.182,s,true)
 }
 b.box(0,2.279,-1.793,.706,.248,.061,graphite,.018)
 b.box(0,2.431,-1.793,.317,.062,.041,metal)
 b.box(0,2.483,0,2.379,.061,9.561,ice)
 b.box(0,.866,-4.713,2.168,.517,.219,slate)
 cab(b,g,variant)
 // Shared per-vertex passenger lighting. Text uses the same channel for its
 // atlas coordinates and is reinstated by Batch.geometry after this write.
 b.light=new Float32Array(b.k.length)
 for(let i=0;i<b.k.length;i++){
  const x=Math.abs(b.p[i*3]),y=b.p[3*i+1],z=Math.abs(b.p[3*i+2])
  if(y<.334||y>2.527||x>1.183||z>4.826)continue
  b.light[i]=(.49+.38*Math.max(0,b.n[i*3+1]))*(x>1.111?.674:1)
 }
}
