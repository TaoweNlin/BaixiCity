import {profile,mix,soft,bell,blend,tint,patch,pipe,list,join,closeArc,signPow,tau} from './cut.js'
import {shoe,soleMesh} from './sole.js'

const stripeF=profile([[-33,36,45],[-24,38,44],[-15,40,45],[0,43.4,52.5],
 [8,42.3,54.6],[24,34.5,46.7],[33,28.9,40],[43,26,34.4]])
const stripeM=profile([[-41,34,56],[-32,34,54],[-20,31,47.9],[-10,32,42.2],
 [7,31.8,46.4],[15,29.6,44],[34,23.2,35],[42,20,38.4],[52,19.6,26.8]])
const heelF=profile([[-45.55,32,43],[-42,32,50],[-37,31,52.7],[-30,31,48],[-23,30,42],[-15,31,34.3]])
const heelM=profile([[-45.55,30,39],[-42,30,52],[-37,30,54.3],[-28,29,50.7],[-17,26.8,42.3],[-6,28,32]])
const frontF=profile([[22,24.8,28.6],[28,22,37.7],[33,20,43.1],[37,19,46.4],[43,19,44],[49,18,39],[52,19,36]])
const frontM=profile([[35,20,24],[42,19,26.3],[48,18,24],[54,18,27],[59,17,28]])

function shell(o){
 const {F,s,lod,size,part,at,section,col,tip}=o
 const b=part('leather upper')
 const half=size(16,10,6),span=size(32,16,7)
 const heel=-45.5
 const rear=[]
 const nose=patch(b,half,span,(u,v)=>{
    const z=mix(heel,tip,.5-.5*Math.cos(v*Math.PI)),a=Math.PI*u
    const {w,peak,base,n}=section(z)
    const x=-w*signPow(Math.cos(a),2/n),h=base+(peak-base)*Math.abs(Math.sin(a))**(2/n)
    const shade=.97-.13*bell((z-30)/12)*bell((Math.abs(x)-10)/8)-.15*soft(7,.5,h-base)
    let c=tint(col.upper,shade)
    // The lower-resolution vamp is backed with matching leather so
    // the rolled edge retains a continuous colour at a distance.
    const guard=F?81-36*Math.abs(Math.cos(a))**5:79-24*Math.abs(Math.cos(a))**5
    if(lod===1&&z>guard-1.7)c=tint(col.toe,.92)
    if(lod===2){
       if(z>72||z< -31&&h<54||Math.abs(Math.cos(a))>.68&&z>31)c=tint(col.toe,.94)
       if(z>=-30&&z<29&&Math.abs(Math.cos(a))>.68&&h>29&&h<51)c=tint(col.side)
       if(Math.abs(Math.cos(a))<.45&&z>=8&&z<47)c=tint(F?col.tab:0x665b70)
    }
    const id=at(b,x,h,z,c)
    if(!v)rear.push(id)
    return id
 },s<0)
 closeArc(b,rear,s<0)
 closeArc(b,nose,s>0)
}

