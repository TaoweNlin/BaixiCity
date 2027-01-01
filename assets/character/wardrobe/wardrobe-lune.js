import {Color} from 'three';
import {K,F,fade,Textile} from './lune/pattern.js';
import {bodice} from './lune/bodice.js';
import {gauntlets} from './lune/gauntlets.js';
import {boots} from './lune/boots.js';
import {silks} from './lune/silk.js';
import {silkMotion} from './lune/drape.js';

function baseLayers(source){
 const g=source.clone(),{position:p,color,finish}=g.attributes;
 const paint=(i,j,hex,material)=>{
   const c=new Color(hex);
   for(;i<j;i++){
     color.setXYZ(i,c.r,c.g,c.b);
     if(material)finish.setXYZ(i,...material);
   }
 };
 // Retain the authored knee poses on the opaque tights. The new boot
 // completely replaces the lower calf, reducing overdraw at the shaft.
 if(p.count===4170){
   paint(0,1880,0x333658,[.48,.38,.16]);
   for(let i=0;i<1880;i++){
     // No overlaid knee pads in this look. Remove the old pad's seam AO,
     // and recess the tights gradually under the fitted boot opening.
     finish.setW(i,finish.getW(i)*.047);
     const v=F-p.getY(i)/K,x=p.getX(i),z=p.getZ(i),s=Math.sign(x);
     const k=fade((v-684)/38);
     const across=(x*s/K-45)/Math.max(25,41-(v-519)*.123);
     const crown=Math.exp(-(((v-638)/18)**2));
     const under=fade((v-489)/58);
     const glow=Math.exp(-(((across-.25)/.57)**2));
     const value=(.63+.44*glow+.1*crown)*(.61+.39*under);
     color.setXYZ(i,color.getX(i)*value,color.getY(i)*value,color.getZ(i)*value);
     p.setXYZ(i,x+(s*51*K-x)*.32*k,p.getY(i),z+(-14*K-z)*.31*k);
   }
   const ids=g.index.array,keep=[];
   for(let k=0;k<ids.length;k+=3){
     if(ids[k]>=1880||ids[k+1]>=1880||ids[k+2]>=1880)continue;
     if(Math.max(p.getY(ids[k]),p.getY(ids[k+1]),p.getY(ids[k+2]))<.465)continue;
     keep.push(ids[k],ids[k+1],ids[k+2]);
   }
   g.setIndex(keep);
 }else if(p.count===65258){
   paint(57688,58218,0x91e8e2,[.42,.61,.34]);
   paint(58218,58602,0xc7d6e1,[.11,.78,.89]);
   paint(58602,58794,0x4b86a2,[.56,.41,.42]);
   paint(58794,58922,0xf7f5ff,[.1,.79,.91]);paint(58922,59050,0x98ecea,[.14,.81,.72]);
   paint(59050,65258,0x2a2c4c,[.32,.49,.19]);
   // Smooth satin glove shells share each digit's original full rig.
   const kept=[];
   for(const i of g.index.array)if(i<61052||i>=62154&&i<64156)kept.push(i);
   g.setIndex(kept);
 }
 return g;
}
export function makeLune(rig){
 return {
   keep:['legs','gloves','clips','ribbon','earpiece','earrings'],
   tailor:baseLayers,
   create(){
     const b=new Textile(rig);
     bodice(b);silks(b);
     for(const s of [-1,1]){gauntlets(b,s);boots(b,s)}
     return silkMotion(rig,b.build());
   }
 };
}
