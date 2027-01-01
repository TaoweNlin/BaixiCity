import {buildServiceWall} from '../research/servicewall/index.js';
import {facadeHardware} from '../../library/marquee.js';
import {shopfrontItems} from './thresholds.js';
import {trimWindows,floorBands} from './windows.js';
import {service,roof} from './service.js';
import {identity} from './identity.js';
import {retail} from './retail.js';
import {blockKinds} from './skin.js';
import {buildMass,budget,dimensions} from './body.js';
import {roofline} from './roofline.js';
import {sideDepth} from './depth.js';
export {blockKinds};
export {buildShowcase,showcaseSpecs} from './showcase.js';
export {cornerLayout,curvedScreen,segment,belt,roundPlate,adRack,blade,portal} from './arc.js';
export {replaceScreen,screenSlots,board} from './screens.js';
export {baseHeight,floorPitch,dimensions} from './body.js';
export function buildBlock(b,options={}){
 const c=dimensions(options);
 const {model,left}=budget(b,[13888,1392,198][c.lod]||198);
 buildMass(model,c);
 // This service frontage is allocated in metres before the decorative
 // budget is consumed. Anchors and depth never disappear on an LOD swap.
 const install={3162:'utility',3163:'exit',3165:'utility',3166:'exit',57:'exit',28:'utility',94:'exit'}[c.seed];
 if(install&&c.width>15.14){
   c.serviceMount=install;
   const u=install==='utility'?.288*c.width:0;
   const v=b.at(0,0,-c.d+.41,Math.PI).at(u,0,.02);
   buildServiceWall(v,{kind:install,seed:c.seed,lod:c.lod,w:Math.min(8.926,c.width*.412),h:4.168});
 }
 retail(model,c);
 facadeHardware(b,c);
 identity(model,c);
 roof(model,c);
 if(c.lod<2){
  service(model,c);
  if(c.lod===0&&left()>1272)shopfrontItems(model,c);
  trimWindows(model,c,left);
  floorBands(model,c,left)
 }
 // These additions are deterministic visual attachments. Keep them outside
 // the original geometry quota so its collision-bearing branches stay intact.
 roofline(b,c);
 sideDepth(b,c);
 return b
}
