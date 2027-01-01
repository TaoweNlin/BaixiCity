// The wake is stored in the water, not attached to the transom. At each
// frame we re-express past emitters in the current yaw frame. This keeps
// the native ocean shader's local flow continuous on the two long reaches.
import {BufferGeometry,Float32BufferAttribute,DynamicDrawUsage,Mesh,InstancedMesh,
  Group,DoubleSide,Matrix4,Vector3,Quaternion,Sphere} from 'three'
import {NativeSurface} from '../../library/native-surface.js'
import {PI,mix} from './skin.js'

const sides=[-1,1],sat=v=>Math.max(0,Math.min(1,v))
const maximum=4.614,life=5.834,segments=58,capacity=172
function meshData(positions,uv,modes,indices){
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(positions,3))
 g.setAttribute('uv',new Float32BufferAttribute(uv,2))
 g.setAttribute('finish',new Float32BufferAttribute(modes,2))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}
function surface(name,uniforms){
 return new NativeSurface({name,uniforms,transparent:true,depthWrite:false,side:DoubleSide})
}
function prepareMesh(mesh,name,order){
 mesh.name=name;mesh.userData.gi=false;mesh.renderOrder=order
 mesh.castShadow=mesh.receiveShadow=false
 return mesh
}

function ribbons(history){
 const p=[],uv=[],mode=[],ix=[],tracks=[]
 function add(type,side,base){
    const start=p.length/3
    tracks.push({type,side,start})
    for(let j=0;j<=segments;j++){
       const f=j/segments
       for(const hand of [-1,1]){
          p.push(hand,.078,-j*.43)
          uv.push(hand,base+(1-base)*f)
          mode.push(type===4?0:type,side)
       }
       if(!j)continue
       const c=start+2*j
       ix.push(c-2,c-1,c,c-1,c+1,c)
    }
 }
 for(const s of sides){
    add(0,s,.018) // main breaking crest
    add(1,s,.045) // receding shoulder
    add(2,s,.083) // twin jet wash
    add(4,s,.078) // white centre of each jet
 }
 add(3,0,.017)
 const geo=meshData(p,uv,mode,ix)
 const a=geo.getAttribute('position')
 a.setUsage(DynamicDrawUsage)
 geo.boundingSphere=new Sphere(new Vector3(0,0,-8),34)
 geo.name='白汐 072 · 弯道航迹'
 const u={motion:{value:0},flow:{value:0},drift:{value:0},river:{value:0}}
 const mat=surface('Coastal / prop wash',u)
 const mesh=prepareMesh(new Mesh(geo,mat),'内湾 · 双尾流',2)
 // One history serves all seven strips. No stream or geometry allocation
 // in the animation loop. A stopped vessel ceases to write new foam.
 const ring=Array.from({length:capacity},()=>({}))
 let index=0,count=0,time=0,previous=0,reset=-1,force=0,phase=0
 const back=steps=>ring[(index-steps+capacity)%capacity]
 function write(o){
    index=(index+1)%capacity
    const k=ring[index]
    k.x=o.x;k.z=o.z;k.c=o.c;k.s=o.s;k.speed=o.speed;k.time=time
    count=Math.min(capacity,count+1)
 }
 // Differentiate a sleeping cell from a displaced boat. A normal arrival
 // gets the true prior course, while an overlap correction gets no tail.
 const seed={}
 function recover(){
    for(let j=110;j>=0;j--){
       const age=life*j/110
       if(!history(seed,age))return
       time=life+.237-age
       write(seed)
    }
 }
 function update(dt,o,distance){
    const speed=sat(o.speed/maximum)
    if(reset!==o.reset){time=0;index=0;count=0;reset=o.reset;force=speed;recover()}
    time+=dt
    if(!count||time-ring[index].time>.041)write(o)
    force=Math.max(speed,force*Math.exp(-dt/1.142))
    mesh.visible=force>.014&&distance<392
    phase+=dt*(.614+speed*.248)
    u.motion.value=sat(1.078*force**.627)
    u.flow.value+=dt*(.621+o.speed*.918)
    u.drift.value+=dt*(1.267+speed*.715)
    if(!mesh.visible)return
    if(distance>166&&time-previous<.052&&time>=previous)return
    previous=time
    let k=0
    for(let j=0;j<=segments;j++){
       const f=j/segments,age=f*life,stamp=time-age
       while(k+1<count&&back(k).time>stamp)k++
       const A=back(k),B=k?back(k-1):o
       const t1=k?B.time:time
       const v=sat((stamp-A.time)/Math.max(1e-7,t1-A.time))
       const S=mix(A.s,B.s,v),C=mix(A.c,B.c,v)
       const dir=1/Math.max(1e-6,Math.hypot(S,C)),sn=S*dir,cs=C*dir
       const dx=mix(A.x,B.x,v)-o.x,dz=mix(A.z,B.z,v)-o.z
       const x0=dx*o.c-dz*o.s,z0=dx*o.s+dz*o.c
       const sideCos=cs*o.c+sn*o.s,sideSin=sn*o.c-cs*o.s
       const strength=sat((mix(A.speed,B.speed,v)-.14)/4.474)*sat((stamp+.16)/.183)
       const energy=strength**.394
       const swell=.041*Math.sin(age*7.43-phase*1.731)+.032*Math.sin(age*11.132+phase)
       for(const strip of tracks){
          const {type,side,start}=strip
          let dx,dz,width
          if(type===0){
             dx=side*(1.45+Math.min(.54,age*.872)+age*(.586+.726*strength)+swell)
             dz=4.627-age*.153
             width=.155+.716*f+.197*Math.sin(f*PI)+.41*swell
          }else if(type===1){
             dx=side*(1.832+age*(.441+.622*strength)+swell*1.538)
             dz=1.44-age*.184
             width=.092+.363*f+.076*Math.sin(f*PI)
          }else if(type===2||type===4){
             dx=side*(1.24+.96*f+swell)
             dz=-4.884-age*(.464+.262*strength)
             width=.407+1.165*f+.521*Math.sin(f*PI)+swell
             if(type===4){
                dx+=side*(.062+.144*Math.sin(age*4.176+phase)+.167*swell)
                width=.125+.162*f+.083*Math.sin(f*PI)
             }
          }else{
             dx=0;dz=-4.834-age*.573
             width=.722+2.294*f
          }
          const x=x0+dx*sideCos+dz*sideSin,z=z0+dz*sideCos-dx*sideSin
          const span=energy*width,y=.083+(type===0||type===4?.036:.012)*(1-f)*strength
          const i=start+2*j
          a.setXYZ(i,x-span*sideCos,y,z+span*sideSin)
          a.setXYZ(i+1,x+span*sideCos,y,z-span*sideSin)
       }
    }
    a.needsUpdate=true
 }
 return {mesh,update,dispose(){geo.dispose();mat.dispose()}}
}

