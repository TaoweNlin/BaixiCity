import * as T from 'three';
import {PI,TAU,brace} from '../skyline/kit.js';
import {annulus} from '../skyline/forms.js';
import {channelLetters,glowTube} from '../../../library/letters.js';
import {mark} from './prints.js';
import {ink,indigo,denim,marine,marineLight,foam,porcelain,fog,amber,sand,copper,coral} from './forms.js';

const meshes=new Map();
function facet(b,p,c,mat='paint',front=true){
 const id=p.flat().join('/')+front;
 let g=meshes.get(id);
 if(!g){
   const xy=p.map(q=>new T.Vector2(q[0],q[1]));
   const index=T.ShapeUtils.triangulateShape(xy,[]).flatMap(([a,d,e])=>front?[a,d,e]:[a,e,d]);
   g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(p.flat(),3));
   g.setAttribute('uv',new T.Float32BufferAttribute(xy.flatMap(v=>v.toArray()),2));
   g.setIndex(index);g.computeVertexNormals();g.name='洄湾里 / 鳐鱼折面';meshes.set(id,g);
 }
 b.put(g,0,0,0,1,1,1,c,mat);
}
function rim(b,l,x,y,z,r,d,ratio,c,m){
 b.put(annulus(l,ratio),x,y,z,2*r,d,2*r,c,m,PI/2);
}
function ray(p,l){
 // A faceted manta made of folded bronze, ivory and sea-glass sheets.
 // The inner folds stand almost a metre clear of the wing tips.
 const head=[0,1.384,.661],spine=[0,.233,1.087],tail=[0,-1.664,.394];
 for(const k of [-1,1]){
   const wing=[4.786*k,k>0?2.41:1.747,-.017],outer=[3.107*k,.137,.51],
     crest=[1.252*k,.777,.781],ridge=[1.934*k,.076,.994],
     base=[.573*k,-1.108,.518],fin=[1.155*k,-.797,.264];
   facet(p,[head,crest,spine],k>0?0xf6d19b:0xfde8bc,glowTube());
   facet(p,[crest,wing,ridge],k>0?0x25ab90:0x3a9fae,glowTube());
   facet(p,[wing,outer,ridge],k>0?0x297589:0x295692,'paint');
   facet(p,[outer,fin,ridge],k>0?marine:indigo,'paint');
   facet(p,[base,fin,ridge],copper,'brass');
   facet(p,[ridge,spine,base],k>0?0xdcd5b7:0xecaf56,glowTube());
   facet(p,[spine,base,tail],k>0?0x15606b:0x368577,glowTube());
   facet(p,[crest,spine,ridge],k>0?amber:0xe49255,'brass');
   facet(p,[head,crest,wing,outer,fin,base,tail],denim,'metal',false);
   brace(p,head,crest,.047,sand,'brass');brace(p,crest,wing,.054,foam,'ceramic');
   brace(p,wing,outer,.056,sand,'brass');brace(p,outer,fin,.044,copper,'brass');
   if(l<2){
     brace(p,[crest[0],crest[1],crest[2]+.057],[wing[0],wing[1],wing[2]+.048],.029,amber,glowTube());
     brace(p,[.084*k,.219,1.134],[ridge[0],ridge[1],ridge[2]+.037],.037,marineLight,'lit');
     p.rod(k*.713,.727,.951,.144,.11,ink,'metal',PI/2,0,true);
     p.rod(k*.698,.759,1.023,.049,.056,foam,'lit',PI/2);
     if(!l)for(let n=0;n<3;n++){
       const x=k*(1.027+n*.233);
       p.rod(x,.324-n*.053,1.034,.043,.04,foam,'ceramic',PI/2);
     }
   }
 }
 const a=[-.101,-2.109,.523],c=[-.456,-2.702,.638],d=[.211,-3.324,.423];
 brace(p,tail,a,.078,sand,'brass');brace(p,a,c,.067,sand,'brass');brace(p,c,d,.044,sand,'brass');
 if(!l)brace(p,head,spine,.047,foam,'ceramic');
}
export function tideGauge(p,l){
 // Luminous rings are broken by the projecting fins and the structural
 // straps. Index marks follow a tide scale rather than a wall of LEDs.
 const q=p.at(-5.681,3.517,2.941);
 q.rod(0,0,0,3.562,.432,indigo,'ribs',PI/2,0,true);
 q.rod(0,0,.241,3.322,.122,ink,'metal',PI/2,0,true);
 rim(q,l,0,0,.16,3.773,.413,.933,sand,'brass');
 rim(q,l,0,0,.373,3.524,.171,.965,amber,glowTube());
 rim(q,l,0,0,.419,2.877,.132,.974,marineLight,'lit');
 if(l<2){
   const count=l?16:48;
   for(let j=0;j<count;j++){
     const a=TAU*j/count;
     const major=j%(l?2:6)===0;
     q.box(3.148*Math.sin(a),3.148*Math.cos(a),.387,major?.152:.071,major?.429:.218,.094,major?amber:foam,major?'lit':'paint',0,-a);
   }
   for(const k of [-1,1])for(const h of [-1,1]){
     q.box(k*2.338,h*2.761,-.104,.311,.452,1.289,copper,'metal');
     q.rod(k*2.317,h*2.747,.58,.128,.173,fog,'metal',PI*.5);
   }
 }
 ray(q.at(0,.182,.886),l);
 const sign=p.at(4.372,3.613,2.899);
 sign.box(0,0,0,11.747,4.619,.413,indigo,'ribs');
 for(const k of [-1,1]){
   sign.box(0,k*2.327,.121,11.753,.137,.342,sand,'brass');
   sign.box(k*5.913,0,.121,.13,4.767,.337,sand,'brass');
   if(!l){
     sign.box(0,k*2.118,.233,11.286,.047,.06,copper,'brass');
     sign.box(k*5.621,0,.233,.053,4.211,.062,copper,'brass');
   }
 }
 if(!l)channelLetters(sign,'洄 湾 里',0,.659,.447,9.425,2.213,.361,foam);
 else mark(sign,'nameplate',0,.658,.354,10.44,2.824);
 for(const s of [-1,1])sign.box(4.893*s,-1.347,.327,.947,.083,.116,amber,glowTube());
 mark(sign,'mat',0,-1.169,.236,8.357,1.434);
 if(l<2){
   p.anchor('light',-5.451,3.322,4.182,0,{power:5.551,reach:5.834,color:0x84caff,fixture:'neon'});
   p.anchor('light',3.232,2.512,4.267,0,{power:4.59,reach:5.086,color:0xffc57b,fixture:'neon'});
 }
}
export function clock(b,l){
 b.rod(0,0,.19,1.304,.44,indigo,'metal',PI/2,0,true);
 rim(b,l,0,0,.418,1.352,.234,.851,sand,'brass');
 mark(b,'dial',0,0,.448,2.251,2.251);
 b.box(.211,.124,.52,.116,.751,.067,amber,glowTube(),0,-1.042);
 b.box(-.234,.35,.571,.071,.988,.058,foam,'lit',0,.607);
 b.rod(0,0,.637,.097,.117,coral,'paint',PI/2);
}
