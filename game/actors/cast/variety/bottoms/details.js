import {mix,bell,soft,tint,pipe,patch} from '../../bottoms/cut.js'
import {panel} from './panels.js'
import {piece} from './palette.js'

function workroom(ctx){
 const {lod,size,main,accent}=ctx
 const cache=new Map()
 const cloth=(name,dye=0,color=0,material='detail')=>{
    if(!cache.has(name))cache.set(name,piece(ctx,name,material,dye,color))
    return cache.get(name)
 }
 const face=(b,s,n,m,cut,dye)=>{
    patch(b,n,m,(u,v)=>{
       const [h,a,offset]=cut(u,v)
       const {p,weights}=panel(ctx,s,h,a,offset)
       return b.v(...p,dye(u,v),weights)
    },s<0)
 }
 const seam=(s,route,n,color=0x282538,width=.35,extra=.75)=>{
    if(lod===2)return
    const b=cloth('Turned seams and lockstitch')
    const pos=t=>{const [y,a,z]=route(t);return panel(ctx,s,y,a,z??extra)}
    pipe(b,t=>pos(t).p,n,size(4,3),width,width,color,t=>pos(t).weights)
 }
 const rivet=(s,y,a,rad,dist=1.4,c=0xe6ae5f)=>{
    if(lod===2)return
    const b=cloth('Rivets and studs',0,0,'metal')
    const pos=t=>panel(ctx,s,y,a,dist+1.5*t)
    pipe(b,t=>pos(t).p,size(3,1),size(10,6),t=>rad*(.82+.18*Math.sin(Math.PI*t)),
       t=>rad*(.83+.17*Math.sin(Math.PI*t)),(t,v)=>tint(c,.78+.38*t+.15*Math.sin(v)),pos(0).weights,[0,1,0])
 }
 const edgeColor=(base,u,v)=>tint(base,.73+.34*soft(0,.105,Math.min(u,v,1-u,1-v)))
 const panelCloth=(name,tag=1,base=tag===1?main:accent)=>cloth(name,tag,base)
 return {face,seam,rivet,panelCloth,edgeColor,cloth}
}
function band(ctx,h){
 const {F,size,lod,sport,main,formal}=ctx
 const b=h.panelCloth('Tailored waist',1)
 const y=F?352:454.5,length=F?19:10.6
 for(const s of [-1,1]){
   h.face(b,s,size(36,20,10),size(9,5,1),
      (u,v)=>[y+v*length,u*40,lod===2?1.97:.83+1.05*Math.sin(v*Math.PI)],
      (u,v)=>tint(main,.68+.32*Math.sin(v*Math.PI)-.24*bell((v-.84)/.06)+(sport?.11*Math.cos(u*36*Math.PI):0)))
   if(lod===2)continue
   h.seam(s,t=>[y+length-.86,t*40,1.54],size(29,15),0x292636,.42)
   if(sport)continue
   const loops=h.panelCloth('Topstitched belt carriers',1)
   for(const a of F?[6.72,16.7,31.2]:[10.3,19.2,31.4]){
      h.face(loops,s,size(5,2),size(7,4),(u,v)=>[
         y+2.4+(length+1.46)*v,a+1.63*(u-.5)+.26*(v-.5),
         .52+2.73*soft(.03,.18,v)*soft(.97,.77,v)-.51*(2*u-1)**4
      ],(u,v)=>h.edgeColor(main,u,v))
   }
 }
 if(!sport)h.rivet(1,y+length*.55,1.87,3.49,2.31)
 if(F&&formal&&lod<2){
    const tab=h.panelCloth('Waist binding',2)
    h.face(tab,1,size(18,9),size(6,3),(u,v)=>[y+7+10*v+1.5*u,1+12*u,2.25+.8*Math.sin(v*Math.PI)],
       (u,v)=>h.edgeColor(ctx.accent,u,v))
 }
}
function needlework(ctx,h){
 const {size,lod,hem,F,index,formal,wide}=ctx
 const start=F?371:464
 if(lod!==2){
   h.seam(1,t=>[mix(start,F?451:486,t),0],size(18,7),0x302d3e,.46)
   h.seam(1,t=>[mix(start,F?450:485,t),3.22*soft(1,.78,t)],size(18,8),0x353143,.33)
   h.seam(1,t=>[mix(start,F?443:481,t),40],size(16,6))
 }
 const welt=h.panelCloth('Pocket welts',1)
 for(const s of [-1,1]){
    const pos=(u,v)=>[start+1+v*(F?66:79)+4*u,mix(10.12,18.68,v)+1.62*u,.75+1.7*Math.sin(Math.PI*u)]
    h.face(welt,s,size(5,3,1),size(17,7,2),pos,(u,v)=>tint(ctx.main,.52+.92*u-.37*soft(.78,1,u)))
    if(lod===2)continue
    h.seam(s,t=>pos(.08,t),size(17,9),0x222335,.56)
    h.seam(s,t=>pos(.85,t),size(17,9),wide?0xd1ae81:0x82798a,.31)
    h.seam(s,t=>[mix(start,hem-1,t),20],size(54,28),0x292b44,.39)
    if(!lod&&F&&index===1){
       for(const a of [8,12])h.seam(s,t=>[mix(start,452,t),a-.23+.49*t],15,0x354864,.39)
    }
 }
}
function denim(ctx,h){
 const {F,size,lod,main,accent,hem}=ctx
 const roll=h.panelCloth('Turned facing',1)
 for(const s of [-1,1]){
   h.face(roll,s,size(48,24,12),size(9,4,1),
      (u,v)=>[hem-23.1+22.4*v,48*u,.97+.87*Math.sin(v*Math.PI)],
      (u,v)=>tint(main,1.38+.49*soft(.07,.38,v)-.48*soft(.91,1,v)))
   if(lod<2){
     h.seam(s,t=>[hem-20.2,t*48,1.96],size(50,23),0x9b865e,.42)
     if(!lod)h.seam(s,t=>[hem-3.4,t*48,1.95],47,0xd3bf9c,.31)
   }
   if(F){
      const b=h.panelCloth('Rear jet pockets')
      h.face(b,s,size(13,7,3),size(4,2,1),(u,v)=>[421+8*v+3.3*u,27.1+8.5*u,1.13+.94*Math.sin(Math.PI*v)],
        (u,v)=>tint(main,.43+v*.92))
      if(!lod)h.rivet(s,437,31.7,2.47)
      continue
   }
   const rear=h.panelCloth('Canvas shield pockets')
   const shape=(u,v)=>[475+68*v-5*u+10*(1-Math.abs(2*u-1))*v*v,25.1+10.58*u+.55*v,
      1.05+3.15*soft(0,.12,Math.min(u,1-u,v,1-v))]
   h.face(rear,s,size(16,9,4),size(14,7,4),shape,(u,v)=>h.edgeColor(main,u,v))
   if(lod<2){
      for(const v of [.065,.151,.931])h.seam(s,t=>shape(.067+t*.866,v),size(18,9),0xc4a17c,.39)
      if(!lod)for(const u of [.069,.93])h.seam(s,t=>shape(u,.067+t*.866),16,0xe4c193,.31)
      h.rivet(s,483,26.95,1.95,4.33)
      h.rivet(s,479,34.45,1.95,4.33)
   }
 }
 const ribbon=h.panelCloth(F?'Leather watch strap':'Carpenter loop',2)
 const y=F?377:508,s=F?1:-1
 h.face(ribbon,s,size(6,3,2),size(16,8,4),(u,v)=>{
    const d=F?3.46:11.5
    return [y+(F?39:81)*v+3.56*u,(F?8.2:19.38)+u*(F?1.63:3.17)+(F?-.77:2.46)*Math.sin(v*Math.PI),
       1.48+d*Math.sin(v*Math.PI)+.32*Math.sin(u*Math.PI)]
 },(u,v)=>h.edgeColor(accent,u,v))
 h.rivet(s,y+6,F?8.84:21.49,2.12,3.82)
 h.rivet(s,y+(F?37:78),F?8.9:21.37,2.12,3.61)
}
function wrap(ctx,h){
 const {size,lod,hem,F,main,accent}=ctx
 if(!F){
   const welt=h.panelCloth('Jetted rear pocket')
   for(const s of [-1,1]){
      const shape=(u,v)=>[488+9*v-3.6*u,26.26+9.12*u,1.36+.74*Math.sin(v*Math.PI)]
      h.face(welt,s,size(15,7,3),size(4,2,1),shape,(u,v)=>tint(main,.62+.62*v))
      h.rivet(s,503,31.2,2.76)
      h.seam(s,t=>[mix(491,hem-5,t),8],size(45,16),0x825867,.36)
      h.seam(s,t=>[hem-22,t*48,1.35],size(44,20),0x412c3e,.34)
      if(!lod)h.seam(s,t=>[mix(507,hem-6,t),32],37,0x4d3748,.3)
   }
   return
 }
 const facing=h.panelCloth('Wrap flap')
 const shape=(u,v)=>[376+(hem-386)*v-26*v*u-4*(1-v)*u,
    2.15+10.56*u+1.46*v-1.71*v*v,
    .91+2.68*soft(0,.131,Math.min(u,1-u,v,1-v))]
 h.face(facing,1,size(18,9,4),size(30,14,5),shape,(u,v)=>tint(main,
    .61+.19*soft(.04,.19,u)-.19*soft(.85,1,u)-.16*soft(.93,1,v)))
 if(lod<2){
    h.seam(1,t=>shape(.073,.041+.91*t),size(31,15),0x492a39,.58)
    h.seam(1,t=>shape(.061+.87*t,.947),size(23,10),0xdaae80,.46)
    h.seam(1,t=>shape(.934,.046+.9*t),size(29,14),0x492a39,.63)
 }
 const braid=h.panelCloth('Diagonal braid',2)
 const cut=(u,v)=>[371+79*v+3*u,11-8.41*v+1.03*u,(lod===2?6.74:4.81)+.34*Math.sin(Math.PI*u)]
 h.face(braid,1,size(5,3,1),size(17,8,7),cut,(u,v)=>h.edgeColor(accent,u,v))
 for(const s of [-1,1]){
    h.seam(s,t=>[hem-13,48*t,1.12],size(60,22),0x291f34,.43)
    if(lod===0)h.seam(s,t=>[hem-10.5,48*t,1.04],60,0xb58771,.25)
 }
 for(const y of [387,411,435])h.rivet(1,y,3.59,3.7,4.79)
}
function active(ctx,h){
 const {F,size,lod,hem,main,accent}=ctx
 const strip=h.panelCloth('Track inserts',2)
 const tape=h.cloth('Contrast piping',0)
 const start=F?371:464
 for(const s of [-1,1]){
    const inset=(u,v)=>[mix(start,hem-2,v),mix(17.6,14.1,v*v)+u*(2+3.73*v),1.04+.48*Math.sin(Math.PI*u)]
    h.face(strip,s,size(9,5,2),size(21,12,5),inset,(u,v)=>h.edgeColor(accent,u,v))
    h.face(tape,s,size(48,24,12),size(5,2,1),(u,v)=>[hem-7+6.72*v,u*48,1.44+.55*Math.sin(v*Math.PI)],
       (u,v)=>tint(0xfff4db,.93+.09*Math.sin(Math.PI*v)))
    if(lod===2)continue
    h.seam(s,t=>[mix(start,hem-6,t),mix(16.9,13.3,t*t),1.61],size(21,11),0xfff1de,.91)
    h.seam(s,t=>[mix(start,hem-6,t),21.26,1.21],size(18,9),0x273442,.41)
    h.seam(s,t=>[mix(start+7,start+56,t),13.56+4.13*t,1.04],size(13,6),0x25374d,.78)
 }
 if(lod===2)return
 const y=F?363:459
 const center=panel(ctx,1,y,0,7.12)
 pipe(tape,t=>[mix(-7.46,7.46,t),y-.6+1.08*Math.sin(Math.PI*t),center.p[2]-.65*Math.sin(Math.PI*t)],
    size(8,4),size(6,4),1.69,1.45,0xffeed3,center.weights)
 for(const s of [-1,1]){
    h.rivet(s,y,1.35,2.43,2.86,0x826859)
    const pt=t=>panel(ctx,s,y+4+(F?31:37)*t,1.84+1.03*t+.82*Math.sin(t*4.2),7.4-2.82*t)
    pipe(tape,t=>pt(t).p,size(13,6),size(6,4),1.23,.97,0xffeeda,t=>pt(t).weights)
    const loop=t=>panel(ctx,s,y+3+4.67*Math.sin(t*Math.PI*2)-3.2*t,1.14+3.73*Math.sin(t*Math.PI),5.83+1.61*t)
    pipe(tape,t=>loop(t).p,size(19,8),size(5,4),1.12,.87,0xfce8d3,t=>loop(t).weights)
 }
}
export function details(ctx){
 const h=workroom(ctx)
 band(ctx,h)
 if(ctx.sport)active(ctx,h)
 else{
    needlework(ctx,h)
    if(ctx.index===1)denim(ctx,h)
    else wrap(ctx,h)
 }
}
