import {profile,tau,list,join,tint,bell,soft,mix,limb,patch,blend} from '../../bottoms/cut.js'
import {piece} from './palette.js'

// Bare legs, technical leggings and the knit layers have their own
// circumferences. There is no full character hidden inside long trousers.
const contour=[
 profile([[493,47,22,11,26],[508,46,32.5,11,40.5],[530,46.3,37.3,10.4,46.5],
 [548,46.8,37.6,9.7,47.9],[573,45.5,35,8.8,44.6],[604,43.2,29.4,7.6,39.3],
 [623,41.9,26.8,6.1,35.4],[639,41.2,26.1,4.5,34],[653,41.3,26.5,3.8,34.3],
 [668,43.3,25.3,1.7,33.1],[678,45.5,24.1,-1.5,32.4],[691,47.1,25.2,-6.3,32.1],
 [716,49.4,29.1,-13,34.3],[738,50.8,29.7,-15.4,34.4],
 [761,51.2,27.7,-16.5,32.3],[781,51.1,24.5,-16.6,28.8],[806,50.6,20.3,-16.3,24.1],
 [833,50.1,16.1,-15.5,19.8],[862,49.3,14.6,-13.9,17.3],[895,49,15.5,-12.4,18.8],[922,49,13,-10,16]]),
 profile([[543,46.5,23.1,16.8,28.4],[564,47.7,31.3,16.2,38.4],[588,48.9,33.7,15.5,41.8],
 [615,49.4,30.2,14.7,38.4],[629,49.5,28.7,13.6,36.1],[642,49.9,28.7,11.9,35.3],
 [652,50.5,29.2,10.4,35.2],[664,51.5,27.8,8.1,34.2],[677,53.4,26.7,4.6,34.1],
 [698,55.4,28.7,-1,35.8],[727,57.8,31.8,-6.5,36.2],[749,58.8,30.8,-8.4,34.8],
 [777,59.2,27.1,-9.6,30.7],[803,59.2,22.9,-9.9,26],[831,59.3,18.1,-9.7,20.6],
 [863,59.2,15.3,-9,18],[888,59,16.4,-8.2,18.7],[917,59.2,13.7,-7,16]])
]
const side=s=>s<0?'R':'L'
function body(ctx,s){
 const {F,sport,size,ankle}=ctx
 const tights=F&&sport
 const b=piece(ctx,'Leg.'+side(s),tights?'cloth':'skin',0)
 const start=F?(tights?496:552):551,end=ankle+13
 const n=size(28,16,8),k=F?650:646
 const steps=size(tights?46:36,tights?24:20,11)
 const origin=F?0xffdfd3:0xffdbca
 let prev
 for(let j=0;j<=steps;j++){
   const t=j/steps
   const y=mix(start,end,t)+.17*Math.sin(2*Math.PI*t)*(end-start)/(2*Math.PI)
   const [cx,w,z,d]=contour[+!F](y),patella=bell((y-k)/13)
   const row=list(n,i=>{
      const a=tau*i/n,l=Math.sin(a),f=Math.cos(a),front=soft(.32,.97,f)
      const skirt=tights?2.36*soft(535,507,y):0
      const X=cx+(w-skirt+.68*bell((y-k+15)/14)*soft(.25,.85,-l))*l
      const Z=z+f*(d-skirt*2.56)+1.17*patella*front+1.38*bell((y-k-14)/13)*soft(.59,.99,-f)
      const side=soft(.33,.94,Math.abs(l))
      const bruise=bell((y-k-9+4*l)/10)*front*bell((l+.4)/.3)
      const edge=soft(ctx.hem+12-6*l,ctx.hem-3-6*l,y)
      const fold=bell((y-k-20)/9)*soft(.34,.89,-f)
      let c
      if(tights){
        const cross=bell((y-712-23*l*s)/4),stripe=bell((y-730-23*l*s)/2.94)
        c=tint(0x303248,1.08-.22*side-.22*fold-.45*edge+.12*front-.24*cross+.56*stripe)
        const panel=soft(.66,.974,l)*soft(539,593,y+13*f)*soft(712,628,y-28*f)
        c=blend(c,0x4a6079,.8*panel)
        c=blend(c,0x8097a9,.54*bell((y-625+44*f)/6)*soft(.77,.97,l))
      }else{
        const dim=.025+.106*side+.117*bruise+.079*fold+.24*edge
        c=tint(origin,1.01+.039*front*bell((y-k-82)/60)-dim*.25)
        c[1]*=1-dim;c[2]*=1-dim*1.22
      }
      const seated=tights?.088*soft(.04,.91,f)*soft(556,518,y):0
      const weights=seated>0?{hip:seated,['thigh'+s]:1-seated}:limb(F,s,y,Z)
      return b.v(s*X,y,Z,c,weights)
   })
   if(prev)join(b,prev,row,s<0)
   prev=row
 }
}
function knit(ctx,s){
 const {F,index,ankle,size,lod,accent}=ctx
 const low=index===1,school=F&&index===2,training=index===3
 const b=piece(ctx,'Socks.'+side(s),'cloth',0)
 const color=school?0x343147:training?(F?0xf5f1e4:0xf8efe1):low?0xebe2d4:0x39394d
 const n=size(40,20,8),end=F?919:906
 const far=school?[0,4,13.6,16,19.5,21.3,26]:training?[0,4,6.1,7.5,10.3,11.8,14.3,16.7,19.8,21.8,24]:[0,4,12,19]
 const rows=lod===2?far:[0,.84,3.1,5.8,7.1,10.3,11.5,14,16,19.9,21.4,24]
 if(low)rows.splice(2,rows.length-2)
 const last=rows.at(-1)
 const intervals=size(school?17:10,school?10:6,school?5:3)
 for(let i=1;i<=intervals;i++)rows.push(mix(last,end-ankle,i/intervals))
 let prev
 for(const v of rows){
    const y=ankle+v
    const [cx,w,z,d]=contour[+!F](y)
    const row=list(n,i=>{
       const a=tau*i/n,l=Math.sin(a),f=Math.cos(a)
       const rib=lod===2?0:.18*Math.cos(a*n*.5)
       const border=1.11*bell((v-2.8)/2.4)+.49*bell((v-20)/3)-.21*bell(v/1.14)
       const roll=training?1.91*bell((y-(F?813:828)+5*f+4*l)/4.73)+1.31*bell((y-(F?826:841)-6*l)/5.1):0
       const hidden=!F&&index===2?5.2*soft(802,790,y):0
       const thickness=(low?.67:1.61)+rib+border+roll-hidden
       const X=cx+(w+thickness)*l,Z=z+(d+thickness)*f,Y=y+1.1*f-.41*l
       const skin=soft(F?885:875,F?918:906,Y)
       const weights=skin>0?{['foot'+s]:skin,['knee'+s]:1-skin}:limb(F,s,Y,Z)
       const stripe=training&&((v>=7&&v<11.4)||(v>=16&&v<21.3))
       const band=school&&v>=16&&v<20
       const base=stripe?(F?0x2d5366:0x34445c):band?0xd5ae7c:color
       const shade=1+.21*rib-.15*l*l-.096*roll-.15*soft(17,-.4,v)+.062*f
       return b.v(s*X,Y,Z,tint(base,shade),weights)
    })
    if(prev)join(b,prev,row,s<0)
    prev=row
 }
 if(!lod&&(training||school)){
    const mark=piece(ctx,'Knit emblem.'+side(s),'detail',2)
    const a0=school?ankle+29:ankle+33
    patch(mark,5,6,(u,v)=>{
       const a=mix(.4,.9,u)+(1-v)*.105
       const Y=a0+v*9.6+3.1*Math.abs(2*u-1)
       const [x,w,z,d]=contour[+!F](Y)
       const relief=training?4.89:2.55
       const Z=z+(d+relief)*Math.cos(a)
       return mark.v(s*(x+(w+relief)*Math.sin(a)),Y,Z,tint(accent,1-.26*v),limb(F,s,Y,Z))
    },s<0)
 }
}
export function hosiery(ctx){
 for(const s of [-1,1]){
   if(ctx.short)body(ctx,s)
   knit(ctx,s)
 }
}
