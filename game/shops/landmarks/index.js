import {hotel} from './hotel.js';
import {plaza} from './plaza.js';
import {office} from './office.js';
export {hotel,plaza,office};
export {arc,curtain,glazing,arcShape,softShape,ovalShape,bevelShape,crownShape} from './shape.js';
export {nameplate,badge,entrance,greenDeck,glassRail,smallTree} from './fixtures.js';
export const landmarkSpecs={
 hotel:{w:36,d:24,h:46,title:'白帆海景酒店'},
 plaza:{w:44,d:28,h:28,title:'逐浪广场'},
 office:{w:32,d:26,h:82,title:'棱湾中心'}
};
const makers={hotel,plaza,office};
export function buildLandmark(b,{kind='hotel',seed=1}={}){
 if(!Object.hasOwn(makers,kind))throw Error('Unknown landmark '+kind);
 return makers[kind](b,seed)
}
