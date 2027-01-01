import * as T from 'three'
import {makeHostiles} from '../../game/raid/hostile/index.js'
import {createCharacterPass} from '../../game/actors/research/index.js'
import {setup} from './setup.js'
import {steel} from './steel.js'
import {actor,route} from './journey.js'

const names={rest:'警戒',run:'前向小跑',cut:'斜切',brake:'急停',ads:'站定瞄准',strafe:'短距横移',
 crouch:'降身入掩',peek:'侧探射击',retreat:'短步后撤',turn:'转身换脚',injury:'伤腿卸力',stop:'收步',pivot:'原地掉头'}
const stages=[[0,'警戒'],[.47,'起跑'],[1.947,'斜切'],[2.81,'急停'],[3.31,'瞄准'],[4.151,'横移'],[5.194,'蹲伏'],[6.125,'侧探'],[7.065,'后撤'],[7.78,'转身'],[8.869,'伤腿'],[10.498,'收步'],[10.947,'掉头']]
const colors=['#1c2f49','#d64941','#2d5778'],captions=['突击手  /  08','破阵卫士  /  09','锚王  /  电磁转炮']
const V=(...q)=>new T.Vector3(...q)
const W=1536,H=864,w=W/3,top=73,bottom=68,h=H-top-bottom
const yaw=[1.098,-.068,-.562],pitch=.144,span=2.83,P=h/span

