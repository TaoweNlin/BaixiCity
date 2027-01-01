// Tools are dimensioned from the repair team's pallet and bench heights.
// The adjacent forklift's tines enter the two slots under the same skid.
import {PI,turn,seq,mix,Pad,rounded,pipe,frost,blue,ink,light,steel,mist,coral,sea,sun,azure} from './skin.js'
import {sign} from './livery.js'
const pine=0xd7a56a,copper=0xe78823,cast=0xf9b534,marine=0x096588,white=0xf4f8f9
function skid(p,w,d,lod){
 if(lod===2){p.box(0,.132,0,w,.218,d,pine,'wood');return}
 for(const x of [-.45,0,.45]){
   p.box(x*w,.123,0,.145,.174,d,pine,'wood')
   p.box(x*w,.051,0,.165,.047,d,0xb87846,'wood')
 }
 const n=lod?4:8
 for(let j=0;j<n;j++)p.box(0,.224,((j+.5)/n-.5)*d,w,.061,d/n-.023,pine,'wood')
}
export function servicePallet(b,lod){
 const p=b.at(718.3,0,64.165)
 p.solid(0,0,1.813,1.546,1.618,0,'yard.pallet')
 skid(p,1.826,1.558,lod)
 for(const s of [-1,1]){
    const q=p.at(s*.427,0,0)
    q.box(0,.557,0,.821,.617,1.402,marine,'ribs')
    q.box(0,.867,0,.845,.097,1.44,mist,'metal')
    q.box(0,1.221,0,.817,.617,1.402,blue,'ribs')
    q.box(0,1.548,0,.839,.08,1.433,steel,'metal')
    if(lod===2)continue
    for(const i of [-1,1]){
       q.box(i*.283,.922,0,.086,1.347,1.463,sun,'paint')
       q.box(i*.283,1.596,0,.086,.038,1.462,sun,'paint')
       if(!lod){
          q.box(i*.283,.609,.747,.11,.137,.056,steel,'metal')
          for(const y of [.622,1.236])q.box(i*.317,y,-.728,.053,.413,.044,ink,'metal')
       }
    }
    sign(q,'freight',0,.561,.718,.384,.177)
    q.box(0,1.216,.711,.286,.161,.032,frost,'paint')
 }
}

// Radially swept, twisted cast blades. The tip and both exposed edges have
// real thickness so they keep their silhouette when seen from the walkway.
function screw(p,lod){
 const pad=new Pad()
 const nt=lod===2?4:lod?6:15,nw=lod===2?1:lod?3:8
 for(let i=0;i<4;i++){
   const surf=face=>seq(nt,t=>seq(nw,r=>{
      const span=2*r-1,radius=.216+1.102*t-.139*t**3*span**2
      const chord=.123+.254*Math.sin(PI*t)**.85+.142*t
      const angle=i*PI/2+.308+.544*t*t+span*chord/radius
      const z=.227*span*(1-.29*t)+.138*(1-span*span)-.13*t+face*(.029+.027*(1-t))
      return [Math.cos(angle)*radius,Math.sin(angle)*radius,z]
   }))
   const front=surf(1),back=surf(-1)
   pad.grid(front,cast,'metal',{flip:true})
   if(lod<2){
      pad.grid(back,copper,'metal')
      pad.strip(front[nt],back[nt],copper,'metal',true)
      pad.strip(front.map(a=>a[nw]),back.map(a=>a[nw]),cast,'metal')
      pad.strip(front.map(a=>a[0]),back.map(a=>a[0]),copper,'metal',true)
   }else pad.grid(back,copper,'metal')
 }
 pad.commit(p)
 p.rod(0,0,-.196,.326,1.247,copper,'metal',PI/2,0,!lod)
 if(lod===2)return
 p.rod(0,0,.428,.361,.074,cast,'metal',PI/2,0,!lod)
 p.rod(0,0,.484,.213,.071,ink,'metal',PI/2,0,!lod)
 p.rod(0,0,.522,.162,.047,steel,'metal',PI/2,0,!lod)
 if(!lod){
   for(let i=0;i<7;i++)p.rod(.278*Math.cos(i*turn/7),.278*Math.sin(i*turn/7),.476,.036,.044,mist,'metal',PI/2)
   p.rod(0,0,-1.022,.192,.54,steel,'metal',PI/2,0,true)
 }
}

export function propellerRack(b,lod){
 const p=b.at(655.899,0,64.819,-.084)
 p.solid(0,-.32,3.539,2.291,3.025,0,'yard.propeller')
 p.box(0,.15,-.31,3.534,.245,2.29,blue,'metal')
 p.box(0,.303,-.312,3.437,.074,2.18,steel,'grate')
 for(const s of [-1,1]){
    const x=1.579*s
    p.box(x,.573,-.497,.221,.537,1.626,marine,'paint')
    p.line([x,.723,-.961],[.283*s,1.717,-.966],.109,frost,'paint',true)
    if(lod!==2){
       p.box(x,.511,.622,.161,.365,.261,sun,'paint')
       p.box(x,.39,.597,.173,.118,.181,ink,'metal')
       p.box(x,.569,-.436,.239,.114,1.535,light,'lit')
       p.line([x,.58,.133],[x,1.028,-.93],.078,steel,'metal',true)
       p.line([x,1.025,-.933],[s*.632,1.34,-.948],.061,sea,'paint',true)
       p.box(x,1.071,-.954,.163,.189,.173,sun,'paint')
    }
 }
 p.rod(0,1.692,-.947,.424,.468,blue,'metal',PI/2)
 screw(p.at(0,1.697,.029),lod)
 if(lod<2){
   p.box(0,.438,.849,1.283,.337,.128,blue,'metal')
   sign(p,'dock',0,.448,.926,1.234,.301)
   p.rod(0,1.694,-1.249,.329,.15,sea,'paint',PI/2)
 }
}

