// The elevated skate lane has three street entrances. Keep its cross
// section, top datum, catch rail and the through-lane opening together.
import {join,trace,barrier} from '../ribbon.js'
import {frame,drawing,deckLevel} from '../plan.js'
import {clearPane} from '../heart/form.js'
import {waypanel} from './stationery.js'
const milk=0xfff8dd,teal=0x15aebe,navy=0x173249,canary=0xffd044,tangerine=0xed6c36
const signs=[-1,1]
function bent(b,q,high,lod,hit){
 const {x,y,z,yaw}=q
 if(y<2.48)return
 const p=b.at(x,0,z,yaw)
 const H=y-.472
 p.rod(0,.147,0,.514,.312,0xd9d7c0,'stone',0,0,true)
 p.rod(0,.315,0,.421,.165,0x386085,'metal',0,0,true)
 p.rod(0,H*.397,0,.296,H*.747,pearl,'coat',0,0,true)
 p.rod(0,H*.381,0,.313,.144,tangerine,'paint',0,0,true)
 p.rod(0,H*.4+.081,0,.311,.046,navy,'coat')
 for(const side of signs){
   p.line([0,H*.538,0],[1.552*side,H-.047,0],.135,pearl,'coat')
   p.line([0,H*.675,0],[.914*side,H-.037,0],.098,navy,'metal')
   if(!lod)p.line([side*.238,H*.548,.099],[1.549*side,H-.109,.119],.032,canary,'lit')
 }
 p.box(0,H-.071,0,3.918,.251,.421,navy,'metal')
 p.box(0,H+.041,0,3.955,.082,.521,tangerine,'paint')
 if(hit)p.solid(0,0,.709,.703,H,0,'sports.yoke')
}
const pearl=0xf3f6ef
function beacon(b,p,side,end,lod,t){
 const post=b.at(p.x,p.y,p.z,p.yaw+(end?Math.PI:0)).at(side*2.163,0,0)
 post.rod(0,1.449,0,.067,3.133,navy,'metal')
 post.rod(0,.444,0,.149,.871,teal,'metal')
 post.rod(0,2.93,0,.093,.399,canary,'lit')
 post.box(0,1.864,0,.795,.642,.112,navy,'metal')
 if(t)post.solid(0,0,.228,.237,2.891,0,'signal')
 if(lod===2)return
 for(const s of signs){
    const sign=post.at(0,1.843,.069*s,s===1?0:Math.PI)
    sign.put('ring',0,0,0,.43,.43,.684,milk,'lit')
    for(let k=0;k<2;k++){
       const h=(k-.5)*.117
       sign.box(h,0,.038,.168,.068,.017,milk,'paint',0,h>0?-.631:.631)
    }
 }
}
export function skateway(t,b,w,lod,spur){
 const lower=w.id==='W278',f=frame(w.points)
 const port=lower?-999:f.measure(...spur.points.at(-1)).s
 const a=lower?10.26:6.818,e=lower?f.length-1.846:f.length
 const sample=s=>{
    const p=f.at(s)
    p.y=deckLevel(w.name,p.x,p.z,s,f.length)
    return p
 }
 const r=[a,e]
 const follow=(from,to,step)=>{const n=Math.ceil((to-from)/step);for(let i=0;i<=n;i++)r.push(from+i*(to-from)/n)}
 follow(a,e,1.231)
 if(!lower)r.push(port-2.071,port+2.071)
 for(const k of f.lines)if(k.s>a&&k.s<e)r.push(k.s)
 r.sort((x,z)=>x-z)
 const chain=r.filter((n,j)=>!j||n-r[j-1]>.023)
 const rows=trace(chain.map(s=>{const {x,y,z}=sample(s);return [x,y,z]}))
 const g=join(b)
 const strip=(off,width,y,color,mat,opts={})=>g.strip(rows,[[off+width*.5,y],[off-width*.5,y]],color,mat,{closed:false,...opts})
 const deck=lower?0x3ba5af:0x27789b
 g.strip(rows,[[2,.006],[-2,.006],[-2,-.202],[-1.827,-.356],[-1.235,-.475],[1.235,-.475],[1.827,-.356],[2,-.202]],pearl,'coat')
 strip(0,3.894,.017,deck,'rubber')
 g.rail(rows,0,-.483,1.984,.113,navy,'metal')
 let last=-10
 for(let i=1;i<rows.length;i++){
    const p=rows[i-1],q=rows[i],s=(chain[i]+chain[i-1])*.5
    if(t&&Math.min(p.y,q.y)>.67)barrier(t,{...p,y:p.y-.499},{...q,y:q.y-.499},3.917,.397,'deck.ceiling',0,6)
    if(s-last>3.963&&Math.abs(s-port)>2.7&&lod!==2){
       last=s
       const yaw=Math.atan2(p.u,p.v)
       const h=b.at(p.x,p.y+.027,p.z,yaw)
       const pitch=-Math.atan2(q.y-p.y,Math.hypot(q.x-p.x,q.z-p.z))
       for(const k of signs)h.box(k*.08,0,0,.088,.012,.491,milk,'paint',0,0,pitch)
    }
 }
 for(const side of signs){
   let j=0
   function fence(i,end){
     if(end<=i)return
     const options={start:i,end}
     const off=1.943*side
     g.rail(rows,off,-.226,.188,.391,tangerine,'coat',.029,options)
     g.rail(rows,off,1.109,.09,.097,navy,'metal',.021,options)
     g.rail(rows,off,1.189,.118,.067,milk,'coat',.029,options)
     g.rail(rows,off,-.152,.201,.081,canary,'lit',0,options)
     if(lod!==2){
        g.rail(rows,off,.095,.024,.991,0x79cee0,clearPane,0,options)
        g.rail(rows,1.839*side,.779,.061,.078,navy,'metal',.024,options)
     }else g.rail(rows,off,.549,.05,.058,pearl,'coat',0,options)
     strip(1.663*side,.086,.032,milk,'paint',options)
     strip(1.777*side,.11,.032,canary,'paint',options)
     let last=-9
     for(let k=i;k<=end;k++){
        const a=rows[k]
        if(t&&k>i)barrier(t,rows[k-1],a,.103,1.244,'fence',off)
        if(k!==end&&a.s-last<(lod===2?4.54:2.106))continue
        last=a.s
        const q=b.at(a.x-a.v*off,a.y,a.z+a.u*off,Math.atan2(a.u,a.v))
        q.rod(0,.523,0,.043,1.303,navy,'metal')
        if(!lod)q.box(0,.141,0,.153,.392,.168,pearl,'coat')
     }
   }
   if(side>0&&!lower){
     const left=chain.findIndex(x=>x>=port-2.071-.025),right=chain.findIndex(x=>x>=port+2.071-.025)
     fence(0,left)
     j=right
   }
   fence(j,rows.length-1)
 }
 g.finish()
 if(!lower){
    const junction=sample(port)
    const q=b.at(junction.x,4.659,junction.z,junction.yaw)
    q.put('ring',0,0,0,2.87,2.87,.57,canary,'paint',Math.PI*.5)
    for(let k=0;k<3;k++){
       const u=q.at(0,0,0,[0,Math.PI,-Math.PI*.5][k])
       for(const s of signs)u.box(s*.213,0,.941,.073,.011,.578,milk,'paint',-s*.807)
    }
 }
 for(const s of lower?[36.72]:[23.1,37.96,56.71,70.12,92.38,117.12,130.32])bent(b,sample(s),s,lod,t)
 beacon(b,sample(a),1,false,lod,t)
 if(!lower)beacon(b,sample(e),-1,true,lod,t)
}
