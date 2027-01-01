import {Color} from 'three';
import {ClothSheet} from '@arcforge2/physics';
import {GarmentCloth} from '@arcforge2/animation';
import {canvasGuard} from './tide/envelope.js';
import {rideBelt} from './tide/swing.js';
import {Pattern,dye,leather,metal,rubber} from './tide/pattern.js';
import {belt,apron,pouch} from './tide/belt.js';
import {boots,goggles} from './tide/hardware.js';
import {vest} from './tide/vest.js';
import {arms} from './tide/arms.js';
import {cargo} from './tide/cargo.js';

// The glove foundation and shoe last retain the original joint envelopes.
// Preserve the measured tread, contact curve and palm flexion weights.
function hardware(base){
 const g=base.clone(),{color,finish}=g.attributes;
 const c=new Color(),p=g.attributes.position;
 function patch(start,ends,tones){
   let j=0;
   for(const [i,end] of ends.entries()){
     const key=tones[i];
     c.setHex(dye[key]);
     const fabric=['gold','silver','bronze'].includes(key)?metal:['tar','seal','heel'].includes(key)?rubber:leather;
     for(;j<end;j++){
       color.setXYZ(start+j,c.r,c.g,c.b);
       finish.setXYZ(start+j,...fabric);
     }
   }
 }
 for(let side=0;side<2;side++){
   for(let i=29010+side*12263;i<29010+(side+1)*12263;i++){
     const s=side?1:-1;
     p.setX(i,p.getX(i)+s*.01117);
   }
   patch(59050+side*3104,[2002,2326,2806,3104],['tar','steel','heel','ink']);
   patch(29010+side*12263,[888,1924,2764,2962,3178,4538,5378,6045,6705,7251,7710,8126,8256,8594,9034,9394,9650,9714,9870,9940,9989,10010,11010,11738,11801,12263],
     ['black','heel','steel','ink','bronze','black','boot','tar','boot','heel','tar','heel','gold','boot','ink','tar',
      'tar','steel','ochre','gold','silver','gold','gold','sandHi','bags','seal']);
 }
 return g;
}
export function makeTide(rig){
 return {keep:['gloves','shoes','earpiece','earrings','ribbon','clips'],tailor:g=>g.attributes.finish?hardware(g):g,create(){
   const b=new Pattern(rig);
   vest(b);arms(b);const legs=cargo(b);belt(b);goggles(b);boots(b);
   const hip=new Pattern(rig);
   const a=pouch(hip),split=hip.count,c=apron(hip);
   const gear=hip.mount('Tide.Utility');
   const layer=b.mount('Tide.Cut');
   const guard=canvasGuard(rig,layer.geometry,legs[1],gear.geometry,split,hip);
   guard(true);
   const base=rideBelt(gear,split,a,c);
   const cloth=new GarmentCloth(rig,[{
     geometry:gear.geometry,start:split,cols:40,rows:29,to:hip.count,
     material:'canvas',guideContacts:true,maxDistance:.172,pin:.064,shape:.69,follow:1.64,iterations:4,resolution:[9,9],
     frequency:240,drag:1.72,inertia:.87,damping:.27,pressure:.69,bend:.47,freeHem:.67
   }],{clothSheetClass:ClothSheet,thigh:.103,knee:.081,shin:.068});
   return {cloth,reset(){cloth.reset();base.reset()},
     update(pose,actor,dt,time){
       cloth.before();base.update(pose,actor,dt,time);cloth.update(pose,actor,dt,time);guard(false);
     },
     dispose(){cloth.dispose();layer.dispose();gear.dispose()}
   };
 }};
}
