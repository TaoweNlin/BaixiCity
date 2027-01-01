import * as T from 'three'
import {PI,TAU,seeded,foot} from '../kit.js'
import {finish} from '../../pipeline/finish.js'
import {identities,print,strip} from './printshop.js'
import {bulb,brass,bronze,warm,teak,oak,steel,coal,cream,ivory,corner,halo,spoke,halves,
  half,light,plate,rev,panel,pendant,sheet,pane,loop,boxWindow,panelDoor,sconce,balconyBox,die,roofLedge,curve,cached} from './craft.js'
const shades=[0xc06b3d,0x577467,0xe9d9bc,0x52667b,0xb7834f,0x9d4435,0x375557]
const travertine=0xffecd9,copper=0xb9623a,matte=0x493229,verdi=0x3c665a,charcoal=0x293439
const vessels=[
 [[0,.01],[.132,.01],[.142,.032],[.152,.076],[.212,.133],[.249,.248],[.256,.349],[.214,.466],[.109,.596],[.091,.657],[.093,.867],[.113,.879],[.106,.904],[.081,.904],[.077,.688],[0,.546]],
 [[0,0],[.182,0],[.191,.051],[.232,.075],[.33,.178],[.377,.359],[.381,.442],[.344,.531],[.292,.594],[.166,.641],[.156,.659],[.168,.699],[.166,.711],[.135,.714],[.129,.586],[0,.508]],
 [[0,0],[.15,0],[.153,.091],[.187,.132],[.23,.187],[.251,.363],[.239,.569],[.199,.641],[.172,.713],[.179,.786],[.218,.825],[.207,.843],[.157,.819],[.149,.697],[0,.572]],
 [[0,0],[.157,0],[.16,.046],[.254,.073],[.326,.142],[.391,.248],[.411,.346],[.399,.367],[.377,.363],[.34,.239],[.285,.171],[.209,.118],[.143,.106],[0,.106]]
]
const jars=vessels.map(profile=>rev(profile,24))
export function vessel(b,{id=1,seed=3,lod=0,size=1,surface=shades[seed%7]}={}){
 const q=jars[id],s=size,c=surface
 b.put(q,0,0,0,s,s,s,c,'coat')
 if(lod)return
 const [r,y]=vessels[id][id===0?12:id===1?12:id===2?11:7]
 const lip=cached('glazed-lip-'+id,()=>new T.TorusGeometry(r-.011,id===3?.017:.022,7,32))
 b.put(lip,0,s*y,0,s,s,s,seed%3?surface:brass,'coat',half)
 if(id!==3){
   const inside=id===0?.072:id===1?.129:.151
   b.rod(0,(y-.039)*s,0,inside*s,.004*s,seed%2?0x342924:0x4e3526,'wood',0,0,true)
   b.put(spoke,0,(y-.026)*s,0,r*s*2.211,r*s*2.211,.481*s,seed%2?ivory:brass,'brass',half)
 }
 if(id===2)for(const k of halves)b.put(halo,k*.211*s,.481*s,0,.214*s,.43*s,s,c,'coat')
 for(const [r,y] of [vessels[id][3],vessels[id][id===3?6:8]]){
  b.put(spoke,0,s*y,0,r*s*2.171,r*s*2.171,.67*s,seed%2?ivory:brass,'coat',half)
 }
 if(id!==3&&s>1){
   const [ring,h]=vessels[id][id===0?6:id===1?6:5]
   for(let k=0;k<20;k++){
    const t=b.at(0,h*s,0,k*TAU/20)
    t.put('ball',0,0,ring*s,.028*s,.093*s,.016*s,seed%2?0xe5c385:0x557c80,'coat',0,0,.414*(k%2?1:-1))
   }
   b.put(spoke,0,(h+.047)*s,0,ring*2.142*s,ring*2.142*s,.376*s,brass,'metal',half)
   b.put(spoke,0,(h-.044)*s,0,ring*2.149*s,ring*2.149*s,.351*s,brass,'metal',half)
 }
 if(id===0&&seed%2){
   const rng=seeded(seed)
   for(let i=0;i<5;i++){
    const h=(1.293+rng()*.416)*s,x=(i-2)*.158*s,z=(rng()-.5)*s*.612
    b.line([0,.834*s,0],[x,h,z],s*.006,0x716043,'wood')
    for(let j=0;j<4;j++){
     const u=1-.141*j,dx=(j%2?1:-1)*s*.047
     b.put('ball',u*x+dx,.849*s+(h-.849*s)*u,z*u,.133*s,.059*s,.079*s,j%3?verdi:0xb89662,'coat',0,.141*i,j%2?.596:-.607)
    }
   }
 }
}
function ribbonShape(b,{radius=1.5,height=4.34,lod=0,turn=.21,seed=0,skin=0xb9542f}={}){
 // The variable-section strip is a closed solid, including the folded edge.
 const shape=(u,v)=>{
  const a=TAU*u,k=Math.sin(a),c=Math.cos(a),d=Math.sin(a*2)
  const center=[.74*k+.207*Math.sin(a*2+.18),.5-.454*c,.222*d-.18*k]
  const R=.119+.062*Math.cos(a*2+.21),phi=2*a+.341
  const [w,h]=v,A=w*R*Math.cos(phi)+h*.031*Math.sin(phi),B=w*R*Math.sin(phi)-h*.031*Math.cos(phi)
  return [center[0]+A*k+B*.183*c,center[1]-A*c*.465,center[2]+B]
 }
 const n=lod===2?24:lod?48:90
 for(let f=0;f<4;f++){
  const dirs=[[-1,-1],[1,-1],[1,1],[-1,1]],p=dirs[f],q=dirs[(f+1)%4]
  const g=sheet('ribbon.'+n+'.'+f,n,1,(u,v)=>shape(u,[p[0]+v*(q[0]-p[0]),p[1]+v*(q[1]-p[1])]))
  b.put(g,0,.011,0,radius,height,radius,f%2?brass:skin,'coat',0,turn)
 }
}
export function sculpture(b,{radius=2.79,height=5.936,lod=0,seed=3,pool=true}={}){
 const r=radius,h=height,t=seed*.35
 b.solid(0,0,r*1.12,r*.686,h+.376,0,'quarter.sculpture')
 if(pool)for(let j=0;j<4;j++)b.solid(0,0,r*1.827,r*.726,.454,0,'bench',j*PI/4)
 if(pool){
  const rim=cached('courtyard.rim',()=>rev([[0,.012],[1,.012],[1,.281],[.971,.314],[.954,.319],[.951,.421],[.956,.444],[.946,.482],[.832,.482],[.822,.469],[.822,.317],[0,.317]],48))
  b.put(rim,0,0,0,r,1,r,travertine,finish('sandstone'))
  b.rod(0,.322,0,r*.823,.019,0x507b7d,'glass',0,0,true)
  b.rod(0,.382,0,r*.439,.167,0x514039,'stone',0,0,true)
  if(!lod){
   for(let i=0;i<32;i++){
    const p=b.at(0,0,0,i*TAU/32)
    p.box(0,.486,r*.887,.016,.009,r*.123,bronze,'brass')
    if(i%4===0)p.box(0,.303,r*.98,.476,.02,.053,0xffd890,'lit')
   }
   for(let j=0;j<4;j++)b.put(spoke,0,.337,0,r*(1.197+j*.163),r*(1.197+j*.163),.164,0x789b93,'coat',half)
  }
 }else b.box(0,.221,0,r*1.152,.449,r*.754,travertine,finish('sandstone'))
 const p=b.at(0,.422,0,t)
 ribbonShape(p,{radius:r,height:h,lod,seed,skin:seed%2?0xc36039:verdi})
 p.rod(0,.168,0,r*.119,.332,bronze,'metal',0,0,true)
 for(const s of halves){
  light(b,r*.36*s,1.316,.216,0xffb872,12.25,1.016,4.434,'point')
  light(b,r*.276*s,4.883,s*1.241,0xffbc7b,7.717,1.014,4.078,'point')
  if(lod<2){
   b.rod(s*r*.375,.49,.231,.113,.073,warm,'lit')
   b.rod(s*r*.375,.471,.231,.135,.081,0x544d43,'metal')
  }
 }
}
function galleryObject(b,id,seed,lod,scale=1){
 const h=.577+seed%5*.043
 b.box(0,h*.5,0,.773,h,.732,0xfffbf2,finish('sandstone'))
 b.box(0,.026,0,.763,.045,.722,matte,'metal')
 b.box(0,h,0,.781,.029,.739,brass,'brass')
 vessel(b.at(0,h+.011,0),{id,seed,lod,size:scale})
 if(!lod){
  b.box(.208,.51,.374,.231,.128,.031,0xebe4d8,'coat')
  b.plane(.208,.51,.395,.197,.059,0xffffff,strip('FORM   /   0'+id,0xede6cc,matte))
 }
}
function metalObject(b,kind,lod){
 const color=[0x379387,0xbe6a37,0xe29847,0x7b6149][kind]
 b.box(0,.445,0,.973,.888,.974,0xede4d2,finish('sandstone'))
 b.box(0,.893,0,.984,.036,.986,0x53453c,'metal')
 b.rod(0,.96,0,.346,.131,0x855137,'metal',0,0,true)
 if(kind===0){
   ribbonShape(b.at(0,.983,0),{radius:.672,height:1.602,lod,turn:.341,skin:color})
 }else if(kind===1){
   for(let i=0;i<3;i++){
     const q=b.at(0,1.306+i*.399,0,.588*i+.139)
     q.put(corner,0,0,0,.444,.448,.438,color,'metal',.151,0,.314)
     q.put(halo,0,0,.014,.774,.553,.791,brass,'metal',.212,.067,-.132)
   }
 }else if(kind===2){
   for(let j=0;j<4;j++)b.put(loop,0,1.781,0,1.236,1.58,.627,j%2?brass:verdi,'coat',.26*j,j*.601,.319*j)
 }else{
   for(let i=0;i<13;i++){
     const t=b.at(0,1.09,0,2.23*i/13)
     const h=1.512-.638*(i/13)
     t.box((i-6)*.037,h*.5,0,.492,h,.039,i%2?brass:color,'metal',0,.026*i)
   }
 }
 if(!lod)b.plane(0,.641,.491,.627,.127,0xffffff,strip('CAST   /   0'+(kind+1),0x685041))
}
function shelf(b,width,seed,lod){
 const r=seeded(seed+2389)
 b.box(0,1.373,0,width,2.746,.151,0x463229,'wood')
 for(let i=0;i<4;i++){
  const y=.288+i*.619
  b.box(0,y,.214,width+.051,.077,.449,teak,'wood')
  b.box(0,y+.068,.071,width-.089,.019,.041,warm,'lit')
  for(let j=0;j<6;j++){
   const scale=.369+.231*r()
   vessel(b.at((j-2.5)*width/6,y+.04,.245),{size:scale,id:r()*4|0,lod,seed:seed+11*i+j})
  }
 }
 for(const s of halves)b.box(s*width*.5,1.346,.196,.063,2.685,.486,teak,'wood')
}
function pottersWheel(b,lod){
 b.put(corner,0,.328,0,.764,.592,.541,0x36736d,'coat')
 b.rod(0,.671,0,.104,.126,charcoal,'metal')
 b.rod(0,.741,0,.374,.091,0x8d9691,'metal',0,0,true)
 b.rod(0,.81,0,.299,.047,0x926548,'wood',0,0,true)
 vessel(b.at(0,.837,0),{id:2,size:.682,surface:0xbd714d,lod,seed:6})
 if(lod)return
 for(const s of halves)b.rod(s*.293,.066,0,.046,.123,charcoal,'metal')
 for(let i=0;i<4;i++)b.box((i-1.5)*.103,.416,.279,.059,.131,.031,0x5d4738,'ribs')
 b.put(curve('wheel.cable',[[.261,.114,0],[.451,.036,.212],[.533,.013,.236],[.561,.026,.453]],.013,12),0,0,0,1,1,1,charcoal,'rubber')
 b.box(.559,.059,.537,.179,.093,.238,0x55463a,'metal',0,0,.108)
}
function inkPress(b,lod){
 const color=0x365b5b
 for(const s of halves){
  b.box(.523*s,.396,0,.108,.813,.881,color,'coat')
  b.box(.523*s,.076,0,.181,.118,1.106,charcoal,'metal')
  b.box(.686*s,1.162,-.121,.099,.621,.226,color,'coat')
  b.put(halo,.686*s,1.444,-.126,.277,.279,.479,brass,'metal',0,half)
 }
 b.box(0,.805,0,1.528,.098,1.016,color,'coat')
 b.box(0,.884,.111,1.472,.063,.918,teak,'wood')
 b.rod(0,1.128,-.135,.186,1.354,0x3b3c3d,'rubber',0,half,true)
 b.rod(0,1.128,-.135,.044,1.949,brass,'metal',0,half)
 b.plane(-.016,.919,.248,.923,.533,0xffffe3,print('press','poster'),0,-half)
 b.put(halo,.842,1.128,-.135,.884,.884,.817,color,'coat',0,half)
 if(!lod)for(let j=0;j<6;j++){
  const a=TAU*j/6
  b.line([.842,1.128,-.135],[.842,1.128+.414*Math.sin(a),-.135+.414*Math.cos(a)],.021,color,'metal')
 }
 b.rod(.925,1.542,-.135,.052,.199,teak,'wood',0,half)
}
function archBay(b,{w,rise,seat,stone,lod,key='shard',seed=0,bricks=true}){
 const r=(w-.49)*.5,diameter=2*r,p=identities[key]
 const arch=panel('stone-span',[[.5,1.164],[-.5,1.164],...Array.from({length:33},(_,j)=>[-.5*Math.cos(PI*j/32),Math.sin(PI*j/32)])])
 b.put(arch,0,seat,0,diameter,rise,.462,stone,'stucco')
 for(const s of halves)b.box((w*.5-.121)*s,(seat+rise*1.161)*.5,0,.239,seat+rise*1.161,.466,stone,'stucco')
 if(lod===2)return
 for(const s of halves){
   b.box((w*.5-.122)*s,seat,.028,.244,.176,.592,ivory,'tile')
   b.box((w*.5-.121)*s,.421,.012,.244,.844,.546,0xa3886d,'stone')
   b.box((r-.052)*s,seat*.5,-.007,.108,seat,.181,p.main,'coat')
   b.box((r-.069)*s,seat*.5,.094,.027,seat+.021,.051,brass,'metal')
 }
 const theta=i=>PI*i/24
 const at=(i,x,y,z)=>[x*Math.cos(theta(i)),seat+y*Math.sin(theta(i)),z]
 for(let j=0;j<24;j++){
   b.line(at(j,r-.05,rise-.043,-.004),at(j+1,r-.05,rise-.043,-.004),.061,p.main,'coat',true)
   if(!lod){
    b.line(at(j,r-.095,rise-.089,.063),at(j+1,r-.095,rise-.089,.063),.016,brass,'brass')
    const c=bricks?[0xc57247,0xcf8b5c,0xad573b,0xd7956e][(seed+j*5)%4]:j%2?0xf3dfbe:0xe6ceaf
    b.line(at(j+.024,r+.111,rise+.111,.274),at(j+.981,r+.111,rise+.111,.274),.115,c,bricks?'stucco':'stone',true)
    if(j%3===0)b.line(at(j+.028,r-.106,rise-.103,-.084),[0,seat,-.084],.021,p.main,'metal')
   }
 }
 b.box(0,seat,-.011,diameter-.131,.087,.231,p.main,'coat')
 b.box(0,seat-.106,.058,diameter-.197,.019,.072,brass,'brass')
 b.put(panel('upper-glass',Array.from({length:25},(_,j)=>[-.5*Math.cos(j/24*PI),Math.sin(j/24*PI)])),0,seat+.008,-.136,diameter-.154,rise-.095,.012,0x929d97,pane)
 if(!lod)for(const s of halves){
  const x=(r-.217)*s
  b.rod(x,seat-.022,.117,.054,.049,brass,'metal',half,0,true)
  if(bricks){
   for(let i=0;i<16;i++)b.box(s*(w*.5-.119),.935+i*.136,.238,.231,.119,.064,(seed+i)%3===0?0xbe734e:copper,'wood')
  }else for(let i=0;i<5;i++)b.box(s*(w*.5-.213+i*.045),seat*.5+.324,.252,.019,seat-.851,.024,0xc4ae87,'stucco')
 }
}
function galleryCase(b,{key,w,seed,lod,door=false}){
 const p=identities[key],d=3.316
 b.box(0,.096,-1.506,w,.193,3.721,0xe5c8aa,'stone')
 b.box(0,.142,-.102,w,.236,.733,0xd5b38d,'stone')
 b.box(0,1.844,-d,w,3.671,.119,p.main,'wood')
 b.box(0,3.184,-1.921,w,.146,3.058,0xa36643,'wood')
 for(const s of halves)b.box(s*(w*.5-.053),1.691,-1.714,.103,3.35,3.263,p.tint,'stucco')
 if(door){
  for(const s of halves)panelDoor(b,s*.607,.113,-.399,1.147,2.753,lod,matte)
  for(const s of halves){
    b.box(s*(w*.25+.606),1.547,-.519,(w-2.434)*.5,2.979,.263,p.main,'wood')
    if(!lod)for(let k=0;k<7;k++){
     b.box(s*(1.231+(w*.5-1.236)*(k+.5)/7),1.57,-.383,.024,2.738,.103,p.tint,'wood',s*.217)
    }
  }
  b.box(0,.087,.097,w-.081,.169,.77,travertine,'stone')
  b.plane(0,3.008,-.286,2.107,.326,0xffffff,strip(p.en+'   /   '+p.cn,p.main))
  return
 }
 if(key==='shard'){
  shelf(b.at(0,.191,-3.145),w-.251,seed,lod)
  if(seed%2)pottersWheel(b.at(-.281,.192,-1.362,-.312),lod)
  for(let j=0;j<3;j++){
   if(seed%2&&j===1)continue
   galleryObject(b.at((j-1)*w*.312,.194,-.934-j%2*.243),j===1?1:j,(seed*3+j)%21,lod,j===1?1.259:.932)
  }
 }else if(key==='arc'){
  plate(b,.616,1.702,-3.172,1.472,2.103,print(seed%2?'arc':'bronze'),brass)
  metalObject(b.at(-w*.312,.193,-1.661),seed%2?2:0,lod)
  metalObject(b.at(w*.301,.193,-.929),seed%2?3:1,lod)
  b.box(-.198,1.332,-2.062,.311,2.291,.118,p.tint,'wood')
  plate(b,-.183,1.412,-1.983,1.088,1.719,print(seed%2?'bronze':'arc','poster',seed%2),brass)
 }else{
  for(const s of halves)plate(b,s*.891,1.746,-3.124,1.46,2.146,print(s>0?key:'arc','poster',s>0?1:0),brass)
  inkPress(b.at(-.274,.192,-1.528,.351),lod)
 }
 const n=w>3.967?4:3
 for(let i=0;i<n;i++){
  const x=(i+.5-n*.5)/n*w
  b.plane(x,1.631,-.312,w/n-.035,2.748,0x96a49f,pane)
  if(i>0)b.box(x-w/(2*n),1.624,-.274,.046,2.893,.073,p.main,'metal')
 }
 b.box(0,.227,-.196,w,.164,.244,p.main,'wood')
 b.box(0,.327,-.184,w,.034,.286,brass,'brass')
 for(const s of halves){
   pendant(b,s*w*.244,3.116,-1.073,.417,matte,.819,lod)
   if(!lod){
     b.rod(.394*s,2.823,-1.921,.013,.578,matte,'metal')
     b.rod(.394*s,2.526,-1.921,.048,.241,brass,'metal')
   }
 }
}
function rooftopKiln(b,height,lod){
 const h=height
 const brick=0xbc6943
 const kiln=cached('stone.chimney',()=>rev([[.889,0],[.881,.092],[.847,.125],[.652,.822],[.655,.92],[.751,.943],[.767,.988],[.721,1],[.564,1],[.562,.858],[0,.857]],32))
 b.put(kiln,0,0,0,1.286,h,1.286,brick,'stucco')
 if(lod===2)return
 b.rod(0,h*.968,0,.993,h*.037,matte,'metal',0,0,true)
 for(let j=0;j<6;j++)b.rod(0,h*(.104+.136*j),0,1.121-.049*j,.059,matte,'metal',0,0,true)
 if(lod)return
 for(let i=0;i<Math.ceil(h/.18);i++){
   const f=(i+.5)*.18/h
   if(f>.895)continue
   b.rod(0,h*f,0,Math.max(.856,1.134-.322*f),.014,0x814736,'stucco',0,0,true)
 }
 for(const s of halves)b.line([s*.229,0,1.109],[s*.229,h*.931,.864],.026,steel,'metal')
 for(let i=0;i<Math.floor(h/.324);i++)b.rod(0,.213+i*.289,1.104-i*.289*.25/h,.023,.491,steel,'metal',0,half)
}
function atelierBack(b,key,w,d,h,lod){
 const p=identities[key],t=b.at(0,0,-d,PI),n=Math.max(3,Math.floor(w/3.15))
 t.box(0,.35,.059,w,.69,.061,matte,'stone')
 t.box(0,3.476,.288,w,.139,.825,p.main,'metal')
 if(lod===2)return
 for(let j=0;j<n;j++){
  const x=w*((j+.5)/n-.5)
  if(j!==1)boxWindow(t,x,1.951,.051,(w/n)*.767,1.879,lod,{frame:p.main,back:0x465862,blind:0x8b684d})
  else{
   panelDoor(t,x,.102,.115,1.737,2.734,lod,matte)
   plate(t,x,3.113,.162,1.877,.443,print(key,'plate'),brass,coal,.018)
  }
 }
 for(const s of halves){
  if(!lod)sconce(t,w*.349*s,3.31,.089,charcoal)
  const q=b.at(s*w*.5,0,-d*.5,s*half)
  q.box(0,.349,.072,d,.686,.171,matte,'stone')
  q.box(0,h-.437,.073,d,.122,.131,p.main,'metal')
  for(let j=-1;j<=1;j++)boxWindow(q,j*d*.272,h*.65,.013,d*.198,1.524,lod,{frame:matte,trim:matte,panes:3})
  if(!lod){
   q.rod(0,h*.461,.176,.056,h*.927,bronze,'metal')
   for(let j=0;j<4;j++)q.rod(0,.456+j*h*.227,.176,.072,.068,brass,'brass')
   plate(q,d*.311,1.946,.079,1.618,2.372,print(key,'poster',1),brass)
  }
 }
}
export function kilnHouse(b,{w=15.9,d=13.28,seed=3,lod=0,key='shard'}={}){
 const terracotta=key==='shard',p=identities[key],n=3,unit=(w-.163)/n,rise=terracotta?2.211:2.013,seat=3.083
 const wall=terracotta?0xcb7853:0xf2e2cf,top=seat+rise*1.158,tip=terracotta?8.824:7.44
 const lower=terracotta?finish('bricks'):'stucco'
 b.solid(0,-d*.5-.083,w,d-.132,tip,0,'quarter.atelier')
 b.solid(0,.371,w,.784,2.331,seat,'quarter.frieze')
 b.box(0,tip*.5,-d*.5-1.674,w,tip,d-3.35,wall,lower)
 b.box(0,(tip+top)*.5,-1.711,w,tip-top,3.772,wall,lower)
 b.box(0,top+.123,.105,w+.283,.259,.517,p.main,'metal')
 b.box(0,.097,-d*.5,w+.161,.193,d+.731,0xefdfcf,finish('curb'))
 roofLedge(b,0,tip,-d*.5,w,d+.28,p.main,lod)
 roofGarden(b,w,d,tip,seed,lod,!terracotta)
 for(let i=0;i<n;i++){
  const x=(i-1)*unit,t=b.at(x,0,.071),door=i===1
  light(b,x,2.686,-.756,0xffdba4,12.169,unit*.65,4.688,'showcase')
  light(b,x,2.888,1.203,0xffc78e,10.51,2.596,5.198)
  archBay(t,{w:unit,rise,seat,stone:wall,lod,key,seed:seed+i,bricks:terracotta})
  if(lod===2)b.box(x,2.442,-1.698,unit,4.91,3.112,0x345562,'glass')
  else{
   galleryCase(t.at(0,0,-.175),{key,w:unit-.389,seed:seed+i*3+(i===2?1:0),lod,door})
   if(!door)for(const s of halves)t.line([.693*s,4.849,-.153],[.693*s,3.682,-.153],.012,brass,'metal')
   if(!door){
    t.box(0,3.604,.003,1.666,.549,.099,p.main,'wood')
    t.plane(0,3.619,.064,1.532,.361,0xffffff,print(key,'plate'))
   }
   if(terracotta){
    boxWindow(t,0,7.516,.119,unit*.752,1.316,lod,{back:0x44636b,frame:matte,blind:0x9e7459,panes:5})
    t.box(0,8.287,.282,unit-.261,.18,.327,0xe4a477,'stone')
   }
  }
 }
 for(const s of halves)b.box(w*.492*s,2.841,-1.523,.261,5.681,3.336,wall,lower)
 if(terracotta){
  rooftopKiln(b.at(-w*.267,tip,-d*.668),6.117,lod)
  b.box(w*.145,tip+.759,-d*.528,w*.471,1.533,d*.648,p.main,'ribs')
  b.box(w*.145,tip+1.566,-d*.529,w*.488,.168,d*.704,0x744b39,'metal')
  if(lod<2){
   boxWindow(b,w*.145,tip+.794,-d*.205,w*.409,.811,lod,{frame:steel,trim:p.main,panes:9})
   for(const s of halves)b.rod(w*.274*s,top+.288,.378,.077,unit*.671,matte,'metal',0,half)
  }
 }
 atelierBack(b,key,w,d,tip,lod)
 if(lod===2)return
 for(const s of halves){
  const x=unit*.5*s
  b.box(x,2.233,.415,.068,1.727,.084,matte,'metal')
  b.put('ball',x,2.498,.559,.302,.332,.304,0xffdb99,bulb)
  b.rod(x,2.676,.561,.177,.053,brass,'brass',0,0,true)
  if(!lod){
   b.box(x,2.678,.469,.159,.038,.32,bronze,'metal')
   b.rod(x,2.313,.561,.124,.041,brass,'brass')
   b.box(x,1.564,.559,.319,.379,.039,brass,'brass')
   b.plane(x,1.564,.583,.271,.331,0xffffff,print(key,'seal'))
  }
 }
 const y=top+.772
 if(!lod)die(b,p.cn,0,y,.417,unit*.806,.677,0xffdfab,.099,{font:'SimSun',weight:870})
 else b.plane(0,y,.427,unit*.824,.662,cream,strip(p.cn,matte))
 b.box(0,y,.259,unit*1.139,.917,.179,p.main,'wood')
 for(const s of halves){
  b.plane(s*unit,y,.241,unit*.698,.422,0xffffff,strip(s<0?p.en:'STUDIO   /   0'+(seed%7+1),p.main,p.paper))
  if(!lod){
    b.box(s*unit,y,.199,unit*.775,.456,.078,p.main,'wood')
    sconce(b,s*unit*.298,y+.527,.391,bronze,lod)
  }
 }
}
export function printHouse(b,{w=11.91,d=12.923,seed=2,lod=0}={}){
 const p=identities.press,key='press',h=10.253
 b.solid(0,-d*.5+.027,w,d+.119,h,0,'quarter.printshop')
 b.solid(0,.822,w,1.774,.706,3.094,'quarter.awning')
 b.box(0,h*.5,-d*.5-1.679,w,h,d-3.361,0xffedda,'stucco')
 b.box(0,(h+3.241)*.5,-1.581,w,h-3.241,3.588,0xf1dfc6,'stucco')
 b.box(0,3.297,.298,w+.292,.381,2.987,p.main,'metal')
 b.box(0,3.107,1.713,w+.193,.037,.083,0xffdfac,'lit')
 b.box(0,.097,-d*.5,w+.181,.193,d+.683,0xefdfcf,finish('curb'))
 b.box(0,7.124,.236,w-.328,5.15,.143,0x385660,'glass')
 roofLedge(b,0,h,-d*.5,w,d+.455,charcoal,lod)
 roofGarden(b,w,d,h,seed,lod,true)
 atelierBack(b,key,w,d,h,lod)
 const entrance=w*.274,gallery=(w-entrance-.426)*.5
 for(const j of [-1,0,1]){
  const x=j*(gallery+entrance)*.5
  light(b,x,2.647,-.731,0xffeec8,11.913,2.443,5.691,'showcase')
  light(b,x,2.899,1.366,0xffc27a,11.309,2.381,5.443)
  if(lod===2)continue
  const q=b.at(x,0,0)
  if(j<=0)galleryCase(q,{key,w:j===0?entrance:gallery,seed,lod,door:j===0})
  else{
    q.box(0,1.573,-3.343,gallery,3.144,.116,0x9a6647,'wood')
    q.box(0,.199,-1.588,gallery,.279,3.071,charcoal,'stone')
    q.box(0,.789,-.832,gallery-.094,.936,1.075,p.main,'wood')
    q.box(0,1.271,-.841,gallery,.121,1.117,teak,'wood')
    for(let i=0;i<4;i++){
     const pos=gallery*((i+.5)/4-.5)
     plate(q,pos,2.148,-3.231,.899,1.346,print(['press','arc','shard','bronze'][i],'poster',i%2),ivory)
     if(!lod)for(let k=0;k<4+i%3;k++){
       const sheet=q.at(pos,1.333+k*.043,-.855,.067*Math.sin(i+k))
       sheet.box(0,.019,0,.482,.038,.679,0xe6d1b3,'stucco')
       sheet.plane(0,.04,0,.478,.674,0xffffff,print(['press','arc','shard','bronze'][i],'poster',i%2),0,-half)
     }
    }
    for(const s of halves)pendant(q,.811*s,3.112,-.752,.579,p.tint,.883,lod)
    for(const s of halves)q.box(gallery*.497*s,1.611,-1.662,.127,3.198,3.352,p.main,'wood')
   }
 }
 for(const s of halves){
  b.box(s*(w*.5-.088),1.582,-1.554,.214,3.182,3.593,0xead1ac,'stone')
  b.box(s*w*.369,6.846,.466,w*.183,5.181,.25,0xd1955d,'wood')
 }
 if(lod===2)return
 for(let j=-1;j<=1;j++){
   const q=b.at(w*.168*j,7.063+.359*j,.583)
   const kind=['bronze','press','arc'][j+1]
   plate(q,0,0,0,w*.149,3.142,print(kind,'poster',j?0:1),p.main,charcoal,.041)
   for(const s of halves){
     q.line([w*.066*s,1.579,0],[w*.066*s,2.724-j*.359,.02],.012,steel,'metal')
     q.rod(0,s*1.594,.022,.035,w*.162,brass,'metal',0,half)
   }
 }
 b.box(0,9.843,.377,w+.132,.114,.983,matte,'metal')
 b.box(0,9.774,.735,w-.468,.036,.114,0xffda92,'lit')
 for(const s of halves){
   for(let i=0;i<11;i++){
    const x=s*w*(.286+i*.019)
    b.box(x,7.114,.632,.083,5.673,.37,teak,'wood',-.267*s-.234*Math.sin(i*.76))
   }
   b.box(s*w*.482,7.123,.418,.194,5.818,.664,0xf1e1c9,'stucco')
   b.box(s*w*.278,7.132,.408,.048,5.764,.668,brass,'brass')
   if(!lod)for(let k=0;k<5;k++)b.line([s*(w*.451-k*.931),4.331,.193],[s*(w*.451-k*.931),3.494,1.726],.015,brass,'metal')
 }
 b.box(0,3.419,1.783,w+.145,.472,.146,p.main,'coat')
 if(!lod)die(b,p.cn,0,3.451,1.895,3.199,.432,0xf9deae,.074)
 else b.plane(0,3.431,1.864,3.161,.419,0xffffff,strip(p.cn,p.main))
 for(const s of halves)b.plane(w*.334*s,3.427,1.864,2.334,.356,0xffffff,strip(s>0?'PAPER   &   INK':'REPRINT',p.main,ivory))
 if(!lod){
   for(let i=0;i<19;i++)b.box(w*((i+.5)/19-.5),3.054,.832,.071,.094,1.683,bronze,'wood')
   foot(b,0,.153,w+1,2.116)
 }
}
function rotunda(b,w,lod,seed){
 const r=w*.298,d=1.923,h=4.31,N=18
 const q=b.at(0,0,-.239)
 const at=a=>[r*Math.sin(a),d*Math.cos(a)]
 for(let j=0;j<N;j++){
  const a=PI*j/N-half,z=PI*(j+1)/N-half
  const [x0,z0]=at(a),[x1,z1]=at(z)
  const l=Math.hypot(x1-x0,z1-z0),t=q.at((x0+x1)/2,0,(z0+z1)/2,Math.atan2(z0-z1,x1-x0))
  if(j%3===1)b.solid((x0+x1)/2,(z0+z1)/2-.303,l*3+.171,.438,h+.23,0,'quarter.bow',Math.atan2(z0-z1,x1-x0))
  t.box(0,.256,0,l+.025,.523,.17,verdi,'tile')
  t.box(0,h+.081,0,l+.035,.313,.34,verdi,'metal')
  if(lod===2){
   t.box(0,h*.566,0,l+.017,h-.588,.097,0x436267,'glass')
   continue
  }
  t.box(0,.542,0,l+.062,.064,.231,brass,'brass')
  t.box(0,h-.704,0,l+.032,.081,.144,bronze,'metal')
  t.box(0,h+.271,0,l+.067,.088,.419,brass,'brass')
  t.box(0,h-.104,0,l+.051,.036,.156,0xffdf97,'lit')
  t.plane(0,2.338,.006,l,3.643,0x96ab9d,pane)
  t.box(-l*.5,2.323,0,.065,3.726,.137,verdi,'metal')
  if(!lod)t.box(-l*.5,2.327,.079,.024,3.697,.038,brass,'metal')
 }
 b.put(cached('tea.eclipse',()=>new T.CylinderGeometry(.5,.5,1,48)),0,h+.139,-.239,r*2+.46,.253,d*2+.45,0x326355,'metal')
 b.put(cached('tea.ridge',()=>rev([[.497,0],[.5,.043],[.488,.148],[.457,.341],[.387,.579],[.279,.798],[.161,.936],[0,1]],44)),0,h+.275,-.239,r*2+.428,1.886,d*2+.511,verdi,'coat')
 b.put('ball',0,h+2.167,-.239,.358,.377,.358,brass,'metal')
 if(lod===2)return
 for(let i=0;i<=12;i++){
  const a=i*PI/12
  for(let k=0;k<6;k++){
   const v=j=>{
    const u=j*PI/12,rad=Math.cos(u)
    return [(r+.239)*Math.cos(a)*rad,h+.299+1.905*Math.sin(u),-.239+(d+.253)*Math.sin(a)*rad]
   }
   b.line(v(k),v(k+1),.027,brass,'metal')
  }
 }
 const tea=b.at(0,.188,-.611)
 tea.box(0,.476,0,r*1.714,.973,.879,teak,'wood')
 tea.box(0,.958,0,r*1.721,.089,.937,0xddd6c6,'stone')
 for(let j=0;j<7;j++){
  const x=(j-3)*r*.225
  const set=tea.at(x,1.012,.051)
  if(j===3){
    vessel(set,{id:0,lod,size:.878,seed:3})
  }else if(j%2===0){
    teaSet(set,lod,seed+j)
  }else{
    set.rod(0,.093,0,.057,.196,brass,'metal')
    set.rod(0,.184,0,.311,.028,ivory,'coat',0,0,true)
    for(let i=0;i<5;i++){
      const q=set.at(0,.201,0,i*TAU/5)
      q.put('ball',0,.041,.196,.142,.097,.136,i%2?0xd99249:0xb2774a,'coat')
      if(!lod)q.put('ball',0,.081,.196,.081,.041,.098,0xf8e1bd,'coat')
    }
    set.rod(0,.407,0,.011,.417,brass,'metal')
    set.rod(0,.442,0,.211,.025,cream,'coat',0,0,true)
    for(let i=-1;i<=1;i++)set.put('ball',i*.122,.497,.03,.106,.124,.098,i%2?0xc26044:0xcc894a,'coat')
  }
  if(!lod)for(let k=0;k<3;k++)tea.box(x+(k-1)*.156,.516,.455,.046,.811,.068,oak,'wood')
 }
 for(const k of [-2,-1,0,1,2])pendant(b,r*.351*k,4.182,.339-.164*k*k,.688+.19*Math.abs(k),copper,.997,lod)
}
export function teaPavilion(b,{w=14.31,d=12.18,seed=29,lod=0}={}){
 const p=identities.glass,h=7.784
 b.solid(0,-d*.5,w,d,h,0,'quarter.tea')
 b.solid(0,.749,w*.421,1.811,4.513,0,'quarter.tea.bar')
 b.box(0,h*.5,-d*.5-1.793,w,h,d-3.592,0xe9d49f,'stucco')
 b.box(0,6.087,-1.876,w,3.437,3.677,0xd9bf98,'stucco')
 b.box(0,.066,-d*.5,w+.166,.153,d+.362,0xf3dfbb,'stone')
 b.put(cached('tea.plinth',()=>new T.CylinderGeometry(.5,.5,1,46)),0,.086,-.241,w*.617,.208,4.22,0xdebb87,'stone')
 roofLedge(b,0,h,-d*.5,w,d,p.main,lod)
 roofGarden(b,w,d,h,seed,lod,true)
 atelierBack(b,'glass',w,d,h,lod)
 rotunda(b,w,lod,seed)
 for(const s of halves){
  const x=w*.399*s
  b.box(x,2.223,-1.753,w*.204,4.446,3.451,verdi,'wood')
  b.box(x,3.294,.318,w*.214,.196,1.286,p.main,'metal')
  b.box(x,3.443,.326,w*.215,.089,1.31,brass,'metal')
  light(b,x,2.78,.736,0xffc98f,11.47,1.718,5.32)
  light(b,w*.154*s,3.113,.401,0xffd490,13.23,2.589,5.48)
  if(lod===2)continue
  panelDoor(b,x,.043,.052,1.831,3.157,lod,p.main)
  b.plane(x,3.823,.063,2.417,.529,0xffffff,print('glass','plate'))
  pendant(b,x,3.192,.59,.134,p.main,.648,lod)
  boxWindow(b,x,5.976,.021,w*.147,2.019,lod,{frame:verdi,trim:cream,panes:3})
  if(!lod)balconyBox(b,x,4.83,.448,w*.144,seed+s,lod)
 }
 if(lod===2)return
 const q=b.at(0,.197,-3.428)
 q.box(0,1.72,0,w*.602,3.447,.097,0x425749,'wood')
 for(let j=0;j<3;j++){
  const dy=1.286+j*.639
  q.box(0,dy,.313,w*.539,.067,.526,0xba8a59,'wood')
  q.box(0,dy-.045,.526,w*.451,.018,.077,0xffdba8,'lit')
  for(let i=-6;i<=6;i++){
   const c=[0xb67744,0x3b6a52,0xede1b7,0xb05d48][(i+6+j)%4]
   const t=q.at(i*.53,dy+.036,.293)
   if(!j&&i%2===0)teaSet(t,lod,seed+i)
   else{
    const h=.284+.087*((i+6)%3)
    t.rod(0,h*.5,0,.154,h,c,'coat',0,0,true)
    t.rod(0,h+.017,0,.161,.047,brass,'brass')
    t.box(0,h*.55,.152,.113,.151,.023,cream,'wood')
    t.box(0,h*.55,.166,.041,.106,.008,verdi,'paint')
   }
  }
 }
 b.box(0,6.964,.043,4.66,.973,.147,p.main,'wood')
 if(!lod)die(b,p.cn,0,6.94,.183,3.756,.707,0xffdf9e,.106,{font:'SimSun',weight:800})
 else b.plane(0,6.96,.149,3.596,.678,0xffffff,strip(p.cn,p.main))
 for(const k of [-1,1])sconce(b,k*1.921,7.51,.177,bronze,lod)
}
export function artKiosk(b,{key='press',w=2.8,seed=5,lod=0}={}){
 const p=identities[key]
 b.solid(0,0,w+.126,.863,1.699,0,'quarter.kiosk')
 b.box(0,.482,0,w,.81,.617,p.main,'wood')
 b.box(0,.915,0,w+.106,.106,.778,teak,'wood')
 if(lod===2)return
 for(const s of halves)b.box(s*(w*.5-.071),.467,0,.143,.931,.713,matte,'wood')
 for(let i=0;i<3;i++){
  const q=b.at(w*(i-1)*.311,0,0)
  if(key==='shard')vessel(q.at(0,.968,0),{seed:seed+i,id:i,size:.691,lod})
  else{
   const chosen=['arc','press','shard'][i]
   q.box(0,1.272,-.198,.447,.664,.038,brass,'brass',0,0,-.199)
   q.plane(0,1.278,-.17,.404,.623,0xffffff,print(chosen,'poster',i%2),0,-.199)
   q.box(0,.989,-.114,.513,.048,.034,teak,'wood')
   if(!lod)for(let j=0;j<3;j++){
    q.box(0,.986+.034*j,.146,.332,.034,.187,ivory,'stucco')
    q.box(0,1.003+.034*j,.146,.339,.006,.196,j%2?p.tint:p.acid,'paint')
   }
  }
 }
 plate(b,0,.494,.338,1.711,.449,print(key,'plate'),brass,coal,.028)
 if(!lod)foot(b,0,0,w+.838,1.491)
}
const teacup=rev([[0,.002],[.041,.002],[.049,.016],[.062,.073],[.061,.082],[.053,.083],[.047,.065],[0,.014]],14)
function teaSet(b,lod,seed){
 const c=seed%3?0x95b3a7:ivory
 b.box(0,.016,0,.462,.033,.344,teak,'wood')
 b.put('ball',0,.138,-.071,.273,.205,.239,c,'coat')
 b.rod(0,.226,-.069,.077,.028,c,'coat',0,0,true)
 b.rod(0,.239,-.069,.083,.014,brass,'brass')
 b.put('ball',0,.264,-.069,.057,.055,.054,brass,'brass')
 b.put(halo,-.121,.141,-.078,.173,.178,.28,brass,'metal')
 b.line([.079,.118,-.072],[.174,.226,-.064],.027,c,'coat')
 for(const s of halves){
  const q=b.at(s*.113,.033,.096)
  q.rod(0,.015,0,.081,.019,ivory,'coat')
  if(!lod){
    q.put(teacup,0,.022,0,1,1,1,c,'coat')
    q.rod(0,.097,0,.054,.007,0x794321,'coat')
    q.rod(0,.102,0,.063,.004,brass,'brass')
    q.rod(0,.105,0,.055,.004,0x824823,'coat')
   }
 }
}
function roofGarden(b,w,d,height,seed,lod,shadeFloor){
 if(lod===2)return
 const t=b.at(0,height+.199,-d*.52)
 const glass=0x527581
 if(shadeFloor){
  for(let j=-1;j<=1;j++){
   const sky=t.at(j*w*.242,0,d*.142)
   sky.box(0,.293,0,w*.199,.558,d*.356,0x99998c,'ribs')
   for(const s of halves){
    sky.box(w*.048*s,.793,0,w*.116,.152,d*.368,glass,'glass',0,-s*.362)
    if(!lod){
      for(let k=-3;k<=3;k++)sky.box(w*.048*s,.883,k*d*.057,w*.123,.052,.043,steel,'metal',0,-s*.362)
      sky.box(w*.105*s,.659,0,.081,.079,d*.377,charcoal,'metal')
    }
   }
   sky.rod(0,1.059,0,.062,d*.367,steel,'metal',half)
  }
 }
 for(let j=0;j<3;j++){
  const q=t.at((j-1)*1.613-w*.164,0,shadeFloor?-d*.264:d*.301)
  q.box(0,.38,0,1.277,.744,1.112,0x87989e,'ribs')
  q.box(0,.774,0,1.304,.058,1.132,steel,'metal')
  q.rod(0,.817,0,.454,.044,charcoal,'grate',0,0,true)
  q.put(halo,0,.844,0,.937,.937,.672,steel,'metal',half)
  if(!lod){
   q.rod(0,.873,0,.095,.113,0x718288,'metal')
   for(let k=0;k<8;k++)q.box(0,.855,0,.817,.026,.014,steel,'metal',k*PI/8)
   q.rod(0,.253,.974,.054,1.123,0x788382,'metal',half)
  }
 }
 if(!lod){
   const z=shadeFloor?-d*.264:d*.301
   t.rod(0,.193,z+1.473,.109,w*.713,0x87989e,'metal',0,half)
   t.rod(0,.171,z+1.812,.069,w*.747,0xa9a28b,'metal',0,half)
   for(let i=0;i<5;i++)t.box((i-2)*w*.152,.063,z+1.633,.127,.111,.761,charcoal,'metal')
   const room=t.at(w*.363,0,-d*.269)
   room.box(0,.916,0,2.407,1.836,2.641,0xbeb5a5,'stucco')
   room.box(0,1.883,0,2.621,.173,2.836,charcoal,'metal')
   room.box(-.371,.783,1.339,1.01,1.616,.104,verdi,'ribs')
   room.box(.596,1.209,1.349,.548,.319,.106,0x34393e,'grate')
 }
}
