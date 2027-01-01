import {kit} from './batch.js';
import {shopKinds,shopKeys} from './signs.js';
import {palette} from './pieces.js';
import {localShop} from './corners.js';

// Cache one pair per design. The near copy remains editable and seed-specific.
// Distances are relative to the entrance, with hysteresis to prevent chatter.
const bank=new Map();
const titles=[
 [-1.135,3.747,.558,4.889,.838,.694],[-.974,3.689,.781,4.26,1.006,.89],
 [0,3.712,.687,4.344,.899,.899],[-.333,3.684,.724,4.46,.949,.701],
 [-.832,3.716,.646,4.131,.843,1.005],[-.577,3.837,.356,3.568,.792,.72],
 [-.617,3.879,.474,4.095,.849,.987]
];
function title(m,kind){
 const i=shopKeys.indexOf(kind);m.card('title'+i,...titles[i])
}
function canopy(m,kind){
 const {b}=m;
 if(kind==='mart')for(const s of [-1,1])for(let j=-7;j<=7;j++)b(s*3.658+j*.256,2.636,1.191,.257,.206,.042,j%2?0xffebbd:0xff7c1c,'fabric',.136);
 if(kind==='cafe')for(let j=0;j<13;j++)b((j-6)*.872,2.787,1.028,.874,.188,.032,j%2?0x244e45:0xd5cba5,'fabric')
}
function front(m,kind,w,side){
 const {b,card}=m,p=shopKinds[kind],i=shopKeys.indexOf(kind);
 const hot=parseInt(p.accent.slice(1),16),cool=parseInt(p.trim.slice(1),16);
 const mid=['mart','noodle','cafe'].includes(kind)?0xd0996d:0x366597;
 const trim=[0x18473e,0x241839,0x63221b,0x403154,0x11645b,0x204640,0x162544][i];
 const z=[.344,.519,.474,.397,.394,.193,.258][i];
 b(0,3.762,z-.174,w,1.421,.348,trim,'paint',.37);
 b(0,1.544,-.141,w,2.961,.146,mid,'paint',.173);
 const color=['citrusWall','arcadeMix','kitchen','recordMix','medTitle1','coffeeMenu','runPoster'][i];
 for(const j of [-1,1]){
   const x=j*w*.267;
   card(color,x,2.185,-.055,w*.40,.886,.194);
   b(x,.704,-.032,w*.375,.788,.061,p.frame,'paint');
   b(x,1.143,-.041,w*.376,.061,.054,hot,'paint',.877);
   if(kind==='arcade')b(w*.411*j,1.564,.111,.23,3.126,.171,j>0?hot:cool,'vinyl',1.386,0,0,-j*.183);
 }
 for(const j of [-.482,-.248,-.085,.085,.248,.482])b(j*w,1.538,.022,.128,3.056,.113,p.frame,'satin');
 if(!side){
   if(kind==='mart')b(-1.613,3.772,.372,7.046,1.074,.066,hot,'paint',.479);
   title(m,kind);
   if(kind==='noodle')for(const x of [-2.89,2.89])card('noodle-badge',x,3.713,.502,.872,.872,.419);
   else if(kind==='arcade')card('brand1',2.305,3.892,z+.02,2.673,.425,.417);
   else{
    const d=kind==='record'?1.508:1.101;
    card(kind+'-badge',kind==='mart'?-4.705:-4.263,3.734,z+.089,d,d,.677);
    card('brand'+i,3.712,3.865,z+.028,2.957,i>4?.763:.366,.605);
    if(kind==='mart')card('mart-hours',4.162,3.363,z+.031,1.239,.534,.51);
   }
 }else{
   card('brand'+i,0,3.82,z+.027,3.71,.868,.566);
   for(const s of [-1,1])card(kind+'-badge',s*3.112,3.772,z+.048,.863,.863,.557)
 }
 const awning=kind==='arcade'?3.7:kind==='record'?8.09:w-.249;
 const x=kind==='record'?1.61:0;
 b(x,3.012,.495,awning,.141,1.134,trim,'satin');
 b(x,2.992,1.072,awning,.056,.038,cool,'vinyl',1.337);
 b(0,4.377,z+.023,w-.112,.062,.059,kind==='sneaker'?cool:hot,'vinyl',1.046);
 if(kind==='noodle')for(const j of [-4.44,-3.65,-2.85,2.85,3.65,4.44])b(j,2.359,.939,.427,.698,.442,0xe3441c,'fabric',1.11);
 if(kind==='mart'||kind==='cafe')b(0,2.835,.58,w-.324,.1,1.242,kind==='mart'?hot:trim,'fabric',.239,0,.255);
}
function backdrop(m,kind){
 const p=shopKinds[kind];
 m.b(0,2.248,-4.641,11.95,4.497,8.718,p.frame,'stone');
 front(m,kind,12,false);
 if(kind==='cafe'||kind==='sneaker'){
   const s=kind==='cafe'?-1:1;
   front(localShop(m,s*6.128,0,-4.5,s*Math.PI/2),kind,9,true)
 }
}
// Mirror the real assembly at reduced detail so silhouettes, signs and
// obstacles stay in register. Detail is classified in physical metres.
function copyLarge(m,kind){
 return (key,id,x,y,z,w,h,d,col,params,yaw,rx,rz,slot)=>{
   if(key==='fog')return;
   if(key==='print'&&w*h<.076){
     const stock=kind==='mart'&&z<-4.86&&yaw===0&&w*h>.0118;
     const meds=kind==='pharmacy'&&z<-1&&w*h>.034;
     if(!stock&&!meds)return
   }
   if(key==='glass'&&w*h<.73)return;
   if(key==='opaque'){
    if(id.userData?.shopLetter)return;
    const len=Math.max(w,h,d),a=Math.max(w*h,w*d,h*d),lit=params[2];
    const room=z<-.59&&Math.abs(x)<5.69;
    if(room){
      if(a<.414&&(a<.122||lit<.77))return;
    }else if(a<.21&&(len<1.04||a<.064&&lit<.8))return;
    if(id.isBufferGeometry){if(w<1.2)return}
    else if(id.startsWith('tube')||id.startsWith('bead')){
      if(Math.min(w,d)<.093&&h>1&&x*x<34)return;
      id='tube6';
    }else if(id.startsWith('loop'))return;else if(id==='round'||id==='egg')id='egg';
   }
   m.pack(key,id,x,y,z,w,h,d,col,params,yaw,rx,rz,slot);
 }
}
function midDetails(m,kind){
 title(m,kind);
 const {b,card}=m;
 if(kind==='mart'){
  card('mart-seal',-4.716,3.789,.657,1.237,1.421,.483);
  for(const x of [-1.15,1.15])b(x,1.51,-.284,.093,2.985,.187,palette.silver,'satin')
 }
 if(kind==='record')card('record-badge',-4.092,3.454,.732,1.861,1.86,.465);
 if(kind==='pharmacy')m.solid('tube12',-4.231,3.778,.596,1.332,.095,1.332,0x173743,'satin',0,0,Math.PI*.5);
 if(kind==='noodle')b(0,2.389,.485,3.237,.641,.058,0x94271c,'fabric',.086);
 canopy(m,kind)
}
function releaseGeometry(o){o?.traverse(x=>x.geometry?.dispose())}
export function variants(shared,kind){
 let v=bank.get(kind),copy=null;
 if(!v){
   const batch=kit(shared);
   copy=copyLarge(batch,kind);
   v={refs:0,makeMid(){
      midDetails(batch,kind);
      this.mid=batch.bake(kind+' · 中景');
      delete this.makeMid
   }};bank.set(kind,v);
 }
 ++v.refs;
 let done=false;
 return {
   copy,
   get(index){
    if(index===1){
      if(!v.mid)v.makeMid();
      return v.mid.clone()
    }
    if(!v.far){
      const batch=kit(shared);
      backdrop(batch,kind);v.far=batch.bake(kind+' · 远景',false)
    }
    return v.far.clone()
   },
   release(){
     if(done)return;done=true;
     if(--v.refs===0){releaseGeometry(v.mid);releaseGeometry(v.far);bank.delete(kind)}
   }
 }
}
export function range(level,meters){
 if(meters<21)return 0;
 if(meters>56)return 2;
 if(level===0&&meters<=26)return 0;
 if(level===2&&meters>=47)return 2;
 return 1
}
