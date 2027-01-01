import {grade} from './datum.js'

// Both geographic grids meet on the same piecewise-linear survey. The
// detailed grid includes each large grid knot so no sample can shortcut
// a slope break, even in the middle of an independently loaded page.
export const rim={left:-764,right:943,north:-1030,split:42,river:-392,sideCount:32,bias:.081}
export const intervals=(a,b)=>Math.ceil((b-a)/(a===rim.left?6.495:19))
const knots=(a,b,count)=>Array.from({length:count+1},(_,j)=>a+(b-a)*(j/count))
const north=[
 ...knots(rim.left,rim.split,intervals(rim.left,rim.split)),
 ...knots(rim.split,rim.right,intervals(rim.split,rim.right)).slice(1)
]
const sides=knots(rim.north,rim.river,rim.sideCount)
export function fieldAxis(origin,width,count,vertical){
 const a=knots(origin,origin+width,count)
 const delta=width/count
 for(const p of vertical?sides:north){
    if(p<=origin+.0001||p>=origin+width-.0001)continue
    const j=Math.round((p-origin)/delta)
    if(j>0&&j<count)a[j]=p
    else a.push(p)
 }
 return a.sort((x,y)=>x-y)
}
function line(pos,a,b,n,sample){
 const p=Math.max(0,Math.min(n,n*(pos-a)/(b-a)))
 const i=Math.min(n-1,Math.floor(p)),f=p-i
 const x=a+(b-a)*(i/n),y=a+(b-a)*((i+1)/n)
 return sample(x)*(1-f)+sample(y)*f
}
const atNorth=x=>grade(x,rim.north)
const atWest=z=>grade(rim.left,z),atEast=z=>grade(rim.right,z)
const ease=d=>{
 const x=Math.max(0,Math.min(1,1-d/9.4))
 return x*x*(3-2*x)
}
export function matchedGrade(x,z){
 const h=grade(x,z)
 if(z> -485)return h
 const side=Math.min(x-rim.left,rim.right-x),top=z-rim.north
 if(side>=9.4&&top>=9.4)return h
 const cx=Math.min(rim.right,Math.max(rim.left,x)),cz=Math.max(rim.north,z)
 let surface=h
 if(top<9.4){
    const a=cx<rim.split?rim.left:rim.split,b=cx<rim.split?rim.split:rim.right
    surface+=(line(cx,a,b,intervals(a,b),atNorth)-atNorth(cx))*ease(top)
 }
 if(side<9.4){
    const sample=cx<0?atWest:atEast
    surface+=(line(cz,rim.north,rim.river,rim.sideCount,sample)-sample(cz))*ease(side)
 }
 return surface
}
