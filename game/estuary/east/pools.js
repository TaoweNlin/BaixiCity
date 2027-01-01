// Surveyed outdoor teaching water and acoustic garden. The teaching rail is
// set inside the plot, leaving the nonslip route open around its full length.
import {PI,turn,Pad,seq,arc,mix,boundary,offset,rounded,outline,edge,pipe,steel,ink,blue,sea,azure,mist,frost,sun,coral,light} from './skin.js'
import {Mark,amber,chalk,edgeBlue,gravel,pool,wash,joint} from './marking.js'
import {skinWater,shoreStep,bollard,lifesaver,tube} from './harbour-water.js'
import {tender} from './lifeboat.js'
import {sign} from './livery.js'
const sand=0xe1ccb0,plank=0xd39b5e,cold=0x0c7090,ceramic=0xf3efe6,night=0x164373
function fence(p,lod,w){
 p.solid(0,0,w+.04,.143,1.239,0,'school.guard')
 p.box(0,1.246,0,w+.048,.078,.082,steel,'metal')
 if(lod===2){
   for(const x of [-.46,-.23,0,.23,.46])p.box(x*w,.792,0,.098,.956,.093,ivory,'metal')
   return
 }
 const n=Math.ceil(w/1.731)
 for(let i=0;i<n;i++){
    const x=w*(i/n-.5)
    p.rod(x,.778,0,.047,.991,mist,'metal')
    if(!lod){
       p.box(x,.401,0,.288,.16,.259,blue,'metal')
       p.rod(x,1.246,0,.076,.109,sun,'lit')
    }
 }
 for(const y of [.635,.922])p.box(0,y,0,w,.039,.036,blue,'metal')
}
const ivory=0xe1eaea
function accessGate(b,lod,w){
 b.solid(0,0,w,.187,1.239,0,'school.gate')
 for(const s of [-1,1]){
    b.box(s*(w*.5-.044),.749,0,.109,.931,.138,blue,'metal')
    b.box(0,.82+s*.293,.052,w-.177,.094,.095,amber,'paint')
 }
 if(lod===2)return
 for(const s of [-1,1])b.box(s*(w*.5-.12),.815,.048,.057,.651,.094,steel,'metal')
 b.line([-w*.382,.569,.053],[w*.382,1.066,.052],.031,chalk,'metal',true)
 b.box(-w*.5+.148,1.103,.121,.16,.163,.113,ink,'metal')
 b.rod(w*.5-.144,.867,.058,.052,.824,mist,'metal')
}
function floatWalk(b,lod){
 // A segmented training pontoon, cleats and two nylon lines with visible sag.
 const q=b.at(-8.673,0,-.621)
 q.box(0,.311,0,2.127,.403,11.953,blue,'rubber')
 q.box(0,.541,0,2.147,.146,11.929,plank,'wood')
 q.box(-1.343,.429,1.892,1.418,.231,1.843,mist,'grate',0,0,.117)
 q.solid(0,0,2.046,11.947,.588,0,'school.pontoon')
 if(lod===2)return
 for(const s of [-1,1]){
   q.box(s*1.065,.483,0,.117,.203,11.772,sea,'rubber')
   for(let i=-3;i<=3;i++)q.box(s*1.113,.512,i*1.818,.079,.138,.526,ivory,'rubber')
 }
 const pad=new Pad()
 for(const sign of [-1,1]){
    const z=sign*4.087
    bollard(q,.814,z,.623,lod)
    const rope=seq(lod?5:11,t=>[.815+1.596*t,.936+.043*t-.23*Math.sin(PI*t),z-sign*(sign<0?.968:2.616)*t])
    tube(pad,rope,.031,0xf2d094,'rubber',6)
 }
 pad.commit(q)
 if(!lod){
    for(let i=-22;i<=22;i++){
       q.box(0,.611,.26*i,1.968,.037,.241,i%3?0xd7a067:0xe0a971,'wood')
       for(const s of[-1,1])q.box(s*.894,.637,.26*i,.103,.013,.036,steel,'metal')
    }
    for(let i=-2;i<=2;i++)q.box(-1.332,.564,1.902+i*.343,1.384,.031,.118,blue,'rubber',0,0,.119)
 }
}
function lineBuoys(b,lod){
 for(const x of [-1.071,3.053,7.251]){
    if(lod===2){b.box(x,.306,0,.136,.089,20.811,x>4?coral:sea,'paint');continue}
    b.box(x,.311,0,.026,.024,20.824,steel,'rubber')
    for(const s of [-1,1]){
       b.box(x,.449,10.42*s,.331,.198,.276,blue,'metal')
       b.line([x,.307,s*10.179],[x,.467,s*10.423],.036,ink,'rubber')
    }
    const n=lod?22:39
    for(let i=0;i<n;i++){
       const z=(i/(n-1)-.5)*20.017
       const c=Math.abs(z)>7.483?0xff6239:i%4<2?frost:azure
       if(lod)b.box(x,.347,z,.168,.129,.674,c,'rubber')
       else b.rod(x,.349,z,.099,.382,c,'rubber',PI/2)
    }
 }
}
export function training(b,item,lod){
 const m=new Mark(lod),pad=new Pad(),loop=outline(item)
 const p=b.at(item.x,0,item.z)
 const curb=offset(loop,-1.781),water=offset(loop,-2.047)
 m.panel(loop,gravel,.012)
 m.band(offset(loop,-.209),.145,chalk,.023,0,true)
 m.band(offset(loop,-1.235),.189,amber,.027,0,true)
 if(lod<2){
   for(const s of [-1,1]){
      for(let i=-11;i<=11;i++){
         m.block(s*11.255,i,.787,.055,joint,.016)
         m.block(i,s*11.712,.054,.838,joint,.016)
      }
      m.bar(s*11.275,0,4.914,.539,.258,chalk,.024,PI/2)
      m.block(s*4.921,11.714,2.185,.746,edgeBlue,.024)
      m.stencil(s<0?'A1':'A2',s*4.921,11.718,.519,0,chalk,.042)
   }
 }
 m.commit(p)
 pad.ledge(curb,.022,.341,.553,ceramic,'stone')
 pad.ledge(curb,.205,.059,.574,cold,'paint')
 pad.ledge(curb,.362,.054,.574,mist,'metal')
 pad.ledge(offset(curb,-.167),.409,.021,.139,sea,'lit')
 pad.wall(offset(curb,-.267).reverse(),.021,.392,cold,'tile')
 pad.commit(p)
 skinWater(p,water,.31)
 for(const {a,c,l,yaw,u,v} of boundary(curb)){
    const wall=p.at(a[0],0,a[1],yaw)
    let centre=0
    if(Math.abs(v)<.1)centre=((a[1]<0?1.209:5.119)-a[0])*u
    else if(a[0]<0)centre=(1.271-a[1])*v
    if(!centre)fence(wall.at(l*.5),lod,l)
    else{
       const width=Math.abs(v)<.1?1.403:1.865
       const left=centre-.5*width,right=centre+.5*width
       fence(wall.at(left*.5),lod,left)
       accessGate(wall.at(centre),lod,width)
       fence(wall.at((l+right)*.5),lod,l-right)
    }
 }
 for(const s of [-1,1]){
    const x=6.331*s
    lifesaver(p.at(x,.033,-10.713*s,s>0?PI:0),lod)
    p.solid(x,-10.713*s,.912,.398,1.776,0,'school.life')
 }
 if(lod<2){
    shoreStep(p,pad,lod,1.209,-10.227,.403,PI)
    shoreStep(p,pad,lod,5.119,10.297,.403,0)
    const gate=p.at(-.289,0,10.741)
    gate.box(0,1.011,.031,2.678,.618,.116,blue,'metal')
    sign(gate,'marine',0,1.013,.104,2.41,.564)
    sign(gate,'marine',0,1.013,-.052,2.41,.564,PI)
 }
 lineBuoys(p,lod)
 floatWalk(p,lod)
 tender(p,lod)
}

