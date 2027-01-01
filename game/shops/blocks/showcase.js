import * as T from 'three';
import {buildServiceWall} from '../research/servicewall/index.js';
import {PI,seeded} from '../../library/kit.js';
import {curtain} from '../landmarks/shape.js';
import {faceMeta,blockWall,silver,steel,dark,light,pale,bronze} from './skin.js';
import {cooler,shutters,electrical} from './service.js';
import {tag} from './signs.js';
import {board} from './screens.js';
import {cornerLayout,curvedScreen,roundPlate,belt,segment,adRack,blade,curvedFootprint} from './arc.js';
import {orcaSculpture,croissantSculpture} from './mascot.js';
import {showroom} from './showroom.js';

export const showcaseSpecs=Object.freeze({
 orca:{title:'沫浪电玩港',w:32,d:28,h:33,storeys:8,side:-1,inset:2.112,radius:9.74},
 bakery:{title:'潮汐烘焙百货',w:24,d:21,h:25,storeys:6,side:1,inset:1.921,radius:6.381}
});
const red=0xcf271b,tangerine=0xf75922,yellow=0xffb732,lemon=0xffdf7c,navy=0x18293d;
const teal=0x106c63,pumpkin=0xe96f46,cream=0xffe6be,gold=0xe49343;
const half=PI*.5;
function structure(b,q,c){
 const {base,trim,clad,H,lod,seed,isGame:game,storeys}=c;
 const y=5.057,h=H-y;
 const meta=faceMeta(game?4:0,storeys-1,seed);
 b.box(q.frontX,y+.5*h,(-q.inset+q.back)*.5,q.straight,h,-q.inset-q.back,meta,blockWall());
 b.box(q.cx+q.s*q.r*.5,y+.5*h,q.sideZ,q.r,h,q.flank,meta,blockWall());
 segment(b,q,y+.5*h,h,-.223,base,'metal',lod,true);
 segment(b,q,y+.5*h,h,0,0xffffff,curtain(),lod);
 roundPlate(b,q,4.002,.519,1.317,base,'metal',lod);
 roundPlate(b,q,4.614,1.046,.724,clad,'paint',lod);
 belt(b,q,4.129,.137,1.481,trim,'lit',lod);
 roundPlate(b,q,H+.223,.491,.758,clad,'paint',lod);
 belt(b,q,H-.151,.319,.559,base,'metal',lod);
 const z=(q.back-q.inset)*.5-2.221;
 b.box(-q.s*2.287,H+1.187,z,q.w*.448,1.769,q.d*.312,base,'ribs');
 b.box(-q.s*2.287,H+2.102,z,q.w*.479,.267,q.d*.336,trim,'metal');
 if(lod===2)return;
 belt(b,q,3.877,.057,1.419,light,'lit',lod);
 belt(b,q,H+.403,.069,.816,trim,'lit',lod);
 for(let j=1;j<storeys-1;j++){
   const yy=5.057+j*c.pitch;
   if(lod===1&&j%2===1)continue;
   belt(b,q,yy,.301,.14,clad,'metal',lod);
   if(!lod)belt(b,q,yy+.146,.042,.21,base,'metal',lod)
 }
 for(const side of [false,true]){
   const p=q.face(b,side),w=side?q.flank:q.straight;
   for(const s of [-1,1]){
    p.box(s*(w*.5-.274),y+h*.5,.074,.479,h,.359,clad,'metal');
    if(!lod)p.box(s*(w*.5-.274),y+h*.5,.277,.071,h-.28,.078,trim,'lit')
   }
 }
}
function marquee(b,q,c){
 const {base,trim,lod,isGame:game}=c,key=game?'play':'bakery';
 for(const side of [false,true]){
   const p=q.face(b,side),w=side?q.flank:q.straight;
   const x=side?0:-q.frontX;
   p.box(0,4.684,1.081,w,1.108,.781,base,'paint');
   board(p,key,x,4.683,1.478,game?5.779:5.739,1.006,.629);
   if(lod!==0)continue;
   for(const u of [-1,1]){
    const k=x+u*4.448;
    if(Math.abs(k)+1.331<w*.5)board(p,game?'run':'oven',k,4.681,1.479,2.469,.551,.933,game);
    p.box(0,4.684+u*.563,1.431,w,.069,.095,trim,'lit')
   }
   for(let k=0;k<Math.floor(w/1.27);k++){
    const u=-w*.5+.562+k*1.27;
    p.box(u,3.711,.863,.821,.049,.089,light,'lit')
   }
 }
 segment(b,q,4.683,1.1,1.473,base,'paint',lod);
 curvedScreen(b,q,game?'run':'oven',4.683,1.014,1.493,.846,game,lod);
 if(lod===0)for(let i=0;i<=23;i++){
   const p=q.at(b,(i+.5)/24,1.38);
   p.box(0,4.136,.146,.071,.078,.091,light,'neon')
 }
}
function arcade(b,q,c){
 const {lod,H}=c;
 const front=q.face(b),side=q.face(b,true);
 curvedScreen(b,q,'orca',14.824,17.792,.643,1.032,true,lod);
 for(const sy of [-1,1]){
  segment(b,q,14.826+sy*8.998,.376,.728,lemon,'metal',lod);
  if(lod!==2)segment(b,q,14.826+sy*9.121,.079,.769,yellow,'neon',lod)
 }
 const root=q.at(b,.5,.917).at(.461,14.833,0,-.063);
 root.xf.scale(new T.Vector3(1.251,1.246,1.014));
 orcaSculpture(root,lod);
 adRack(front,{key:'race',x:.979,y:16.442,z:.717,w:7.986,h:16.368,lod,border:red,lamp:yellow,animated:true});
 adRack(side,{key:'drop',x:-.913,y:15.632,z:.727,w:7.121,h:14.982,lod,border:red,lamp:yellow,animated:false});
 if(lod===2)return;
 for(const p of [front,side]){
  const w=p===front?q.straight:q.flank;
  const end=w*.5;
  for(let j=0;j<4;j++){
   const x=(p===front?-1:1)*(end-.593-j*.643);
   p.box(x,16.382,.386,.459,21.337,.526,j%2?red:tangerine,'paint')
  }
  const x=(p===front?1:-1)*(end-1.029);
  p.box(x,15.417,.396,1.896,19.869,.719,red,'metal');
  blade(p,x,20.359,7.692,'token',red,lod);
  blade(p,x,11.358,7.67,'party',navy,lod);
  if(!lod){
   for(let i=0;i<7;i++){
    const y=6.694+i*2.985;
    p.box(x,y,.861,1.996,.108,.867,lemon,'metal')
   }
  }
 }
 const top=q.at(b,.5,.221);
 adRack(top,{key:'play',x:0,y:H-1.876,z:.419,w:7.7,h:2.071,lod,border:navy,lamp:yellow,lightLevel:.675});
 if(lod===0){
  for(let j=0;j<=26;j++){
   const t=q.at(b,j/26,.341);
   t.box(0,H-1.922,.041,.076,3.277,.189,j%4===0?red:silver,'metal');
   t.box(0,5.61,.267,.296,.294,.157,j%4?lemon:0xff5b27,'lit')
  }
  for(const j of [-1,1]){
   const a=q.at(b,.5+j*.476,.648);
   a.box(0,14.793,.029,.121,18.137,.18,navy,'metal');
   for(let k=0;k<24;k++)a.box(0,6.368+.74*k,.142,.099,.253,.049,k%3?light:yellow,'neon')
  }
 }
}
function bakeShop(b,q,c){
 const {H,lod}=c;
 const front=q.face(b),side=q.face(b,true);
 curvedScreen(b,q,'bakery',9.199,3.502,.451,.815,false,lod);
 segment(b,q,7.327,.244,.543,gold,'metal',lod);
 segment(b,q,11.071,.239,.543,gold,'metal',lod);
 const crest=q.at(b,.5,.627);
 const bun=crest.at(0,13.827,.274);
 bun.xf.scale(new T.Vector3(1.318,1.213,1.133));
 croissantSculpture(bun,lod);
 adRack(front,{key:'bread',x:-2.955,y:12.186,z:.559,w:5.016,h:6.628,lod,border:pumpkin,lamp:gold});
 adRack(side,{key:'cake',x:1.59,y:11.764,z:.519,w:4.534,h:5.834,lod,border:teal,lamp:gold});
 if(lod===2)return;
 for(let j=0;j<=8;j++){
   const t=q.at(b,j/8,.117);
   t.box(0,(H+11.207)*.5,0,.167,H-11.031,.293,cream,'paint');
   t.box(0,6.253,0,.17,2.17,.207,cream,'paint')
 }
 for(const s of [-1,1]){
   const y=13.971+s*1.91;
   segment(b,q,y,.251,.337,pumpkin,'metal',lod)
 }
 blade(front,-5.842,9.049,5.712,'beans',teal,lod);
 blade(side,4.666,8.62,5.468,'fresh',pumpkin,lod);
 if(lod===0){
  // A sewn canopy follows the actual quarter-circle, hemmed at each rib.
  const n=19;
  for(let i=0;i<n;i++){
    const t=q.at(b,(i+.5)/n,.712),w=2*(q.r+1.318)*Math.tan(PI/(4*n));
    t.box(0,3.628,0,w,.073,1.306,i%2?teal:cream,'paint',0,0,.403);
    t.box(0,3.287,.589,w,.218,.055,i%2?teal:cream,'paint');
    t.box(0,3.153,.599,w,.042,.041,gold,'metal')
  }
  for(const t of [front,side]){
   const w=t===front?q.straight:q.flank,n=Math.round(w/.622);
   for(let i=0;i<n;i++){
     const x=((i+.5)/n-.5)*w,col=i%2?teal:cream;
     t.box(x,3.659,.737,w/n,.067,1.273,col,'paint',0,0,.395);
     t.box(x,3.328,1.302,w/n,.201,.057,col,'paint')
   }
   for(const j of [-1,1]){
     const x=j*w*.311;
     t.line([x,2.817,.07],[x,3.458,1.284],.028,bronze,'metal',true)
   }
  }
 }
}
function serviceReturn(b,q,c){
 const {isGame:game,H,trim,lod,storeys,pitch}=c;
 for(const s of [0,1]){
   const x=s===0?(q.far+q.cx+q.s*(q.r-1.343))*.5:q.far;
   const z=s===0?q.back:(q.back-q.inset-1.347)*.5;
   const p=b.at(x,0,z,s===0?PI:-q.s*half);
   const w=s===0?q.w-2*q.inset-1.343:-q.inset-q.back-1.347;
   // The arcade turns its narrow maintenance street into an art frontage.
   // Keep the rear loading door accessible, and move the downpipes clear
   // of the insulated cassettes wherever they share a wall.
   const mural=game&&s===1,rack=game&&s===0,fire=!game&&s===0;
   if(mural)buildServiceWall(p.at(w*.307,0,.007),{kind:'mural',w:w*.372,h:4.483,lod,seed:c.seed});
   if(rack)buildServiceWall(p.at(-w*.316,0,.006),{kind:'utility',w:w*.334,h:4.539,lod,seed:c.seed+4});
   if(fire)buildServiceWall(p.at(0,0,.009),{kind:'exit',w:7.253,h:4.289,lod,seed:c.seed});
   if(lod===2)continue;
   if(!fire){
   p.box(0,1.719,.097,3.749,3.42,.196,dark,'metal');
   tag(p,33,0,1.632,.201,3.239,2.896,.091);
   p.box(0,3.461,.341,4.013,.172,.713,steel,'metal');
   }
   for(const k of [-1,1])p.box(k*w*((k<0&&rack||k>0&&mural)?.488:.387),H*.5,.117,.135,H,.151,steel,'metal');
   if(lod===0){
     if(!mural)electrical(p.at((fire?.346:.258)*w,0,.013));
     if(!rack)shutters(p,-w*.299,1.718,.047,1.681,1.544,c);
     for(let j=1;j<storeys;j++){
      const y=5.153+(j-1)*pitch;
      p.box(0,y,.134,w-.041,.152,.435,trim,'metal');
      if(j%2===1)cooler(p,-w*.227,y+.817,.02,j===1,true)
     }
   }
 }
 const roof=b.at(-q.s*2.287,H+2.219,(q.back-q.inset)*.5-2.221);
 for(let j=-1;j<=1;j++){
   roof.box(2.219*j,.417,0,1.856,.808,1.763,steel,'metal');
   tag(roof,32,2.219*j,.829,0,1.437,1.437,.076,0,-half)
 }
}
export function buildShowcase(b,{kind='orca',seed=1,lod=0}={}){
 if(!Object.hasOwn(showcaseSpecs,kind))throw Error('Unknown showcase '+kind);
 const spec=showcaseSpecs[kind],isGame=kind==='orca';
 const pitch=isGame?3.403:3.292;
 const q=cornerLayout(spec);
 const c={...spec,kind,isGame,lod,seed,rnd:seeded(seed),H:5.057+(spec.storeys-1)*pitch,pitch,
   entryWidth:isGame?5.11:3.834,base:isGame?red:teal,trim:isGame?yellow:gold,clad:isGame?0xfff0d5:pumpkin};
 structure(b,q,c);showroom(b,q,c);marquee(b,q,c);
 if(isGame)arcade(b,q,c);else bakeShop(b,q,c);
 serviceReturn(b,q,c);curvedFootprint(b,q,c.H);
 return b
}
