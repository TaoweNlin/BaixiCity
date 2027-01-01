import * as T from 'three'
import {soft,sat} from './forge.js'
const UP=new T.Vector3(0,1,0)
const wetLevel=-.815
// Alpha fields are generated locally. Four octaves of warped noise break the
// water sheet into aerated pockets; no texture file or remote dependency.
function lather(foam){
 const n=192,rgba=new Uint8Array(n*n*4)
 const hash=i=>{let v=Math.sin(i*177.924+118.34)*1731.7;return v-Math.floor(v)}
 const noise=(x,z)=>{
   let a=Math.floor(x),b=Math.floor(z),u=soft(0,1,x-a),v=soft(0,1,z-b)
   let i=a+711*b
   return (1-v)*(hash(i)*(1-u)+hash(i+1)*u)+v*(hash(i+711)*(1-u)+hash(i+712)*u)
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const k=(j*n+i)*4,x=i/n*2-1,z=j/n*2-1
   let r=Math.sqrt(x*x+z*z),w=soft(1,.09,r)
   if(foam){
     let a=9*x+2*noise(x*3,z*6),b=13*z+4*noise(x*4,z*4.6)
     let v=.5*noise(a,b)+.285*noise(a*2,b*2)+.146*noise(a*4,b*4)+.084*hash(i+n*j)
     w*=.165+.835*soft(.32,.65,v)
   }else w*=w
   rgba[k]=rgba[k+1]=rgba[k+2]=255;rgba[k+3]=255*w
 }
 const tx=new T.DataTexture(rgba,n,n)
 tx.magFilter=T.LinearFilter;tx.minFilter=T.LinearMipmapLinearFilter;tx.generateMipmaps=true;tx.needsUpdate=true
 return tx
}
export function wakeKit(scene){
 const g=new T.Group;g.name='逐汐 · 尾迹';scene.add(g)
 const pools=[]
 const foam=lather(true),mistMask=lather(false)
 const flat=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2)
 function spray(name,c,alpha,n,geo){
    const m=new T.MeshBasicMaterial({color:c,opacity:alpha,transparent:true,depthWrite:false})
    let pool=new T.InstancedMesh(geo??new T.IcosahedronGeometry(1,0),m,n)
    pool.name=name;pool.frustumCulled=false;pool.count=0
    pool.instanceMatrix.setUsage(T.DynamicDrawUsage)
    pool.renderOrder=11;g.add(pool);pools.push(pool);return pool
 }
 const mist=spray('水雾',0xe6fcff,.72,775,flat)
 const plow=spray('切水',0x5bdfff,.475,213,flat)
 const flecks=spray('散珠',0xfeffff,.78,960,new T.IcosahedronGeometry(1,1))
 mist.material.map=foam;plow.material.map=mistMask
 const veil=spray('浪冠',0xecffff,.57,184,new T.PlaneGeometry(2,2).rotateX(-.93))
 veil.material.map=foam;veil.material.side=T.DoubleSide
 const hard=spray('地面接触',0x0c1020,.644,6,flat)
 const softOcclusion=spray('车底遮蔽',0x141527,.39,6,flat)
 hard.material.map=softOcclusion.material.map=mistMask
 const dummy=new T.Object3D,vec=new T.Vector3()
 const hist=[]
 let stamp=0
 const sample=(u)=>{const f=Math.sin(u*144.407+9.7)*6743.27;return f-Math.floor(f)}
 const add=(pool,p,x,y,z,angle=0,dir=null)=>{
   if(pool.count>=pool.instanceMatrix.count)return
   dummy.position.copy(p)
   if(dir)dummy.quaternion.setFromUnitVectors(UP,dir.normalize());else dummy.rotation.set(0,angle,0)
   dummy.scale.set(x,y,z);dummy.updateMatrix()
   pool.setMatrixAt(pool.count++,dummy.matrix)
 }
 function step(dt,q,a){
   for(let o of pools)o.count=0
   const {air,water,onSea,speed,roll,time}=q,wave=sat(speed/26)
   const swim=water>.61&&onSea&&q.height<.114
   const sn=Math.sin(a.yaw),cs=Math.cos(a.yaw)
   if(!onSea&&air<.4&&q.height<.21){
     for(let i of [-1,1]){
       vec.set(a.x+sn*i*.972,a.y+.005,a.z+cs*i*.972)
       if(water<.15)add(hard,vec,.171,.004,.259,a.yaw)
       add(softOcclusion,vec,.316+.212*water,.003,.52,a.yaw)
     }
     vec.set(a.x,a.y+.003,a.z)
     add(softOcclusion,vec,.59+.53*water,.003,1.994,a.yaw)
   }
   for(let h of hist)h.age+=dt
   stamp+=dt
   if(swim&&speed>1.22&&stamp>=.015){
     hist.unshift({x:a.x,y:a.y,z:a.z,yaw:a.yaw,sn,cs,speed,roll,age:0,swim,wave,t:time,power:q.power,pitch:q.pitch})
     stamp=0
   }
   if(hist.length>64)hist.length=64
   while(hist.length&&hist.at(-1).age>1.17)hist.pop()
   for(let i=0;i<hist.length;i++){
     let h=hist[i],r=h.age
     const f=soft(1.137,.235,r)
     if(h.swim){
       for(let s of [-1,1]){
         let x=h.x,z=h.z,scale=sat(h.speed/14)*f
         const place=(side,aft,y)=>vec.set(x+s*side*h.cs-aft*h.sn,wetLevel+y,z-s*side*h.sn-aft*h.cs)
         for(let j=0;j<6;j++){
           const seed=h.t+31*s+j*198
           let dx=.714+.42*sample(seed)+r*(1.5+sample(seed+.16)*1.72)
           const l=sample(seed+.4),dy=sample(seed+12)
           place(dx,-.25+l*1.72,Math.sin(r*5.11+dy)*.036)
           let size=(.129+.186*dy)*scale
           add(mist,vec,size,.026+.047*dy,size*2.51,h.yaw-s*(.19+.127*l))
           if(r<.48){
             const height=(4.61*dy+.54)*r-8.32*r*r
             const sx=(.0024+.0118*l)*h.wave
             if(height>0){place(dx+.17*dy,.24+l*.84+r*2.04,height);add(flecks,vec,sx,.0033+sx,sx*2.29,h.yaw)}
           }
         }
         place(.95+2.64*r,1.06+.76*r,.029)
         add(plow,vec,.56*scale,.039,.455+.59*scale,h.yaw-s*.197)
         if(r<.403){
           place(.96+3.22*r,.401+r,.092+.19*h.wave*r)
           add(veil,vec,.241*scale,.346*scale,.413*scale,h.yaw+s*1.214)
         }
         if(i<34){
            const a=.36*sample(h.t+s)-.13
            place(.141+.72*r+a,1.47+2.8*r,Math.max(.02,1.31*r-3.14*r*r))
            add(mist,vec,.29*scale,.092*scale,.82*scale,h.yaw)
         }
       }
     }
   }
   for(let o of pools){
     o.visible=!!o.count
     if(o.count){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere()}
   }
   g.visible=true
 }
 function clear(){g.visible=false;hist.length=0;stamp=0}
 clear()
 return {step,clear,g}
}
