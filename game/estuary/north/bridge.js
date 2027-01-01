// The cloud-deck is carried on a pair of laminated girders. Most of its
// headroom stays open so the player can see the upper ends of both towers.
import {PI,TAU} from '../../library/kit.js'
import {Mill,pearl,stone,satin,membrane,white,navy,bronze,aqua,lit,clearPane} from '../heart/form.js'
import {frame} from '../plan.js'
import {trace,join,barrier} from '../ribbon.js'
import {pipe} from './loft.js'
const {min,max,abs,sin,cos,pow}=Math
const alloy=0x7ea5b6,dark=0x1a3963,ice=0x8ef6ff,sea=0x44adce,milk=0xf8faff
export function skySail(t,b,w,lod){
 const H=16.8,f=frame(w.points),r=w.w*.5
 const heights=[],n=44
 for(let j=0;j<=n;j++){
    const p=f.at(f.length*(j/n))
    heights.push([p.x,H,p.z])
 }
 const rows=trace(heights)
 const g=join(b)
 const m=new Mill(b,w,lod)
 const A=(s,u,y=0)=>{
    const x=f.at(Math.min(1,Math.max(0,s))*f.length,u)
    return [x.x,H+y,x.z]
 }
 const off=2.628
 g.strip(rows,[[r,.006],[-r,.006],[-r-.025,-.219],[-r+.258,-.491],[-1.37,-.619],[1.37,-.619],[r-.258,-.491],[r+.025,-.219]],0xf7f4eb,'tile')
 g.rail(rows,0,-.673,3.726,.303,dark,'metal',.079)
 g.rail(rows,0,-.711,2.442,.094,0x8cabb8,'metal')
 for(const side of [-1,1]){
    g.rail(rows,side*off,.061,.035,1.112,lod===2?0x46aec7:0xb0ebfc,lod===2?'glass':clearPane)
    g.rail(rows,side*off,1.169,.122,.092,navy,'metal',.029)
    g.rail(rows,side*off,1.249,.146,.065,white,'metal',.012)
    g.rail(rows,side*off,.026,.101,.119,navy,'metal',.011)
    g.rail(rows,side*2.589,.122,.041,.051,ice,'lit')
    g.rail(rows,side*2.187,.018,.067,.015,bronze,'brass')
    g.rail(rows,side*2.031,.018,.049,.012,0x6b91a7,'paint')
    g.rail(rows,side*2.741,-.238,.148,.117,sea,'coat',.044)
    g.rail(rows,side*2.84,-.213,.051,.071,aqua,'lit')
    const fall=sample=>{
       const u=sample.s/rows.at(-1).s
       return -2.246+1.761*sin(PI*u)
    }
    g.strip(rows,row=>{
       const a=fall(row),x=side*2.467
       return [[x+.24,a-.114],[x+.18,a+.139],[x-.203,a+.172],[x-.254,a-.163],[x-.091,a-.432],[x+.019,a-.435]]
    },white,'coat')
    g.strip(rows,row=>{
       const a=fall(row),x=side*2.467
       return [[x+.109,a-.397],[x-.11,a-.397],[x-.1,a-.459],[x+.056,a-.461]]
    },0x47f4fa,'lit')
    if(t)for(let j=1;j<rows.length;j++)barrier(t,rows[j-1],rows[j],.09,1.274,'fence',side*off)
    for(let k=0;k<=12;k++){
       const s=k/12,p=f.at(s*f.length)
       const u=b.at(p.x,H,p.z,p.yaw).at(-side*off,0,0)
       u.box(0,.598,0,.059,1.186,.071,alloy,'metal')
       const height=2.246-1.76*sin(s*PI)
       if(height>.73){
          m.pipe(A(s,side*2.512,-height),A(s,side*2.564,-.212),.043,navy,satin,6)
          m.pipe(A(s,side*2.621,-height),A(s,side*2.682,-.211),.033,bronze,satin,6)
       }
       if(!lod)u.box(0,.792,0,.134,.087,.092,bronze,'metal')
    }
 }
 if(t)for(let i=1;i<rows.length;i++)barrier(t,{...rows[i-1],y:H-.672},{...rows[i],y:H-.672},w.w,.586,'deck.ceiling',0,6)
 for(let i=0;i<17;i++){
   const n=i/16,p=f.at(f.length*n),k=b.at(p.x,H,p.z,p.yaw)
   k.box(0,-.621,0,4.744,.181,.164,alloy,'metal')
   if(lod!==2)k.box(0,-.732,0,i%2?1.59:2.647,.057,.062,0xffdfa1,'lit')
   if(i%4===0&&t)t.anchors.push({x:p.x,y:H-.885,z:p.z,fixture:'canopy',name:'light',color:0x76d1ff,reach:6.91,power:7.114})
 }
 // A horizontal sunshade at the two lift doors floats above the main
 // railing. Its tie rods stand outside the 4.9 m clear lane.
 for(let i=0;i<2;i++){
    const P=(u,v,h=0)=>A(i===0?u*.224:1-u*.224,v*2.716,3.198+.532*(1-v*v)-.071*u+.155*u*u+h)
    for(const s of [-1,1]){
       m.pipe(P(.906,.922*s),A(i===0?.191:.809,s*2.603,.039),.056,dark,satin,7)
       m.pipe(P(.17,.85*s),P(.893,.935*s),.085,milk,satin,8)
    }
    const canopy=m.page(membrane)
    for(let j=0;j<16;j++){
       const v=j/8-1,w=v+.125
       canopy.quad(P(0,v),P(1,v),P(1,w),P(0,w),j%4===1?0xe1af78:0xf9fcff)
       canopy.quad(P(0,w,-.04),P(1,w,-.04),P(1,v,-.04),P(0,v,-.04),0xf4f4f1)
       m.pipe(P(1,v),P(1,w),.128,white,satin,9)
       m.pipe(P(.969,v,-.104),P(.969,w,-.104),.044,aqua,lit,6)
    }
 }
 g.finish()
 m.put()
}
