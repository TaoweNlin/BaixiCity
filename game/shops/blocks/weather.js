import * as T from 'three';
import {bakeFinish,finish} from '../../pipeline/finish.js';
import {NativeSurface} from '../../library/native-surface.js';

// The district asset pipeline owns the tileable maps. A shop only adds
// use-dependent wear, construction seams and local grounding.
let caseMetal,shadow;
export const skirt=()=>finish('sandstone');
export function appliance(){
 if(caseMetal)return caseMetal;
 const coat=bakeFinish('patina');
 const m=caseMetal=new T.MeshStandardMaterial({
   roughnessMap:coat.orm,metalnessMap:coat.orm,normalMap:coat.normal,
   roughness:1.19,metalness:.661,normalScale:new T.Vector2(.557,.557),envMapIntensity:.648
 });
 m.name='街屋 / 室外耐候金属';
 return m
}
function stainMaterial(){
 if(shadow)return shadow;
 const atlas=bakeFinish('patina');
 const m=shadow=new NativeSurface({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.82,polygonOffsetUnits:-.47,
  uniforms:{atlas:{value:atlas.orm}}
 });
 m.name='街屋 / 衔接阴影和雨痕';return m
}
export function wear(p,x,y,z,w,h,mode=0,alpha=.32,flat=false){
 const seed=Math.abs(Math.sin(x*34.74+z*5.468+y*7.72));
 p.plane(x,y,z,w,h,new T.Color(mode,alpha,seed),stainMaterial(),0,flat?-Math.PI*.5:0)
}
