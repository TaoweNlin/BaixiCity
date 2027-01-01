// Compatible rig audit. The release gate needs only this source tree.
// Optionally pass the directory for an earlier snapshot to compare motion
// outside cover. Static tests use the shader's true shape-before-skin order.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as current from '../output/wallmotion/harness.mjs'
import {base} from '../output/wallmotion/mesh.mjs'
const report={support:[],shapes:[],travel:[],checks:0}
const dir=process.argv[2],ref=dir?await import(pathToFileURL(resolve(dir,'output/wallmotion/harness.mjs')).href):null
const {hero,V,step}=current
const sk=hero.rig.skeleton
const meshes=h=>{
 const m=[]
 h.hero.root.traverseVisible(g=>{if(g.name==='relay.Q07.paint')m.push(g)})
 return m
}
await current.equip('02')
if(ref)await ref.equip('02')
const list=meshes(current),old=ref?meshes(ref):[]
const check=(test,label)=>{report.checks++;assert.ok(test,label)}
const palette=sk.bones.length
check(palette===sk.boneInverses.length&&sk.boneMatrices.length===palette*16&&palette<256,'joint palette')
let fitted=0,count=0,maxWeight=0,used=new Set()
for(const m of list){
 const a=m.geometry.attributes,w=a.skinWeight,j=a.skinIndex
 check(w.itemSize===4&&j.itemSize===4,'four packed slots')
 for(let i=0;i<w.count;i++){
   let sum=0
   for(let k=0;k<4;k++){
      const bone=j.getComponent(i,k),value=w.getComponent(i,k)
      if(!value)continue
      if(value<0||bone>=palette)throw Error('invalid weight '+[i,bone,value])
      used.add(sk.bones[bone].name)
      if(/Deltoid|HipFold|Lumbar|Thoracic/.test(sk.bones[bone].name))fitted++
      sum+=value
   }
   maxWeight=Math.max(maxWeight,Math.abs(sum-1));count++
 }
}
const helpers=[...used].filter(n=>/Deltoid|HipFold|Lumbar|Thoracic/.test(n))
Object.assign(report,{palette,helpers,fitted,count,maxWeight})
check(fitted>0&&helpers.length===18&&maxWeight<.00001,JSON.stringify({helpers,maxWeight}))
const max=Math.max,diff=(a,b)=>a.distanceTo(b)*1000
const fmt=n=>Math.round(n*1000)/1000
for(const [phase,change,n] of [
 ['idle',{},36],['walk',{speed:1.43,forward:1.43,sprint:0},27],
 ['run',{speed:4.4,forward:4.4},39],['aim',{speed:0,forward:0,aim:1},36],
 ['sprint',{aim:0,sprint:1,speed:6.36,forward:6.36},37],
 ['stop',{sprint:0,speed:0,forward:0},67]]){
 const p=current.step({cover:null,...change},n)
 check(!p.coverFit,'inactive fit '+phase)
 if(!ref)continue
 const prior=ref.step({cover:null,...change},n)
 sk.update();ref.hero.rig.skeleton.update()
 const areas={cloth:0,knee:0},a=V(),b=V()
 let largest=0
 for(const name of ['chest','head','waist','base'])largest=max(largest,diff(p[name],prior[name]))
 for(let j=0;j<list.length;j++){
   const m=list[j],r=old[j]
   check(r.geometry.attributes.position.count===m.geometry.attributes.position.count,'topology count '+phase)
   const part=j?'knee':'cloth'
   for(let i=0;i<m.geometry.attributes.position.count;i+=3){
     m.getVertexPosition(i,a);r.getVertexPosition(i,b)
     areas[part]=max(areas[part],diff(a,b))
   }
 }
 const row={phase,chain:fmt(largest),cloth:fmt(areas.cloth),knee:fmt(areas.knee)}
 report.travel.push(row)
 console.log('outside',row)
 check(largest<.001&&areas.cloth<.02,'inactive drift '+JSON.stringify(row))
}
function shinCurve(m,leg,frame){
 const a=m.geometry.attributes.position,t=frame.clone().invert(),v=V()
 let spike=0,limit=0,gap=Infinity,ground=2,mark,minTurn=Infinity,maxTurn=-Infinity
 const rows=[]
 for(let j=0;j<a.count;j+=40){
   const y=a.getY(j)
   if(y<.195||y>.66)continue
   const curve=[]
   for(let n=0;n<40;n++){
     m.getVertexPosition(j+n,v)
     if(y>.425&&y<.65)ground=Math.min(ground,v.y)
     curve.push(v.clone().sub(leg.knee).applyQuaternion(t))
   }
   rows.push([y,curve])
 }
 for(let i=1;i<rows.length-1;i++){
   const [y,r]=rows[i],[y0,l]=rows[i-1],[y1,h]=rows[i+1]
   // A side profile alone does not reveal the squared-off inner edge
   // visible when sighting along the shin. Project each signed turn onto
   // the plane of its own anatomical ring, through both moving diameters.
   if(y>=.355&&y<=.639){
     const u=V(),v=V(),cross=V()
     const axis=V().crossVectors(u.subVectors(r[10],r[30]),v.subVectors(r[20],r[0])).normalize()
     for(let n=0;n<40;n++){
       u.subVectors(r[n],r[(n+39)%40])
       v.subVectors(r[(n+1)%40],r[n])
       const deg=Math.atan2(cross.crossVectors(u,v).dot(axis),u.dot(v))*180/Math.PI
       minTurn=Math.min(minTurn,deg)
       maxTurn=Math.max(maxTurn,deg)
     }
   }
   if(y<.265||y>.378)continue
   for(let n=0;n<40;n++){
     const mid=v.copy(l[n]).lerp(h[n],(y-y0)/(y1-y0))
     spike=max(spike,diff(mid,r[n]))
     const depth= Math.abs(r[n].z-l[n].z)*1000
     if(depth>limit){limit=depth;mark=[fmt(y*1000),n]}
     gap=Math.min(gap,diff(r[n],h[n]))
   }
 }
 check(Number.isFinite(gap)&&Number.isFinite(spike),'empty calf rings')
 return {mark,minTurn:fmt(minTurn),maxTurn:fmt(maxTurn),spike:fmt(spike),limit:fmt(limit),gap:fmt(gap),ground:fmt(1000*ground)}
}
for(const sign of [-1,1]){
 step({cover:null},24)
 const q={...base,edge:1.72,side:sign,dist:.553}
 for(const [move,tall] of [['down',0],['rise',1],['return',0]]){
  for(let i=0;i<48;i++){
    const t=Math.min(1,i/22)
    q.peek=move==='down'?0:tall?t:1-t
    const p=step({cover:q,aim:q.peek})
    if(i!==47&&!(move!=='down'&&i%4===0&&i<23))continue
    sk.update()
    for(let j=0;j<2;j++){
      const leg=j?p.left:p.right,tag=j?'L':'R'
      const r=shinCurve(list[j+1],leg,p.frames['shin'+tag])
      report.shapes.push({sign,move,i,tag,...r})
      if(i===47&&q.peek===0&&(sign<0)===!!j)report.support.push(r.ground)
    }
  }
 }
 // Real stride distance and opposing legs, including the oblique view of
 // the trailing knee in the first drill station.
 for(let i=1;i<=72;i++){
   const slide=sign*1.86
   Object.assign(q,{slide,sliding:true,along:slide*i/60})
   const p=step({cover:q,aim:0,speed:Math.abs(slide),side:-slide,actorX:0,actorZ:q.along,heading:Math.PI*.5})
   if(i%2)continue
   sk.update()
   for(const [j,leg] of [p.right,p.left].entries()){
     const tag=j?'L':'R',r=shinCurve(list[j+1],leg,p.frames['shin'+tag])
     report.shapes.push({sign,move:'slide',i,tag,...r})
   }
 }
 step({cover:null,speed:0,side:0},36)
}
const peak=key=>report.shapes.reduce((a,b)=>a[key]>b[key]?a:b)
const arcMin=Math.min(...report.shapes.map(r=>r.minTurn)),arcMax=peak('maxTurn').maxTurn
console.log('rings',report.shapes.length,arcMin,arcMax)
console.log('skin',{palette,count,fitted,maxWeight,helpers:helpers.length,support:report.support,spike:peak('spike'),delta:peak('limit')})
mkdirSync('output/raid10',{recursive:true})
writeFileSync('output/raid10/skin-guard.json',JSON.stringify(report,null,1))
check(peak('spike').spike<1.3&&peak('limit').limit<3.3,'discontinuous calf')
check(arcMin>0&&arcMax<21,'lost calf convexity or a sharp crease on the shin')
check(report.support.every(d=>d>=-1&&d<12),'rear support outside ground range')
ref?.dispose()
current.dispose()
