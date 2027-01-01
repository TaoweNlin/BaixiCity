import {K,pi,hp,tau} from '../surface.js'
import {seq,mix,shift,cubic,slide} from '../detail.js'
import {faceAt,offset,plate,rolled,plaque,disk,display} from './trim.js'

const {black,graphite,metal,chrome,dashboard,carbon,inlay,vinyl,marker,warm,accent,rubber,rim}=K
const sides=[-1,1],stitch=0xd89155
const gate=.407

function vent(b,x,y,z,s){
 const P=faceAt(x,y,z,.249,.109*s)
 plate(b,P,.125,.086,.019,.018,black)
 rolled(b,P,.136,.094,.021,[[.001,0],[.001,.01],[-.003,.017],[-.007,.018],[-.011,.017],[-.012,.013]],inlay)
 for(let j=-2;j<=2;j++){
  const q=offset(P,0,j*.013,.018)
  b.grid(seq(b.high?10:4,t=>{
   const x=(t-.5)*.107
   return [q(x,-.004),q(x,.001,.001),q(x,.002,.004),q(x,.002,.006)]
  }),graphite)
 }
 plate(b,offset(P,-.007*s,0,.025),.024,.009,.006,.003,metal,.001)
}
function dial(b,P,ringColor){
 const n=b.high?31:13
 const ring=(row,mat)=>disk(b,P,row,mat,n)
 ring([[.027,0],[.028,.011],[.027,.013],[.023,.017]],graphite)
 ring([[.025,.011],[.024,.015],[.023,.015]],ringColor)
 ring([[.021,.012],[.022,.023],[.021,.026],[.018,.028],[0,.028]],inlay)
 ring([[.018,.028],[.016,.029],[0,.029]],dashboard)
 b.rod(P(0,.007,.029),P(0,.014,.029),.0018,rim,5)
 if(b.high){
  for(let j=0;j<16;j++){
   const a=tau*j/16,x=.0218*Math.cos(a),y=.0218*Math.sin(a)
   b.rod(P(x,y,.016),P(x,y,.024),.00086,chrome,5)
  }
 }
}

function column(b){
 const x=gate
 b.rod([x,.71,.531],[x,.753,.362],.043,graphite,22,.031)
 b.rod([x,.729,.418],[x,.756,.361],.032,black,21,.039)
 for(const s of sides){
  const axis=(k,t=0)=>[x+s*(.027+.153*k),.749+.024*k+t,.424-.011*k]
  b.rod(axis(0),axis(.831),.008,graphite,9)
  b.rod(axis(.69),axis(.816),.013,metal,11)
  b.rod(axis(.802),axis(1),.014,black,15)
  if(b.high){
   b.rod(axis(.824),axis(.852),.0148,chrome,12)
   for(let j=0;j<3;j++)b.rod(axis(.883+.037*j),axis(.894+.037*j),.0146,metal,12)
  }
 }
}

function visor(b){
 const q=(t,u,d=0)=>{
  const x=(u*2-1),start=mix(.419,.635,t),fold=1-Math.sqrt(Math.max(0,1-x**12))
  return [gate+.208*x,.903-.043*t-.068*fold+.012*(1-x*x)+d,start+.047*x*x]
 }
 const n=b.high?36:18
 b.grid(seq(b.high?13:5,v=>seq(n,u=>q(v,u))),dashboard,true)
 b.grid(seq(n,u=>[q(0,u),q(0,u,-.018),q(.773,u,-.037)]),black)
 for(const u of [0,1])b.grid(seq(b.high?12:5,t=>[q(t,u),q(t,u,-.118)]),dashboard)
 b.wire(seq(n,u=>q(0,u,-.003)),.0043,inlay,b.high?9:5)
 if(b.high){
  b.wire(seq(n,u=>q(.047,u,.001)),.0014,stitch,5)
  for(let i=0;i<21;i++){
   const u=(i+.34)/21
   b.rod(q(.062,u,.001),q(.062,u+.022,.001),.00071,0xf4ab64,4)
  }
 }
}

