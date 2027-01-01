import {Loom} from './festival/silk.js';
import {jacket} from './festival/jacket.js';
import {legs} from './festival/legs.js';
import {boots} from './festival/boots.js';
import {bow} from './festival/bow.js';
import {lion} from './festival/lion.js';
import {hairpins} from './festival/hairpins.js';

// One skinned surface and its ink pass share the pilot's animation palette.
export function makeFestival(rig){
 return {keep:[],create(){
   const b=new Loom(rig);
   jacket(b);legs(b);boots(b);
   bow(b);lion(b);hairpins(b);
   return b.mount();
 }};
}
