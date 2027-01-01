import {Gloss as Reflections} from '@arcforge2/water'
import {radianceWGSL} from '../../fleet/research/radiance/index.js'
import {vectorTools} from './mesh.wgsl.js'
import {lightFunctions} from './lighting.js'

// The ray hit and the fallback probe must evaluate the same city light model.
export class Gloss extends Reflections {
 resize(t,f,sky,enclosure){
   if(!f.lite)return super.resize(t,f,sky,enclosure)
   // Transparent surfaces still read this image. No ray buffers, mips,
   // temporal tags or planar reflection are needed in the mobile preset.
   this.groups=[];this.mips=[];this.traceBind=this.mixBind=null
   this.last=-2;this.temporal=false;this.info.bytes=0;this.info.history=false
   t.surface=t.add('shaded','rgba16float',{store:true,copy:true,render:false})
 }
 encode(e,t,f,tm){
   if(!f.lite)return super.encode(e,t,f,tm)
   e.copyTextureToTexture({texture:t.shadedTex},{texture:t.mainTex},[t.w,t.h])
 }
 constructor(device,bank){
   super(device,bank,{wgslChunks:{radianceWGSL,vectorTools,lightFunctions}})
 }
}
