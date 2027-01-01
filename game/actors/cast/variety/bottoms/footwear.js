import {mix,tau,tint,soft,bell,profile,list,join,patch,pipe,signPow,closeArc} from '../../bottoms/cut.js'
import {shoe,soleMesh} from '../../bottoms/sole.js'
import {piece} from './palette.js'

// Each style owns its upper, welt and fastening. Reuse the measured last
// and contact points below the welt so all four soles take identical steps.
const recipes={
 loafer:{rubber:0x322934,foam:0x5a4142,welt:0xb5917b,upper:0x473646,trim:0x664755,lining:0x241e29,light:0xd6a57a},
 strap:{rubber:0x302c44,foam:0xf4dfd0,welt:0x99756b,upper:0x624050,trim:0xffe9d7,lining:0x30263c,light:0xf4dbc0},
 hiker:{rubber:0x292c39,foam:0xc8bdae,welt:0x4b4553,upper:0x423d47,trim:0xb87742,lining:0x252332,light:0xffe5ae},
 canvas:{rubber:0x33445d,foam:0xfff4de,welt:0x99a1af,upper:0x3a647c,trim:0xfff2d7,lining:0x293747,light:0xfdf9ee}
}
function last(ctx,s){
 const core=shoe(ctx.kit,s),{F,at,weights}=core
 const style=ctx.shoe,tall=style==='hiker',lace=tall||style==='canvas',strap=style==='strap'
 const c={...recipes[style]}
 if(tall&&F)Object.assign(c,{upper:0x31394e,trim:0x37607a,foam:0xdbe2dd,welt:0xa5aec1})
 else if(style==='loafer'&&!F)Object.assign(c,{upper:0x332e3e,trim:0x4a4353,foam:0x494251})
 const rise=F?100:88
 const name=(s<0?'R':'L')+' trainer '
 const part=(label,kind='cloth',dye=0,base)=>piece(ctx,name+label,kind,dye,base)
 // A new tongue height, sidewall curvature and toe shape for each cut.
 const section=z=>{
    const {peak:P,w:W,base,n:N}=core.section(z)
    const ankle=soft(-43,-30,z)*soft(48,18,z)
    const instep=bell((z-18)/17)
    const toe=soft(24,52,z)*soft(88,70,z)
    let peak=P,w=W,n=N
    if(tall){
       peak+=ankle*(F?10:5)+instep*(F?10:3)+toe*.86
       w*=1+.048*ankle
       n+=.24
    }else if(lace){
       peak-=5*instep+1.31*toe
       w*=1-.037*instep
    }else if(strap){
       peak-=12*instep+3.12*toe
       w*=1-.039*toe
       n-=.16
    }else{
       peak-=9.68*instep+1.88*toe
       w*=1-.048*toe
       n+=.36
    }
    return {peak,w,base,n}
 }
 const surface=(x,z)=>{
   const {w,base,peak,n}=section(z)
   return base+(peak-base)*Math.max(0,1-Math.abs(x/w)**n)**(1/n)
 }
 const lateral=(h,z)=>{
   const {w,base,peak,n}=section(z)
   return w*Math.max(.0001,1-Math.abs((h-base)/(peak-base))**n)**(1/n)
 }
 const cord=(b,path,n,r,k,dye,up=[0,-1,0],loop=false,segments=ctx.size(6,4,3))=>{
   const position=t=>core.pos(...path(t))
   const joints=t=>{const [,h,z]=path(t);return weights(h,z)}
   pipe(b,position,n,segments,r,k,dye,joints,up,loop)
 }
 const col={...core.col,base:c.foam,tire:c.rubber,welt:c.welt}
 return {...core,part,section,surface,lateral,col,style,lace,tall,strap,rise,c,cord,ctx}
}
function base(o){
 const {ctx,c,lod,size,part,section,s,tip,at,lace,strap,tall}=o
 soleMesh(o)
 // The formal shoes have a solid heel instead of the atlas' exposed core.
 const sole=ctx.kit.parts.at(-1)
 if(!o.F&&!lace)for(let j=0;j<sole.colors.length;j+=3){
    if(sole.colors[j]>.54&&sole.colors[j+2]<.25)sole.colors.splice(j,3,...tint(c.welt,.78))
 }
 const b=part('Upper body','cloth',1,c.upper)
 const rim=[]
 const cap=patch(b,size(22,12,6),size(38,19,8),(u,v)=>{
    const z=mix(-45.5,tip,.5-.5*Math.cos(Math.PI*v))
    const {peak,base,w,n}=section(z)
    const a=Math.PI*u,f=Math.cos(a),x=-w*signPow(f,2/n)
    const h=base+(peak-base)*Math.abs(Math.sin(a))**(2/n)
    const edge=soft(8,.5,h-base)
    const gloss=bell((z-65)/11)*bell((x+6)/12)
    let color=tint(c.upper,.81+.2*Math.sin(a)+.36*gloss-.28*edge-.16*bell((z-16)/14))
    if(lod===2){
       if(z>65||Math.abs(f)>.69&&z<-12)color=tint(c.trim,.93)
       if(Math.abs(f)<.71&&z>10&&z<46)color=tint(lace?c.light:c.trim,.92)
    }
    const id=at(b,x,h,z,color)
    if(!v)rim.push(id)
    return id
 },s<0)
 closeArc(b,rim,s<0)
 closeArc(b,cap,s>0)
 if(lod===2&&!tall)return
 const lining=part('Quarter collar','detail')
 const center=o.F?-13:-10,n=size(32,16,8)
 const rows=tall?[
    [41,21.2,24.1,c.upper],[54,22.6,24.8,c.upper],[59,23.8,25,c.trim],
    [64,23.5,24.2,c.trim],[70,22.2,23.6,c.trim],[o.rise-12,22.4,23.9,c.upper],
    [o.rise-8,23.4,25.6,c.trim],[o.rise-3,23.4,25,c.trim],[o.rise-.7,22.3,24,c.trim],
    [o.rise,21.7,23.3,c.upper],[o.rise-.6,19.7,21.9,c.lining],[o.rise-9,17.3,19.7,c.lining]
 ]:[
    [41,19.6,23.4,c.upper],[50,20.7,24,c.upper],[54,20.8,23.9,c.trim],
    [56,19.8,23.2,c.upper],[56.6,18.9,22.4,c.lining],[53.6,16.4,19.4,c.lining]
 ]
 let prev
 for(const [j,[height,width,d,color]] of rows.entries()){
    if(lod===2&&j!==0&&j!==4&&j!==8)continue
    if(lod===1&&j%2&&j!==rows.length-1)continue
    const row=list(n,i=>{
       const a=tau*i/n,l=Math.sin(a),f=Math.cos(a)
       const h=height+(tall?(3.47*f-2.2*l*l):10.47*f*f)
       return at(lining,width*l,h,center+f*d,tint(color,.91+.18*soft(0,.96,f)))
    })
    if(prev)join(lining,prev,row,s>0)
    prev=row
 }
}
function quarter(o){
 const {part,s,size,at,section,lateral,c,tall,lace,strap,lod}=o
 const b=part('Quarter yoke','detail',2,c.trim)
 for(const sign of [-1,1]){
    const end=tall?37:lace?47:strap?19:22
    patch(b,size(19,10),size(8,4),(u,v)=>{
       const z=mix(-42,end-(tall?10.22:7.63)*v,u),{base,peak}=section(z)
       const low=base+2.16+(tall?5.4:6.2)*bell((z-5)/12)
       const high=tall?mix(57,37,soft(-5,37,z))+4.64*bell((z-16)/7):
          lace?mix(51,32,u)+7*bell((z-25)/14):strap?mix(47,40,u):mix(52,38,u)
       const h=mix(low,Math.min(peak-.42,high),v)
       const w=lateral(h,z)+1.05+.19*Math.sin(v*Math.PI)
       return at(b,sign*w,h,z,tint(c.trim,.78+.21*v-.23*soft(.75,1,v)+.06*Math.sin(3*u)))
    },s*sign<0)
 }
 const heel=part('Heel stiffener','detail')
 patch(heel,size(24,10),size(8,4),(u,v)=>{
   const l=u*2-1,ratio=Math.abs(l)
   const z=mix(-45.5,-20,ratio**1.94)
   const bottom=o.sole(z)[3]-1.01
   const h=mix(bottom,(tall?57.6:52.9)-10.1*ratio**3,v)
   const rise=3.3*soft(38,57.6,h)*soft(.79,0,ratio)
   const x=Math.sign(l)*(lateral(h,z+rise)+1.76)*soft(0,.194,ratio)
   return at(heel,x,h,z+rise-1.86*soft(.88,.15,ratio),tint(c.upper,.83+.27*v))
 },s<0)
 if(tall){
   const loop=part('Pull tab','detail',2,o.ctx.accent)
   const contour=profile([[0,46,-44.1],[.28,66,-42.5],[.53,o.rise-1,-40.3],[.72,o.rise+3,-38.8],[.86,o.rise+2,-35.2],[1,o.rise-4,-33]])
   o.cord(loop,t=>{const [h,z]=contour(t);return [0,h,z]},size(16,8),1.7,4.96,o.ctx.accent,[1,0,0],false,size(8,6))
 }
}
function topBand(o,b,z0,z1,width,pad,col,skew=0){
 const {size,s,at,surface}=o
 patch(b,size(24,12),size(8,4),(u,v)=>{
    const x=(2*u-1)*width,z=mix(z0,z1,v)+x*skew+.93*(2*u-1)**2
    const h=surface(x,z)+mix(pad,.13,soft(.83,1,Math.abs(2*u-1)))+.59*Math.sin(Math.PI*v)
    return at(b,x,h,z,tint(col,.81+.24*Math.sin(Math.PI*v)-.18*Math.abs(x/width)**4))
 },s<0)
}
function loafer(o){
 const {part,cord,c,size,surface,at,s,lod,strap}=o
 const apron=part('Stitched apron','detail',1,c.upper)
 const front=(x,z)=>surface(x,z)+1.13
 const apronPoint=(u,v)=>{
   const radius=(strap?21.6:20.3)*(1-.13*soft(.76,1,v))
   const x=(2*u-1)*radius
   const z=mix(strap?40:25,81-9.8*(2*u-1)**2,v)
   return [x,front(x,z),z]
 }
 patch(apron,size(20,10),size(18,9),(u,v)=>{
    const p=apronPoint(u,v)
    return at(apron,...p,tint(c.upper,1.06+.23*bell((u-.34)/.16)*bell((v-.72)/.34)-.2*(2*u-1)**4))
 },s<0)
 const binding=part('Moccasin binding','detail')
 const welt=strap?0xe7ccb1:0xb59372
 for(const edge of [0,1])cord(binding,t=>apronPoint(edge,t),size(17,7),.93,.86,welt)
 cord(binding,t=>apronPoint(t,1),size(22,11),.93,.86,welt)
 const belt=part('Instep bridge','detail',2,c.trim)
 topBand(o,belt,strap?19:21,strap?30:38,20.2,2.42,c.trim,strap?-.36:.05)
 const bit=part('Snaffle','metal')
 const gold=strap?0xf3bf74:0xe7b568
 const place=(x,z,pad)=>[x,surface(x,z)+pad,z]
 if(strap){
    topBand(o,belt,29,34.8,19.7,2.72,c.trim,.39)
    const ring=t=>place(12+3.93*Math.sin(t*tau),20.8+4.7*Math.cos(t*tau),4.83)
    cord(bit,ring,size(20,10),1.38,.97,gold,[0,-1,0],true)
    cord(bit,t=>place(12-6*t,21.6,5.68),size(5,2),.89,.85,gold)
 }else{
    for(const sign of [-1,1]){
       const ring=t=>place(sign*(7.01+4.64*Math.cos(t*tau)),29.5+4.1*Math.sin(t*tau),4.51)
       cord(bit,ring,size(20,10),1.24,1.19,gold,[0,-1,0],true)
    }
    cord(bit,t=>place(7.7*(2*t-1),29.7,5.6),size(9,5),1.31,1.13,gold)
 }
 if(lod===0){
    const seam=part('Heel backstay','detail',2,c.trim)
    patch(seam,6,10,(u,v)=>{
      const x=10.8*(u-.5),z=-48.43+6.77*v*v+.76*(2*u-1)**2
      const h=mix(34.6,62.9,v)
      return at(seam,x,h,z,tint(c.trim,.78+.34*v-.29*(2*u-1)**6))
    },s<0)
    const thread=part('Apron stitch','detail')
    for(const u of [.059,.941])for(let j=0;j<9;j++){
       const path=t=>{const [x,h,z]=apronPoint(u,.13+(j+.69*t)*.089);return [x,h+.25,z]}
       cord(thread,path,2,.29,.41,0xc4a484,[0,-1,0],false,4)
    }
 }
}
function sports(o){
 const {part,cord,c,size,surface,section,at,s,lod,tall,tip,ctx}=o
 const toe=part('Curved toe cap','detail')
 const shield=tall?0x343647:c.trim
 const toeFront=patch(toe,size(22,12),size(12,6),(u,v)=>{
    const a=u*Math.PI,across=Math.cos(a)
    const z=mix((tall?70:68)-(tall?27:11)*Math.abs(across)**3,tip,v)
    const {w,peak,base,n}=section(z)
    const pad=mix(.71,1.28,soft(0,.21,v))
    const x=-(w+pad)*signPow(across,2/n)
    const h=base+(peak-base+pad)*Math.sin(a)**(2/n)
    const shade=.99+.13*Math.sin(a)-.27*soft(.12,0,v)-.25*soft(.85,1,v)
    return at(toe,x,h,z+pad*soft(tip-6,tip,z),tint(shield,shade))
 },s<0)
 closeArc(toe,toeFront,s>0)
 const tongue=part('Tongue and throat','detail')
 const leather=tall?c.trim:c.lining
 const top=(x,z)=>surface(x,z)+2.54+1.59*soft(32,14,z)
 patch(tongue,size(8,4),size(18,10),(u,v)=>{
    const x=(2*u-1)*(12.4-1.46*v),z=mix(6,56,v)
    return at(tongue,x,top(x,z),z,tint(leather,1.09-.42*Math.abs(x/12)**3-.29*v))
 },s<0)
 const eye=part('Eye stays','detail',2,c.trim),tracer=part('Lace','detail')
 for(const sign of [-1,1]){
    patch(eye,size(6,3),size(19,8),(u,v)=>{
       const x=sign*(9.86+7.1*u)*(1-.105*v)
       const z=mix(7+3.6*u,55,v)
       return at(eye,x,surface(x,z)+2.64+.69*Math.sin(u*Math.PI),z,tint(c.trim,.79+.31*Math.sin(u*Math.PI)))
    },s*sign<0)
 }
 const start=tall?12:16,runs=tall?6:5
 const heel=tall?0xefc266:0xebc696
 const hardware=lod===0?part('Grommets','metal'):null
 const eyelet=(sign,i,t)=>{
    const x=sign*(12.9-.26*i)*(2*t-1)
    const z=start+(53-start)*(i+t)/runs
    const amount=soft(.016,.217,t)*soft(.978,.83,t)
    const h=mix(surface(x,z)+3.14,top(x,z)+(sign>0?2.55:1.47),amount)
    return [x,h,z]
 }
 for(const sign of [-1,1]){
    for(let i=0;i<runs;i++){
       if(lod&&sign<0)continue
       cord(tracer,t=>eyelet(sign,i,t),size(10,6),1.35,.85,c.light,[0,-1,0],false,size(5,4))
       if(hardware){
          const [x,,z]=eyelet(sign,i,0)
          const pin=t=>[x,surface(x,z)+2.61+t*1.16,z]
          cord(hardware,pin,1,1.64,1.81,heel,[0,0,1],false,8)
       }
    }
 }
 const loop=tall?15.3:20.1
 for(const side of [-1,1]){
    const path=t=>{
       const wave=Math.sin(Math.PI*t),curl=Math.sin(tau*t)
       const x=side*(1.6+17.1*wave),z=loop+7.1*wave+3.11*curl
       const h=Math.max(top(0,loop)+3.03-7.05*wave+3.34*curl,top(x,z)+2)
       return [x,h,z]
    }
    cord(tracer,path,size(18,8),1.49,1.03,c.light,[0,-1,0],false,size(5,4))
 }
 cord(tracer,t=>[6*(t-.5),top(0,loop)+3.8,loop],size(5,2),3.36,2.75,c.light)
 if(tall){
    const latch=part('Ankle clasp','detail',2,ctx.accent)
    for(const sign of [-1,1]){
       patch(latch,size(13,7),size(5,2),(u,v)=>{
          const z=mix(-29+1.16*v,7-3.46*v,u),q=(z+(o.F?13:10))/24.8
          const h=o.rise-16.8+6.51*v+2.72*u
          return at(latch,sign*(23.66+1.14*Math.sin(Math.PI*v))*Math.sqrt(Math.max(.1,1-q*q)),h,z,tint(ctx.accent,.68+.35*v))
       },s*sign<0)
    }
 }else{
    const pip=part('Side binding','detail',2,ctx.accent)
    for(const sign of [-1,1])patch(pip,size(18,8),size(5,3),(u,v)=>{
       const z=mix(-26+4.14*v,42-7.29*v,u),h=38.4+5.8*v+6*Math.sin(Math.PI*u)-7*u
       return at(pip,sign*(o.lateral(h,z)+1.82),h,z,tint(ctx.accent,.79+.26*v))
    },s*sign<0)
 }
}
export function footwear(ctx){
 for(const side of [-1,1]){
    const o=last(ctx,side)
    base(o)
    if(ctx.lod===2)continue
    quarter(o)
    if(o.lace)sports(o)
    else loafer(o)
 }
}
