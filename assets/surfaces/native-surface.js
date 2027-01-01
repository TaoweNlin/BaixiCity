import {Material} from 'three'

// Native passes supply WGSL and own their pipeline layouts. A scene
// surface only needs visibility, raster flags and the artist's inputs.
// Copies can vary their value cells independently. The texture bank keys
// on texture identity and retains ownership of all sampled images.
function copyInput(value){
 if(!value||typeof value!=='object'||value.isTexture)return value
 if(typeof value.clone==='function')return value.clone()
 if(Array.isArray(value))return value.map(copyInput)
 if(ArrayBuffer.isView(value)&&value.slice)return value.slice()
 return value
}

export class NativeSurface extends Material{
 constructor(options={}){
   super()
   this.bxNativeSurface=true
   this.forceSinglePass=true
   this.uniforms={}
   Object.assign(this,options)
 }
 copy(source){
   super.copy(source)
   this.uniforms={}
   for(const [key,entry] of Object.entries(source.uniforms)){
      this.uniforms[key]={...entry,value:copyInput(entry.value)}
   }
   return this
 }
}