function dashTop(b){
 // A leather-carried cowl. The raised lip belongs to the display and
 // the broad, lower section ends underneath the windshield frit.
 const shape=[
  [.791,.54],[.608,.54],[.542,.56],[.501,.614],[.49,.666],[.479,.72],
  [.475,.761],[.479,.787],[.489,.804],[.504,.818],[.542,.828],[.617,.838],
  [.691,.841],[.763,.834],[.811,.819],[.841,.781],[.851,.624],[.827,.566],[.791,.54]
 ]
 const lateral=(u,z,y)=>{
  const shoulder=Math.abs(u)**6
  const dip=.018*Math.sin(u*pi)-.043*shoulder
  return [u*(.777+.029*(z-.5)),y+dip*(y-.53)*3.1,z+.021*u*u]
 }
 const n=b.high?44:17
 b.grid(seq(n,t=>shape.map(([z,y])=>lateral(t*2-1,z,y))),dashboard)
 for(const side of sides)b.face(shape.slice(0,-1).map(([z,y])=>lateral(side,z,y)),graphite)
 const trim=(u,y,d=0)=>shift(lateral(u,.467,y),0,0,-d)
 b.grid(seq(n,t=>[[.641,.0],[.658,.011],[.689,.013],[.704,.011],[.716,.008],[.721,-.004],[.723,-.026]].map(([y,d])=>trim(2*t-1,y,d))),carbon)
 for(const [lo,hi] of [[-.98,-.243],[.831,.977]]){
  const mark=(t,y,d)=>trim(mix(lo,hi,t),y,d)
  b.grid(seq(19,t=>[mark(t,.708,.013),mark(t,.715,.014)]),inlay)
  b.grid(seq(19,t=>[mark(t,.689,.016),mark(t,.692,.016)]),marker)
 }
 for(const s of sides){
  vent(b,s*.701,.749,.465,s)
  const register=P=>b.grid(seq(16,t=>[P(t,.0),P(t,.011),P(t,.032)]),graphite)
  const curve=(t,d)=>shift(lateral(s*(.183+t*.646),.682+d,.844),0,.0017)
  register(curve)
  if(b.high){
   for(let j=0;j<13;j++){
    const t=.015+j*.073
    const p=curve(t,.007)
    b.rod(p,curve(t,.029),.0019,metal,5)
   }
   const top=t=>shift(lateral(s*(.083+t*.878),.531,.825),0,.003)
   b.wire(seq(36,top),.0027,0x934831,5)
   for(let j=0;j<38;j++){
    const u=(j+.238)/38
    b.rod(shift(top(u),0,.002),shift(top(u+.013),0,.002),.00072,stitch,4)
   }
  }
 }
 // Narrow passenger side vent with a floating pull tab and trim.
 const P=faceAt(-.407,.753,.471,.099)
 plate(b,P,.394,.058,.015,.008,black)
 for(let i=-1;i<=1;i++)b.rod(P(-.181,i*.012,.016),P(.181,i*.012,.016),.0032,metal,7)
 plate(b,offset(P,-.074,0,.016),.046,.011,.006,.003,inlay,.0013)
 for(let j=0;j<3;j++)b.rod(P(.096+j*.019,.043,.002),P(.108+j*.019,.064,.002),.0034,j===0?accent:inlay,6)
}

export function gtDashboard(b,g){
 dashTop(b)
 visor(b)
 const driver=faceAt(.407,.807,.465,.282)
 plate(b,driver,.396,.168,.009,.019,graphite)
 display(b,g,offset(driver,0,0,.009),.346,.119,'speedGT')
 column(b)
 const port=faceAt(-.001,.733,.45,.249,.104)
 plate(b,port,.346,.232,.027,.019,carbon)
 display(b,g,offset(port,0,.033,.027),.295,.126,'drivePower')
 for(const j of [-2,-1,0,1,2]){
  const key=offset(port,j*.052,-.07,.026)
  plate(b,key,.044,.024,.008,.004,graphite)
  if(j===0)b.wire([key(-.007,-.005,.009),key(0,.006,.009),key(.007,-.005,.009),key(-.007,-.005,.009)],.0012,0xff674b,4)
  else for(const s of sides){
   const dx=j<0?.006*s:.004
   b.rod(key(dx,-.004,.009),key(j<0?0:-.004,.004*s,.009),.001,metal,4)
  }
 }
 const strip=faceAt(0,.575,.429,.564)
 plate(b,strip,.323,.093,.021,.012,graphite)
 for(const s of sides)dial(b,offset(strip,s*.117,0,.019),s<0?marker:warm)
 b.sticker('climate',plaque(offset(strip,0,.004),.146,.045,.022),true)
 for(const s of sides){
  const p=faceAt(.407+s*.122,.723,.451,.109)
  if(s>0)plate(b,p,.041,.027,.019,.007,dashboard)
 }
}