function wing(p,lod){
 const pad=new Pad(),n=lod===2?17:27
 const steps=lod===2?2:lod?4:9
 for(let i=0;i<n;i++){
    const u=i/(n-1)
    const x=mix(-10.679,10.679,u),z=1.229*Math.sin(1.72*PI*u+.381)
    const H=1.008+3.101*Math.exp(-((u-.335)**2)/.0317)+1.862*Math.exp(-((u-.784)**2)/.0149)
    const P=(t,s,k)=>{
       const width=(lod===2?.182:.127)*(1-.469*t),span=(1.186-.79*t)*(.84+.228*Math.cos(u*PI))
       const dx=.569*t**2*Math.cos(PI*u-.91)
       const dz=.91*t*t*Math.sin(2*PI*u)+.561*Math.sin(PI*t)
       return [x+dx+s*width,.438+H*t-k*.116*t,z+dz+k*span]
    }
    const A=seq(steps,t=>P(t,-1,1)),B=seq(steps,t=>P(t,1,1))
    const C=seq(steps,t=>P(t,1,-1)),D=seq(steps,t=>P(t,-1,-1))
    pad.strip(A,B,i%5===0?sea:ceramic,'coat',true)
    pad.strip(B,C,i%3?0x4baed2:0xf2a440,'metal',true)
    pad.strip(C,D,frost,'coat',true)
    pad.strip(D,A,i%3?mist:azure,'metal',true)
    pad.face(A.at(-1),B.at(-1),C.at(-1),D.at(-1),frost,'metal')
    if(lod!==2){
       p.box(x,.466,z,.489,.42,2.614,night,'grate')
       p.box(x,.671,z,.477,.076,2.59,light,'lit')
       if(!lod){
          const q=seq(steps,t=>P(t,-.51,1.017))
          tube(pad,q,.018,light,'lit',5,[0,0,1])
          for(const d of [-1,1])p.rod(x,.683,z+1.146*d,.137,.093,steel,'metal')
       }
    }
 }
 pad.commit(p)
 p.solid(0,.23,22.036,4.37,3.405,.121,'garden.echo')
}

