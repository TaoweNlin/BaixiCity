// Shared NPC construction helpers. Garment colour, fibre, cheek masks and
// silhouettes are authored here; the native character pass already supports
// these material layouts. The same canonical metres drive all three levels.
import {limitDye} from '../art-direction.js'
import * as T from 'three'
import {Pattern,cutMaterial,V,TAU,pm,blend} from '../weave.js'
export {V,Q,TAU,pm,up,right,forward,blend,face,ink,fiber,metal,lens} from '../weave.js'
export const woven=0,leather=6,rubber=7,shell=8,stretch=9,resin=10,guard=11,velour=12
export const cream=0xfff3df,linen=0xe9ebee,navy=0x182037,dark=0x111627,gold=0xe7ae61
export const saturate=x=>Math.max(0,Math.min(1,x))
export const ramp=(a,b,x)=>{const v=saturate((x-a)/(b-a));return v*v*(3-2*v)}
export const ease=(a,b,f)=>a+(b-a)*f
export const gauss=(x,k)=>Math.exp(-((x/k)**2))
export const ring=(x,z)=>Math.atan2(x,z)
export const paintTone=(dye,v)=>new T.Color(dye).multiplyScalar(v)
export const facialBind=new T.Matrix4().makeScale(1.099,1.2,1.085).setPosition(0,-.3736,.006)
const toChart=facialBind.clone().invert()
// nap, specular lobe, clear coat, seam occlusion
const fabric=[
 [.91,.284,.093,.0],[.421,.313,.122,.0],[.41,.414,.105,.0],[.61,.191,.1,.0],
 [.114,.936,.925,.0],[.18,.662,.868,.0],[.429,.401,.273,.0],[.147,.123,.086,.0],
 [.764,.469,.25,.0],[.96,.675,.169,.0],[.211,.569,.927,.0],[.162,.378,.486,.0],
 [.96,.241,.157,.087]
]
const lightKinds=[0,1,2,3,4,5,0,0,0,0,0,0,0]
const identity=new T.Matrix4()
export class Tailor extends Pattern{
 constructor(p,bones,type){
   super(p,bones)
   this.type=type
   this.level=1
   this.lod=p.lod
   this.full=this.lod===0
   this.small=this.lod===2
   this.strands=[]
 }
 // Sampling the same smooth contour in all three tiers prevents angular
 // shoulders and unsupported joints when the camera crosses a boundary.
 size(close,mid,tiny){
   return this.lod===0?close:this.lod===1?mid:tiny
 }
 dye(k){return new T.Color(k)}
 seal(){
   const g=super.geometry(),a=g.attributes,n=a.position.count
   const add=(name,data,size)=>g.setAttribute(name,new T.Float32BufferAttribute(data,size))
   const type=this.type
   if(type!=='face')for(let i=0;i<n;i++){
      const m=this.fx[i*3]
      if(m!==1&&m!==4&&m!==5)limitDye(a.color.array,3*i)
   }
   if(type==='cloth'){
     const finish=new Float32Array(n*4),zone=new Float32Array(n*3)
     for(let i=0;i<n;i++){
       const m=this.fx[i*3],s=fabric[m]||fabric[0]
       const x=Math.abs(this.xyz[i*3]),y=this.xyz[i*3+1],z=this.xyz[i*3+2]
       const seam=this.fx[i*3+1]
       finish[i*4]=s[0];finish[i*4+1]=s[1];finish[i*4+2]=s[2]
       finish[i*4+3]=saturate(s[3]+seam)
       zone[i*3]=m===1?4:y<.188?2:y>.923&&y<1.479&&x<this.p.shoulder*.824?0:
         y>1.114&&y<1.425&&x>this.p.shoulder*.909&&z>-.103?1:3
     }
     add('finish',finish,4);add('drapeZone',zone,3)
     g.deleteAttribute('weave')
   }else if(type==='face'){
     g.applyMatrix4(toChart);g.deleteAttribute('weave')
   }else if(type==='hair'){
     if(this.strands.length!==n*20)throw Error('Incomplete resident fibre chart')
     for(const [idx,key] of ['fiber','strandAxis','rootNormal','chart','comb'].entries()){
       const attr=new Float32Array(n*4)
       for(let i=0;i<n;i++)for(let j=0;j<4;j++)attr[i*4+j]=this.strands[i*20+idx*4+j]
       add(key,attr,4)
     }
     g.deleteAttribute('weave')
   }else{
     const weave=a.weave.array
     for(let i=0;i<n;i++){
       const material=weave[i*3]
       weave[i*3]=lightKinds[material]??0
       if(material!==2)weave[i*3+1]=0
     }
   }
   g.name='residents/'+this.p.fit+'/'+this.lod+'/'+type
   return g
 }
}
export function palette(p,bones){
 const merged=new Tailor(p,bones,p.lod?'street':'details')
 return !p.lod
  ?{body:new Tailor(p,bones,'cloth'),face:new Tailor(p,bones,'face'),hair:new Tailor(p,bones,'hair'),trim:merged}
  :{body:merged,face:merged,hair:merged,trim:merged}
}
export function pieces(parts){
 return [...new Set(Object.values(parts))].filter(b=>b.xyz.length).map(b=>({
   type:b.type,mesh:b.seal(),bind:b.type==='face'?facialBind:identity,
   edge:b.full&&b.type!=='details'
 }))
}
const mapCache=new Map()
function field(feminine){
 const k=feminine?'soft':'sharp'
 if(mapCache.has(k))return mapCache.get(k)
 const size=192,data=new Uint8Array(size*size*4)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const X=(x+.5)/size*112-56,Y=(y+.5)/size*112+70
   const nose=gauss(X-.36,4.61)*gauss(Y-143.61,7.321)
   const cheek=gauss(Math.abs(X)-22.4,11.6)*gauss(Y-143.7,6.38)
   const brow=gauss(Math.abs(X)-19.,14.7)*gauss(Y-123.17,5.15)
   const chin=ramp(158.5,170.15,Y)
   const top=1-ramp(104.285,125.1,Y-.873*Math.cos(X*.194))
   const slope=Math.tanh((X+1.643*nose)/(feminine?31.67:27.49))
   const r=.595-.36*slope+.091*nose-.054*chin-.061*top+.026*brow
   const g=.569*top+.238*brow+.31*chin+.138*gauss(Y-146,1.879)*gauss(X-1.473,4.027)
   const b=(feminine?.886:.56)*cheek+.32*nose+.44*gauss(X,8.3)*gauss(Y-156.291,1.812)
   const a=.375*gauss(X+1.,1.013)*gauss(Y-141.89,1.523)+.169*gauss(Math.abs(X)-14.53,4.79)*gauss(Y-139.791,2.45)
   const j=(y*size+x)*4
   data[j]=255*saturate(r);data[j+1]=255*saturate(g)
   data[j+2]=255*saturate(b);data[j+3]=255*saturate(a)
 }
 const tex=new T.DataTexture(data,size,size,T.RGBAFormat)
 tex.name='居民 · 面部明暗域 '+k
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 mapCache.set(k,tex)
 return tex
}
export function material(type,edge,profile,bones){
 const m=cutMaterial(edge)
 m.name='Resident / '+type+(edge?' / contour':'')
 if(type==='street'||type==='details')return m
 m.uniforms={size:{value:type==='hair'?.54:type==='face'?.816:.804}}
 if(type==='face'){
    m.uniforms.decal={value:field(profile.feminine)}
    m.uniforms.fringeOpacity={value:profile.courier?.884:.792}
 }
 if(type==='cloth'&&!edge){
   const points=['upper-1','elbow-1','hand-1','upper1','elbow1','hand1','hip','chest','head','lock','tail','tail']
   m.uniforms.blocks={value:points.map(n=>bones[n].pos)}
 }
 return m
}
export function releaseMasks(){
 for(const m of mapCache.values())m.dispose()
 mapCache.clear()
}
