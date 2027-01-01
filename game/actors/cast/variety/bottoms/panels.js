import {mix,bell,soft,profile,steps,list,join,tint,limb} from '../../bottoms/cut.js'
import {sample as saddle} from '../../bottoms/trousers.js'
import {piece} from './palette.js'

// Each row is the pixel height, centre and half-width on the front view,
// then centre and half-depth on the side view. Upper rows blend into the
// common graded waistband and the sewn gusset at the hip.
const fits=[
 [null,
 profile([[477,47,46,12,61],[507,46.4,45.1,11,58.6],[549,46.1,42.8,10.7,54.9],
   [592,44.2,36.2,8.7,47.3],[625,43.1,33.9,6,42.9],[647,42.8,32.5,4,41.6],
   [676,44.5,31.2,-1,39],[711,49,32.2,-11,39.7],[742,50.7,33.4,-15,39.1],
   [783,50.6,30.2,-16.4,34.4],[816,50.3,25.4,-16.1,28.5],[832,49.9,23.3,-15.8,26.8],
   [839,49.7,24.8,-15.6,27.9],[860,49.3,23.6,-15,26.8],[864,49.3,22,-15,25]]),
 profile([[472,48,46,12,65],[493,51,49.4,11.4,69],[522,54.4,52.4,11,72.6],
   [561,56.7,54,10,76],[592,58.8,55.9,8.5,77.3]]),
 profile([[474,48,46.9,12,65.5],[503,49,46.9,11,61],[526,50.4,47.5,10,59.2],[534,51.2,47.8,10,60.5]])
 ],
 [null,
 profile([[491,42,40.5,21,50],[516,43,41.2,19.5,51.4],[552,47,42.9,19,51.3],
   [596,49.5,42.3,17.8,50.2],[632,51.8,39.6,13.1,46.1],[652,52.9,38.3,9,45.7],
   [682,55.5,39.5,5.8,44.9],[721,57.8,39.4,.2,44.3],[772,58.1,39.2,-2.6,44.1],
   [809,58.7,39,-7.1,44.7],[827,59.4,39.9,-7.4,45.4],[834,59.4,40.7,-7.5,46.4],
   [856,59.4,40.9,-7.6,46.5],[859,59.4,39.1,-7.4,45.2]]),
 profile([[493,42,40.4,21,50],[533,44.4,39.5,19.1,48.7],[580,47.8,35.4,15.3,42.5],
   [624,49.3,30.8,14.3,38.6],[647,49.9,30.5,11.4,38.4],[669,52.7,29,5.7,37.6],
   [705,56.5,31,-1.3,38.8],[733,58.6,32.2,-5.1,38.1],[761,58.9,29.4,-8.6,34.6],
   [789,59.3,26.1,-9,31],[799,59.2,25.9,-9.3,30.7]]),
 profile([[496,42,40.8,21,51],[518,44.6,42.2,19,51.1],[547,47.2,43.7,17.2,52.3],
   [581,49.7,43.5,15,52.5],[603,51,43.6,14,53.2],[606,51.1,43.2,14,52.8]])
 ]
]
function grid(ctx){
 const {F,lod,hem,short,size}=ctx
 const fixed=F?[
  [346,351,354,359,364,369,371,374,379,385,393,403,414,424,432,438,444,450,456,461,
   465,468,471,473,476,480,485,490,495,500,505],
  [346,354,364,371,379,396,416,434,449,459,467,471,476,483,492,505],
  [346,369,410,444,462,471,480,500]
 ]:[
  [431,439,446,450,454,461,467,472,476,480,484,487,489,491,493,496,500,506,514,523,530,536,543,551,559,567],
  [431,447,455,468,479,486,491,496,507,522,535,550,567],
  [431,450,471,484,491,502,514,523,533,548,567]
 ]
 const rows=fixed[lod].slice()
 const end=short?[19,13,10,7,3,1,0]:[32,29,26,24,23,22,19,12,5,1,0]
 const fold=lod===0?end:lod===1?(short?[13,7,1,0]:[29,23,21,13,2,0]):short?[0]:[25,0]
 const add=(limit,s)=>{
    const a=rows.at(-1)
    if(limit>a+.01)rows.push(...steps(a,limit,Math.ceil((limit-a)/s)).slice(1))
 }
 const target=hem-fold[0]
 add(Math.min(target,615),size(10,19,43))
 add(Math.min(target,682),size(4.6,9.3,32))
 add(target,size(9.3,19,38))
 for(const u of fold.slice(1))rows.push(hem-u)
 return rows
}
function transfer(a,b,t){
 if(t<1e-6)return a
 if(t>.999999)return b
 const w={}
 for(const [v,amt] of [[a,1-t],[b,t]]){
   if(typeof v==='string')w[v]=(w[v]||0)+amt
   else for(const k in v)if(v[k]>0)w[k]=(w[k]||0)+amt*v[k]
 }
 return w
}
function finish(ctx,s,y,u){
 const {F,wide,sport,formal,hem,short,index}=ctx
 const a=(u-8)*Math.PI/24,l=Math.sin(a),f=Math.cos(a)
 const outer=soft(.3,1,l),inner=soft(-.43,-.92,l)
 const light=soft(.03,.93,f),back=soft(.33,.97,-f)
 const line=(Y,r)=>bell((y-Y)/r)
 const side=bell((u-20)/1.9),fly=bell((u-8)/1.58)
 let drape=0,fall=0,shine=.99-.145*outer-.19*inner-.06*back+.037*light
 const bias=soft(F?369:449,F?428:488,y)
 const loose=soft((F?471:491)+6,(F?471:491)+34,y)
 if(short){
    const flare=soft(hem-(F&&!sport?118:53),hem,y)
    if(sport){
      const sweep=bell((u-19.7)/4.74)
      fall=flare*(-(F?18.7:12.3)*sweep+2.5*back-1.9*inner)
      drape+=(.84*Math.cos(a*4+.72*s)+.59*Math.sin(a*3-.014*y))*loose
      shine*=1-.26*line(hem-10,1.42)-.16*line(hem,2)-.18*sweep
    }else{
      // Inverted box pleats fan out from the hip. The front panel
      // finishes lower on the right, under the offset fastening.
      fall=flare*((s>0?-7.7:2.4)*light+(-9.5-2*s)*outer)
      const pleats=[9,14,18,23,27,32,36]
      for(const p of pleats){
         const t=(u-p)*(p<20?1:-1),groove=bell(t/.66),rim=bell((t-.91)/.78)
         const gain=(.38+.62*flare)*loose
         drape+=gain*(1.87*rim-4.82*groove)
         shine*=1+gain*(.184*rim-.48*groove)
      }
      shine*=1-.32*line(hem-13,1.32)-.21*line(hem,2.2)
    }
 }else{
    const base=F?646:642,q=hem-24
    const crease=bell((y-base-20*l*s+7*f)/8)
    const turn=bell((y-base+28*l*s-16*f-22)/8.2)
    const below=bell((y-q+10+11*l*s-3*f)/4.8)
    const cuff=soft(q-1,q+2,y)*soft(hem+.1,hem-2,y)
    const press=bell((u-8+.23*Math.sin(y*.038))/.62)+.63*bell((u-32)/.82)
    const arc=soft(base-61,base-17,y)*soft(base+75,base+26,y)
    const height=soft(612,646,y)*soft(q+1,q-8,y)
    const trail=.69*Math.sin(3*a+s*.52+.006*y)+.41*Math.cos(6*a+.015*y)
    const hang=soft(467,524,y)*soft(q+1,q-5,y)
    drape+=hang*trail*(wide?2.13:.92)+press*(wide?.64:1.48)*hang
    drape+=arc*(-1.36*crease+1.1*turn)+cuff*1.55-(wide?1.88:.98)*below
    shine*=1+.115*trail*hang+.217*press*hang-.28*arc*crease-.168*turn*arc-
       .26*below-.295*line(q-1,1.4)-.26*line(hem,1.9)
    fall=height*(.81+1.31*Math.sin(a*2+.043*y))*l
    if(F&&index===1){
      for(const p of [8,12]){
         const t=u-p-(y-401)*.006,amt=soft(365,395,y)*soft(483,431,y)
         drape-=1.75*amt*bell(t/.72)
         shine*=1-.37*amt*bell(t/.56)
      }
    }
    if(formal)shine+=.044*fly
 }
 const cap=soft(7,31,Math.min(u,48-u)*5)
 return [bias*drape*cap,fall,1+(shine-1)*bias-.177*side*bias-.25*(1-bias)]
}

