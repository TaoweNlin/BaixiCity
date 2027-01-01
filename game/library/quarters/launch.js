import * as T from 'three'
import {PI,TAU,foot,seeded,drawOnce} from '../kit.js'
import {strip} from './printshop.js'
import {bulb,brass,bronze,warm,steel,coal,cream,ivory,soft,corner,halo,halves,half,panel,
  sheet,loop,curve,cached} from './craft.js'
const antifoul=0x9b3727,topside=0xee602e,dark=0x183647,blue=0x25546a,bright=0xffd74f,hullWhite=0xffedcd
function paintBand(band,side){
 const m=drawOnce('白汐072 / 防污漆 / '+band+'.'+side,1024,112,(g,w,h)=>{
   const r=seeded(8727+band*669+side)
   g.fillStyle='#fbfbfb';g.fillRect(0,0,w,h)
   const bloom=g.createLinearGradient(0,0,0,h)
   bloom.addColorStop(0,band===0?'#593d2d4d':'#663a1d12')
   bloom.addColorStop(.331,'#fbe6aa05')
   bloom.addColorStop(.798,'#68593916')
   bloom.addColorStop(1,band===0?'#3b35317a':'#534d422b')
   g.fillStyle=bloom;g.fillRect(0,0,w,h)
   for(let i=0;i<17;i++){
    const x=(i+.379)*w/17
    g.fillStyle='#56433335';g.fillRect(x,0,1.1,h)
    g.fillStyle='#ffffffa4';g.fillRect(x+1.2,0,1.1,h)
    for(let k=0;k<8;k++){
      g.fillStyle='#47393171';g.fillRect(x+3,6+13*k,1.4,1.57)
    }
   }
   for(let j=0;j<(band===0?287:77);j++){
    const x=r()*w,y=band===0?h*(.61+.37*r()):h*.061*r(),length=3+r()**2*66
    const f=g.createLinearGradient(x,y,x,y+length)
    f.addColorStop(0,r()>.38?'#53321e49':'#382e2346');f.addColorStop(1,'#3d2d1700')
    g.fillStyle=f;g.fillRect(x,y,1+r()*3.11,length)
   }
   for(let i=0;i<1207;i++){
    g.fillStyle=r()>.491?'#47382c28':'#fffbe62b'
    g.fillRect(r()*w,r()*h,1+r()*4,.71+r()*.32)
   }
 },{unlit:false})
 m.roughness=band===0?.619:.464;m.metalness=.179
 return m
}
function fender(q,lod){
 const casing=cached('tyre.36',()=>new T.TorusGeometry(.293,.077,11,44))
 q.line([0,.087,-.136],[.071,-.323,.143],.019,cream,'canvas')
 q.line([.063,.074,-.124],[.091,-.334,.171],.016,0xc29b63,'canvas')
 q.put(casing,.059,-.582,.168,1,1,1.484,0x30353a,'rubber',-.139)
 if(lod)return
 const rim=cached('sidewall',()=>new T.TorusGeometry(.287,.009,6,36))
 q.put(rim,.059,-.582,.278,1,1,1,0x4f5254,'rubber',-.139)
 q.put(rim,.059,-.582,.261,.881,.881,1,0x606260,'rubber',-.139)
 for(let j=0;j<26;j++){
   const a=j*TAU/26
   q.box(.059+.367*Math.cos(a),-.582+.367*Math.sin(a),.168-.049*Math.sin(a),.018,.043,.135,0x272b32,'rubber',0,a,-.144)
 }
 q.put(halo,.067,-.298,.152,.103,.144,.373,0xc2a67b,'canvas')
 q.rod(.039,.028,-.026,.053,.137,steel,'metal',half)
}
function station(u,v,s){
 const tip=Math.pow(u,4.944),nose=Math.pow(u,2.461)
 const x=(u-.5)*11.388+(v-1)*(.21+1.489*tip)-.047*(1-u)
 const beam=1.827*(.744+.256*Math.sin(PI*u**.737))*(1-tip)
 const rise=.387*(1-u)**5+1.143*tip
 const y=.551+2.118*v+rise*(1.08-.749*v)+.322*nose
 const z=beam*s*(v<.28?v*2.519:.705+(v-.28)*.409)
 return [x,y,z]
}
function hull(b,lod){
 const span=lod===2?17:lod?28:47
 for(const s of halves){
  const zones=[[0,.28,antifoul],[.28,.41,blue],[.41,.72,topside],[.72,.818,hullWhite],[.818,.954,topside],[.954,1,dark]]
  for(const [j,[start,end,c]] of zones.entries()){
   const g=sheet('launch.shell.'+span+'.'+s+'.'+j,span,2,(u,v)=>station(u,start+(end-start)*v,s),s<0)
   b.put(g,0,0,0,1,1,1,c,!lod&&j<5?paintBand(j,s):'coat')
  }
  if(lod===2)continue
  const p=(u,v,dy=0)=>{const q=station(u,v,s);q[1]+=dy;return q}
  for(let j=0;j<22;j++){
   const l=j/22,h=(j+1)/22
   b.line(p(l,.962),p(h,.962),.079,dark,'rubber')
   b.line(p(l,1,.019),p(h,1,.019),.043,steel,'metal')
   if(j<3||j>13){
    for(const y of [.339,.776])b.line(p(l,1,y),p(h,1,y),y>.5?.029:.017,steel,'metal')
    if(j%2===0)b.line(p(l,1),p(l,1,.779),.031,steel,'metal')
   }
   if(!lod){
    b.line(p(l,.403),p(h,.403),.021,bronze,'metal')
    if(j%2===0){
     const q=p(l,.899)
     b.put('ball',...q,.026,.026,.036,steel,'metal')
    }
   }
  }
  if(!lod){
   for(let j=0;j<6;j++){
    const u=.102+j*.096,[x,y,z]=station(u,.613,s)
    const t=b.at(x,y,z,s===1?0:PI)
    t.rod(0,0,.016,.179,.111,dark,'rubber',half-.34,0,true)
    t.rod(0,0,.059,.147,.096,0x263f51,'glass',half-.34,0,true)
    t.put(halo,0,0,.101,.358,.358,.946,steel,'metal',-.34)
    for(let j=0;j<6;j++){
     const a=j*TAU/6
     t.rod(.151*Math.cos(a),.151*Math.sin(a),.123-.048*Math.sin(a),.011,.02,brass,'metal',half)
    }
   }
   for(const u of [.129,.324,.623]){
    const [x,y,z]=p(u,.973)
    const q=b.at(x,y,z,s<0?PI:0)
    fender(q,lod)
   }
  }
 }
 const deck=sheet('launch.deck.'+span,span,3,(u,v)=>station(u,1,v*2-1),true)
 const stern=sheet('launch.stern',5,18,(u,v)=>station(0,v,u*2-1))
 b.put(deck,0,0,0,1,1,1,0xa1a696,'paint')
 b.put(stern,0,0,0,1,1,1,topside,'coat')
 for(let i=0;i<18;i++){
  const p=station(i/18,0,0),q=station((i+1)/18,0,0)
  p[1]-=.037;q[1]-=.037
  b.line(p,q,.083,dark,'metal',true)
 }
}
function cabin(b,lod){
 const q=b.at(-.316,2.884,0)
 const side=panel('launch.fairing',[[-2.763,-.143],[2.132,-.184],[1.879,.994],[-2.609,.903]],1,.086)
 const wall=panel('launch.wheelhouse',[[-2.333,.816],[1.621,.806],[2.033,2.056],[-2.109,2.076]],1,.074)
 q.put(side,0,0,0,1,1,2.416,hullWhite,'coat')
 q.put(wall,0,0,0,1,1,2.151,dark,'coat')
 q.put(soft,-.036,2.183,0,4.794,.237,2.763,hullWhite,'coat')
 q.put(corner,-.045,2.282,0,4.515,.097,2.536,topside,'coat')
 q.put(soft,-.217,2.501,0,1.496,.426,1.526,ink,'ribs')
 for(const s of halves){
   const t=q.at(0,0,1.409*s,s<0?PI:0)
   t.box(-.296*s,.834,.017,4.483,.127,.063,topside,'coat')
   if(lod===2)continue
   t.box(-.391*s,.687,.007,4.26,.043,.061,blue,'metal')
   for(let j=0;j<4;j++){
    const x=(j-.016)*.918-1.614
    const p=t.at(x*s,1.518,-.151)
    p.put(corner,0,0,0,.891,.949,.109,0xa2b5b4,'metal',0,0,.041*s)
    p.put(soft,0,0,.052,.839,.888,.059,0x132d34,'rubber',0,0,.041*s)
    p.put(soft,0,0,.082,.773,.826,.047,j%2?0x2a4d5b:0x364e5e,'glass',0,0,.041*s)
    if(!lod){
     p.box(0,.321,.119,.686,.028,.031,0x719498,'metal',0,.041*s)
     p.box(-.246,.047,.122,.021,.711,.029,blue,'metal',0,.041*s)
     p.rod(.281,-.341,.149,.031,.046,steel,'metal',half)
     p.line([.281,-.337,.176],[-.148,.219,.159],.013,steel,'metal')
     p.line([-.238,.079,.166],[.187,.259,.167],.024,dark,'rubber',true)
     for(const k of halves)for(const v of halves)p.rod(k*.401-.017*v*s,v*.421,.063,.014,.018,steel,'metal',half)
    }
   }
   t.box(-.059*s,1.997,-.047,4.016,.079,.186,hullWhite,'coat')
   t.box(-.301*s,1.031,-.056,4.352,.086,.191,dark,'metal')
   for(const x of [-1.322,-.881,-.434]){
    t.rod(x*s,.343,.036,.141,.046,blue,'glass',half,0,true)
    t.put(halo,x*s,.343,.069,.319,.319,.618,steel,'metal')
   }
   if(!lod){
    t.box(.841*s,.328,.019,1.842,.518,.067,0x133b4b,'coat')
    t.box(.841*s,.328,.062,1.786,.462,.044,hullWhite,'coat')
    t.plane(.841*s,.343,.089,1.698,.381,0xffffff,strip('白 汐  072',hullWhite,dark))
    for(const j of halves)for(const k of halves)t.rod((.841+j*.873)*s,.331+k*.216,.103,.014,.014,bronze,'metal',half)
    t.put(loop,-1.927*s,.581,.137,.712,.712,1.194,topside,'coat')
    for(let j=0;j<4;j++){
     const a=j*half+.467
     t.box(s*(-1.927+.293*Math.cos(a)),.581+.293*Math.sin(a),.137,.139,.124,.196,ivory,'coat',0,s*a)
    }
    t.put(halo,-1.927*s,.581,.083,.843,.843,.471,cream,'canvas')
    for(let j=0;j<=16;j++)t.rod((-2.471+j*.268)*s,.674,.067,.012,.013,steel,'metal',half)
    t.rod(-1.918*s,1.524,-.096,.028,.891,steel,'metal')
    for(const j of halves)t.rod(-1.918*s,1.524+j*.396,-.158,.032,.162,steel,'metal',half)
    for(let j=0;j<6;j++)t.box((j-2.5)*.079*s,2.474,-.422,.049,.226,.18,0x647e82,'metal')
   }
   t.rod(-.29*s,2.316,.086,.106,.144,s===1?0x38bd82:0xf3472c,bulb)
 }
 if(lod===2)return
 const front=q.at(1.939,1.461,0,half)
 for(let j=-1;j<=1;j++){
  const t=front.at(j*.711,0,0)
  t.put(corner,0,0,0,.696,1.111,.074,steel,'metal',.315)
  t.put(soft,0,0,.045,.62,1.011,.068,0x294e61,'glass',.315)
  if(!lod){
   t.line([-.181,-.444,-.044],[.173,.121,.16],.013,dark,'rubber')
   t.line([.053,-.186,.061],[.197,.363,.249],.016,dark,'rubber')
  }
 }
 for(const s of halves){
  const stern=q.at(-2.327,0,.463*s,-half)
  stern.put(corner,0,1.47,.054,.716,1.022,.142,hullWhite,'metal',-.174)
  stern.put(soft,0,1.511,.134,.529,.783,.07,0x325769,'glass',-.174)
  for(const k of [-1,1]){
    const v=b.at(-3.869,3.127,s*.864+k*.23)
    v.rod(0,.274,0,.117,1.026,steel,'metal')
    v.rod(0,.772,0,.142,.136,dark,'metal')
  }
  b.rod(-5.191,2.964,s*.724,.181,.611,blue,'metal')
  b.rod(-5.191,3.281,s*.724,.223,.096,steel,'metal')
  q.rod(1.859,2.384,s*.722,.084,.223,hullWhite,'metal')
  q.rod(1.861,2.521,s*.722,.111,.169,warm,'lit',0,half)
 }
 const mast=q.at(-.367,2.697,0)
 mast.rod(0,.691,0,.071,1.383,steel,'metal')
 mast.rod(0,1.624,0,.031,.527,hullWhite,'metal')
 mast.rod(0,1.881,0,.063,.113,topside,'lit')
 mast.rod(0,.884,0,.039,1.633,steel,'metal',half)
 mast.rod(.481,.164,0,.251,.253,hullWhite,'coat',0,0,true)
 mast.put(soft,.526,.337,0,.232,.123,1.287,hullWhite,'coat',0,.399)
 mast.rod(.072,.428,.016,.197,.251,hullWhite,'coat',0,0,true)
 mast.rod(.072,.58,.016,.217,.079,dark,'metal',0,0,true)
 mast.put(soft,.116,.687,.014,1.759,.134,.272,hullWhite,'coat',0,.073)
 mast.box(.116,.694,.149,1.449,.039,.031,blue,'metal',.073)
 for(const k of halves){
  mast.rod(-.834,k*.023+.357,.297*k,.014,1.829,steel,'metal')
  mast.rod(-.835,1.221,.297*k,.031,.157,hullWhite,'coat')
  mast.rod(-.835,-.218,.297*k,.068,.341,blue,'metal')
 }
 for(const s of halves){
  mast.line([0,.581,0],[0,.87,.583*s],.023,steel,'metal')
  mast.rod(0,1.23,.676*s,.017,.752,dark,'metal')
  mast.line([-.081,.661,0],[-1.464,-.293,.932*s],.011,steel,'metal')
 }
 if(!lod){
  const z=1.319
  for(let i=0;i<5;i++)b.rod(-3.631,3.029+i*.257,z,.021,.459,steel,'metal',0,half)
  for(const s of halves)b.rod(-3.631+.219*s,3.561,z,.025,1.589,steel,'metal')
  b.put(curve('aft.pump',[[-4.321,2.764,.349],[-4.344,3.42,.313],[-4.716,3.679,.375],[-4.901,3.418,.411]],.057,14),0,0,0,1,1,1,topside,'coat')
 }
}
const ink=0x284655
function cradle(b,lod){
 for(const x of [-3.811,.381,3.104]){
  const t=b.at(x,0,0)
  t.box(0,.13,0,.542,.217,4.427,blue,'metal')
  const base=station((x+5.981)/11.39,0,0)[1]-.096
  t.box(0,.5*(base+.199),0,.429,base-.199,.34,dark,'metal')
  t.box(0,base,0,.526,.144,.387,0xb38254,'wood')
  for(const s of halves){
   t.box(0,.093,s*1.852,.803,.161,.753,coal,'metal')
   t.line([0,.199,1.936*s],[0,1.607,1.479*s],.107,dark,'metal',true)
   t.line([0,.201,.742*s],[0,1.347,1.583*s],.067,brass,'metal',true)
   const cheek=station((x+5.973)/11.366,.486,s)[2]
   t.box(0,1.619,cheek+.064*s,.581,.584,.165,0xb6804b,'wood',0,0,.316*s)
   t.line([0,1.402,1.551*s],[0,1.653,cheek+.104*s],.076,steel,'metal',true)
   if(lod===2)continue
   t.box(0,.301,1.945*s,.372,.152,.353,bright,'paint')
   t.rod(0,1.229,1.604*s,.058,.317,steel,'metal',0,half)
   if(!lod){
    t.box(0,1.323,s*1.59,.291,.263,.183,0x69859a,'metal',0,0,.276*s)
    for(const k of halves)t.rod(k*.149,1.303,s*1.59,.042,.068,brass,'metal',0,half)
   }
   for(const k of halves)t.rod(.273*k,.191,1.862*s,.041,.119,steel,'metal')
   if(!lod)foot(t,0,s*1.831,1.398,1.483)
  }
 }
 for(const s of halves){
  b.box(-.342,.196,s*1.994,9.839,.18,.175,blue,'metal')
  if(lod===2)continue
  b.box(-.345,.297,s*1.994,9.878,.034,.199,bright,'paint')
  for(const x of [-3.321,2.28]){
   const p=b.at(x,0,s*2.055)
   p.rod(0,.186,0,.185,.126,dark,'rubber',half,0,true)
   p.rod(0,.193,.079*s,.095,.047,steel,'metal',half,0,true)
  }
 }
}
export function launch(b,{lod=0,seed=12}={}){
 b.solid(-.361,0,11.198,4.087,4.783,0,'shipyard.launch')
 hull(b,lod);cabin(b,lod);cradle(b,lod)
 if(!lod){
  foot(b,-.33,0,14.731,6.489)
  const blade=panel('screw',[[-.117,-.032],[-.112,.35],[-.018,.463],[.137,.361],[.126,.178],[.023,-.027]],.041,.021)
  const screw=b.at(-5.804,.624,0,-half)
  screw.rod(0,0,-.273,.081,1.271,bronze,'metal',half)
  screw.rod(0,0,.274,.136,.329,brass,'brass',half)
  for(let i=0;i<4;i++)screw.put(blade,0,0,.227,1,1,1,brass,'brass',0,.262,i*half)
 }
}
