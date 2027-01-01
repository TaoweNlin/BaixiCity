// Public material resolver. All textures are borrowed from asset owners.
// No GPU handles here, no mutation of the original meshes or materials.
import {curtain,thinSheet} from './windows.js';
import {wall} from './wall.js';
import {graphics,mascot} from './graphics.js';
import {machined,weather} from './weather.js';
import {retail,print,pool,wood} from './retail.js';
import {interiorSurface} from './interior/surface.js';

const cache=new WeakMap();
function create(material,role){
  const entry=(id,wgsl,textures=[],params=[],transparent=false)=>
    ({id:'architecture.'+id,wgsl,textures,params,transparent});
  switch(role){
    case 'interior.enamel':
    case 'interior.sheet':return interiorSurface(material);
    case 'glass.curtain':return entry('curtain',curtain,[],[0]);
    case '白汐湾 · 弧形低反射幕墙':return entry('curtain',curtain,[],[1]);
    case 'quarter':return entry('curtain',curtain,[],[2]);
    case '街屋 / 窗洞与实墙':return entry('masonry',wall,material.bxShopTextures);
    case '街屋 / 橱窗玻璃':return entry('glass',thinSheet,[],[0],true);
    case '街屋 / 一层店招图集':return entry('art',graphics,[material.map],[0]);
    case '转角立屏与环屏':return entry('art',graphics,[material.map],[1]);
    case '街屋 / 纵深陈列':return entry('art',graphics,[material.map],[2]);
    case '转角 / 入口和机台':return entry('art',graphics,[material.map],[3]);
    case '转角吉祥物 / 琉璃釉面':return entry('enamel',mascot);
    case '街屋 / 室外耐候金属':return entry('machined',machined,[material.roughnessMap,material.normalMap]);
    case '街屋 / 衔接阴影和雨痕':return entry('weather',weather,[material.uniforms.atlas.value],[],true);
    case 'shop.opaque':return entry('retail',retail,material.bxShopTextures);
    case 'shop.print':return entry('print',print,[material.map]);
    case 'shop.glass':return entry('glass',thinSheet,[],[1],true);
    case 'shop.fog':return entry('pool',pool,[],[],true);
    case '耐候木 · 沿海风化':return entry('wood',wood);
    default:return null;
  }
}

export function selectArchitecture(mesh,material){
  if(!material)return null;
  const channel=mesh?.userData?.shopChannel;
  let role=channel?'shop.'+channel:material.name;
  if(role==='白汐湾 · 弧形低反射幕墙'&&mesh?.geometry?.name==='弧形表皮')role='quarter';
  if(!role)return null;
  let roles=cache.get(material);
  if(!roles){roles=new Map();cache.set(material,roles);}
  if(!roles.has(role))roles.set(role,create(material,role));
  return roles.get(role);
}
