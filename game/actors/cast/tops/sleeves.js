import {pi,tau,mix,clamp,ramp,bell,spot,profile,skin,grid,ring,stroke,tint,signs} from './cut.js'

// Section centres and radii in the two orthographic projections.
// The bias of the rib end is applied afterwards, about the wrist.
const puff=profile([
 [207,54,2,0,4.8],[210,56,10.8,0,14],[215,58.8,14.6,-.2,21],
 [220,59.8,17.4,-.5,25.3],[229,61.6,19.9,-.9,27.8],
 [244,64.9,21.1,-2.1,29.2],[264,69.6,21.5,-3.6,29.6],
 [282,73.8,22.1,-4.9,29.8],[303,78,24.2,-6.5,30.5],
 [313,79.6,24.7,-7.5,30.7],[319,81.2,25.9,-7.7,31.7],
 [325,85.3,28.6,-8.8,32.9],[332,88.4,28.8,-8.8,32.8],
 [341,91.6,29,-8.7,30.8],[348,96.4,30.9,-9.3,31.2],
 [357,100.6,33.8,-10.9,32.7],[365,105.7,36,-11.6,34.7],
 [377,110.4,35.4,-13,35.7],[386,114.1,34,-12,34.3],
 [395,120.1,34.2,-11.2,34.7],[403,121.7,34.6,-10.2,36],
 [411,121.2,34,-8,36.1],[418,122.4,32.8,-6,34.7],
 [425,123.2,28.4,-3.3,30.4],[430,126.7,23.5,-1,23.8],
 [434,130.8,17,.8,18.7]
])
const shell=profile([
 [187,80,3.8,-1,9],[192,85.2,11.8,-1.4,21.8],
 [196,84.6,16.8,-2,27],[205,84.5,20.8,-3,31.7],
 [218,85.8,23.8,-4.2,34.6],[233,88,25.4,-5,35.4],
 [246,91.4,25.1,-5,35.7],[265,95.2,25.9,-5,36.35],
 [283,99.3,27.1,-5.7,36.2],[303,103.3,28.4,-6.1,35.7],
 [316,106.1,29.1,-5.1,34.1],[323,108.2,31.5,-4.9,35.4],
 [334,114.3,34.6,-5.4,37.3],[341,118.7,34.5,-4.2,35.1],
 [351,121,34.4,-3.6,32.1],[357,121.2,33.6,-3.3,32.8],
 [367,123.4,33.7,-1.4,35.1],[382,131.8,32.5,-.3,34.6],
 [397,138.4,35.4,1.2,35.2],[406,141.3,36.5,2,37.5],
 [413,141.9,35.2,2.3,37.1],[424,142.9,29.8,2.5,31.7],
 [431,146.2,23.8,2.7,24.6],[436,149.5,17.4,3.5,18.1]
])