export function panel(ctx,s,y,u,offset=0){
 const {F,index,main}=ctx
 const fork=F?471:491
 const angle=(u-8)*Math.PI/24,l=Math.sin(angle),f=Math.cos(angle)
 const cut=soft(fork+11,fork+(F?50:61),y)
 const b=saddle(F,s,y,u)
 const [cx,r,z,d]=fits[+!F][index](y)
 const [drape,fall,light]=finish(ctx,s,y,u)
 const n=soft(F?368:447,fork,y)
 const outward=mix(Math.sin(Math.PI*u/40),l,n)
 const forward=mix(Math.cos(Math.PI*u/40),f,n)
 const tailored=F&&index===1,track=F&&index===3
 const tighten=soft(410,471,y),taper=soft(470,509,y)
 const waist=tailored?1-.064*tighten-.038*taper:track?1-.021*tighten-.026*taper:1
 const depth=tailored?1-.087*tighten-.085*taper:track?1-.027*tighten-.07*taper:1
 const X=mix(waist*Math.abs(b.p[0]),cx+r*l,cut)+(offset+drape)*outward
 let Z=mix(10+depth*(b.p[2]-10),z+d*f,cut)+(offset+drape)*forward
 if(!F&&index===1)Z-=5.7*soft(.14,.97,f)*soft(560,617,y)*soft(711,652,y)
 const Y=mix(b.p[1],y,cut)+fall
 const target=limb(F,s,Y,Z)
 const transition=soft(F?523:564,F?585:590,y)
 let weights=transfer(b.weights,target,transition)
 if(F&&index===2&&y>=514){
    const hold=(.084+.033*soft(527,587,y))*soft(4,80,Z-10)
    weights=transfer(b.weights,{hip:hold,['thigh'+s]:1-hold},soft(514,536,y))
 }
 const t=b.color[1]/(F?.0822827:.0595112)
 const shade=light*mix(Math.max(.41,Math.min(1.26,t)),1,soft(fork-10,fork+38,y))
 return {p:[s*X,Y,Z],weights,c:tint(main,shade)}
}
export function shell(ctx){
 const {F,lod,hem,short,size}=ctx
 const b=piece(ctx,F&&short?'Pleated culottes':'Field trousers')
 const fork=F?471:491,rows=grid(ctx)
 const count=size(48,24,12)
 const cols=list(count,i=>i*48/count)
 const link=cols.indexOf(40),centre=new Map()
 for(const side of [-1,1]){
   let prev
   for(const y of rows){
     const line=y<fork?cols.slice(0,link+1):cols
     const row=line.map(u=>{
        const shared=y<=fork&&(u===0||u>=40),key=y*100+u
        if(shared&&centre.has(key))return centre.get(key)
        const {p,c,weights}=panel(ctx,side,y,u)
        const id=b.v(...p,c,weights)
        if(shared)centre.set(key,id)
        return id
     })
     if(prev)join(b,prev,row,side<0,y>fork)
     prev=row
   }
   if(lod<2){
     for(const [rise,depth,shade] of [[-.8,-1.8,.51],[-8,-2.35,.34]]){
        const row=cols.map(u=>{
           const q=panel(ctx,side,hem+rise,u,depth)
           return b.v(...q.p,tint(q.c,shade),q.weights)
        })
        join(b,prev,row,side<0);prev=row
     }
   }
 }
}
