import {Workroom,mountEcho} from './echo/atelier.js';
import {coreBody,arms,legs} from './echo/body.js';
import {headphones} from './echo/audio.js';
import {croptop,bolero,statementSleeve} from './echo/jacket.js';
import {shorts,belts,bag} from './echo/shorts.js';
import {train} from './echo/train.js';
import {boots} from './echo/boots.js';
import {driveEcho} from './echo/motion.js';

// An immutable pattern can be reused by the model viewer and player.
// Both the palette order and bind matrices are part of its signature.
let cached;
function restPattern(rig){
 const {bones,boneInverses}=rig.skeleton;
 const signature=JSON.stringify(bones.map((b,i)=>[b.name,boneInverses[i].elements]));
 if(cached?.signature!==signature){
   const outfit=new Workroom(rig);
   coreBody(outfit);arms(outfit);legs(outfit);
   headphones(outfit);croptop(outfit);
   bolero(outfit);
   const sleeve=statementSleeve(outfit);
   shorts(outfit);belts(outfit);
   const pouch=bag(outfit),flag=train(outfit);
   boots(outfit);
   cached={signature,geometry:outfit.cut(),pouch,flag,sleeve};
 }
 return cached;
}

export function makeEcho(rig){
 return {keep:[],create(){
   const {geometry,pouch,flag,sleeve}=restPattern(rig);
   const bound=mountEcho(rig,geometry);
   try{return driveEcho(rig,bound,pouch,flag,sleeve)}
   catch(e){bound.dispose();throw e}
 }};
}
