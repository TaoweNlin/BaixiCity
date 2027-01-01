import {PI,TAU,seeded,foot,drawOnce} from '../kit.js'
import {finish} from '../../pipeline/finish.js'
import {strip,print,identities} from './printshop.js'
import {bulb,brass,bronze,warm,steel,cream,ivory,soft,corner,halo,spoke,halves,half,light,
  plate,rev,panel,pendant,pane,loop,boxWindow,panelDoor,sconce,die,roofLedge,curve} from './craft.js'
const navy=0x193c4c,gold=0xe29a21,oxide=0xa6492f,ice=0x9db9b6,fern=0x266366,black=0x212f32,high=0xffbe42,
 linseed=0xb87648,white=0xf8e8c5,umber=0x774331,safety=0xf46731,asphalt=0x737e7f
function section(b,x,y,z,w,h,d,c=navy,lod=0){
 b.box(x,y,z,w*.314,h,d,c,'metal')
 for(const s of halves)b.box(x,y,z+.441*s*d,w,h,d*.133,c,lod?'coat':enamel())
 if(!lod){
  for(const k of halves)b.box(x+k*w*.291,y,z,.027,h,.687*d,c,'metal')
 }
}
function enamel(){
 const m=drawOnce('船坞 / 旧钢',156,768,(g,w,h)=>{
  const r=seeded(735)
  g.fillStyle='#f8f9fa';g.fillRect(0,0,w,h)
  for(let i=0;i<488;i++){
   const x=i%5?w*r():r()*11,y=r()*h
   const v=g.createLinearGradient(x,y,x,y+55)
   v.addColorStop(0,'#422f2963');v.addColorStop(.14,'#6b4a322c');v.addColorStop(1,'#55382800')
   g.fillStyle=v;g.fillRect(x,y,.7+3*r(),9+46*r())
   g.fillStyle='#77412e36';g.fillRect(r()>.5?w-4:0,y,3.1,r()*16)
  }
  for(let i=0;i<24;i++){
   g.fillStyle='#3d313281'
   g.fillRect(w*r(),h*r(),r()*14,.742)
  }
 },{unlit:false})
 m.roughness=.461;m.metalness=.371
 return m
}
function chevron(b,x,y,z,w,h,lod){
 b.box(x,y,z,w,h,.054,gold,'coat')
 const n=Math.max(2,Math.floor(w/(h*.921)))
 if(lod<2)for(let i=0;i<n;i++)b.box(x+w*((i+.5)/n-.5),y,z+.031,w/n*.448,h*1.021,.028,black,'rubber',0,-.401)
}
function rail(b,x,y,z,w,lod,c=high,h=.984){
 const n=Math.ceil(w/1.385),t=b.at(x,y,z)
 t.box(0,.083,0,w,.163,.034,c,'paint')
 for(let j=0;j<=n;j++)t.rod(w*(j/n-.5),h*.5,0,.029,h,c,'coat')
 for(const Y of [h*.537,h])t.rod(0,Y,0,.031,w+.048,c,'coat',0,half)
}
function bolts(b,x,y,z,w,h,lod,c=steel){
 if(lod)return
 for(const s of halves)for(const j of halves)b.rod(x+s*w*.46,y+j*h*.461,z,.027,.037,c,'metal',half)
}
function sheave(b,x,y,z,R,lod,c=gold){
 b.rod(x,y,z,R,.174,navy,'metal',half,0,true)
 for(const s of halves){
  b.rod(x,y,z+s*.098,R*1.073,.044,c,'coat',half,0,true)
  b.rod(x,y,z+s*.138,R*.273,.131,steel,'metal',half)
  if(!lod){
   b.put(halo,x,y,z+s*.131,R*1.814,R*1.814,.793,umber,'metal')
   for(let j=0;j<6;j++){
    const u=j*TAU/6
    b.rod(x+R*.619*Math.cos(u),y+R*.619*Math.sin(u),z+s*.119,R*.121,.031,black,'metal',half)
   }
  }
 }
}
function trolley(b,x,y,z,drop,lod){
 const t=b.at(x,y,z)
 t.box(0,.194,0,2.386,.318,1.245,navy,'metal')
 t.box(0,.359,0,2.497,.139,1.391,gold,'coat')
 t.box(0,.583,-.228,1.953,.438,.644,navy,'ribs')
 t.rod(0,.686,.487,.271,1.752,steel,'metal',0,half,true)
 t.box(0,-drop,0,.993,.586,.405,high,'coat')
 t.rod(0,-drop-.464,0,.106,.488,black,'metal')
 if(lod===2)return
 for(const s of halves){
   t.rod(.893*s,.686,.489,.321,.084,gold,'coat',0,half,true)
   sheave(t,.751*s,-.026,.644,.178,lod)
   sheave(t,.276*s,-drop,.066,.239,lod,high)
   for(const j of halves)t.line([s*(.509+j*.117),.517,.461],[s*(.277+j*.124),-drop+.057,.019],.019,black,'metal')
 }
 const hook=curve('hook',[[0,0,0],[.017,-.091,0],[.169,-.199,0],[.193,-.408,0],[.074,-.539,0],[-.114,-.507,0],[-.192,-.349,0],[-.123,-.24,0]],.068,22,8)
 t.put(hook,0,-drop-.654,0,1,1,1,black,'metal')
 if(!lod){
  for(let i=0;i<16;i++)t.rod((i-7.5)*.061,.686,.488,.292,.023,black,'rubber',0,half)
  t.box(0,.557,.782,1.078,.31,.079,navy,'metal')
  t.plane(0,.557,.828,.993,.232,0xffffff,strip('SWL   12 t',navy,white))
  t.line([-.139,-drop-.904,0],[.112,-drop-.879,0],.013,steel,'metal')
 }
}
function ladder(b,x,y,z,h,lod,c=steel){
 const t=b.at(x,y,z),n=Math.floor(h/.309)
 for(const k of halves){
   t.rod(.271*k,h*.5,0,.027,h+.189,c,'metal')
   for(let j=0;j<3;j++)t.rod(k*.267,.311+j*(h-.639)*.5,-.126,.021,.276,c,'metal',half)
 }
 for(let j=0;j<n;j++)t.rod(0,.173+j*h/n,0,.024,.593,c,'metal',0,half)
 if(!lod&&h>3.8){
  for(let j=0;j<5;j++){
   const a=(j-2)*.754
   t.rod(.387*Math.sin(a),h*.5+.981,.317+.388*Math.cos(a),.014,h-1.939,c,'metal')
  }
  for(let j=0;j<(h-2)/.899;j++)t.put(spoke,0,2.105+j*.889,.333,.811,.811,.911,c,'metal',half)
 }
}
function footTruck(b,z,lod){
 const q=b.at(0,0,z)
 q.box(0,.389,0,.821,.489,1.726,navy,'metal')
 q.box(0,.722,0,.948,.179,1.869,gold,'coat')
 q.box(0,1.327,0,.689,1.11,.917,gold,'coat')
 if(lod===2)return
 for(const s of halves){
   for(const k of halves){
    q.rod(s*.391,.331,.461*k,.258,.183,black,'metal',0,half,true)
    q.rod(s*.489,.331,.461*k,.159,.061,steel,'metal',0,half,true)
    q.rod(s*.534,.331,.461*k,.076,.048,navy,'metal',0,half)
   }
   q.box(s*.361,1.297,0,.084,.774,.766,navy,'metal')
   q.box(s*.407,1.297,0,.026,.684,.673,0xb46428,'ribs')
   q.box(0,.516,s*.867,.739,.273,.238,black,'rubber')
 }
 chevron(q,0,1.263,.467,.656,.217,lod)
 bolts(q,0,1.284,.487,.563,.801,lod)
 q.rod(0,1.762,.473,.091,.097,cream,'lit',half)
}
export function travelLift(b,{w=20.517,d=6.247,h=9.249,lod=0,seed=23}={}){
 const c=gold,span=w*.5,r=d*.5
 for(const s of halves){
  const end=b.at(span*s,0,0)
  end.box(0,.047,0,.198,.122,d+4.018,0x65737a,'metal')
  end.box(0,.114,0,.094,.043,d+4.041,steel,'metal')
  end.box(0,h-.312,0,.791,.693,d+.979,c,'metal')
  end.box(0,h+.037,0,1.024,.098,d+1.094,high,'coat')
  for(const j of halves){
   const t=end.at(0,0,r*j)
   end.solid(0,r*j,.903,1.871,h+.836,0,'shipyard.hoist')
   footTruck(end,r*j,lod)
   section(t,0,(h+1.262)*.5,0,.674,h-1.335,.684,c,lod)
   t.line([0,h*.762,0],[-s*2.277,h+.031,0],.161,c,'coat',true)
   if(lod===2)continue
   t.box(0,h*.761,.364,.711,.576,.077,high,'coat')
   bolts(t,0,h*.758,.406,.602,.511,lod)
   if(!lod){
    for(const y of [2.162,4.398,6.308]){
     t.box(0,y,.36,.732,.307,.057,gold,'metal')
     bolts(t,0,y,.406,.613,.241,lod,navy)
     t.box(0,y-.028,.399,.582,.036,.013,0x925224,'metal')
    }
    const q=t.at(0,0,j*.355,j<0?PI:0)
    q.box(0,h*.588,.026,.373,1.351,.073,navy,'coat')
    q.plane(0,h*.589,.066,.318,1.249,0xffffff,print('deck','flag'))
   }
   for(let k=0;k<4;k++){
    const y=2.411+k*1.329
    t.box(0,y,0,.639,.053,.611,c,'metal')
    if(!lod)t.box(0,y,.356,.441,.106,.021,high,'metal')
   }
  }
  if(lod===2)continue
  for(const j of halves){
    end.line([0,1.778,j*r],[0,h-.371,-j*r],.092,c,'coat',true)
    end.box(0,1.727,j*1.501,.397,.257,3.281,c,'metal')
    if(!lod){
     end.box(.253*j,1.669,0,.092,.079,d-.432,steel,'metal')
     end.box(.328*j,h-.46,0,.103,.128,d-.545,steel,'metal')
    }
  }
  end.box(0,h+1.023,0,.739,.237,d+.361,navy,'metal')
  end.box(0,h*.551,0,.333,.466,.771,c,'metal')
  ladder(end,-s*.513,.761,r+.236,h+.891,lod,navy)
  for(let j=0;j<9;j++)end.box(0,.016,j*1.221-4.887,.539,.044,.17,navy,'metal')
 }
 b.solid(0,0,w+1.42,d+.668,2.327,h-.291,'shipyard.lift')
 for(const s of halves){
  const p=b.at(0,h,s*r,s<0?PI:0)
  p.box(0,.108,0,w+.884,.307,.491,c,'coat')
  p.box(0,1.246,0,w+.884,.222,.521,c,'metal')
  light(p,0,-.378,-.226,0xd0eeff,28.217,5.258,12.406)
  if(lod===2)continue
  p.box(0,-.083,0,w+1.153,.079,.617,high,'coat')
  p.box(0,1.413,0,w+1.04,.087,.594,steel,'metal')
  p.box(0,-.133,.249,w-.776,.019,.057,0xe1ac62,'lit')
  for(const k of halves){
    const t=p.at(k*w*.405,.707,.307)
    t.box(0,0,0,2.412,.674,.116,navy,'metal')
    t.plane(0,0,.064,2.328,.509,0xffffff,strip(k<0?'D-04   •   12 t':'当心吊物',navy,white))
    t.box(0,.41,0,2.563,.089,.431,c,'paint')
    t.box(0,.366,.184,2.388,.027,.044,warm,'lit')
    for(let j=0;j<3;j++){
     const x=k*(w*.114+j*1.873)
     p.box(x,-.176,.018,1.37,.089,.203,0xc5d6de,'lit')
     p.box(x,-.129,.028,1.451,.147,.252,navy,'metal')
     if(!lod)for(let v=-2;v<=2;v++)p.box(x+.266*v,-.204,.019,.028,.038,.243,steel,'metal')
    }
  }
  const N=Math.ceil(w/1.159)
  for(let j=0;j<N;j++){
   const x=w*(j/N-.5),u=w/N
   p.line([x,.228,0],[x+.5*u,1.238,0],.066,c,'metal',true)
   p.line([x+.5*u,1.238,0],[x+u,.228,0],.066,c,'metal',true)
   if(!lod){
    p.box(x,.238,.098,.221,.173,.039,high,'metal')
    p.rod(x,.221,.128,.026,.026,steel,'metal',half)
   }
  }
 }
 if(lod===2)return
 const plat=b.at(-span+.429,h+1.431,r+.118)
 plat.box(0,-.036,0,2.992,.126,1.746,navy,'grate')
 rail(plat,0,0,.811,2.991,lod)
 for(const s of halves)rail(plat.at(s*1.437,0,0,half),0,0,0,1.716,lod)
 plat.rod(-1.271,1.267,.757,.102,.491,black,'metal')
 plat.rod(-1.271,1.569,.757,.099,.231,safety,bulb)
 const travel=b.at(-4.153,h+1.501,0)
 for(const s of halves)travel.box(s*.921,.063,0,.172,.271,d+1.248,navy,'metal')
 trolley(travel,0,.082,0,3.284,lod)
 for(const j of [-1,1]){
   const t=b.at(span*.47*j,h-.311,r+.106)
   t.box(0,.201,-.377,1.159,.227,.513,navy,'metal')
   t.box(0,.109,-.281,1.084,.066,.384,0xffeec6,'lit')
 }
 if(!lod){
   const x0=-span*.964,x1=-5.288
   for(let j=0;j<6;j++){
    const xa=x0+(x1-x0)*j/6,xb=x0+(x1-x0)*(j+1)/6
    const q=curve('hoist.cable.'+w+'.'+j,[[xa,h+.049,0],[xa+.16,h-.565,0],[(xa+xb)*.5,h-.731,0],[xb-.152,h-.53,0],[xb,h+.043,0]],.019,12)
    b.put(q,0,0,r-.206,1,1,1,black,'rubber')
   }
 }
}
const reelRim=rev([[.076,-.046],[.524,-.046],[.55,-.024],[.552,.024],[.526,.051],[.073,.051],[.065,.013],[.066,-.046]],18)
export function cableSpool(b,{size=1,seed=0,lod=0}={}){
 const s=size
 b.solid(0,0,1.077*s,.861*s,1.067*s,0,'shipyard.spool')
 b.rod(0,.557*s,0,.432*s,.721*s,black,'rubber',half,0,true)
 for(const d of halves){
   b.put(reelRim,0,.556*s,.369*d*s,s,s,s,linseed,'wood',half)
   b.box(.359*d*s,.066*s,0,.178*s,.143*s,.964*s,umber,'wood')
   if(lod===2)continue
   b.rod(0,.556*s,.419*s*d,.086*s,.068*s,navy,'metal',half)
   b.put(halo,0,.556*s,.418*s*d,s*1.046,s*1.046,s*.677,umber,'metal')
   const a=b.at(0,.556*s,.431*s*d,half*(1-d))
   a.plane(0,.214*s,.004,.443*s,.117*s,0xffffff,strip('BX   /   95',0xe3ba84,0x46362e))
   if(!lod)for(let i=0;i<8;i++){
    const rad=i*TAU/8
    a.rod(.349*s*Math.cos(rad),.349*s*Math.sin(rad),0,.027*s,.044*s,steel,'metal',half)
   }
 }
 if(!lod){
  for(let k=0;k<10;k++)b.put(halo,0,.561*s,(k-4.5)*.064*s,.932*s,.932*s,1.344*s,seed%3?0x394346:0x8c471e,'rubber')
  foot(b,0,0,1.871*s,1.504*s)
 }
}
function compressor(b,lod,seed){
 b.box(0,.179,0,1.888,.226,1.103,navy,'metal')
 b.rod(0,.588,0,.398,1.561,fern,'coat',0,half,true)
 for(const s of halves){
  b.put('ball',s*.759,.591,0,.363,.798,.798,fern,'coat')
  b.rod(0,.588,0,.431,.062,steel,'metal',0,half,true)
  b.box(s*.49,1.196,0,.511,.53,.603,0x364849,'ribs')
  if(!lod){
   for(let j=0;j<6;j++)b.box(s*.484,.996+j*.087,0,.56,.032,.652,steel,'metal')
   b.rod(s*.493,1.237,.349,.226,.09,navy,'metal',half,0,true)
   b.put(halo,s*.494,1.237,.397,.339,.339,.792,steel,'metal')
   b.rod(.611*s,.097,0,.099,1.161,black,'rubber',half)
  }
 }
 if(lod)return
 b.plane(0,.6,.448,.684,.133,0xffffff,strip('HAIHU   /   46',navy))
 b.put(curve('air.hose',[[.188,1.381,.093],[.113,1.651,.23],[-.733,1.664,.243],[-1.041,1.511,.268],[-1.047,.887,.336],[-.711,.678,.376]],.033),0,0,0,1,1,1,0xde813c,'rubber')
}
function rollingToolbox(b,lod,c=oxide){
 b.box(0,.621,0,1.286,.972,.667,c,'metal')
 b.box(0,1.114,0,1.363,.092,.744,black,'rubber')
 if(lod>1)return
 for(let i=0;i<6;i++){
  b.box(0,.263+i*.141,.349,1.21,.125,.059,c,'coat')
  b.box(0,.301+i*.141,.382,1.122,.024,.023,steel,'metal')
 }
 for(const s of halves)for(const k of halves)b.rod(.514*s,.093,.26*k,.087,.067,black,'rubber',half)
 if(!lod){
  for(let i=0;i<6;i++)b.rod(.046*i-.369,1.181,.018,.017,.423-i*.017,steel,'metal',half)
  b.put(halo,.258,1.193,.099,.19,.19,.538,gold,'metal',half)
  b.rod(.534,1.281,-.045,.077,.237,navy,'coat')
 }
}
function workRack(b,{w=3.884,lod=0,seed=32}={}){
 const r=seeded(seed),h=3.321
 for(const s of halves)for(const k of halves)b.box(w*.489*s,h*.5,.52*k,.094,h,.091,navy,'metal')
 for(let j=0;j<3;j++){
  const y=.207+j*1.076
  b.box(0,y,0,w,.119,1.142,oxide,'coat')
  b.box(0,y+.089,0,w,.061,1.178,linseed,'wood')
  if(!lod)for(const s of halves)b.line([w*.487*s,y,-.519],[-w*.489*s,y+1.04,-.519],.017,steel,'metal')
  const choices=['case','drums','parts','cable']
  for(let k=0;k<4;k++){
   const t=b.at((k-1.5)*w*.24,y+.133,.082,r()*.089-.053)
   const kind=choices[(j*5+seed+k)%4]
   if(kind==='drums'){
    t.rod(0,.369,0,.296,.711,k%2?0xa6432e:0x2d7776,'coat',0,0,true)
    for(const h of [.081,.313,.663])t.rod(0,h,0,.309,.031,steel,'metal')
   }else if(kind==='cable'){
     for(let i=0;i<4;i++)t.put(loop,0,.107+i*.119,0,.744,.741,.823,black,'rubber',half)
   }else{
    const w=.54+.23*r(),h=.507+.327*r()
    t.box(0,h*.5,0,w,h,.777,kind==='case'?linseed:steel,kind==='case'?'wood':'metal')
    for(const s of halves)t.box(w*.36*s,h*.5,0,.046,h+.011,.803,kind==='case'?umber:navy,'metal')
    t.box(0,.437,.396,.243,.167,.016,cream,'paint')
    if(!lod)t.plane(0,.437,.406,.229,.071,0xffffff,strip('B-46  3/8',ivory,black))
   }
  }
 }
}
function backwork(b,w,d,lod,c=navy){
 const p=b.at(0,0,-d,PI)
 p.box(0,.511,.042,w,.982,.166,asphalt,'concrete')
 p.box(0,4.671,.489,w+.215,.313,1.131,c,'metal')
 for(const s of halves){
  p.rod(0,4.065+.312*s,.339,.127,w-.173,s>0?steel:oxide,'metal',0,half,true)
  p.box(s*w*.244,1.892,.124,3.327,3.683,.108,navy,'ribs')
  if(lod===2)continue
  p.rod(w*.426*s,2.487,.221,.138,4.973,steel,'metal')
  for(let j=-1;j<=1;j++){
   const x=(.212+.124*j)*w*s
   p.box(x,4.116,.224,.081,.89,.638,black,'metal')
   p.rod(x,4.064+.312*s,.343,.157,.051,steel,'metal',0,half,true)
  }
  p.box(s*w*.244,1.857,.199,.069,3.527,.128,steel,'metal')
  p.plane(s*w*.244-.864,2.133,.213,.911,1.331,0xffffff,print('deck'))
  sconce(p,s*w*.244,4.629,.36,c,lod)
 }
}
function rollGate(b,w,h,lod,c=ice){
 b.box(0,h*.5,0,w,h,.156,c,'metal')
 b.box(0,h+.145,.096,w+.212,.383,.396,navy,'ribs')
 b.box(0,.19,.078,w,.263,.12,black,'rubber')
 for(const k of halves)b.box(w*.496*k,h*.5,.131,.169,h,.266,navy,'metal')
 if(lod===2)return
 const n=Math.floor(h/.159)
 for(let j=1;j<n;j++)b.box(0,h*j/n,.091,w-.071,.021,.032,0x5c737b,'metal')
 for(let k=-1;k<=1;k++){
  b.put(soft,k*w*.282,2.119,.127,w*.22,.268,.069,navy,'metal')
  b.put(soft,k*w*.282,2.119,.157,w*.19,.199,.039,0x31475e,'glass')
 }
 b.box(0,.4,.101,w-.291,.059,.064,high,'coat')
}
function fluted(b,x,y,z,w,h,color,lod){
 b.box(x,y,z,w,h,.177,color,'ribs')
 if(lod)return
 const n=Math.ceil(w/.311)
 for(let j=0;j<=n;j++)b.box(x+(j/n-.5)*w,y,z+.109,.043,h,.064,color,'metal')
}
function canopyBay(b,w,d,lod){
 const g=panel('loft.truss',[[-.5,0],[-.5,.147],[0,1],[.5,.147],[.5,0]])
 b.put(g,0,0,-d*.5,w,3.031,d,0x486269,'ribs')
 const a=Math.atan2(2.587,w*.5),span=Math.hypot(w*.5,2.587)
 for(const s of halves){
  b.box(s*w*.25,1.683,-d*.5,span+.936,.277,d+1.314,0x397681,'ribs',0,-s*a)
  b.box(s*w*.25,1.683,.741,span+1.074,.396,.194,navy,'metal',0,-s*a)
  b.box(s*w*.25,1.614,.846,span+1.082,.091,.076,high,'paint',0,-s*a)
  if(lod===2)continue
  b.box(w*.5*s,.182,-d*.5,.571,.283,d+.911,navy,'metal')
  for(let j=0;j<5;j++)b.box(w*.25*s,1.87,j*(d-1.623)/4-d+.743,span+.748,.078,.058,0x6b8990,'metal',0,-s*a)
  for(let j=0;j<3;j++){
   const x=s*w*(.115+.117*j),t=b.at(x,0,0)
   const h=3.02-5.19*Math.abs(x)/w
   t.box(0,h+.249,-d*.471,w*.086,.118,d*.591,0x416677,'glass',0,-s*a)
   if(!lod)for(let k=0;k<9;k++)t.box(0,h+.314,-d*(.18+.073*k),w*.087,.037,.063,steel,'metal',0,-s*a)
   if(h>.801)boxWindow(t,0,h*.434,.017,w*.103,h*.675,lod,{frame:navy,trim:navy,back:0x4f7884,panes:4,hatch:false})
  }
 }
 b.rod(0,3.056,-d*.5,.216,d+1.609,steel,'metal',half,0,true)
 const roof=b.at(0,3.191,-d*.457)
 roof.box(0,.579,0,w*.237,1.329,d*.74,navy,'ribs')
 roof.box(0,1.269,0,w*.27,.158,d*.773,0x476469,'metal')
 if(lod<2)for(const s of halves){
  const vent=roof.at(w*.119*s,.627,0,s*half)
  for(let j=0;j<7;j++)vent.box(0,(j-3)*.117,.033,d*.661,.087,.128,steel,'metal',0,0,.266)
 }
}
function ventilator(b,r,lod,c=navy){
 b.rod(0,0,0,r,.317,black,'grate',half,0,true)
 b.put(halo,0,0,.181,2.112*r,2.112*r,2.173*r,c,'metal')
 if(lod)return
 for(let j=0;j<7;j++){
  const a=j*TAU/7
  b.put(soft,r*.458*Math.cos(a),r*.458*Math.sin(a),.163,r*.789,r*.266,.121,steel,'metal',.139,.301,a+.271)
 }
 b.rod(0,0,.326,r*.158,.137,0x799297,'metal',half)
 for(const k of [1.145,1.639,1.991])b.put(spoke,0,0,.421,k*r,k*r,1.027,steel,'metal')
 for(let j=0;j<4;j++)b.box(0,0,.422,r*2.062,.032,.034,c,'metal',0,j*PI*.25)
}
export function repairHall(b,{w=31.618,d=18.408,lod=0,seed=15}={}){
 const H=10.648,gate=w*.508,u=(w-gate)*.5,depth=5.989
 b.solid(0,-d*.5,w,d+.071,H+.214,0,'shipyard.hall')
 b.solid(0,.594,w,1.714,3.922,6.691,'shipyard.gantry')
 b.box(0,H*.495,-.5*(d+depth),w,H,d-depth,0x487785,'ribs')
 b.box(0,7.851,-depth*.5,w,5.622,depth+.067,navy,'metal')
 b.box(0,.075,-depth*.5,w,.161,depth+.936,0x98a29e,'concrete')
 b.box(0,9.163,.091,w-.128,2.876,.277,0x254a58,'ribs')
 canopyBay(b.at(0,H,0),w,d,lod)
 backwork(b,w,d,lod)
 b.box(0,6.611,.733,w+.253,.356,2.052,navy,'metal')
 b.box(0,6.783,1.636,w+.319,.128,.276,high,'paint')
 b.box(0,6.393,1.531,w-.492,.036,.066,0xe5aa64,'lit')
 for(const s of halves){
  const x=(w*.5-u*.5)*s,t=b.at(x,0,0)
  t.box(0,3.131,-depth*.5,u,6.24,depth,0xb1c4bf,'ribs')
  rollGate(t.at(0,0,.136),u*.731,4.618,lod,0x788e92)
  fluted(t,0,5.791,.106,u-.299,1.184,fern,lod)
  for(const k of halves){
    section(t,k*(u*.5-.243),H*.5,.166,.322,H+.164,.484,navy,lod)
    t.box(k*(u*.5-.239),1.116,.232,.472,2.23,.516,high,'coat')
  }
  light(t,0,5.286,1.117,0xd7f0ff,23.78,3.252,7.613)
  light(b,s*gate*.31,4.872,-.674,0xffc577,26.414,4.651,7.716)
  if(lod===2)continue
  for(const k of halves){
   t.box(k*(u*.5-.238),1.211,.5,.464,.312,.047,navy,'rubber')
   t.line([k*(u*.5-.26),5.647,.336],[k*(u*.5-.26),6.477,1.463],.066,steel,'metal',true)
  }
  boxWindow(t,0,8.907,.197,u-.941,2.071,lod,{frame:steel,trim:navy,panes:7,back:0x376470})
  t.plane(0,5.695,.244,u*.67,.811,0xffffff,strip(s<0?'01   零件装配':'03   电气检修',navy))
  t.box(0,5.695,.183,u*.706,.932,.111,navy,'coat')
  for(const k of halves)t.rod(k*u*.297,5.638,.349,.107,.104,s>0?0xffbf4b:0x5af2b0,'lit',half)
  for(const k of halves)t.rod(k*u*.348,6.441,.998,.102,.416,0xcfe8ef,'lit',0,half)
  const side=b.at(s*w*.5,0,-d*.5,s*half)
  side.box(0,.361,0,d,.722,.239,asphalt,'stone')
  for(let j=-2;j<=2;j++){
   boxWindow(side,j*d*.186,6.585,.023,d*.163,2.111,lod,{frame:navy,trim:steel,panes:5})
   section(side,(j-.489)*d*.186,H*.5,.102,.209,H,.307,navy,lod)
  }
  for(const y of [3.639,4.122])side.rod(0,y,.309,.144,d,oxide,'metal',0,half)
  for(let i=-1;i<=1;i++)side.rod(d*.291*i,2.349,.494,.118,4.616,steel,'metal')
  side.box(0,8.931,.132,d*.744,1.733,.136,navy,'metal')
  side.plane(0,8.923,.209,d*.604,1.244,0xffffff,strip('东屿修船所   /   EAST ISLE',navy))
  side.plane(-d*.259,1.837,.089,1.991,2.831,0xffffff,print('yard'))
 }
 if(lod===2){
  b.box(0,3.077,-2.883,gate,6.116,.462,0x213946,'ribs')
  return
 }
 for(const s of halves){
  section(b,s*gate*.247,3.189,-.149,.271,6.466,.412,navy,lod)
  b.box(s*gate*.254,1.227,-.166,.357,2.235,.536,gold,'paint')
  for(let i=0;i<2;i++)workRack(b.at(s*(1.852+i*3.616),.159,-4.824),{w:3.481,lod,seed:seed+i*3+s})
  for(let i=0;i<2;i++)pendant(b,s*(1.8+i*3.43),4.963,-1.383,.293,navy,1.373,lod)
  b.box(s*gate*.266,4.493,-3.544,gate*.452,.391,4.22,0x35494c,'metal')
  b.box(s*gate*.266,4.242,-2.508,gate*.36,.046,.227,0xffd8a1,'lit')
  b.box(s*gate*.372,2.173,-.283,gate*.198,4.184,.128,0x5b7c81,'glass')
  for(let j=-2;j<=2;j++)b.box(s*gate*.372+j*.63,2.186,-.191,.051,4.217,.114,steel,'metal')
  for(let j=0;j<5;j++)b.box(s*gate*.372,.243+j*.968,-.191,gate*.207,.059,.117,steel,'metal')
 }
 b.box(0,5.613,.088,gate+.247,1.574,.271,0xbecdc6,'ribs')
 for(let j=0;j<7;j++)b.box(0,5.086+.171*j,.236,gate,.036,.044,steel,'metal')
 b.box(0,8.717,.311,gate-.512,2.443,.344,navy,'metal')
 for(const s of halves)b.box(0,8.733+s*1.236,.499,gate-.257,.084,.164,high,'coat')
 if(!lod)die(b,'东屿修船所',0,8.922,.593,8.82,1.469,0xfff1d0,.147)
 else b.plane(0,8.907,.498,8.944,1.492,0xffffff,strip('东屿修船所',navy))
 b.plane(0,7.888,.493,5.942,.361,0xffffff,strip('EAST   ISLE   /   SHIPYARD',navy,0xffc75e))
 for(const s of halves){
  b.box(s*gate*.376,8.766,.536,1.831,1.974,.211,high,'metal')
  b.plane(s*gate*.376,8.766,.647,1.671,1.832,0xffffff,print('yard','seal'))
  sconce(b,3.87*s,9.957,.546,navy,lod)
  b.rod(s*gate*.491,5.919,.422,.106,.317,safety,'lit')
 }
 rail(b,0,6.879,1.653,w-.228,lod,high,.827)
 if(!lod)ladder(b,-w*.491,.365,.917,6.535,lod)
 rail(b,0,.179,.391,gate-.451,lod,high,1.194)
 chevron(b,0,.241,.408,gate-.441,.231,lod)
 b.plane(0,.819,.456,2.361,.41,0xffffff,strip('工 作 区   请 勿 进 入',oxide))
 b.box(0,.811,.412,2.491,.526,.071,oxide,'metal')
 compressor(b.at(-2.011,.153,-2.002),lod,seed)
 rollingToolbox(b.at(1.614,.153,-1.346,.313),lod)
 rollingToolbox(b.at(-.334,.153,-2.361,-.074),lod,fern)
 if(!lod)for(let i=-2;i<3;i++){
   const p=b.at(2.44+i*.437,0,-3.379)
   p.rod(0,1.029,0,.192,1.741,i%2?steel:0xa95032,'metal')
   p.put('ball',0,1.884,0,.383,.341,.383,i%2?steel:0xa95032,'coat')
   p.box(0,1.337,.207,.277,.491,.037,cream,'paint')
   p.rod(0,2.121,0,.079,.139,brass,'metal')
   p.put(halo,0,2.234,0,.203,.203,.271,oxide,'metal',half)
 }
}
function curbBase(b,w,d,h,lod,key){
 const p=identities[key]
 b.box(0,.094,-d*.5,w+.429,.191,d+.476,0xf2e8de,finish('fairface'))
 b.box(0,h*.5,-d*.5-1.988,w,h,d-3.976,p.main,'ribs')
 b.box(0,h*.5+1.726,-1.987,w,h-3.452,4.04,p.tint,'ribs')
 for(const s of halves){
  b.box((w*.5-.119)*s,1.78,-1.953,.239,3.567,4.093,p.main,'metal')
  b.box((w*.5-.137)*s,h*.5,.11,.194,h,.169,high,'metal')
 }
 if(lod===2){
  b.box(0,1.771,-1.943,w-.089,3.538,3.889,0x315365,'glass')
  return
 }
 for(const s of halves){
  const t=b.at(s*w*.5,0,-d*.5,half*s)
  t.box(0,.371,.083,d,.756,.164,asphalt,'concrete')
  for(let j=0;j<Math.round(d/2.73);j++)t.box(1.491+j*2.73-d*.5,h*.5,.058,.145,h,.112,p.main,'metal')
  t.box(0,3.417,.141,d,.169,.176,p.acid,'metal')
  boxWindow(t,0,h-.967,.107,Math.min(4.816,d*.594),1.319,lod,{frame:p.main,trim:steel,back:0x426173,panes:5})
  t.rod(-d*.368,h*.5,.239,.101,h+.038,steel,'metal')
  if(!lod)t.plane(d*.281,1.916,.133,1.411,2.081,0xffffff,print(key,'poster'))
 }
 const q=b.at(0,0,-d,PI)
 q.box(0,3.029,.284,w+.177,.153,.773,p.tint,'metal')
 for(const s of halves){
  boxWindow(q,w*.265*s,1.934,0,w*.223,1.373,lod,{frame:steel,trim:navy,back:0x48666a,panes:3})
  boxWindow(q,w*.223*s,h-1.09,0,w*.271,1.593,lod,{frame:steel,trim:navy,back:0x48666a,panes:3})
 }
 panelDoor(q,0,.121,.102,1.614,2.712,lod,p.main)
 ladder(q,w*.44,.026,.295,h,lod)
}
function engineMotor(b,lod){
 // A cutaway diesel on a rotating maintenance stand, crankshaft across X.
 b.box(0,.209,0,2.77,.377,1.172,navy,'metal')
 b.box(0,.811,0,2.378,.757,1.086,fern,'coat')
 b.box(0,1.279,0,2.292,.294,.912,blueGrey,'metal')
 b.rod(-1.288,.877,.148,.52,.287,navy,'metal',0,half,true)
 b.put(loop,-1.468,.874,.154,1.03,1.038,1.041,high,'metal',0,half)
 for(let j=0;j<4;j++){
  const x=(j-1.5)*.553
  const t=b.at(x,0,0)
  t.put(corner,0,1.526,0,.529,.334,.831,0x72868d,'metal')
  t.rod(0,1.918,-.063,.159,.59,0x476361,'coat')
  t.rod(0,2.212,-.063,.194,.073,steel,'metal')
  t.rod(0,.927,.583,.169,.123,navy,'metal',half,0,true)
  if(!lod){
   for(let k=0;k<3;k++)t.rod(0,.927,.677+k*.031,.114-k*.017,.041,k===1?gold:steel,'metal',half)
   t.put(curve('motor.manifold',[[.004,1.89,.044],[.013,1.88,.436],[.021,1.677,.61],[.034,1.319,.679]],.063,13),0,0,0,1,1,1,oxide,'metal')
   bolts(t,0,1.506,.417,.391,.214,lod)
  }
 }
 b.rod(0,1.264,.671,.091,2.465,oxide,'metal',0,half)
 if(lod)return
 b.rod(.919,.849,.786,.157,.781,high,'coat')
 b.rod(.919,1.248,.786,.184,.068,navy,'metal')
 b.rod(-.911,.849,.786,.151,.781,ice,'coat')
 b.put(curve('motor.fuel',[[-.811,1.407,-.117],[-.729,1.921,-.427],[.084,2.356,-.387],[1.002,2.301,-.296],[1.279,1.392,.079],[1.033,.916,.813]],.032),0,0,0,1,1,1,black,'rubber')
 b.box(0,.484,.552,1.48,.226,.066,navy,'metal')
 b.plane(0,.471,.589,1.32,.195,0xffffff,strip('ME   /   3900',navy))
}
const blueGrey=0x5b7477
export function machinist(b,{w=15.05,d=17.651,lod=0,seed=25}={}){
 const h=8.786
 b.solid(0,-d*.5+.071,w,d+.187,h,0,'shipyard.machinist')
 b.solid(0,1.111,w,2.432,.496,3.148,'shipyard.canopy')
 curbBase(b,w,d,h,lod,'engine')
 roofLedge(b,0,h,-d*.5,w,d+.36,navy,lod)
 const h2=b.at(-w*.184,h+.112,-d*.57)
 h2.box(0,1.127,0,w*.425,2.231,d*.664,fern,'ribs')
 h2.box(0,2.313,0,w*.44,.152,d*.691,navy,'metal')
 for(const s of halves){
   light(b,w*.24*s,2.923,1.367,0xffcf8e,16.633,3.452,6.619)
   light(b,w*.238*s,2.896,-.986,0xbadfee,11.878,3.466,5.217,'showcase')
   b.rod(w*.376,h+1.209,-d*(.639+s*.167),.472,2.541,steel,'metal',0,0,true)
   b.rod(w*.376,h+2.583,-d*(.639+s*.167),.618,.276,navy,'metal',0,0,true)
 }
 b.box(0,3.446,.776,w+.397,.287,2.476,navy,'ribs')
 b.box(0,3.421,1.986,w+.471,.259,.172,high,'coat')
 b.box(0,3.234,1.932,w-.177,.051,.093,0xffdcaa,'lit')
 b.box(0,4.523,.163,w-.621,1.538,.269,navy,'metal')
 if(lod===2)return
 for(let j=-1;j<=1;j++){
   ventilator(h2.at(j*w*.131,1.111,d*.339),.721,lod,ice)
   const x=j*w*.289
   boxWindow(b,x,7.119,.033,w*.236,1.886,lod,{frame:steel,trim:navy,back:0x496879,panes:5})
   sconce(b,x,5.274,.291,navy,lod)
 }
 b.box(0,5.599,.212,w-.047,.314,.607,navy,'metal')
 if(!lod)die(b,'海虎机电',-.872,4.523,.391,5.259,1.094,0xffeedb,.113)
 else b.plane(-.872,4.523,.311,5.341,.867,0xffffff,strip('海虎机电',navy))
 b.plane(w*.245,4.521,.337,3.396,.74,0xffffff,print('engine','plate'))
 b.plane(-w*.349,4.532,.315,1.244,1.233,0xffffff,print('engine','seal'))
 for(let j=-2;j<=2;j++){
  const x=j*(w*.234)
  b.line([x,3.719,.216],[x,3.551,1.989],.027,steel,'metal')
  b.box(x,3.249,.979,.071,.104,1.914,gold,'metal')
 }
 const supply=b.at(w*.289,.19,0)
 supply.box(0,1.68,-2.119,w*.379,3.36,3.614,navy,'metal')
 rollGate(supply,w*.33,2.773,lod,0x628483)
 const service=b.at(w*.021,.18,0)
 service.box(0,1.697,-1.67,2.329,3.369,3.462,ice,'ribs')
 panelDoor(service,0,.043,.163,1.813,2.853,lod,navy)
 const window=b.at(-w*.26,.186,-.037)
 engineMotor(window.at(0,0,-1.268,.172),lod)
 workRack(window.at(0,0,-3.234),{seed,w:5.318,lod})
 window.box(0,.211,-1.186,w*.409,.417,2.651,navy,'metal')
 window.box(0,.379,.164,w*.411,.107,.114,gold,'metal')
 const span=w*.428
 for(let i=0;i<=4;i++){
  const x=span*(i/4-.5)
  window.box(x,1.595,.073,.083,3.096,.112,navy,'metal')
  if(i<4)window.plane(x+span*.125,1.766,.031,span*.25-.037,2.607,0x93c6c4,pane)
 }
 for(const s of halves){
  pendant(window,1.273*s,3.041,-.832,.25,navy,1.047,lod)
  b.box(w*.486*s,1.671,.201,.336,3.317,.509,navy,'metal')
  b.box(w*.486*s,.584,.204,.424,1.167,.626,gold,'paint')
  for(let j=0;j<3;j++)b.box(w*.486*s,.217+j*.332,.526,.427,.127,.029,navy,'paint')
 }
 if(!lod){
   const q=b.at(w*.424,0,.359)
   q.box(0,1.837,0,.743,1.093,.262,0x7a8d90,'metal')
   q.box(0,1.985,.164,.509,.239,.084,0x182428,'glass')
   for(let j=-1;j<=1;j++)q.rod(j*.131,1.658,.151,.037,.093,j===0?0xffb81f:0xc04432,'coat',half)
 }
}
function containerTrim(b,w,H,c,lod){
 for(const s of halves){
  b.box(0,H*.5+s*(H*.5-.091),.111,w+.045,.186,.242,c,'coat')
  b.box(s*(w*.5-.111),H*.5,.073,.216,H,.279,c,'metal')
  if(lod===2)continue
  for(const j of halves){
   const x=s*(w*.5-.112),y=H*.5+j*(H*.5-.098)
   b.put(corner,x,y,.163,.211,.198,.207,steel,'metal')
   b.put(soft,x,y,.274,.106,.064,.014,black,'rubber')
  }
 }
}
function pot(b,lod){
 b.rod(0,.155,0,.239,.308,steel,'metal',0,0,true)
 b.rod(0,.314,0,.245,.04,0x97adac,'metal',0,0,true)
 b.put('ball',0,.336,0,.471,.14,.471,steel,'metal')
 b.rod(0,.42,0,.079,.073,black,'metal')
 if(!lod)for(const s of halves)b.box(.239*s,.264,0,.146,.036,.081,black,'rubber')
}
const bowl=rev([[0,0],[.053,0],[.056,.024],[.093,.051],[.115,.104],[.111,.113],[.098,.111],[.094,.083],[0,.023]],20)
export function noodles(b,lod,seed){
 b.put(bowl,0,.003,0,1,1,1,seed%2?white:0x436360,'coat')
 b.rod(0,.099,0,.098,.016,0xa95524,'coat',0,0,true)
 if(lod)return
 b.put(spoke,0,.116,0,.233,.233,.117,oxide,'coat',half)
 for(const k of halves){
  b.line([-.061,.078,.021*k],[.144,.322,.037*k],.006,umber,'wood')
  b.put('ball',k*.047,.119,0,.059,.023,.093,0xdea756,'coat',0,k*.317)
 }
 for(let j=0;j<7;j++)b.put('globe',.047*Math.sin(j),.132,.054*Math.cos(j),.022,.021,.019,0x487245,'coat')
}
function kitchen(b,w,lod){
 b.box(0,.389,-.382,w,.788,.838,0xac542c,'wood')
 b.box(0,.803,-.326,w+.167,.109,1.071,0xc18852,'wood')
 b.box(0,.577,.047,w,.066,.077,0x644032,'wood')
 b.box(0,.124,.069,w,.051,.042,brass,'brass')
 b.box(0,1.487,-3.532,w,2.98,.201,0xffdfa9,finish('facade'))
 b.box(0,.536,-2.871,w,1.127,.937,navy,'metal')
 b.box(0,1.113,-2.864,w,.067,.973,steel,'metal')
 b.box(0,2.474,-2.871,w-.156,.462,.982,steel,'ribs')
 b.box(0,2.221,-2.409,w-.251,.069,.117,0xffe4bf,'lit')
 for(const s of halves){
   pot(b.at(s*w*.279,1.149,-2.671),lod)
   pendant(b,w*.279*s,3.093,-.671,.409,oxide,.771,lod)
   b.box(s*(w*.5-.019),1.499,-1.792,.077,2.977,3.674,0xe9d6ab,'tile')
 }
 const dishes=['海鲜面   16','卤肉饭   18','煎饺   12','番茄汤    6','热茶    4']
 for(const [i,menu] of dishes.entries()){
   const t=b.at((i-2)*w*.175,2.461,-.216)
   t.box(0,0,0,w*.157,.359,.041,ivory,'wood')
   t.plane(0,0,.031,w*.151,.311,0xffffff,strip(menu,0xffe9bf,oxide))
   t.line([0,.177,.019],[0,.658,.019],.011,black,'metal')
 }
 for(let j=0;j<4;j++){
   const x=(j-1.5)*w*.217
   noodles(b.at(x,.862,-.039),lod,j)
   if(!lod){
    const q=b.at(x+.298,.862,-.153)
    q.rod(0,.114,0,.055,.226,0xa0381c,'coat')
    q.rod(0,.258,0,.027,.084,high,'paint')
    q.box(.181,.081,.003,.198,.16,.171,0x8c5a3f,'wood')
    q.box(.181,.174,.003,.159,.041,.069,ivory,'canvas')
   }
 }
 if(lod)return
 const utensils=b.at(-w*.146,0,-3.144)
 utensils.rod(0,2.083,0,.028,3.622,steel,'metal',0,half)
 for(let j=0;j<6;j++){
  const q=utensils.at((j-2.5)*.317,2.086,0)
  q.put(halo,0,-.032,0,.108,.11,.293,steel,'metal',0,half)
  q.rod(0,-.211,.057,.018,.344,j%2?umber:navy,'metal')
  if(j%3)q.put('ball',0,-.452,.073,.222,.244,.109,steel,'metal',-.42)
  else q.box(0,-.417,.069,.138,.213,.034,steel,'metal',0,0,-.313)
 }
 for(let j=0;j<4;j++){
  const x=1.154+.419*j
  for(let i=0;i<4;i++)b.put(bowl,x,1.147+i*.039,-3.017,1.44,1.51,1.44,i%2?0x4d6f72:ivory,'coat')
 }
 b.box(-.746,1.179,-2.811,1.292,.107,.573,black,'metal')
 b.box(-.746,1.221,-2.811,1.204,.053,.454,steel,'metal')
 b.put(curve('sink.pipe',[[-.879,1.121,-3.117],[-.868,1.49,-3.116],[-.848,1.558,-2.954],[-.832,1.466,-2.867]],.023),0,0,0,1,1,1,steel,'metal')
 for(const s of halves){
   const t=b.at((w*.5-.076)*s,1.552,-1.724,-s*half)
   t.box(0,0,0,.894,1.374,.041,oakTone,'wood')
   t.plane(0,0,.023,.806,1.281,0xffffff,print('diner','poster',s>0?0:1))
 }
}
const oakTone=0x803d22
const lampProfile=rev([[.041,0],[.124,.017],[.173,.081],[.204,.159],[.211,.271],[.201,.367],[.174,.466],[.111,.524],[.057,.543]],22)
export function galley(b,{w=11.342,d=10.347,lod=0,seed=11}={}){
 const h=6.631,c=0x99422f
 b.solid(0,-d*.5+.108,w,d+.244,h,0,'shipyard.diner')
 b.solid(0,.818,w,1.853,.869,2.911,'shipyard.foodwing')
 light(b,-w*.208,2.851,.797,0xffb763,13.17,w*.324,6.411)
 light(b,w*.267,2.876,.994,0xffcf8d,12.65,w*.231,5.671)
 light(b,-w*.133,2.782,-1.489,0xffd288,11.282,2.376,4.478,'showcase')
 curbBase(b,w,d,h,lod,'diner')
 b.box(0,3.311,.826,w+.463,.222,2.014,navy,'metal')
 b.box(0,3.503,1.831,w+.514,.618,.147,c,'metal')
 b.box(0,3.799,1.831,w+.559,.076,.232,brass,'metal')
 b.box(0,3.17,1.832,w+.579,.023,.088,0xe8a663,'lit')
 b.box(0,5.071,.118,w,3.125,.221,0x44777c,'ribs')
 containerTrim(b.at(0,3.456,.195),w,3.152,fern,lod)
 containerTrim(b,w,3.361,c,lod)
 b.box(0,h+.208,-d*.5,w+.247,.293,d+.331,navy,'metal')
 b.box(w*.161,h+1.274,-d*.524,w*.428,1.919,d*.441,0x446269,'ribs')
 b.box(w*.161,h+2.27,-d*.524,w*.457,.139,d*.483,navy,'metal')
 if(lod===2)return
 const bar=w*.637
 kitchen(b.at(-w*.142,.183,0),bar,lod)
 b.box(w*.339,1.726,-1.622,w*.264,3.429,3.368,navy,'wood')
 panelDoor(b,w*.326,.202,.153,1.684,2.682,lod,0x783e2e)
 b.plane(w*.328,1.999,.194,.576,.849,0xffffff,print('diner','poster'))
 if(!lod)die(b,'船工食堂',-.927,3.501,1.977,3.409,.504,0xffe99f,.072)
 else b.plane(-.927,3.499,1.911,3.551,.497,0xffffff,strip('船工食堂',c,cream))
 b.plane(w*.263,3.484,1.917,2.373,.41,0xffffff,strip('MESS   HALL',c,white))
 for(let i=-1;i<=1;i++){
   boxWindow(b,i*w*.29,5.157,.263,w*.211,1.591,lod,{trim:navy,frame:ivory,blind:0xa87c57,panes:3})
   b.box(i*w*.29,6.063,.653,w*.231,.092,.793,navy,'metal',0,0,.233)
 }
 for(let i=0;i<7;i++){
  const t=b.at((i-3)*w*.138,2.331,1.489)
  t.rod(0,.722,0,.012,.344,black,'metal')
  t.put(lampProfile,0,0,0,1,1,1,i%2?0xffcf89:0xf65a2a,'lit')
  for(const y of [0,.542])t.rod(0,y,0,.117,.061,black,'metal')
  if(!lod){
   for(let j=0;j<8;j++){
     const y=.088+j*.052
     const r=Math.sqrt(.214**2-((y-.264)*.596)**2)
     t.put(spoke,0,y,0,r*2.196,r*2.196,.154,oxide,'paint',half)
   }
  }
 }
 for(const side of halves){
  b.line([w*.437*side,4.459,.284],[w*.441*side,3.664,1.819],.029,steel,'metal')
  b.box(w*.472*side,1.681,.319,.177,3.217,.196,0xa9532b,'metal')
  const x=w*.437*side
  b.box(x,1.881,.196,.693,2.171,.118,oxide,'wood')
  b.plane(x,1.883,.262,.641,2.041,0xffffff,print('diner','flag',side>0?1:0))
  const q=b.at(-w*.332,h+.159,-d*.5+side*.946)
  q.rod(0,.846,0,.334,1.789,steel,'metal',0,0,true)
  q.rod(0,1.636,0,.433,.244,fern,'metal',0,0,true)
 }
 if(!lod){
  ventilator(b.at(w*.168,h+1.278,-d*.299),.564,lod,steel)
  rail(b,0,h+.371,.014,w-.727,lod,0x5a7d81)
  foot(b,0,0,w+.44,3.16)
 }
}
export function watchHouse(b,{w=12.342,d=8.986,lod=0,seed=7}={}){
 const h=6.636
 b.solid(0,-d*.5-.251,w,d-.383,h,0,'shipyard.office')
 b.solid(0,.679,w,1.885,.277,3.163,'shipyard.catwalk')
 b.solid(.142*w,.792,w*.462,1.602,3.197,0,'shipyard.ladder')
 b.box(0,h*.5,-d*.5-.256,w,h,d-.519,navy,'ribs')
 b.box(0,4.991,-d*.5+.279,w,3.297,d+.576,0x73928f,'ribs')
 b.box(0,h+.105,-d*.5,w+.694,.232,d+1.821,navy,'metal')
 b.box(0,.079,-d*.5+.153,w+.41,.176,d+.671,asphalt,'concrete')
 containerTrim(b.at(0,3.313,.592),w,3.302,navy,lod)
 b.box(0,3.291,.664,w+.424,.189,1.971,0x4d626c,'grate')
 b.box(0,3.265,1.617,w+.447,.199,.112,gold,'metal')
 for(const s of halves){
  const a=b.at(s*w*.5,0,-d*.5,half*s)
  containerTrim(a.at(0,3.313,0),d,3.302,fern,lod)
  if(lod===2)continue
  boxWindow(a,0,5.037,.113,d*.701,1.972,lod,{frame:navy,trim:steel,panes:6})
  a.box(0,2.521,.083,d*.674,.926,.167,navy,'metal')
  a.plane(0,2.521,.18,d*.628,.776,0xffffff,strip('东 屿   /   值 班 室',navy))
  a.rod(0,3.194,.171,.112,d+.537,high,'metal',0,half)
  a.rod(-d*.338,1.845,.247,.116,3.748,steel,'metal')
 }
 light(b,-w*.302,3.073,1.484,0xffdb9e,10.876,2.318,5.19)
 if(lod===2)return
 boxWindow(b,0,5.034,.741,w*.463,1.945,lod,{frame:steel,trim:navy,panes:7})
 boxWindow(b,-.354*w,5.013,.76,w*.175,1.924,lod,{frame:steel,trim:navy,panes:3})
 panelDoor(b,w*.351,3.399,.759,1.494,2.64,lod,navy)
 panelDoor(b,-w*.366,.082,-.486,1.628,2.714,lod,0x496365)
 boxWindow(b,w*.206,1.732,-.486,w*.388,1.377,lod,{frame:steel,back:0x385765,panes:5})
 plate(b,-.163*w,1.736,-.426,1.511,2.154,print('deck','poster'),gold,steel,.041)
 for(let i=-2;i<=2;i++){
  section(b,i*w*.23,1.614,.036,.168,3.23,.197,navy,lod)
  b.line([i*w*.23,2.251,.103],[i*w*.23,3.221,1.511],.066,navy,'metal',true)
 }
 rail(b,-w*.302,3.396,1.638,w*.396,lod)
 rail(b,w*.433,3.396,1.638,w*.142,lod)
 const stairX=w*.143,len=w*.438
 for(const s of halves){
  b.line([stairX-len*.5,.161,.943+s*.677],[stairX+len*.5,3.282,.943+s*.677],.078,steel,'metal',true)
  b.line([stairX-len*.5,.983,.943+s*.697],[stairX+len*.5,4.31,.943+s*.697],.031,high,'paint')
  for(let j=0;j<=5;j++){
   const x=stairX-len*.5+j*len*.2,y=.113+j*.645
   b.rod(x,y+.429,.943+s*.697,.027,1.019,high,'coat')
  }
 }
 const n=18
 for(let j=0;j<n;j++){
  const x=stairX+len*((j+.5)/n-.5),y=(j+1)*3.39/n
  b.box(x,y-.039,.946,len/n+.041,.077,1.361,0x7b8a95,'grate')
  if(!lod)b.box(x-len*.5/n,y-.039,.946,.063,.093,1.381,gold,'paint')
 }
 for(const s of halves){
  b.rod(w*.333*s,h+1.248,-d*.507,.058,2.433,steel,'metal')
  b.rod(w*.333*s,h+2.79,-d*.507,.017,.773,navy,'metal')
  b.rod(w*.333*s,h+2.466,-d*.507,.076,.166,0xff682a,'lit')
 }
 b.box(0,h+.784,-d*.509,w*.492,1.283,d*.476,fern,'ribs')
 if(!lod)for(const s of halves)ventilator(b.at(s*1.271,h+.887,-d*.266),.543,lod,steel)
}
export function dockCart(b,{lod=0,seed=36}={}){
 b.solid(0,0,1.731,1.291,1.713,0,'shipyard.cart')
 b.box(0,.237,0,1.712,.144,1.141,0x386071,'metal')
 if(lod===2){
  b.box(0,.671,0,1.677,.721,.947,gold,'coat')
  return
 }
 for(const s of halves){
  b.rod(-.739,.693,.468*s,.033,.918,steel,'metal')
  b.rod(-.752,1.153,0,.041,.989,black,'rubber',half)
  for(const j of halves){
   const q=b.at(.661*j,0,.524*s)
   q.rod(0,.144,0,.134,.092,black,'rubber',half)
   q.rod(0,.144,s*.051,.061,.032,steel,'metal',half)
   q.box(0,.247,0,.141,.157,.097,steel,'metal')
  }
  const p=b.at(-.441,.301,.237*s)
  p.rod(0,.655,0,.226,1.271,s>0?oxide:0x3f7c84,'coat',0,0,true)
  p.put('ball',0,1.287,0,.446,.273,.446,s>0?oxide:0x3f7c84,'coat')
  p.rod(0,1.423,0,.069,.147,brass,'metal')
  p.put(halo,0,1.516,0,.166,.166,.428,0xc03623,'metal',half)
  p.rod(0,1.044,0,.231,.126,ivory,'coat')
  p.rod(0,.714,0,.239,.054,black,'rubber')
 }
 b.put(corner,.307,.556,0,.839,.483,.773,gold,'coat')
 b.box(.332,.693,.386,.696,.117,.063,black,'rubber')
 b.box(.277,.813,0,.721,.034,.641,navy,'metal')
 for(let k=0;k<5;k++)b.put(loop,.327,.869+k*.067,.009,.623,.628,.463,black,'rubber',half)
 if(!lod){
  b.put(curve('torch',[[.33,1.173,0],[.771,1.057,.049],[.833,.658,.413],[.566,.584,.661],[-.077,.664,.652],[-.356,1.599,.37],[-.41,1.762,.191]],.019),0,0,0,1,1,1,0x355641,'rubber')
  b.rod(.069,.657,.424,.041,.043,0xdb4b21,'coat',half)
  foot(b,0,0,2.733,1.942)
 }
}
export function barriers(b,{w=6.18,lod=0,seed=43}={}){
 const n=Math.ceil(w/2.531)
 b.solid(0,0,w+.192,.426,1.067,0,'fence')
 for(let j=0;j<=n;j++){
  const x=(j/n-.5)*w
  b.rod(x,.484,0,.077,.924,gold,'metal')
  b.rod(x,.083,0,.178,.153,navy,'metal')
  if(lod===2)continue
  b.rod(x,.696,0,.079,.168,black,'rubber')
  b.rod(x,.949,0,.089,.087,white,'coat')
  if(j<n){
   for(let i=0;i<14;i++){
     const point=k=>[x+k/14*w/n,.833-.207*Math.sin(PI*k/14),0]
     b.line(point(i),point(i+1),.019,i%4<2?high:navy,'rubber')
    }
  }
 }
}
export function screwStand(b,{lod=0,seed=51}={}){
 b.solid(0,0,2.534,.971,2.691,0,'shipyard.screw')
 b.box(0,.136,0,2.566,.283,1.046,navy,'metal')
 b.box(0,.296,0,2.609,.044,1.073,high,'coat')
 for(const s of halves)b.line([s*.683,.263,-.172],[0,1.508,-.129],.12,navy,'metal',true)
 b.rod(0,1.549,.016,.334,.602,bronze,'metal',half,0,true)
 b.put('ball',0,1.549,.316,.509,.509,.477,brass,'brass')
 const blade=panel('ship.screw',[[-.104,-.073],[-.318,.416],[-.321,.691],[-.179,.891],[.273,1.108],[.481,1.171],[.534,.986],[.497,.736],[.317,.511],[.154,.176]],.073,.028)
 for(let j=0;j<5;j++){
  const a=TAU*j/5
  b.put(blade,0,1.549,.059,1,1,1,0xd6a559,'brass',0,.226,a+.057)
 }
 if(lod)return
 b.put(halo,0,1.549,.29,.621,.621,.863,umber,'metal')
 b.plane(0,.13,.531,1.116,.217,0xffffff,strip('D-41   /   青铜桨',navy))
 for(let i=0;i<6;i++){
  const a=i*TAU/6
  b.rod(.279*Math.cos(a),1.549+.279*Math.sin(a),.332,.029,.042,0x6b4c2c,'metal',half)
 }
 foot(b,0,0,3.301,1.974)
}
