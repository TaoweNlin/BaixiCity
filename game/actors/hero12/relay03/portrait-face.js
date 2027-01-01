import {Vector3} from 'three'
import {lerp,smoothstep as ramp} from '@arcforge2/core'

const G=x=>Math.exp(-x*x)
const spot=(x,y,a,b)=>G(x/a)*G(y/b)

// One local field for face and ink. Blend shapes are displacements, so
// each corrected lid and each view target is evaluated on the full shape
// and then made relative to the new neutral point.
function shape(out,x,y,z){
 const side=Math.sign(x),u=Math.abs(x)
 const front=ramp(-6,92,z)
 const socket=front*ramp(4,23,u)*ramp(92,68,u)*ramp(1596,1619,y)*ramp(1692,1667,y)
 const lid=socket*ramp(1677,1656,y)
 const jaw=front*G((y-1553)/15)
 const cheek=front*spot(u-62,y-1590,33,25)
 const eyeHeight=(y-1637.52)*.166
 const brow=spot(u-43,y-1670,28,10)
 const dip=spot(x,y-1568,12,4.1)
 const point=spot(x,y-1604,10.7,6.65)
 const ridge=spot(x,y-1620,10.8,14)
 const cupid=spot(x,y-1579,12,5.4)
 const tip=spot(x,y-1546,19,12)
 const lip=spot(u-16,y-1579,8,5)
 const lift=13.4-2.87*G((y-1554)/18)+1.2*G((y-1578)/13)
 const offset=lift+5.93*point+1.9*ridge+.38*cupid-.76*dip+1.09*tip+3.8*spot(x,y-1612,9,6.8)
 const X=x*(1+.072*jaw+.052*cheek)+side*socket*(1.24+.96*ramp(46,76,u))
 const under=14.6*ramp(115,55,z)*ramp(-8,27,z)*ramp(1536,1568,y)*ramp(1619,1570,y)
 const smile=.91+3.19*G((y-1578)/21)+2.8*G((y-1605)/13)
 const Y=y+lid*eyeHeight+socket*3.12+.88*brow*front+front*(4.56*spot(x,y-1606,13,12)+1.52*lip+.18*tip+smile)+under+1.34*socket*ramp(49,75,u)
 const Z=z+offset*front+socket*3.35+cheek*.67
 return out.set(X*.001,Y*.001,Z*.001)
}

function amber(c,i,part,x,y){
 const dx=(x-Math.sign(x)*42.99)/11.83,dy=(y-1637.54)/14.68
 const r=Math.hypot(dx,dy)
 const theta=Math.atan2(dy,dx)
 if(part>=7299&&part<8900){
   const ring=G((r-.6)/.071)*ramp(.28,-.36,dy)
   const inner=spot(dx,dy+.2,.5,.28)
   const glow=spot(dx-.11,dy+.705,.47,.225)
   const lace=G((r-.72)/.177)*(.41+.59*Math.cos(theta*21+1.8*Math.sin(theta*7)+r*4))
   const spark=spot(dx+.366,dy-.281,.102,.076)+.88*spot(dx-.688,dy+.373,.102,.071)
   const bokeh=spot(dx-.11,dy+.83,.071,.045)+.61*spot(dx+.53,dy+.653,.074,.042)
   const amber=ramp(.16,-.53,dy)
   c.setXYZ(i,c.getX(i)*(.79+.204*amber+.127*lace)+.089*inner+.194*glow+.136*ring+spark+.82*bokeh,
     c.getY(i)*(.79+.17*amber+.18*lace)+.048*inner+.092*glow+.14*ring+.92*spark+.67*bokeh,
     c.getZ(i)*(.84+.13*lace)+.012*ring+.063*glow+.79*spark+.34*bokeh)
 }else if(part>=8900&&part<9195){
   const shine=spot(dx+.092,dy-.15,.17,.175)
   c.setXYZ(i,.036+.066*shine,.009+.03*shine,.014+.035*shine)
 }else if(part>=128&&part<656||part>=880&&part<1466){
   const rim=G((y-1654)/3.9)
   c.setXYZ(i,.037+.054*rim,.012+.005*rim,.018+.007*rim)
 }else if(part>=1756&&part<2012)c.setXYZ(i,.056,.049,.113)
 else if(part>=2012&&part<6146){
   c.setXYZ(i,c.getX(i)*1.017,c.getY(i)*1.016,c.getZ(i)*1.014)
 }
}
export function portraitSurface(g,ink){
 const {position:p,color:c}=g.attributes
 const point=new Vector3(),rest=new Vector3()
 for(let i=ink?128:0;i<p.count;i++){
   const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
   shape(rest,x,y,z)
   for(const delta of g.morphAttributes.position){
     const dx=delta.getX(i),dy=delta.getY(i),dz=delta.getZ(i)
     if(dx===0&&dy===0&&dz===0)continue
     shape(point,x+1000*dx,y+1000*dy,z+1000*dz).sub(rest)
     delta.setXYZ(i,point.x,point.y,point.z)
   }
   p.setXYZ(i,rest.x,rest.y,rest.z)
   if(ink&&i<18826){
     const part=i>=9477?i-9349:i
     if(part>=6146){
       const pupil=part>=8900&&part<9195
       const width=pupil?.206:.12,height=pupil?.228:.078
       p.setX(i,rest.x+.001*width*(x-42.98*Math.sign(x)))
       p.setY(i,rest.y+.001*height*(y-1637.54)-.00094)
       const glass=spot(Math.abs(x)-43,y-1637.5,12,14)
       p.setZ(i,rest.z-.00024*width*(Math.abs(x)-43)+.00047*glass)
     }
     amber(c,i,part,x,y)
   }else if(ink&&i<19354){
     c.setXYZ(i,c.getX(i)*1.32+.057,c.getY(i)*1.064+.003,c.getZ(i)*1.084+.008)
   }
   if(!ink){
     const blush=spot(Math.abs(x)-49,y-1601,32,17)*ramp(27,102,z)
     c.setXYZ(i,lerp(c.getX(i),1.035,.046*blush),c.getY(i)+.047*blush,c.getZ(i)+.009*blush)
   }
 }
}