export function acoustic(b,item,lod){
 const p=b.at(item.x,0,item.z)
 const loop=outline(item),edgeLoop=offset(loop,-1.542)
 const pad=new Pad(),m=new Mark(lod)
 m.panel(loop,sand,.012)
 m.band(offset(loop,-.161),.094,pool,.022,0,true)
 m.band(offset(loop,-.857),.117,chalk,.021,0,true)
 m.commit(p)
 pad.ledge(edgeLoop,.017,.344,.854,steel,'stone')
 pad.ledge(edgeLoop,.281,.071,.912,light,'lit')
 pad.ledge(edgeLoop,.346,.154,1.043,ceramic,'stone')
 pad.wall(offset(edgeLoop,-.476).reverse(),.039,.443,night,'tile')
 pad.commit(p)
 skinWater(p,offset(edgeLoop,-.422),.362)
 for(const {a,c,l,yaw}of boundary(edgeLoop)){
    const q=p.at((a[0]+c[0])*.5,0,(a[1]+c[1])*.5,yaw)
    q.solid(0,.009,l+.057,.974,.487,0,'garden.edge')
    if(l<5||lod===2)continue
    const n=Math.floor(l/5.091)
    for(let k=0;k<n;k++){
       const x=((k+.5)/n-.5)*l
       q.box(x,.524,.119,3.685,.081,.698,plank,'wood')
       q.box(x,.484,-.269,3.773,.083,.091,blue,'metal')
       if(!lod){
          for(let j=0;j<5;j++)q.box(x,.573,(j-2)*.136+.119,3.674,.038,.118,j%2?0xd58e4e:0xe5a965,'wood')
          for(const s of [-1,1])q.box(x+1.474*s,.61,.162,.132,.147,.802,mist,'metal')
       }
    }
 }
 // Low submerged light circles reflect the positions of the polished fins.
 const circles=new Mark(lod)
 for(const [x,z,r]of [[-8.437,1.06,3.033],[.488,-.116,4.873],[8.81,-.52,2.759]]){
    circles.rim(x,z,r,.126,chalk,.066)
    if(lod<2)circles.rim(x,z,r*.888,.178,edgeBlue,.068)
 }
 circles.commit(p)
 wing(p,lod)
}