function repairTools(m){
 // Vice, spanner hooks, trays and a portable diagnostic reader.
 m.box(-.815,1.31,.179,.381,.129,.478,steel,'metal')
 m.box(-.815,1.431,.178,.269,.194,.294,azure,'paint')
 m.rod(-.815,1.477,.426,.061,.422,mist,'metal',PI/2)
 m.rod(-.818,1.473,.617,.032,.276,steel,'metal')
 for(const z of [.052,.383]){
    m.box(-.815,1.597,z,.23,.204,.127,azure,'metal')
    m.box(-.815,1.687,z,.234,.051,.135,mist,'metal')
 }
 m.box(.831,1.359,-.185,.436,.176,.311,ink,'rubber')
 m.box(.831,1.58,-.284,.579,.394,.081,blue,'paint',0,0,-.256)
 m.box(.831,1.595,-.246,.469,.296,.056,light,'lit',0,0,-.256)
 m.box(.831,1.608,-.213,.302,.033,.041,blue,'glass',0,0,-.256)
 for(let j=0;j<6;j++){
    const x=-.77+j*.271,L=.36+j*.067
    m.rod(x,2.148,-.376,.073,.053,mist,'metal',PI/2)
    m.rod(x,2.148,-.336,.037,.07,ink,'metal',PI/2)
    m.rod(x,2.131-L*.5,-.367,.028,L,steel,'metal')
    m.rod(x,2.124-L,-.36,.053,.105,sun,'rubber')
 }
 m.box(1.293,1.36,.177,.371,.128,.308,marine,'metal')
 for(let i=0;i<3;i++)m.rod(1.178+i*.103,1.43,.166,.036,.139,mist,'metal')
 m.box(.014,1.299,.154,.578,.088,.419,blue,'metal')
 for(let i=0;i<4;i++)m.box(-.161+i*.112,1.348,.168,.081,.082,.267,i>1?coral:sea,'paint')
}

function hoistCart(q,lod){
 q.solid(0,0,1.289,1.365,1.709,0,'yard.service')
 q.box(0,.279,0,1.249,.176,1.267,blue,'metal')
 q.box(0,.768,.023,.918,.835,.946,coral,'paint')
 q.box(0,1.217,0,1.01,.116,1.026,steel,'metal')
 for(const s of [-1,1]){
   q.rod(s*.47,.133,.482,.117,.181,ink,'rubber',0,PI/2)
   q.rod(s*.47,.133,-.482,.117,.181,ink,'rubber',0,PI/2)
 }
 if(lod===2)return
 q.box(0,.763,.507,.833,.661,.102,ink,'metal')
 for(let j=0;j<4;j++){
   q.box(0,.514+.161*j,.573,.79,.142,.067,coral,'paint')
   q.box(0,.545+.161*j,.616,.59,.026,.028,mist,'metal')
 }
 for(const s of [-1,1]){
   q.line([s*.449,.754,-.48],[s*.448,1.478,-.658],.032,steel,'metal')
   if(!lod){
      q.box(s*.469,1.31,0,.11,.088,.951,ink,'rubber')
      q.box(s*.144,1.34,-.261,.227,.16,.262,sea,'metal')
   }
 }
 q.rod(0,1.469,-.655,.067,.963,ink,'rubber',0,PI/2)
}

export function bench(b,lod){
 const p=b.at(663.016,0,64.618)
 p.solid(0,0,4.653,1.304,1.254,0,'yard.worktop')
 p.solid(0,-.573,4.656,.268,2.769,0,'yard.tools')
 p.box(0,1.167,0,4.734,.193,1.368,mist,'metal')
 p.box(0,.733,-.052,4.479,.741,1.037,marine,'paint')
 p.box(0,1.81,-.575,4.489,1.222,.176,blue,'grate')
 p.box(0,2.546,-.491,4.792,.24,.421,sea,'paint')
 for(const t of [-1,1]){
   p.box(2.241*t,1.304,-.571,.19,2.571,.178,steel,'metal')
   p.box(2.205*t,.584,.479,.154,1.16,.142,blue,'paint')
 }
 if(lod<2){
    p.box(0,2.313,-.396,4.285,.076,.12,light,'lit')
    p.box(0,.517,-.612,3.998,.164,.216,sun,'paint')
    for(let i=0;i<4;i++){
       const x=i*1.055-1.581
       p.box(x,.734,.492,.984,.652,.089,blue,'metal')
       p.box(x,.972,.544,.554,.068,.024,mist,'metal')
    }
    sign(p,'dock',1.478,2.015,-.464,1.181,.301)
    sign(p,'dock',0,1.821,-.694,3.189,.789,PI)
    if(!lod){
       repairTools(p)
       // The wall reel feeds a flexible power lead to the bench.
       p.rod(-1.683,1.845,-.254,.348,.387,ink,'rubber',PI/2,0,true)
       p.rod(-1.683,1.845,-.055,.408,.071,coral,'paint',PI/2,0,true)
       p.rod(-1.683,1.845,-.008,.195,.111,steel,'metal',PI/2,0,true)
       pipe(p,[[-1.917,1.847,-.158],[-2.073,1.489,-.169],[-2.024,1.308,-.081],[-1.747,1.298,.296],[-1.589,1.306,.45],[-1.264,1.311,.43]],.024,ink,'rubber')
       p.rod(-1.264,1.325,.43,.078,.288,steel,'rubber',0,PI/2)
       p.rod(-1.13,1.325,.43,.066,.08,sun,'paint',0,PI/2)
    }
 }
 hoistCart(b.at(659.073,0,65.038,-.217),lod)
}