async function init(){
 const adapter=await navigator.gpu.requestAdapter({powerPreference:'low-power'})
 if(!adapter)throw Error('No WebGPU')
 const dev=await adapter.requestDevice(),src=document.createElement('canvas')
 src.width=W;src.height=h
 const canvas=document.querySelector('canvas')
 canvas.width=W;canvas.height=H
 const g=canvas.getContext('2d',{alpha:false})
 let error=null
 dev.onuncapturederror=e=>{error=e.error.message}
 const format=navigator.gpu.getPreferredCanvasFormat()
 const ctx=src.getContext('webgpu'),target=format+'-srgb'
 ctx.configure({device:dev,format,viewFormats:[target],alphaMode:'premultiplied'})
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.08,40)
 const host=makeHostiles({scene,ground:0})
 const rt=createCharacterPass(dev,{colorFormat:target,shadows:false,outlineScale:1.13,gain:.828})
 await setup()
 const people=[0,2,4].map(actor)
 await host.prime(people)
 for(const a of people)host.spawn(a)
 const render=steel(dev,target)
 const center=V(0,1.038,0)
 cam.position.set(0,5*Math.sin(pitch),5*Math.cos(pitch)).add(center)
 cam.lookAt(center);cam.updateMatrixWorld(true)
 const proj=new T.Matrix4().makeOrthographic(-span*W/h*.5,span*W/h*.5,span*.5,-span*.5,.08,40,T.WebGPUCoordinateSystem,true)
 const vp=new T.Matrix4().multiplyMatrices(proj,cam.matrixWorldInverse)
 const depth=dev.createTexture({size:[W,h],format:'depth32float',usage:GPUTextureUsage.RENDER_ATTACHMENT})
 const color=g.createLinearGradient(0,top,0,H-bottom)
 color.addColorStop(0,'#d6e0ef');color.addColorStop(.66,'#ebf0f4');color.addColorStop(1,'#c2d3e1')
 const foot=V()
 const project=v=>[W*.5+(v.x*P),top+h*.5+P*((1.038-v.y)*Math.cos(pitch)+v.z*Math.sin(pitch))]
 function line([x,y],[X,Y],col,size=.81){
   g.strokeStyle=col;g.lineWidth=size
   g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
 }
 function text(str,x,y,size,col,weight=500,align='left'){
   g.fillStyle=col;g.font=weight+' '+size+'px "Segoe UI","Microsoft YaHei",sans-serif'
   g.textAlign=align;g.fillText(str,x,y)
 }
 const gap=w/P
 const centerX=(a,i)=>{
   const side=(a.muzzle.x-a.x)*Math.cos(yaw[i])-(a.muzzle.z-a.z)*Math.sin(yaw[i])
   return (i-1)*gap-side*(i===2?.405:.19)
 }
 function grid(a,k){
   g.save();g.beginPath();g.rect(w*k,top,w,h);g.clip()
   const x0=centerX(a,k)
   const direction=-yaw[k]
   const c=Math.cos(direction),s=Math.sin(direction)
   const world=(x,z)=>project({x:x0+c*(x-a.x)+s*(z-a.z),y:0,z:c*(z-a.z)-s*(x-a.x)})
   for(let i=-16;i<=16;i++){
     const col=Math.abs(i)%2?'#7a96af3b':'#7a96af59'
     line(world(i*.5,a.z-9),world(i*.5,a.z+9),col)
     const z=Math.floor(a.z)+i*.5
     line(world(a.x-8,z),world(a.x+8,z),col)
   }
   const r=host.inspect(a).rig
   for(const side of [-1,1]){
      const node=r.body.map['foot'+side].b
      const pt=foot.set(0,-.071,.041).applyMatrix4(node.matrixWorld)
      const [x,y]=project(pt),dark=.113*Math.exp(-Math.max(.0,pt.y)*4.2)
      for(let j=0;j<4;j++){
        g.fillStyle='rgba(35,50,75,'+(dark*(1-j*.16))+')'
        g.beginPath();g.ellipse(x,y+2,24+j*9,4+j*2.6,0,0,Math.PI*2);g.fill()
      }
   }
   g.restore()
 }
 function caption(state,t){
   g.fillStyle='#13263c';g.fillRect(0,0,W,top)
   g.fillStyle='#f45b54';g.fillRect(0,0,8,top)
   text('白汐市',31,47,25,'#ffffff',700)
   text('断潮战斗动作',152,46,22,'#a1c8da',600)
   text(names[state],W*.5,48,29,'#ffffff',700,'center')
   text(t.toFixed(2).padStart(5,'0')+'  /  12.00 s',W-29,46,22,'#a6d0dd',500,'right')
   for(let k=0;k<3;k++){
     if(k)line([k*w,top],[k*w,H-bottom],'#9fb3cc9c',1)
     text(captions[k],k*w+21,top+31,18,colors[k],650)
     text(people[k].speed.toFixed(1)+' m/s',(k+1)*w-18,top+30,15,'#526b83',500,'right')
   }
   g.fillStyle='#152b43';g.fillRect(0,H-bottom,W,bottom)
   g.fillStyle='#263f55';g.fillRect(0,H-bottom,W,4)
   g.fillStyle='#ff6757';g.fillRect(0,H-bottom,W*t/12,4)
   for(const [i,[at,word]] of stages.entries()){
     const x=16+(i+.5)*(W-32)/stages.length
     const current=t>=at&&(i===stages.length-1||t<stages[i+1][0])
     if(current){g.fillStyle='#bd4e3e';g.fillRect(x-35,H-47,70,36)}
     text(word,x,H-22,18,current?'#fff':'#b2ccdc',current?650:400,'center')
   }
 }
 let prior=0,phase='rest',rendered=0
 window.capture=(frame,quality=.9)=>{
   const t=frame/30
   while(prior<=frame*2){
      for(const a of people)phase=route(a,prior/60,1/60)
      host.tick(1/60,people,prior/60)
      for(const a of people)if(a.firing)host.bang(a)
      prior++
   }
   const world=[]
   for(const [k,a] of people.entries()){
      const {rig,h}=host.inspect(a),o=rig.group
      world.push([o,o.position.clone(),o.quaternion.clone()])
      o.position.set(centerX(a,k),0,0)
      o.rotation.set(0,h.travel.root-yaw[k],0)
   }
   scene.updateMatrixWorld(true)
   const list=[]
   scene.traverseVisible(o=>{if(o.isSkinnedMesh)list.push(o)})
   rt.prepare(list,{vp,proj,eye:cam.position,time:t,width:W,height:h,settings:{shadows:false},sun:[-.48,.86,.92]})
   const command=dev.createCommandEncoder()
   const pass=command.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView({format:target}),clearValue:[0,0,0,0],loadOp:'clear',storeOp:'store'}],depthStencilAttachment:{view:depth.createView(),depthLoadOp:'clear',depthClearValue:0,depthStoreOp:'store'}})
   rt.draw(pass);render(pass,scene,vp,cam.position);pass.end()
   dev.queue.submit([command.finish()])
   g.fillStyle=color;g.fillRect(0,top,W,h)
   for(const [i,a] of people.entries())grid(a,i)
   g.drawImage(src,0,top)
   caption(phase,t)
   for(const [o,p,q] of world){o.position.copy(p);o.quaternion.copy(q)}
   rendered++
   if(error)throw Error(error)
   return canvas.toDataURL('image/jpeg',quality).split(',')[1]
 }
 window.finish=async()=>{await dev.queue.onSubmittedWorkDone();const data={rendered,err:error,stats:rt.stats()};host.dispose();depth.destroy();rt.dispose();dev.destroy();return data}
 window.loaded=true
}
init().catch(e=>window.failed=String(e.stack||e))
