import {Vector3} from 'three'
const V=(...a)=>new Vector3(...a),tau=Math.PI*2
const up=V(0,1,0),east=V(1,0,0)
// Four rounded sepals, faint radiating veins, and a tiny fertile centre.
// This occupies the fourth cell of the shared 4 x 4 foliage atlas.
export function hydrangeaMask(g,r){
 g.save();g.translate(128,128);g.rotate(-Math.PI/2)
 for(let k=0;k<4;k++){
   g.save();g.rotate(k*Math.PI*.5)
   const length=106+r()*4
   g.beginPath();g.moveTo(0,0)
   g.bezierCurveTo(-32,-13,-55,-62,-38,-87)
   g.bezierCurveTo(-29,-102,-11,-length,1,-length+3)
   g.bezierCurveTo(31,-length-1,44,-83,42,-67)
   g.bezierCurveTo(44,-40,21,-12,0,0)
   const tint=g.createLinearGradient(-4,7,9,-length)
   tint.addColorStop(0,'#d6c8c4')
   tint.addColorStop(.227,'#d6c6d3')
   tint.addColorStop(.721,'#fcf3ef')
   tint.addColorStop(.97,k%2?'#fffdf9':'#fff5f8')
   g.fillStyle=tint;g.fill()
   g.save();g.clip()
   for(let i=-6;i<=6;i++){
     const x=i*7.52
     g.lineWidth=i===0?1.57:.612+.471*r()
     g.strokeStyle=i===0?'#fefbeee1':'#9a668151'
     g.beginPath();g.moveTo(0,-2)
     g.bezierCurveTo(1+x*.263,-19,x*1.17,-51,x*.75,-102)
     g.stroke()
     if(i===0)continue
     g.strokeStyle='#fffde898';g.lineWidth=.85
     g.beginPath();g.moveTo(0,-5);g.quadraticCurveTo(x*.714,-46,x*.89-2,-95);g.stroke()
   }
   const glare=g.createRadialGradient(-17,-77,8,-19,-76,64)
   glare.addColorStop(0,'#fff8efaf');glare.addColorStop(.88,'#f8fbff07')
   g.fillStyle=glare;g.fillRect(-56,-112,112,112)
   g.restore();g.restore()
 }
 g.fillStyle='#fef7de';g.beginPath();g.arc(0,0,12.1,0,tau);g.fill()
 for(let i=0;i<7;i++){
   const a=tau*i/7,dx=Math.cos(a),dy=Math.sin(a)
   g.strokeStyle='#cab378';g.lineWidth=.91
   g.beginPath();g.moveTo(dx*5,dy*5);g.lineTo(dx*16,dy*16);g.stroke()
   g.fillStyle=i%2?'#fff8b4':'#ebd991'
   g.beginPath();g.arc(dx*16,dy*16,2.7,0,tau);g.fill()
 }
 g.restore()
}
const n=V(),u=V(),v=V(),normal=V(),q=V(),m=V(),hub=V()
const rims=[
 [[-.486,.46,.145],[-.503,.817,.256],[-.291,1.06,.38],[.034,1.075,.287],[.339,.992,.421],[.479,.796,.357]],
 [[0,1.161,.32],[.761,.756,.507]],
 [[-.89,.87,.247]]
].map(shape=>{
 const list=[]
 for(let i=0;i<4;i++){
   const a=i*Math.PI*.5,c=Math.cos(a),s=Math.sin(a)
   for(const [x,y,h] of shape)list.push([y*c-x*s,y*s+x*c,h,i])
 }
 return list
})
// Each blossom is a short cup with a separate normal from the corymb.
// The major tints are vertex colours, so all cultivars share a material.
function floret(dst,o,axis,proxy,radius,strong,roll,color,light,lod){
 n.copy(axis)
 u.crossVectors(Math.abs(n.y)>.873?east:up,n).normalize().applyAxisAngle(n,roll)
 v.crossVectors(n,u)
 normal.copy(proxy).multiplyScalar(.69).addScaledVector(n,.52).normalize()
 const k=dst.P.length/3,outline=rims[lod]
 const cusp=(strong?.609:1.036)+.182*Math.cos(roll*2.583)
 const base=.875
 const red=color[0]*light,green=color[1]*light,blue=color[2]*light
 dst.point(o,normal,base,base,red*.853,green*.83,blue*.891)
 for(let i=0;i<outline.length;i++){
   const [x,y,h,j]=outline[i],s=.982+.096*Math.sin(j*2.447+roll)
   const w=h*cusp+.094*Math.sin(roll+3.221*j)
   q.copy(o).addScaledVector(u,x*radius*s).addScaledVector(v,y*radius*s).addScaledVector(n,radius*w)
   m.copy(normal).addScaledVector(u,x*.322).addScaledVector(v,y*.322).normalize()
   const f=1.033+.056*Math.cos(1.927*j+roll)
   dst.point(q,m,base+x*.102,base+y*.102,red*f,green*f,blue*f)
   dst.F.push(k,k+i+1,k+(i+1)%outline.length+1)
 }
 if(lod||!strong)return
 // Raised central bud. A low rim shades the cream pearl.
 const bud=dst.P.length/3
 hub.copy(o).addScaledVector(n,radius*.137)
 dst.point(hub,n,.875,.875,.969,.933,.553)
 for(let i=0;i<6;i++){
   const a=i*tau/6,x=Math.cos(a),y=Math.sin(a)
   q.copy(o).addScaledVector(u,x*.138*radius).addScaledVector(v,y*.138*radius).addScaledVector(n,.032*radius)
   m.copy(n).addScaledVector(u,x*.694).addScaledVector(v,y*.694).normalize()
   dst.point(q,m,.875+.008*x,.875+.008*y,.804,.679,.24)
   dst.F.push(bud,bud+i+1,bud+(i+1)%6+1)
 }
}
const coast=[
 [[.408,.541,.921],[.583,.561,.973],[.613,.706,.993],[.551,.649,.921],[.831,.815,.98]],
 [[.976,.421,.516],[1,.591,.682],[.911,.527,.661],[1,.685,.718],[1,.774,.757]],
 [[.901,.883,.711],[.806,.891,.669],[.972,.938,.832],[1,.944,.868],[.789,.905,.734]],
 [[.762,.601,.842],[.906,.673,.818],[.972,.769,.851],[.736,.686,.944],[.88,.762,.93]]
]
export function corymb(dst,origin,R,angle,seed,lod,swatch,support,stemTip){
 const a=V(),b=V(),axis=V(),offset=V(),calyx=V(),base=V(),at=V()
 const r=seed,colors=coast[swatch%4]
 const tilt=.14+.471*r(),phase=tau*r()
 axis.set(Math.cos(angle)*tilt,1,Math.sin(angle)*tilt).normalize()
 a.crossVectors(axis,east).normalize();b.crossVectors(axis,a)
 const amount=lod===2?8:lod===1?22:(R>.1?57:38)
 const size=R*(lod===2?.691:lod===1?.384:R>.1?.244:.301)
 const fill=.731+r()*.279
 base.copy(stemTip)
 const pedicels=[]
 for(let i=0;i<5;i++){
   const t=i*tau/5+phase
   const junction=origin.clone().addScaledVector(a,.411*R*Math.cos(t)).addScaledVector(b,.407*R*Math.sin(t))
      .addScaledVector(axis,-.044*R)
   if(lod<2)support(dst,base,junction,.0033,.615,lod)
   pedicels.push(junction)
 }
 for(let j=0;j<amount;j++){
   const y=1.-(j+.32+r()*.361)*1.348/amount
   const turn=phase+2.39996323*j+.246*r()
   const l=Math.sqrt(Math.max(0,1.-y*y))
   const x=l*Math.cos(turn),z=l*Math.sin(turn)
   const radial=R*(.864+.197*r()+.091*Math.sin(3*turn+phase))
   offset.copy(a).multiplyScalar(x*radial).addScaledVector(b,z*radial*.932)
   offset.addScaledVector(axis,y*radial*fill)
   at.copy(origin).add(offset)
   offset.normalize()
   const pedicel=Math.round((turn-phase)*5/tau)%5
   if(lod<2)support(dst,pedicels[pedicel],at,.00113+.00068*r(),.74,lod)
   calyx.copy(offset).addScaledVector(axis,.457+r()*.337)
     .addScaledVector(a,(r()-.5)*.442).addScaledVector(b,(r()-.5)*.449).normalize()
   const tone=(.707+.172*y)*(.845+.212*r())
   const open=r()>.284
   floret(dst,at,calyx,offset,size*(.816+.341*r())*(open?1.118:.881),open,turn+1.316*r(),r.pick(colors),tone,lod)
 }
}
