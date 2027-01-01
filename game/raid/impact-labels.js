import {Vector3} from 'three'
import {clamp} from '@arcforge2/core'

const eventTitles={armor:'护甲',break:'破甲',kill:'击倒',crit:'暴击',interrupt:'打断'}
const locationTitles={leg:'减速',arm:'失准',core:'转炮'}
import {writeText as put} from '../client/locale/index.js'

// Score candidate slots against the projected reticle, the player's
// silhouette, enemy tags and more recent results. No DOM measurement is
// required in the render loop, including when several barrels detonate.
export function damageLabels(nodes,cam){
 const tmp=new Vector3()
 const boxes=nodes.map(()=>({x:0,y:0,half:0}))
 const slots=nodes.map(node=>({node,label:node.children[0],value:node.children[1],count:node.children[2]}))
 const lifts=[0,-1,1,-2,2]
 return function draw(marks,clock,s,tags,mask){
   const w=innerWidth,h=innerHeight,unit=clamp(Math.min(h/810,w/1440),.73,1.47)
   const focus=h*.5/Math.tan(cam.fov*Math.PI/360)
   const rail=32*unit
   let used=0
   for(let i=marks.length-1;i>=0&&used<slots.length;i--){
     const mark=marks[i]
     tmp.copy(mark.point).project(cam)
     if(Math.abs(tmp.x)>.98||Math.abs(tmp.y)>.96||Math.abs(tmp.z)>1)continue
     if(s.scope&&Math.hypot(tmp.x*cam.aspect,tmp.y)>.79)continue
     const age=clamp((clock-mark.at)/.72,0,1)
     const lift=clamp((clock-(mark.start??mark.at))/.59,0,1)
     const kind=mark.kind||'hit'
     const component=mark.moduleName&&(mark.moduleBroken||mark.equipment)
     const label=kind==='kill'?'击倒':component?mark.moduleName+(mark.moduleBroken?'击碎':''):eventTitles[kind]||locationTitles[mark.part]||''
     const value=String(mark.damage),count=mark.hits>1?'×'+mark.hits:''
     const {node,label:title,value:number,count:multiple}=slots[used]
     const box=boxes[used]
     const half=unit*(7+value.length*6.5+(label?4+7*label.length:0)+count.length*4.4)
     const x=tmp.x*w*.5,y=-tmp.y*h*.5
     const safe=Math.max(46*unit,Math.min(w*.18,focus*.225/Math.max(.5,cam.position.distanceTo(mark.point))))
     const side=Math.abs(tmp.x)<.24?s.shoulder||1:Math.sign(tmp.x)
     let best=Infinity
     for(const dy of lifts){
       for(const dir of [side,-side]){
         const ox=x+dir*(safe+half),oy=y+dy*rail-(12+29*lift)*unit
         const X=clamp(ox,-w*.48+half,w*.48-half),Y=clamp(oy,-h*.44,h*.37)
         let score=Math.abs(X-ox)+Math.abs(Y-oy)+Math.abs(dy)*6+(dir===side?0:9)
         if(Math.abs(X)<half+47*unit&&Math.abs(Y)<44*unit)score+=480
         if(Math.abs(X-x)<half+safe*.84)score+=160
         if(s.scope&&Math.hypot(Math.abs(X)+half,Y)>h*.41)score+=120
         for(let j=0;j<used;j++){
           const prior=boxes[j]
           if(Math.abs(prior.x-X)<half+prior.half&&Math.abs(prior.y-Y)<rail*.89)score+=280
         }
         if(mask)for(const m of mask){
           if(Math.abs(m.x*w*.5-X)<half+m.z&&Math.abs(m.y*h*.5+Y)<m.z+10)score+=82
         }
         for(const tag of tags){
           if(Math.abs(tag.x*w*.5-X)<half+48*unit&&Math.abs(tag.y*h*.5+Y)<26*unit)score+=60
         }
         if(score<best){best=score;box.x=X;box.y=Y;box.half=half}
       }
       if(best===0)break
     }
     used++
     node.hidden=false
     if(node.dataset.kind!==kind)node.dataset.kind=kind
     if(node.dataset.part!==mark.part)node.dataset.part=mark.part
     put(title,label);put(number,value);put(multiple,count)
     const kick=(mark.hits>1?.067:.18)*Math.max(0,1-age*6)
     node.style.opacity=clamp((1-age)*3.6,0,1)
     node.style.transform='translate('+Math.round(box.x)+'px,'+Math.round(box.y)+'px) translate(-50%,-50%) scale('+(1+kick)+')'
   }
   for(;used<slots.length;used++)slots[used].node.hidden=true
 }
}
