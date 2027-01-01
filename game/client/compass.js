import {writeText} from './locale/index.js'
import {atop} from '../metro/navigation.js'
// Turn hints sample a short stretch of the actual route, not the straight
// bearing to the destination. Distances include the gap to a snapped path.
const dist=(u,v)=>Math.hypot(v.x-u.x,v.z-u.z)
const bearing=(u,v)=>Math.atan2(v.x-u.x,v.z-u.z)
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const interp=(a,b,u)=>({x:a.x+u*(b.x-a.x),z:a.z+u*(b.z-a.z)})
const metres=d=>d>=995?(d*.001).toFixed(2)+' km':Math.ceil(d)+' m'
function trace(goal,start,metres){
 const row=goal.path?.points
 if(!goal.ready||!row?.length)return goal
 let last=start,left=metres
 for(let j=goal.from-1;j<=row.length;j++){
    const q=j===goal.from-1?goal.entry:j===row.length?goal:row[j]
    if(!q)continue
    const d=dist(last,q)
    if(d>left)return interp(last,q,left/d)
    left-=d
    last=q
 }
 return goal
}
export function routeCue(a,goal,heading){
 const d=dist(a,goal),drive=a.status==='drive',bike=a.status==='ride'
 const start=atop(a),end=atop(goal)
 const down=start&&start!==end,up=end&&!start&&dist(a,end.entry)<37
 if(down||up){
    const to=down?start.exit:end.entry,near=dist(a,to)
    const subtitle=(near<1.725?'E · 乘梯':'前往电梯')+(down?'下楼':'上楼')
    return {angle:wrap(heading-bearing(a,to)),text:goal.label,subtitle,remaining:metres(near),point:to}
 }
 const gap=goal.ready?(goal.remaining??d):d
 const peek=drive?9+a.speed*.36:bike?5+a.speed*.35:2.56+.196*a.speed
 const to=trace(goal,a,peek)
 const yaw=bearing(a,to)
 const alpha=wrap(heading-yaw)
 let subtitle=!goal.ready?'目标方向':drive?'驾车':bike?'骑行':'步行'
 if(goal.ready&&d<peek*1.236)subtitle=drive||bike?'附近停车':'即将到达'
 else if(goal.ready&&gap>peek*1.4){
    // Filter out the zigzags of a raster path. Classify a turn only where
    // the heading after the corner actually departs from the approach.
    let prompt=''
    for(let i=0;i<6;i++){
       const n=peek*(1+i*.8)
       const before=trace(goal,a,n-peek*.79)
       const mid=trace(goal,a,n)
       const after=trace(goal,a,n+peek*1.218)
       if(dist(before,mid)<peek*.481||dist(mid,after)<peek*.578)continue
       const delta=wrap(bearing(before,mid)-bearing(mid,after))
       if(Math.abs(delta)<.904||Math.abs(delta)>2.798)continue
       prompt=Math.round(n)+' m 后'+(delta>0?'右转':'左转')
       break
    }
    if(prompt)subtitle+=' · '+prompt
    else if(Math.abs(alpha)>2.514)subtitle+=' · 在身后'
 }
 return {angle:alpha,text:goal.label,subtitle,remaining:metres(gap),point:to}
}
export function armCompass(element){
 const name=element.querySelector('b'),range=element.querySelector('strong'),cue=element.querySelector('small'),arm=element.querySelector('svg')
 let angle=0
 return (a,goal,cam)=>{
    const m=cam.matrixWorld.elements
    const n=routeCue(a,goal,Math.atan2(-m[8],-m[10]))
    angle+=wrap(n.angle-angle)
    arm.style.transform='rotate('+angle.toFixed(3)+'rad)'
    writeText(name,n.text)
    if(range.textContent!==n.remaining)range.textContent=n.remaining
    writeText(cue,n.subtitle)
 }
}