export function armWeight(kit,side,y,inward=0,x=kit.spec.elbow[0]){
 const {arm,elbow}=kit.spec
 const upper='arm'+side,lower='elbow'+side
 // Start the sleeve cap on the shoulder early enough that the upper
 // courses can roll with the arm without pinching the armhole seam.
 const join=ramp(arm[1]-(kit.F?53:50),arm[1]+(kit.F?26:28)+inward*7,y)
 // A quadratic elbow blend around the half-turn joint keeps the
 // inside of an inflated sleeve from collapsing into an angular crease.
 const flex=y-elbow[1]+(x-elbow[0])*(kit.F?.312:.274)
 const t=mix(clamp(.5+flex/126),ramp(-63,63,flex),.29)
 const armOnly=skin('chest',upper,join)
 const mid=skin(skin(armOnly,'joint'+side,t),skin('joint'+side,lower,t),t)
 return mid
}
// Creases live in sleeve space, so their shadow and ridge turn together
// when the elbow flexes. A separate field feeds the bellows at the cuff.
function fabric(F,a,y,side){
 const sn=Math.sin(a),cs=Math.cos(a),v=sn*(cs>0?1:-1)
 const f=ramp(-.33,.43,cs),bk=ramp(.31,-.56,cs)
 const outer=ramp(.48,.99,sn)
 const crossFold=(cx,cy,slope,k,w,h,amount=1)=>{
    const t=y-cy-slope*(sn-cx)-k*(sn-cx)**2
    return amount*bell((sn-cx)/w)*(bell(t/h)-.77*bell((t-h*1.06)/(.92*h)))
 }
 let r=0
 if(F){
   r+=f*(crossFold(-.35,307,21,-2,.81,8,-1.76)+crossFold(.29,325,18,4,.72,7.2,2.8)
      +crossFold(-.21,359,-22,-5,.72,8.4,-3.1)+crossFold(.03,380,15,-8,.87,7,3.25)
      +crossFold(.28,394,-13,7,.74,7.4,-4.47)+crossFold(-.21,414,8,-20,.74,6.5,3.45))
   r+=bk*(crossFold(.04,338,18,2,.76,8.6,-2.8)+crossFold(-.16,365,-25,-12,.83,7,2.4)
      +crossFold(.06,395,12,-5,.82,8,-3.9)+crossFold(-.22,409,-6,-12,.75,7,3))
   r+=outer*(3.8*bell((y-385+5*cs)/8)-2.3*bell((y-403+6*cs)/5.6)-2.45*bell((y-351-10*cs)/7.3))
 }else{
   r+=f*(crossFold(-.21,243,72,-1,.58,16,-1.96)+crossFold(-.59,275,-55,12,.43,12,-2.45)
       +crossFold(.35,330,-11,-12,.62,7.1,-4.31)+crossFold(-.16,382,-17,-1,.65,8,-3.25)
       +crossFold(.02,400,-14,3,.87,7.4,3.65)+crossFold(.23,419,-8,3,.76,6.2,-3.41))
   r+=bk*(crossFold(-.22,283,-51,8,.61,12,-2.42)+crossFold(.12,337,-20,-8,.66,9,3.7)
       +crossFold(.07,392,-14,8,.89,9,-4.26)+crossFold(.39,412,12,-1,.7,7.4,2.81))
   r+=outer*(2.7*bell((y-340+5*cs)/8)-4.25*bell((y-327+8*cs)/7)
       +3.24*bell((y-386+11*cs)/7.8)-3.25*bell((y-410-8*cs)/7.9))
 }
 const closing=ramp(F?432:434,411,y)
 const cinch=(2.04-1.56*ramp(.57,.89,sn))*Math.sin(11*a+v*1.4+(y-410)*.073+side*.39)*bell((y-(F?424:427))/8.7)
 return (r*closing+cinch)*ramp(F?434:436,F?427:430,y)
}
function sleeve(kit,side){
 const {F,part,size,lod,spec}=kit
 const shellColour=F?0xc04b4e:0x31798f
 const white=F?0xffefdd:0xf7f0f9,dark=0x40405d
 const arm=F?puff:shell
 const code=side<0?'R':'L'
 const body=part('Top / sleeve '+code,'cloth')
 const details=!F&&lod<2?part('Top / sleeve seam '+code,'detail'):null
 const top=F?207:187,stop=F?434:436
 const tilt=F?.406:.298
 const axis=Math.sqrt(1-tilt*tilt)
 const length=F?28.6:29.4
 const base=F?16.95:17.2
 // Centre the rolled opening on the wrist hinge. The hand is allowed to
 // pronate independently inside a ring that follows only wrist flexion.
 const [hx,hy,hz]=spec.hand
 const ax=hx-spec.elbow[0],ay=hy-spec.elbow[1],az=hz-spec.elbow[2]
 const longitudinal=Math.hypot(ax,ay,az),radial=Math.hypot(ax,ay)
 const nx=ax/longitudinal,ny=ay/longitudinal,nz=az/longitudinal
 const ux=ay/radial,uy=-ax/radial
 const vx=uy*nz,vy=-ux*nz,vz=radial/longitudinal
 function opening(a,f,r){
   const offset=(1-f)*length,across=r*Math.sin(a)
   const w=f,depth=r*Math.cos(a),d=(F?1.15:2.62)-offset
   return [side*mix(spec.wrist[0]-tilt*offset+axis*across,hx+nx*d+ux*across+vx*depth,w),
     mix(spec.wrist[1]-offset*axis-tilt*across,hy+ny*d+uy*across+vy*depth,w),
     mix(spec.wrist[2]+depth-offset*(F?.151:.105),hz+nz*d+vz*depth,w)]
 }
 function sample(a,y,offset=0){
   let [x,r,z,d]=arm(y)
   const s=Math.sin(a),c=Math.cos(a)
   const fold=fabric(F,a,y,side)
   const lift=ramp(F?403:405,stop,y)
   const rib=(F?9.55:7.8)*lift
   const h=y-s*rib-(F?2.46:2.16)*ramp(416,stop,y)+Math.sin(4*a+.02*y)*.45*lift
   const apex=F?.148*ramp(.47,.956,s)*ramp(.03,.315,Math.abs(c))*ramp(211,241,y)*ramp(432,407,y):0
   const u=(r*(1-apex)+fold*.73+offset)*s
   const front=ramp(-.32,.72,c)
   // A crease has a sharp lower edge and a rounded return. Its width
   // tapers toward both ends and it wraps with the fold in sleeve space.
   const pleat=(x,y0,w,slope,height,curve=0)=>{
      const t=(s-x)/w
      if(Math.abs(t)>=1)return 0
      const cap=1-t*t,v=y-y0-slope*t-curve*t*t
      const h=height*cap
      return ramp(-5.1,1.9,v)*ramp(h+6.9,h-1.3,v)*ramp(1,.69,Math.abs(t))
   }
   const rear=ramp(.23,-.69,c),flank=ramp(.37,.94,s)
   const planes=F?front*(.20*pleat(-.42,292,.52,14,12,5)
       +.27*pleat(-.14,337,.73,-19,14,6)
       +.27*pleat(.12,367,.82,12,15,4)
       +.32*pleat(.065,389,.69,-8,13,4)
       +.28*pleat(.27,413,.64,5,11,-4))
      +rear*(.34*pleat(.03,337,.68,14,12)+.28*pleat(.02,388,.82,-19,18,6))
      +flank*(.22*pleat(.76,345,.61,-9,14)+.19*pleat(.88,391,.58,2,11))
    :front*(.24*pleat(-.55,273,.45,-23,19,6)
       +.39*pleat(.22,322,.65,-6,13,7)
       +.4*pleat(.05,372,.93,17,16,-2)
       +.37*pleat(-.24,403,.61,8,15,4))
      +rear*(.27*pleat(.24,316,.72,-14,16)+.40*pleat(.1,390,.83,-17,15,-4))
      +flank*(.27*pleat(.81,322,.46,-5,11)+.31*pleat(.58,382,.68,11,14))
   const creases=F?front*(.156*spot(s+.42,y-375-22*s,.64,6.4)
      +.238*spot(s-.22,y-392+9*s,.66,7.1)+.155*spot(s+.04,y-415+3*s,.71,4.8)
      +.187*spot(s+.26,y-320-16*s,.7,8.4))
      :.22*spot(s-.26,y-333+12*s+7*s*s,.65,6.6)+.215*spot(s+.05,y-393+20*s,.59,8.1)
       +.173*spot(s-.35,y-409+11*s,.78,5.7)+.149*spot(s+.48,y-283-27*s,.39,17)
   const weight=armWeight(kit,side,h,ramp(-.1,-1,s),x+u)
   const bright=1.017+.061*c-.024*side*c-.263*ramp(-.38,-.98,s)
       -.105*bell((y-(F?294:307))/23)*ramp(.3,-.7,s)
       -.23*bell((y-stop+1)/5.6)+.095*fold-creases*.46-planes*.84
       +.069*bell((y-359)/35)*ramp(-.3,.59,s)
   const p=[side*(x+u),h,z+(d+fold*.73+offset)*c]
   // Slide the last ring under the cuff on its own tilted axis.
   // The cuff and the gathered shell remain nested at all three levels.
   if(y>stop-12){
     const edge=opening(a,.19,base-1.9)
     const t=ramp(stop-12,stop,y)
     for(let i=0;i<3;i++)p[i]=mix(p[i],edge[i],t)
   }
   return {p,w:weight,k:clamp(bright,.41,1.29)}
 }
 function split(a){
   const s=Math.sin(a),c=Math.cos(a)
   return F?250.7-29.6*Math.max(-.38,s)-2.95*Math.max(0,s)**9+1.25*ramp(.2,-.6,c)-23.92*ramp(-.02,-.89,s)*ramp(.3,-.6,c)
      :231.55+3.37*ramp(-.41,.13,s)+25.9*ramp(-.45,.58,s)*(1-Math.abs(c))+ramp(.28,-.77,c)*(.8+3.32*ramp(-.28,-.68,s))
 }
 function band(a){return split(a)+(F?0:22.38+3.62*ramp(-.55,1,Math.sin(a)))}
 const elbow=a=>352.2-10.7*Math.sin(a)-3.7*bell(Math.cos(a)/.59)
 function stripe(a0,t,panel){
    const sweep=.107*Math.sin((t-269)/21)-.107*bell((t-294)/31)+.051*Math.sin(t*.133)
    const line=pi*.5+.83*sweep-.174
    const hw=.432-.044*ramp(296,362,t)+.032*bell((t-413)/9)
    return panel===0?mix(-pi*.5,line-hw,a0):panel===1?line-hw+2*hw*a0:mix(line+hw,1.5*pi,a0)
 }
 if(F){
   for(let region=0;region<3;region++){
      const n=region===1?size(7,4,2):size(20,12,5)
      const panel=(lo,hi,nv,tone)=>{
        grid(body,n,nv,(u,v)=>{
           let a=stripe(u,234,region),y=mix(lo(a),hi(a),v)
           // The stripe and the shell use the same seam samples.
           for(let step=0;step<3;step++){a=stripe(u,y,region);y=mix(lo(a),hi(a),v)}
           const r=sample(a,y)
           return [r.p,tint(tone,r.k),r.w]
        },side<0)
      }
      panel(()=>top,split,size(9,5,3),white)
      panel(split,()=>stop,size(49,28,14),region===1?white:shellColour)
   }
 }else{
   const n=size(40,23,12)
   const panel=(lo,hi,nv,tone)=>{
      ring(body,n,nv,(a,v)=>{
        const y=mix(lo(a),hi(a),v),q=sample(a,y)
        return [q.p,tint(tone,q.k),q.w]
      },side<0)
   }
   panel(()=>top,split,size(13,8,4),dark)
   panel(split,band,size(5,3,1),white)
   panel(band,elbow,size(24,13,7),shellColour)
   panel(elbow,()=>stop,size(24,13,6),dark)
   if(lod<2){
     stroke(details,size(40,24,12),(t,u)=>{
       const a=tau*t,r=sample(a,elbow(a)+u*1.17,.43)
       return [r.p,r.w]
     },0x2d344e,side>0)
   }
   if(side===1){
      const badge=part('Top / woven tab','detail')
      function tag(u,v,offset){
         const a=.607+1.947*u,y=244.1+16.1*v+1.93*Math.sin(pi*u)
         const q=sample(a,y,offset)
         return [q.p,q.w]
      }
      grid(badge,size(15,9,4),lod===2?1:4,(u,v)=>{
        const edge=!lod&&(u===0||u===1||v===0||v===1)
        const [p,w]=tag(u,v,lod===2?1.76:edge?.75:1.14)
        return [p,edge?0xb77322:tint(0xffbf3d,1.14-.34*v),w,.15]
      })
      if(lod<2)for(const f of [-1,1]){
         for(let i=0;i<2;i++){
           stroke(badge,4,(v,u)=>tag((f===1?.052:.703)+.026*i+.174*v,.425+.171*i+.043*u,1.52),0xffe9ae,true)
         }
      }
   }
 }
 const cuff=part('Top / cuff '+code,'cloth')
 const rails=lod===0?[[0,-2.4],[.018,.13],[.065,.89],[.142,.56],[.4,.48],[.64,.39],[.83,.28],[.935,.84],[.984,.72],[1,.17],[.99,-.91],[.949,-1.18],[.84,-1.72],[.682,-2.3],[.52,-3.6],[.355,-5.3]]
   :lod===1?[[0,-1.2],[.072,.67],[.50,.46],[.87,.38],[.972,.84],[1,-.67],[.85,-1.45],[.68,-2.3],[.49,-3.8],[.355,-5.3]]
   :[[0,.28],[.97,.56],[1,-.61],[.83,-.99],[.64,-2.03],[.355,-5.3]]
 const ribs=size(72,36,12)
 const ribWeight=f=>skin('elbow'+side,'cuff'+side,ramp(.015,.896,f))
 ring(cuff,ribs,rails.length-1,(a,t,i,j)=>{
   const [f,amount]=rails[j],wave=i%2===0&&lod<2&&j<rails.length-1
   const radius=base+(1-f)*1.4+amount+(wave?.235:0)
   const p=opening(a,f,radius)
   const shadow=amount<=-1.8?.22:f<.09||f>.99||amount<0?.59:wave?1.23:.712
   return [p,tint(F?0x733345:0x37384f,shadow*(.965+.12*Math.cos(a))),ribWeight(f)]
 },side<0)
 // Map a square into the recessed return and weld its perimeter to the
 // last ring. This keeps the inside closed with no triangle fan or pole.
 const origin=cuff.count-ribs,n=ribs/4,[end,recess]=rails[rails.length-1]
 const lining=tint(F?0x502232:0x242538,.45),w=ribWeight(end)
 let last
 for(let j=0;j<=n;j++){
   const row=[]
   for(let i=0;i<=n;i++){
     const X=2*i-n,Z=2*j-n,span=Math.max(Math.abs(X),Math.abs(Z))
     const a=span===0?0:pi*.25*(Z===span?X/span+1:X===span?3-Z/span:Z===-span?5-X/span:7+Z/span)
     if(span===n)row.push(origin+Math.round(a*ribs/tau)%ribs)
     else{
       const p=opening(a,end,span/n*(base+(1-end)*1.4+recess))
       row.push(cuff.v(...p,lining,w,{uv:[i/n,j/n],edge:0}))
     }
   }
   if(last)for(let i=0;i<n;i++){
     if(side>0)cuff.q(last[i+1],row[i+1],row[i],last[i])
     else cuff.q(last[i],row[i],row[i+1],last[i+1])
   }
   last=row
 }
}
export function sleeves(kit){for(const side of signs)sleeve(kit,side)}