function overlays(o){
 const {F,s,lod,size,part,at,col,lateral,section,tip}=o
 const b=part('heel and quarter panels','detail')
 for(const sign of [-1,1]){
    const apply=(start,end,form,base,thickness,divisions,style)=>{
      patch(b,divisions,size(5,2), (u,v,i,j)=>{
         const z=mix(start,end,u)
         const {peak}=section(z)
         const [low,hi]=form(z)
         const h=mix(low,Math.min(hi,peak-.28),v)
         const w=lateral(h,z)+thickness+.14*Math.sin(v*Math.PI)
         const height=.94+.14*v-.15*soft(.29,0,v)
         let c=tint(base,height)
         if(!lod&&(j===0||j===5))c=tint(c,.78)
         if(style==='heel')c=tint(c,.9+.11*Math.sin(u*Math.PI))
         return at(b,sign*w,h,z,c)
      },s*sign<0)
    }
    apply(F?-33:-41,F?42:52,F?stripeF:stripeM,col.side,.65,size(19,8),'quarter')

    apply(F?22:35,F?52:59,F?frontF:frontM,col.toe,1.02,size(12,5),'vamp')
    if(!F&&lod===0){
      // The narrow pale chevron is stitched onto the lateral panel.
      apply(-14,42,profile([[-14,45,47],[6,48,52],[13,46.3,51.9],
         [32,37,44],[42,38.4,40.3]]),0xfff5f3,1.13,21,'edge')
    }
 }
 // Both wings of the counter continue over the rounded back of the last.
 const counter=part('heel counter','detail')
 patch(counter,size(32,14),size(6,3),(u,v)=>{
    const d=2*u-1,t=Math.abs(d)
    const z=mix(-45.5,F?-15:-6,t**1.96)
    const [lo,hi]=(F?heelF:heelM)(z)
    const top=mix(F?53.2:56.5,hi,soft(.28,.56,t))
    const h=mix(lo,top,v)
    // Carry the counter over the heel, following the rising rear slope
    // of the last instead of clamping the two halves to its widest ring.
    const rise=soft(37,56,h)*2.98*soft(.71,0,t)
    const x=Math.sign(d)*(lateral(h,z+rise)+1.27)*soft(0,.169,t)
    const depth=z+rise-1.58*soft(.88,.16,t)
    return at(counter,x,h,depth,tint(col.heel,.86+.18*v-.14*soft(.88,1,v)))
 },s<0)
 const toe=part('toe guard','detail')
 const welt=patch(toe,size(26,12),size(9,4),(u,v,i,j)=>{
    const a=Math.PI*u,w=Math.abs(Math.cos(a)),side=w**5
    const start=F?81-36*side:79-24*side
    const z=mix(start,tip,v)
    const {w:width,peak,base,n}=section(z)
    const pad=lod===0?mix(.57,1.06,soft(0,.18,v)):.76
    const inset=lod?soft(.32,.72,w)*soft(63,81,z)*soft(.96,.72,v):0
    const x=-(width+pad)*(1-.074*inset)*signPow(Math.cos(a),2/n)
    const h=base+(peak-base+pad)*Math.abs(Math.sin(a))**(2/n)+1.46*inset
    const feather=.88+.17*Math.sin(Math.PI*v)-.21*soft(.12,0,v)
    return at(toe,x,h,z+pad*soft(tip-8,tip,z),tint(col.toe,feather))
 },s<0)
 closeArc(toe,welt,s>0)
}

function collar(o){
 const {F,s,lod,size,part,at,col}=o
 const b=part('padded collar','detail')
 const n=size(28,12),z0=F?-13:-10
 let last
 const levels=lod===0?[[3.5,-13,col.upper],[3.8,-6,col.base],[3.12,-2,col.upper],
   [2.2,.1,col.base],[1.14,.78,col.side],[.18,.72,col.tab],[-.65,.32,0x3a344f],[-2.56,-5.4,col.dark]]:
   [[3.9,-11,col.base],[3,.1,col.upper],[1,.65,col.side],[-2,-3,col.dark]]
 for(const [p,rise,c] of levels){
    const row=list(n,i=>{
      const a=tau*i/n,t=Math.cos(a)
      const h=(F?57:60)+(F?10:13)*soft(.14,1,t)+(F?10:11)*soft(.12,.99,-t)
      return at(b,(16.9+p)*Math.sin(a),h+rise,z0+(21.2+p)*t,tint(c,1-.09*soft(-.1,-.9,t)))
    })
    if(last)join(b,last,row,s>0)
    last=row
 }
 const tape=part('heel pull tape','detail')
 // Return both ends into the leather. The pull is rounded in cross-
 // section so the visible side remains solid when the camera turns.
 const strip=profile(F?[[0,32.6,-45.7],[.22,41,-47.4],[.55,57,-44.25],[.77,67,-41.5],
   [.85,68.6,-39.3],[.93,67.4,-36.6],[1,62,-34.8]]:
   [[0,50,-43.25],[.17,55,-45.1],[.41,64,-43.3],[.61,73,-44.2],
   [.75,76.5,-41.8],[.85,75.3,-38.2],[1,67.8,-35.7]])
 const ribbon=t=>{const [h,z]=strip(t);return o.pos(0,h,z)}
 pipe(tape,ribbon,size(13,7),size(8,6),F?1.65:1.28,F?6.36:5.04,
   (t,a)=>tint(col.tab,1.16-.29*Math.abs(Math.sin(a))-.13*bell((t-.539)/.072)),
   t=>o.weights(...strip(t)),[1,0,0])
}

function lace(b,o,fn,n,k,w,h,dyec,up=[0,-1,0]){
 const point=t=>{const [x,y,z]=fn(t);return o.pos(x,y,z)}
 const weights=t=>{const [,y,z]=fn(t);return o.weights(y,z)}
 pipe(b,point,n,k,w,h,(t,a)=>tint(dyec,.9+.16*Math.sin(a)),weights,up)
}

