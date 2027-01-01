import {DataTexture,LinearFilter,LinearMipMapLinearFilter,NoColorSpace,RGBAFormat,UnsignedByteType} from 'three';
import {size,rle} from './data/azure-masks.js';

// A contains a small highlight mask, not opacity. Decode directly to a linear texture.
export function paintedBytes(){
 const source=atob(rle),data=new Uint8Array(size*size*4);
 let cursor=0;
 for(let c=0;c<4;c++){
   let i=c;
   while(i<data.length){
     const n=source.charCodeAt(cursor++),v=source.charCodeAt(cursor++);
     if(!n||!Number.isFinite(v))throw Error('Invalid face mask');
     for(let j=0;j<n;j++,i+=4)data[i]=v;
   }
   if(i!==data.length+c)throw Error('Invalid face plane');
 }
 if(cursor!==source.length)throw Error('Invalid face mask size');
 return data;
}
export function faceControl(){
 const tex=new DataTexture(paintedBytes(),size,size,RGBAFormat,UnsignedByteType);
 tex.name='Qinglan / Light cut · Occlusion · Warmth · Highlights';
 tex.flipY=false;tex.premultiplyAlpha=false;tex.colorSpace=NoColorSpace;
 tex.generateMipmaps=true;tex.minFilter=LinearMipMapLinearFilter;tex.magFilter=LinearFilter;
 tex.needsUpdate=true;
 return tex;
}

// The native outline pass handles the nose, eyelids and ears. Keep
// its width coupled to the body until a cast member overrides the pair.
export function faceInk(material){
 const edge=material.clone()
 edge.name='Qinglan / portrait contour'
 edge.uniforms.size=material.uniforms.size
 return edge
}
