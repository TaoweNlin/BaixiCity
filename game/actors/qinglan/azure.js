import {layout,skin as packed} from './data/azure.skin.js';
import {pilotMaterials} from './forward-materials.js';
import {createSkinType} from '@arcforge2/animation';
import {createHandRig} from '@arcforge2/animation';
import {createHairRig} from '@arcforge2/animation';
import groom from './data/azure-hair.json' with {type:'json'};
import hand from './data/hand.json' with {type:'json'};
import body from './data/azure-body.json' with {type:'json'};
import {addTextileFields,bindTextiles} from './azure-cloth.js';
import {addGroomFields} from './azure-groom.js';
import lids from './data/azure-lids.js';
import {faceControl,faceInk} from './azure-paint.js';
import {BufferAttribute,MeshBasicMaterial,DoubleSide} from 'three';

// Neutral at 0 degrees. Three quarter and profile corrections overlap smoothly.
const ease=t=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,t)));
export function portraitWeights(a,out=[0,0,0]){
 const yaw=Math.abs(a);
 const u=ease(yaw/44)*(1-ease((yaw-44)/34));
 out[0]=a>0?u:0;out[1]=a<0?u:0;
 out[2]=ease((yaw-50)/40)*(1-ease((yaw-90)/32));
 return out;
}
function morphChannels(g,stream,names){
 const data=Uint8Array.from(atob(stream),x=>x.charCodeAt(0));
 const dv=new DataView(data.buffer),n=g.attributes.position.count;
 if(data.length%20)throw Error('Truncated portrait data');
 return names.map((name,k)=>{
   const a=new Float32Array(3*n);
   for(let p=0;p<data.length;p+=20){
     const i=dv.getUint16(p,true);
     if(i>=n)throw Error('Invalid portrait index');
     for(let c=0;c<3;c++)a[3*i+c]=dv.getInt16(p+2+k*6+2*c,true)*1e-5;
   }
   const m=new BufferAttribute(a,3);m.name=name;return m;
 });
}

export const AZURE=Object.freeze(body);
export const HairRig=createHairRig(groom);
export const HandRig=createHandRig({...hand,forearm:body.lower});
function materials(mats,atlas){
 pilotMaterials(mats,atlas||faceControl());
 mats.trim.dispose();mats.trim=new MeshBasicMaterial({side:DoubleSide,vertexColors:true,toneMapped:false});
}
export function createAzure({lidData=lids,...options}={}){
 const hasRolls=(options.layout??layout).joints.some(([name])=>name==='RightForearmRollA');
 const twistChains=hasRolls?['Right','Left'].map(side=>({
   from:side+'LowerArm',to:side+'Radius',preserveRadius:true,bones:[side+'ForearmRollA',side+'ForearmRollB']
 })):[];
 const base=createSkinType({layout,packed,pilotMaterials:materials,HairRig,HandRig,twistChains,...options});
 let ready=false;
 function skinBuffers(){
   const groups=base.skinBuffers();
   if(!ready){
     for(const {g,kind,fold} of groups){
       if(kind==='paint'){addTextileFields(g,lidData.textile,fold?.side);continue}
       if(kind==='hair'){addGroomFields(g,lidData.groom);continue}
       if(!lidData[kind])continue;
       g.morphTargetsRelative=true;
       const channels=morphChannels(g,lidData[kind],['Lid_33','Lid_67','Lid_Closed']);
       if(lidData.correctives?.[kind]){
         channels.push(...morphChannels(g,lidData.correctives[kind],['Turn_3Q_R','Turn_3Q_L','Profile']));
       }
       g.morphAttributes.position=channels;
     }
     ready=true;
   }
   return groups;
 }
 class FlightSkin extends base.FlightSkin{
   constructor(){
     skinBuffers();super();this.drape=bindTextiles(this);
     this.eyelids=this.root.children.filter(m=>m.morphTargetDictionary?.Lid_Closed!=null);
     this.blink(0);
     // View-dependent correctives are computed once per rig by the native pass.
     const face=this.root.children.find(item=>item.material===this.mats.face);
     const ink=this.root.children.find(item=>item.material===this.mats.edge&&item.geometry===face.geometry);
     if(ink)ink.material=this.mats.faceInk=faceInk(this.mats.edge);
   }
   blink(value){
     const x=Math.max(0,Math.min(1,value))*3;
     for(const item of this.eyelids)for(let i=0;i<3;i++)item.morphTargetInfluences[i]=Math.max(0,1-Math.abs(x-i-1));
     this.closure=x/3;
   }
   set(s,cold,a,clock,dt,menu){
     super.set(s,cold,a,clock,dt,menu);this.drape(true);
     const t=(clock+1.65)%3.67;
     this.blink(t<.184?Math.pow(Math.sin(Math.PI*t/.184),1.87):0);
   }
 }
 return {FlightSkin,skinBuffers};
}
export const {FlightSkin:AzureSkin,skinBuffers}=/* @__PURE__ */createAzure();
