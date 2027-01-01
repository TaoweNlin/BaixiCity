import {relayBridges} from '../../../assets/character/relay/bridges.js'
import {refineProfile} from './relay03/profile03.js'
import {ornament} from './relay03/portrait-ornaments.js'
import {portraitSurface} from './relay03/portrait-face.js'
import {silkTie} from './relay03/portrait-hair.js'
import {createAzure} from '../qinglan/azure.js'
import {haircut,CityHair} from './strands.js'
import {smoothstep as smooth,lerp} from '@arcforge2/core'
import {bindSkinOrder} from '@arcforge2/animation'

const bell=x=>Math.exp(-x*x)
const patch=(x,y,w,h)=>bell(x/w)*bell(y/h)
function tint(c,i,r,g,b,k=1){
 c.setXYZ(i,lerp(c.getX(i),r,k),lerp(c.getY(i),g,k),lerp(c.getZ(i),b,k))
}
function shade(c,i,r,g=r,b=r){
 c.setXYZ(i,c.getX(i)*r,c.getY(i)*g,c.getZ(i)*b)
}
// Both the skin and the separate makeup and lid shells use the same
// smooth field. Units here are millimetres in the original bind frame.
function facePoint(p,i,x,y,z){
 const w=smooth(16,87,z)
 const jaw=bell((y-1566)/32)*smooth(12,58,Math.abs(x))
 const cheek=patch(Math.abs(x)-43,y-1604,31,18)
 const chin=patch(x,y-1539,19,11)
 const nose=patch(x,y-1606,11,10)
 const bridge=patch(x,y-1617,12,15)
 const lip=patch(x,y-1578,14,6)
 const cupid=patch(x,y-1580,10,2.6)
 const roll=patch(x,y-1574,12,2.35)
 const smile=patch(Math.abs(x)-14,y-1579,7,7)
 const jawline=patch(x,y-1549,32,18)
 const socket=patch(Math.abs(x)-42,y-1637,33,19)
 const x1=x*(1+w*(.028*jaw-.012*socket))
 const y1=y+w*(2.55*chin+.79*smile+.85*cheek+.9*jawline)
 const z1=z+w*(2.35*cheek-1.32*socket-3.25*nose-1.92*bridge+1.32*lip+.71*cupid+
       1.31*roll-1.15*smile+1.15*jawline-2.1*patch(x,y-1567,19,4.6))
 p.setXYZ(i,x1*.001,y1*.001,z1*.001)
}
function complexion(g,ink){
 const {position:p,color:c}=g.attributes
 for(let i=ink?128:0;i<p.count;i++){
   const x=1000*p.getX(i),y=1000*p.getY(i),z=1000*p.getZ(i),u=Math.abs(x)
   facePoint(p,i,x,y,z)
   if(ink){
     const k=i>=9477?i-9349:i
     if(i>=18826){
       if(i<19354)shade(c,i,.87,.61,.69)
       continue
     }
     if(k>=7299&&k<8900){
       const a=(x-Math.sign(x)*43.08)/12.35,b=(y-1637.4)/14.7
       const r=Math.hypot(a,b),angle=Math.atan2(b,a)
       const streak=(.5+.5*Math.cos(angle*31+1.6*Math.sin(angle*13)))*bell((r-.71)/.18)
       const amber=bell((r-.64)/.11)*smooth(-.9,.15,-b)
       const pool=patch(a,b+.71,.64,.33)
       shade(c,i,1.05+.21*amber,.87+.13*amber+.116*streak,.81+.27*streak)
       tint(c,i,1.08,.872,.28,pool*.57)
       const spark=patch(a-.681,b+.42,.122,.103)+patch(a+.43,b-.284,.092,.082)+.63*patch(a+.7,b+.45,.088,.081)
       tint(c,i,1.49,1.32,.89,Math.min(1,1.38*spark))
     }else if(k>=8900&&k<9195){
       shade(c,i,.57,.55,.81)
     }else if(k>=9336){
       tint(c,i,1,.57,.27,.53)
     }else if(k>=1756&&k<2012){
       tint(c,i,.018,.051,.103,.76)
     }else if(k>=880&&k<1466){
       const lash=smooth(1647,1656,y)
       p.setY(i,p.getY(i)+lash*.00157)
       p.setX(i,p.getX(i)+Math.sign(x)*.0014*smooth(69,81,u))
       shade(c,i,.88,.78,.92)
     }else if(k>=128&&k<656)shade(c,i,.74,.68,.93)
     continue
   }
   const front=smooth(18,83,z)
   const side=smooth(38,91,u)*bell((y-1608)/56)
   const blush=patch(u-45,y-1603,24,12)
   const warm=patch(u-48,y-1620,31,8)
   const rim=patch(u-56,y-1592,17,8)
   const lip=patch(x-1,y-1577,17,3.65)
   const jaw=smooth(1574,1543,y)
   const underEye=patch(u-44,y-1616,23,3.5)
   const highlight=patch(x-2,y-1574,6,1.14)+.39*patch(x+1,y-1612,3,6)
   const nose=patch(x+1,y-1602,6,3.2)
   const temple=patch(u-63,y-1640,16,26)
   shade(c,i,1-.03*side,1-.134*side-.085*jaw,.984-.091*side-.059*jaw)
   tint(c,i,1.07,.29,.32,(.25*blush+.11*warm+.116*temple+.165*nose)*front)
   tint(c,i,.93,.203,.237,lip*.327*front)
   tint(c,i,1.13,.97,.939,front*(.136*rim+.116*underEye+.69*highlight))
   tint(c,i,1.11,.904,.837,.118*front*patch(x,y-1602,46,44))
 }
 portraitSurface(g,ink)
}
// Keep soles and finger pivots fixed. Taper the shoe upper into the
// toe box and trim the balloon sleeve around its own long axis.
function tailoring(g,led){
 ornament(g,led)
 if(!led)silkTie(g)
 const {position:p,color:c}=g.attributes
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=Math.abs(x)
   const s=Math.sign(x)
   if((!led&&i>=10731&&i<22131)||(led&&i>=232&&i<616)){
     const v=smooth(1.421,1.226,y)*(1-smooth(.152,.211,1.218-y))
     const seam=(1.458-y)*.466+.121
     p.setXYZ(i,x-(x-s*seam)*.078*v,y,z-(z-.012)*.081*v)
     if(!led){
       const cuff=i<16431?i-14959:i-20659
       if(cuff>=0&&cuff<432)shade(c,i,.78,.82,.87)
       if(cuff>=1296)shade(c,i,1.13,.91,.64)
     }
   }
   if(led)continue
   if(i>=53536&&i<55216){
     const rim=smooth(1.63,1.579,y)
     const base=smooth(.110,.086,u)
     const pin=smooth(1.639,1.599,y)
     p.setXYZ(i,x-s*(.0018+.0069*base+.0029*pin+.0053*smooth(.095,.074,u)),y+.00132,z+.0025+.0113*base*pin)
     shade(c,i,1-.111*rim,1-.46*rim,1-.412*rim)
   }
   if(i<360){
      const jaw=smooth(1.452,1.529,y)
      const cast=jaw*(.961+.039*smooth(.012,.053,z))
      p.setX(i,x*(1-.085*bell((y-1.535)/.036)))
      shade(c,i,1-.226*cast,1-.526*cast,1-.534*cast)
   }
   if(i>=360&&i<2172){
     const w=bell((y-1.195)/.058)
     p.setX(i,x*(1-.047*w))
     shade(c,i,.92+.11*w,.923+.1*w,1.01)
   }
   if(i>=2172&&i<10731){
     const shadow=bell((y-1.475)/.018)*smooth(.145,.047,u)
     shade(c,i,1.013-shadow*.17,1-shadow*.21,.991-.12*shadow)
   }
   if(i>=22131&&i<25606){
     const shadow=bell((y-1.125)/.024)
     shade(c,i,1.03-.23*shadow,1.02-.203*shadow,1.062-.17*shadow)
   }
   if(i>=29010&&i<53536){
     const centre=.111+(.037+z)*.041
     const w=smooth(-.02,.164,z)*smooth(.017,.054,y)
     p.setX(i,x-(x-s*centre)*.098*w)
     const line=smooth(.046,.031,y)*smooth(.018,.034,y)
     shade(c,i,1.-.1*line,1.-.08*line,1.-.045*line)
   }
   if(i>=59050){
     const k=(i-59050)%3104
     if(k>=2110&&k<2218)tint(c,i,.069,.108,.19,.69)
     if(k>=2326&&k<2806&&(k-2326)%120>=60)shade(c,i,1.16,1.26,1.51)
     if(k>=290&&k<442)shade(c,i,.83,.84,.91)
   }
 }
}
const {FlightSkin,skinBuffers}=createAzure({HairRig:CityHair,compiledLinks:true})
let ready=false
export class CitySkin extends FlightSkin{
 constructor(){
   if(!ready){
     for(const {kind,g,fold} of skinBuffers()){
       if(kind==='hair')haircut(g)
       if(kind==='face'||kind==='trim')complexion(g,kind==='trim')
       if((kind==='paint'&&!fold)||kind==='led')tailoring(g,kind==='led')
     }
     const component=id=>skinBuffers().find(b=>b.kind===id).g
     refineProfile(component('face'),component('trim'))
     ready=true
   }
   super()
   this.bridges=relayBridges(this)
   bindSkinOrder(this.skeleton,'bxDrawJoints')
   this.hairRig.bindTemples(skinBuffers().find(b=>b.kind==='hair').g,this.skeleton)
   // Match the depth-contact volumes to the trainer and kneeling knee.
   // They use the existing contact pass and the same skinned pose.
   this.plants=['Right','Left'].map(side=>{
      const bone=tag=>this.skeleton.bones.find(b=>b.name===side+tag)
      const knee=bone('KneeVolume'),shoe=bone('Foot')
      const cap=[-.024,0,.016,.061,.024,0,.016,.061]
      cap.skip=true;knee.userData.contactVolume=cap
      return {cap,shoe}
   })
 }
 set(pose,...args){
   super.set(pose,...args)
   const load=pose.coverFit||0
   this.bridges.solve(Math.max(load,pose.strideFit||0))
   for(const [i,{cap,shoe}] of this.plants.entries()){
      const leg=i?pose.left:pose.right
      cap.skip=!load||!leg||leg.knee.y>.28
      if(load){
        const volume=shoe.userData.contactVolume??=[0,-.043,-.041,.068,0,-.043,.171,.074]
        const toe=Math.min(1,Math.max(0,((leg?.pitch||0)-6)/54))
        volume[6]=.169+.024*toe
        volume[7]=.079-.012*toe
      }else if(shoe.userData.contactVolume)shoe.userData.contactVolume=null
   }
 }
}
