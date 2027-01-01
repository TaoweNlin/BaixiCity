import * as T from 'three'
import {TAU,U,lerp,mix,V,group,module,joint,bilateral,piece,ball,link,pin,ring,tube,hex,bolt,outline,sheet,grid,shell,pod,lathe,band,soft,rail,quad} from './forge.js'
const axis=[1,0,0]
function engine(h,m){
 const base=joint(h,'喷管 · 矢量座',890,208,36),g=base.slot
 const dial=joint(g,'涡轮 · 延伸',971,206,36),d=dial.slot
 const c=[956,206,36]
 const turn=(material,data)=>lathe(d,material,c,data,44,axis)
 const piston=joint(g,'喷管支撑',897,206,36)
 link(piston.slot,m.bore,[738,246,16],[897,206,36],19.5,27.2)
 link(piston.slot,m.anod,[803,234,29],[865,217,36],27,32)
 link(piston.slot,m.mach,[822,229,30],[835,225,32],27.68,29.36)
 link(g,m.seal,[856,210,36],[958,206,36],27.8,31.3,32)
 for(let j=0;j<5;j++){
   link(g,j%2?m.bore:m.anod,[894+j*12,206,36],[903+j*12,206,36],30.6,30.9,36)
 }
 for(let j of [-1,1])link(g,m.alu,[925,206+j*19,57],[975,206+j*19,57],3.7)
 turn(m.bore,[[-88,0],[-86,26],[-24,27],[-18,32],[3,32],[24,30],[27,27],[28,22],[8,18],[4,0]])
 turn(m.mach,[[-19,31.9],[-16,32.5],[-12,32.5],[-11,31.9]])
 turn(m.alu,[[-9,32],[-8,32.5],[2,32.7],[3,32]])
 turn(m.mach,[[4,31.9],[5,32.4],[11,31.86],[11.4,31.4]])
 turn(m.alu,[[13,31.17],[14,31.6],[21,30.9],[22,30]])
 turn(m.anod,[[24,29.96],[26,28.9],[29,26.8],[29,23.6],[27,22.8],[20,21.3],[11,20.1],[5,18.9]])
 ring(d,m.edge,[984.8,206,36],25.7,.74,44,axis)
 ring(d,m.ocean,[981,206,36],22.3,1.04,44,axis)
 ring(d,m.laser,[967,206,36],19.53,1.45,44,axis)
 for(let j=0;j<14;j++){
   const a=j*TAU/14
   const ep=(x,r,t)=>[956+x,206+r*Math.cos(t),36+r*Math.sin(t)]
   quad(d,m.anod,ep(11,6,a-.14),ep(12,19,a+.25),ep(16,20,a+.43),ep(17,6,a+.08))
   if(j%2===0)tube(d,m.seal,[ep(-18,32.6,a),ep(1,32.56,a),ep(20,30.92,a)],.58,4,4)
 }
 link(d,m.seal,[960,206,36],[976,206,36],8,5.8)
 link(d,m.cyan,[976,206,36],[978,206,36],4.3,3)
 tube(d,m.ocean,[[917,206,63],[933,206,69],[948,206,69]],2.06)
 const flame=joint(d,'尾焰',974,206,36)
 // Selectively luminous concentric exhaust with feathered tips.
 const vapour=new T.MeshStandardMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.57,vertexColors:true,emissive:0x076781,emissiveIntensity:.64,blending:T.AdditiveBlending})
 vapour.name='ZX · 尾流';vapour.userData.zx='vapour'
 const halo=new T.Color(0x07a9e7),inner=new T.Color(0x55faff)
 for(let j of [0,1,2]){
   const l=j===2?101:j===1?76:54,r=j===0?9:j===1?13:18
   grid(flame.slot,vapour,14,18,(u,v)=>{
      let a=v*TAU,d=r*((1-u)**.847)*(.96+.095*Math.sin(u*10+j))
      return [979+l*u,206+Math.cos(a)*d,36+Math.sin(a)*d]
   },false,(u,v)=>inner.clone().lerp(halo,u).multiplyScalar((1-u)**1.74*2.1))
 }
 link(flame.slot,m.cyan,[976,206,36],[1004,206,36],13,.01,20)
 link(flame.slot,m.line,[979,206,36],[997,206,36],10,.01,20)
 return {piston:piston.pivot,base:base.pivot,ext:dial.pivot,flame:flame.pivot}
}
export function exhaust(g,m){
 const mount=module(g,'双联尾喷')
 pod(mount,m.ink,[[816,204,254,24],[866,180,246,58],[917,167,228,68],[948,170,201,67],[972,171,186,46],[987,174,179,12]],4,18,.57)
 bilateral(mount,'尾框',h=>{
    shell(h,m.milk,[
      [[890,167,60],[924,158,54],[963,158,53],[988,166,47]],
      [[893,180,79],[936,174,75],[965,185,70],[987,199,61]]
    ],true,4,5)
    tube(h,m.ink,[[900,177,75],[947,176,73],[968,187,71],[983,204,62]],3.56)
 })
 return bilateral(mount,'推进器',h=>engine(h,m))
}
export function fireJets(jets,{air,water,power,time}){
  let run=air+water
  for(let jet of jets){
    jet.piston.scale.x=.165+.835*run
    jet.base.rotation.z=-.145*air-.079*water
    jet.base.position.set((890+91*air+130*water)*U,(-208-20*air-32*water)*U,(36+16*water+36*air)*U)
    jet.ext.position.x=(991+39*run)*U
    jet.ext.scale.set(1+.46*run,1+.53*run,1+.53*run)
    jet.flame.visible=air>.12
    jet.flame.scale.x=.01+air*(.391+power*.797+.091*Math.sin(time*39))
  }
}