function lacing(o){
 const {F,s,lod,size,part,at,surface,col}=o
 const b=part('instep and tongue','detail')
 const h=(x,z)=>surface(x,z)
 const tongue=(x,z)=>h(x,z)+2.13+3.12*soft(28,14,z)
 patch(b,size(10,4),size(16,7),(u,v)=>{
    const l=2*u-1,x=l*(10.72-.93*v)
    const z=mix(F?10:9.7,F?59:55,v)
    const Y=tongue(x,z)-2*soft(0,.2,v)*Math.abs(l)**3
    const dye=F?(v<.59?0x514b69:0xe6cfc8):v<.5?0x494766:0xaea6b6
    return at(b,x,Y,z,tint(dye,1-.24*l*l))
 },s<0)
 for(const sign of [-1,1]){
   patch(b,size(6,2),size(15,6),(u,v)=>{
      const x=sign*(8.9+u*(7.96-1.4*v))
      const z=mix(11+u*3,F?57.5:55,v)
      const height=h(x,z)+1.67+.64*Math.sin(u*Math.PI)
      const dye=F?0xffeddf:0xfffbfb
      return at(b,x,height,z,tint(dye,.8+.21*soft(.1,.38,u)-.16*soft(.79,1,u)))
   },s*sign<0)
 }
 const tongueTag=part('tongue patch','detail')
 if(F){
    patch(tongueTag,size(6,2),size(6,2),(u,v)=>{
       const l=u-.5,x=l*11.5,z=mix(18.2,25.6,v)
       const gloss=.98+.22*bell(l/.21)*bell((v-.27)/.14)-.32*l*l
       return at(tongueTag,x,tongue(x,z)+.68,z,tint(0xffe4c7,gloss))
    },s<0)
 }else{
    const fold=profile([[0,81.4,14.8],[.14,85.4,17.2],[.27,85.77,20],
       [.43,82.4,22.4],[.65,77.4,26.7],[.83,73.7,31.9],[1,68.1,34]])
    const tag=t=>{const [h,z]=fold(t);return o.pos(0,h,z)}
    pipe(tongueTag,tag,size(12,6),size(10,6),2.15,7.07,
       (t,a)=>tint(t>.325&&t<.461&&Math.abs(Math.sin(a))<.25?0xfff6da:col.tag,
          1.02-.19*Math.sin(a)**2-.2*soft(.72,1,t)),
       t=>o.weights(...fold(t)),[1,0,0])
 }
 if(F){
    for(const sign of [-1,1]){
       patch(b,size(4,2),size(14,5),(u,v)=>{
          const x=sign*mix(14.72,18.42,u)*(.99+.049*v)
          const z=mix(18.4+3*u,55-3.65*u,v)
          const height=h(x,z)+1.38+.53*Math.sin(Math.PI*u)
          return at(b,x,height,z,tint(col.toe,.84+.19*bell((u-.37)/.217)-.19*u**3))
       },s*sign<0)
    }
 }
 const face=part('cross laces','detail')
 const runs=F?4:5,first=F?26.1:29.6,span=F?7.19:5.14
 for(let i=0;i<runs;i++)for(const sign of [-1,1]){
    if(lod&&sign<0)continue
    const path=t=>{
       const x=sign*(2*t-1)*(11.9-.21*i)
       const z=first+span*(i+t)
       const post=soft(.04,.22,t)*soft(.95,.76,t)
       const rise=(sign>0?2.67:1.46)*post
       return [x,mix(h(x,z)+2.36,tongue(x,z)+rise,post),z]
    }
    lace(face,o,path,size(9,5),size(5,4),1.33,.84,col.lace)
 }
 const bow=part('lace bow','detail')
 const zK=F?29.72:34.2,hK=tongue(0,zK)+3.42
 for(const s of [-1,1]){
    const loop=t=>{
       const reach=Math.sin(t*Math.PI),turn=Math.sin(t*tau),width=F?19.84:16.21
       const x=s*(1.6+width*reach)
       const z=zK+(F?7.2:4.83)*reach+(F?3.15:2.59)*turn
       const h1=hK-(F?5.62:4.06)*reach+(F?4.6:3.37)*turn
       return [x,Math.max(tongue(x,z)+2.53,h1),z]
    }
    lace(bow,o,loop,size(18,7),size(5,4),1.44,1.05,col.lace)
    if(lod===0)lace(bow,o,t=>{
       const z=zK+t*12.4,x=s*(1.25+t*11.83)
       return [x,tongue(x,z)+3.5+1.2*Math.sin(t*Math.PI),z]
    },8,5,1.19,.78,col.lace)
 }
 lace(bow,o,t=>[(2*t-1)*3.5,hK+.35,zK+1.24],size(5,2),size(7,4),3.14,2.83,col.lace)
}
export function trainers(kit){
 for(const s of [-1,1]){
    const o=shoe(kit,s)
    soleMesh(o)
    shell(o)
    if(kit.lod<2){overlays(o);collar(o);lacing(o)}
 }
}