function bowFilm(breadth){
 const p=[],uv=[],mode=[],ix=[]
 function sheet(id,s,n,m,sample){
    const start=p.length/3
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
       const u=i/n,v=j/m
       p.push(...sample(u,v));uv.push(u,v);mode.push(id,s)
       if(i&&j){
          const k=start+i*(m+1)+j
          ix.push(k-m-2,k-1,k,k-m-2,k,k-m-1)
       }
    }
 }
 for(const s of sides){
    // Thin water sheet climbing the shoulder of the actual demihull.
    sheet(0,s,30,6,(u,v)=>{
       const z=mix(5.246,.844,u)-.204*v
       const rise=Math.exp(-(((u-.233)/.242)**2))
       const b=(.273+.521*u+.796*rise)*v
       return [s*(breadth(z)-.073+b),.087+.291*rise*Math.sin(PI*v)*(.927+.129*Math.sin(8.813*z+s)),z]
    })
    sheet(4,s,32,4,(u,v)=>{
       const z=mix(5.117,2.457,u)-.171*v
       const q=Math.exp(-(((u-.278)/.355)**2))
       const h=.116+(.122+.327*v)*q*(.917+.248*Math.sin(12.138*z+s))
       return [s*(breadth(z)+.098+(.338+.275*Math.sin(u*PI))*v),h,z]
    })
    sheet(1,s,24,3,(u,v)=>{
       const z=mix(3.441,-5.238,u)
       return [s*(1.619+.541*u+v*(.528+u*.634)),.081+.034*Math.sin(PI*u)*Math.sin(PI*v),z]
    })
    sheet(2,s,13,4,(u,v)=>[s*(1.237+.103*u+(v-.5)*(.858+1.23*u)),.078+.113*Math.sin(v*PI)*Math.exp(-u*5.438),-4.848-3.318*u])
 }
 return meshData(p,uv,mode,ix)
}
function mist(breadth){
 const u={motion:{value:0},phase:{value:0}}
 const mat=surface('Coastal / aerated bow spray',u)
 const film=prepareMesh(new Mesh(bowFilm(breadth),mat),'内湾 · 破浪',3)
 const bead=meshData([0,1,0,0,-1,0,1,0,0,0,0,1,-1,0,0,0,0,-1],
     [.5,1,.5,0,1,.5,.45,.5,0,.5,.53,.5],[3,1,3,1,3,1,3,1,3,1,3,1],
     [0,3,2,0,4,3,0,5,4,0,2,5,1,2,3,1,3,4,1,4,5,1,5,2])
 const n=72,beads=prepareMesh(new InstancedMesh(bead,mat,n),'内湾 · 飞沫',4)
 beads.instanceMatrix.setUsage(DynamicDrawUsage)
 beads.boundingSphere=new Sphere(new Vector3(0,.293,4.232),4.016)
 const pos=new Vector3(),scale=new Vector3(),dir=new Vector3(),up=new Vector3(0,1,0),q=new Quaternion(),m=new Matrix4()
 const rand=k=>{const n=Math.sin(k*342.914+4.137)*3769.268;return n-Math.floor(n)}
 const seeds=Array.from({length:n},(_,i)=>{
    const z=3.761+1.245*rand(6*i)
    return {z,x:breadth(z)+.138,s:i%2?1:-1,h:1.362+rand(6*i+1)*1.516,
       t:rand(6*i+2),l:.611+rand(6*i+3),r:.0096+.0171*rand(6*i+4),f:.749+rand(6*i+5)*.817}
 })
 function update(dt,o,distance){
    const v=sat(o.speed/maximum)
    u.phase.value+=dt*(.262+.843*v);u.motion.value=sat(1.138*v**.721)
    film.visible=v>.057&&distance<156
    beads.visible=distance<49&&v>.289
    if(!beads.visible)return
    for(let i=0;i<n;i++){
       const a=seeds[i],h=a.h*(.33+.67*v),vx=a.s*a.l*(.87+.593*v),vz=-a.f*(1.057+1.772*v)
       const phase=(a.t+u.phase.value*(1.238+a.f*.827))%1
       const t=phase*2*h/9.81,r=Math.max(.001,a.r*Math.sin(phase*PI)*v)
       pos.set(a.s*a.x+vx*t,.13+h*t-4.905*t*t,a.z+vz*t)
       scale.set(r,r*(1.69+.659*v),r)
       q.setFromUnitVectors(up,dir.set(vx,h-9.81*t,vz).normalize())
       beads.setMatrixAt(i,m.compose(pos,q,scale))
    }
    beads.instanceMatrix.needsUpdate=true
 }
 return {film,beads,update,dispose(){film.geometry.dispose();bead.dispose();beads.dispose();mat.dispose()}}
}

export function lagoonWash(breadth,history){
 const root=new Group(),wake=ribbons(history),splash=mist(breadth)
 root.name='白汐 072 · 航迹'
 root.add(wake.mesh,splash.film,splash.beads)
 return {root,
    update(dt,o,distance){wake.update(dt,o,distance);splash.update(dt,o,distance)},
    dispose(){wake.dispose();splash.dispose();root.clear()}}
}
