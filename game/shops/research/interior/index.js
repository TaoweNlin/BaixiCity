import {createVenue} from './venue.js';
import {coffee} from './coffee.js';
import {vinyl} from './vinyl.js';
import {bakery} from './bakery.js';
export {interiorSpecs,interiorKinds,planFor,seals} from './plans.js';
export {Forge} from './forge.js';
export {slidingLeaf,envelope,counter} from './space.js';
export {espressoMachine,grinder,kettle,beanBag,jar,cooler} from './coffee.js';
export {record,speaker,headphones,turntable,bins,listeningDeck} from './vinyl.js';
export {oven,pastryCase} from './bakery.js';
export {croissant,bun,baguette,berry,cake,basket,tray} from './pastries.js';
export {easel,plant,pendant,rackLamp,cafeChair,cafeTable,barStool,sofa,register,cupboards,mug,toGo,frame} from './fixtures.js';
const styles=Object.freeze({coffee,vinyl,bakery});
export function createInterior(options={}){
 const kind=options.kind??'coffee';
 if(!Object.hasOwn(styles,kind))throw Error('Unknown interior '+kind);
 return createVenue(styles[kind],{...options,kind});
}

export {interiorPropSpecs,createInteriorProp,createSlidingDoor} from './props.js';
export {createDoorMotor,createTurntableMotor} from './motion.js';
