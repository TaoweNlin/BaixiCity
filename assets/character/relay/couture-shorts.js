import {line as legSize} from './legs.js'
import {hipFolds} from './couture-folds.js'
import {smoothstep as ramp,lerp,clamp} from '@arcforge2/core'
import {bell,patch,tone,normals,retire,atlas,V} from './couture-tools.js'

const lowRing=i=>i>=22669&&i<23149?22669:i>=23644&&i<24124?23644:0
const buckle=27001
// Keep the original fold height over the thighs and release the top
// of the panel under a lowered waistband, pocket trim and buckle.
const rise=4.4
const level=y=>y+28.1*ramp(1032,1144,y)-(28.1-rise)*ramp(1085,1158,y)
const gold=0xffa340,cloth=0x4b4e7e

// Match the knit waist to the skirt of the cropped jacket. Tuck the
// lower overlap under the belt at its real, forward-offset centre.
function liner(g){
  const {position:p,color:c,skinWeight:w,skinIndex:j}=g.attributes
  for(let i=360;i<2172;i++){
    const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
    const tuck=ramp(1241,1173,y)
    const below=ramp(1168,1076,y)
    const seam=i>=1176&&i<1776
    const front=ramp(87,115,z)
    const rx=1-.137*tuck-.23*below+.074*bell((y-1220)/31)
    const rz=.987-.162*tuck-.43*below
    const gathering=patch(Math.abs(x)-43,y-1217-.24*x,37,6)
       +.77*patch(Math.abs(x)-51,y-1195+.13*x,20,6)
    const fold=1+.024*gathering
    // Let the knit meet the belt before turning back inside it.
    const wrap=ramp(1271,1255,y)*ramp(1129,1167,y)
    const turn=.11-.018*bell((y-1235)/7)+.029*ramp(1214,1189,y)
    const nx=x*rx*fold*(1+turn*wrap)
    const nz=35+(z-35)*rz*fold*(1+.096*wrap*ramp(1223,1191,y))
    p.setXYZ(i,nx*.001,y*.001,nz*.001)
    if(y<1268){
      const weight=ramp(1268,1214,y)
      const share=(j.getX(i)===1?w.getX(i):j.getY(i)===1?w.getY(i):0)
      const root=lerp(share,1,weight)
      j.setXYZW(i,1,2,0,0);w.setXYZW(i,root,1-root,0,0)
    }
    // The return ends inside the belt and stays clear of the moving hips.
    if(y<1182+rise){
      p.setY(i,(1182+rise+(y-1182-rise)*.082)*.001)
    }
    const light=1-.29*bell((y-1260)/15)-.15*bell((y-1210)/13)
        +.049*bell((x+34)/26)*front-.16*gathering
    tone(c,i,seam?0x40446f:i>=2088?0x272747:0x454976,.84,light)
  }
  normals(g,360,1176)
}

// Reshape the waistband, webbing, buckle and belt loops in the same
// pattern space so that the metal trim keeps a small stand-off.
function belt(g,i,led=false){
  const {position:p,color:c}=g.attributes
  let x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
  const clasp=led||i>=buckle
  if(clasp){
    x*=1.12
    y=1162+(y-1158.7)*.951
    z+=.6
  }else{
    const up=ramp(1146,1190,y)
    const band=i>=26222&&i<26564
    const edge=i>=26564&&i<26735
    const r=1.025-.006*up
    x*=r*1.022
    z=32+(z-32)*r
    y=1163+(y-1167)*.765
    if(edge)y-=1.2
    tone(c,i,band?0x3a384b:edge?0x34354c:0x28263d,.91,1+.093*bell((x+58)/36))
  }
  p.setXYZ(i,x*.001,(y+rise)*.001,z*.001)
}

export function fitRelayShorts(g){
  liner(g)
  const {position:p,color:c,finish}=g.attributes
  for(let i=22131;i<24124;i++){
    const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
    const u=Math.abs(x),side=Math.sign(x)
    const rowStart=lowRing(i)
    const row=Math.floor((i-rowStart)/48),k=(i-rowStart)%48
    const hip=ramp(1120,983,y)
    const back=ramp(13,-74,z),front=ramp(23,104,z)
    const body=ramp(1156,1078,y)
    const close=ramp(910,996,y)
    const sidePanel=ramp(102,158,u)*ramp(1114,1024,y)
    const kick=patch(u-114,y-1027-.52*(u-114),23,9)
    const pleat=patch(u-66,y-979-.30*(u-50),57,7.1)
    const lower=patch(u-44,y-971+.19*(u-20),40,6.7)
    const pinch=patch(u-11,y-976,18,27)
    const seam=patch(u,y-1026,4.3,95)
    const surface=front*(2.1*pleat-1.13*lower-.91*kick-1.6*pinch)
    const ease=hip*.007+sidePanel*.019
    const nx=x*(1+ease)+side*sidePanel*bell((y-956)/14)*1.6
    const drape=front*(2.25*hip-6.4*body*close)
    const seat=(11.6*body+7.2*bell((y-996)/61)+3.1*patch(u-97,y-1061,61,62))*back
    let nz=z+surface+drape-seat+3.5*front*patch(u-94,y-1040,46,29)
    let ny=y,newX=nx
    if(rowStart){
      const lowerY=p.getY(rowStart+7*48+k)*1000
      const notch=Math.max(0,1-Math.abs(k-24)/1.31)
      const flare=ramp(0,24,k)*ramp(48,24,k)
      const delta=6.2*flare-1.2+(34.5*notch-2.2)*ramp(18,22,k)*ramp(30,26,k)
      const next=p.getY(rowStart+k)*1000+(row===0?7*notch:0)
      newX-=side*notch*(5.1+8.3*ramp(0,5,row))
      newX*=1-.31*ramp(15,4,u)*ramp(0,4,row)
      const p7=lowerY+delta
      const p4=p7+13.8
      if(row<4)ny=lerp(next,p4,[0,.296,.54,.777][row])
      else if(row<=7)ny=p7+[13.8,11.9,1.5,0][row-4]
      else ny=p.getY(rowStart+7*48+k)*1000+(row===8?.4:3.7)
    }
    if(rowStart&&row>7){
      const medial=ramp(52,6,u)
      newX-=side*medial*(row===8?1.71:5.52)
    }
    if(rowStart){
      // Draw the hidden medial return along the actual thigh. Excess
      // fabric behind the inseam otherwise swings into the opposite
      // leg while the pelvis unwinds through a crossover.
      const [centre,rx,axis,rz]=legSize(ny)
      const dx=side*newX-centre,dz=nz-axis
      const rho=Math.hypot(dx/rx,dz/rz)
      const fold=ramp(1,-38,z)*ramp(100,52,u)*ramp(0,1.26,row)
      const scale=lerp(1,Math.min(1,1.076/rho),fold)
      newX=side*(centre+dx*scale)+side*fold*ramp(0,16,u)*ramp(95,50,u)*7.8
      nz=axis+dz*lerp(1,scale,.14)
    }
    p.setXYZ(i,newX*.001,ny*.001,nz*.001)
    // Support the pocket with the femur as it rises. Keep the waistband
    // on the pelvis and leave the other leg free to pass underneath.
    const coverage=ramp(1166,1034,y)*ramp(-11,42,z)*ramp(0,32,u)*ramp(179,146,u)
    const hipSlide=(.218*bell((y-1137)/32)+.088*patch(y-1146,z-60,19,38))
       *ramp(42,79,u)*ramp(-47,-6,z)*ramp(1162,1146,y)*ramp(117,80,z)
       +.211*patch(y-1085,z+19,58,52)*ramp(46,104,u)
    if(coverage+hipSlide>.0001){
      const j=g.attributes.skinIndex,w=g.attributes.skinWeight
      const bone=side<0?9:17
      let thigh=0
      for(let c=0;c<4;c++)if(j.getComponent(i,c)===bone)thigh=w.getComponent(i,c)
      const topPanel=patch(u-102,y-1033,69,31)
      const waistband=.17*patch(u-84,y-1104,54,20)*ramp(40,86,z)
      const outerPanel=.26*patch(u-154,y-1003,16,28)*bell((z-35)/29)
      const target=Math.max(Math.min(.966,coverage*(.922-.173*topPanel)+waistband+outerPanel+hipSlide),thigh)
      if(target>thigh){
        j.setXYZW(i,1,bone,0,0)
        w.setXYZW(i,1-target,target,0,0)
      }
    }
    const pleatBack=patch(u-46,y-976-.235*u,38,9.4)*back
    const blend=1-.19*pleatBack-.31*bell((y-1151)/16)-.123*seam-.26*pinch-.135*lower*front
        +.116*pleat*front-.065*kick+.052*front*bell((y-1069)/55)
        +.069*back*bell((y-1004)/42)-.057*body*sidePanel
    const line=ramp(1057,1148,y)
    const opening=74+61.2*(1-line)+4.6*(1-line)**2
    const pocket=bell((u-opening)/10)*ramp(1039,1068,y)*ramp(1168,1146,y)
    const shade=.51*bell((y-1152)/14)+.21*pocket+.16*back*seam
    finish.setW(i,clamp(shade+.06*back+.06*sidePanel,0,1))
    const edge=rowStart&&row>=7
    tone(c,i,edge?0x22223b:cloth,.84,blend)

  }
  for(let i=25606;i<27193;i++)if(i<26735||i>=27001)belt(g,i)
  retire(g,i=>(i>=24124&&i<25606)||(i>=27193&&i<27385)||(i>=26735&&i<27001))
  hipFolds(g)
  // Shape the outer panel after laying out the pleats. That keeps
  // the existing edge split order and all garment indices intact.
  for(let i=22131;i<25606;i++){
    const x=p.getX(i)*1000,u=Math.abs(x)
    const y=p.getY(i)*1000,z=p.getZ(i)*1000
    if(y<1040&&z<0){
      const ease=5.25*ramp(1016,943,y)*ramp(-4,-95,z)*ramp(34,69,u)
      // Blend the rear centre panel into the two leg openings.
      const round=ramp(-93,-113,z)*ramp(936,967,y)
        *((2.21*bell((y-988)/9.4)+2.14*bell((y-1004)/11.2)
             +.66*bell((y-1017)/7.7))*ramp(85,46,u)
            -2.07*patch(u-80,y-989,18.4,9)
            -1.96*bell((y-973)/16.4)*ramp(36,76,u))
      p.setZ(i,(z+ease+round)*.001)
    }
    if(u<=124)continue
    const give=2.2*patch(y-1004,z-31,34,32)*ramp(124,159,u)
    p.setX(i,(x+Math.sign(x)*give)*.001)
  }
  gussetWeights(g)
  crossover(g)
  for(let i=22131;i<25606;i++)p.setY(i,level(p.getY(i)*1000)*.001)
  supportPanel(g)
  fitPleats(g)
  for(let i=22131;i<25606;i++){
    const x=p.getX(i)*1000,y=p.getY(i)*1000
    const ease=2.09*ramp(949,912,y)*ramp(23,5,Math.abs(x))
    if(ease>.002)p.setX(i,.001*(x+Math.sign(x)*ease))
  }
  normals(g,22131,25606)
  backNormals(g)
}

export function shortsLamps(g,i){
  if(i>=704&&i<768){belt(g,i,true);tone(g.attributes.color,i,0xffb447,.73)}
  if(i===831)retire(g,k=>k>=616&&k<704||k>=768&&k<832)
}

function ribbons(cut,surface,side){
  for(let k=0;k<3;k++){
    const c=k<2?0xfaefff:0x47defc
    cut.patch(8,2,(u,v)=>{
      const x=side*(104+3.36*k-21.8*(u-.5)+3.35*(v-.5))
      const y=1047-13.2*k+14.3*(u-.5)+5.31*(v-.5)
      surface.vertex(cut,x,level(y),c,2.76,1,'glass')
    },side>0,false)
  }
  const line=(u,v,offset,tone,depth)=>{
    const x=side*(74+61.2*u+4.6*u*u-4.2*Math.sin(Math.PI*u)+offset+v)
    const y=1150-93.6*u+11.5*u*u
    surface.vertex(cut,x,level(y),tone,depth)
  }
  cut.patch(30,3,(u,v,k)=>line(u,(v-.5)*2.3,0,k===3?0x616789:0x272843,1.2+Math.sin(Math.PI*v)*.45),side<0,false)
  cut.patch(12,3,(u,v,k)=>line(.475+u*.154,(v-.5)*4.18,-.42,k===3?0xffbf63:gold,2.75),side<0,false)
}

function closure(cut,surface){
  for(const side of [-1,1]){
    cut.patch(22,2,(u,v,k)=>{
      const x=(side<0?-2.4:20.5*(1-ramp(.81,1,u)))-1.65*(v-.5)
      const y=1148-143*u
      surface.vertex(cut,x,level(y),k===1?(side<0?0x28293f:0x434569):0x5a5f8a,1.71)
    },true,false)
  }
}

function rearBadge(cut,surface){
  const pt=(x,y)=>V(x,level(y),surface.locate(x,level(y),-1).z)
  const centre=pt(-46,1118)
  const u=pt(-70,1118).sub(pt(-22,1118)).normalize()
  const n=u.clone().cross(pt(-46,1126).sub(pt(-46,1110))).normalize()
  const v=n.clone().cross(u)
  const point=d=>centre.clone().addScaledVector(n,d)
  cut.plate(point(.42),u,v,65,25,3.72,5.2,0x444561,0x171d30)
  cut.plate(point(4.3),u,v,50.4,13.1,1.35,4.6,0x1a233d,0x273550)
  cut.plate(point(5.7),u,v,43.6,9.2,.79,4,0x50edff,0x177894)
}

// Roll the four keepers over the top and under the bottom edge. The
// lower return tucks inside the belt instead of hovering beside it.
function beltLoops(cut,g){
  const band=atlas(g,25606,26735)
  const rows=[[1146,-9],[1143,-4],[1142,2],[1143,4.8],[1147,5.4],[1155,5.2],[1167,5.1],[1175,5],[1181,4.6],[1183,1],[1181,-4],[1176,-9]]
  const edge=[[-8,-2],[-7,0],[-5.6,.4],[-4.7,.65],[4.7,.65],[5.6,.4],[7,0],[8,-2]]
  for(const face of [1,-1])for(const sign of [-1,1]){
    cut.patch(edge.length-1,rows.length-1,(u,v,k)=>{
      const [y,r]=rows[k]
      const i=Math.round((edge.length-1)*u)
      const [dx,b]=edge[i]
      const x=sign*((face>0?68:58)+.218*(1162-y))+dx*.872
      const bottom=band.locate(x,1152+rise,face),top=band.locate(x,1178+rise,face)
      const depth=lerp(bottom.z,top.z,ramp(1147,1184,y))
      const bright=face>0?0xf8f0ff:0x40414f
      const tone=i<=1||i>=6?0x1d1c31:i===3||i===4?bright:face>0?0xc5c1d5:0x383742
      cut.vertex(V(x,y+rise,depth+face*(r+b)),tone,'metal')
    },face<0,false)
  }
}

export function shortsDetails(cut,g){
  const surface=atlas(g,22131,25606)
  cut.bone=1
  ribbons(cut,surface,-1)
  ribbons(cut,surface,1)
  closure(cut,surface)
  rearBadge(cut,surface)
  rearSeam(cut,surface)
  beltLoops(cut,g)
  hem(cut,g)
  gussets(cut,g)
}

// The two colours meet on the seam, at duplicate boundary vertices.
// Copying each opening's position and bone palette keeps the woven
// binding coincident as the knee swings through the side vent.
function hem(cut,g){
  const {position:p,skinIndex:j,skinWeight:w}=g.attributes
  for(const [start,side] of [[22669,-1],[23644,1]])for(const back of [0,1]){
    const orange=side>0
    const pigment=orange?[0x572f3b,0xb34525,0xff8a28,0xff9d31,0xe65525,0x202039]:[0x383759,0xadaaca,0xf3f2ff,0xfbf8ff,0xe8e6f8,0x282640]
    cut.patch(24,5,(u,v,row)=>{
      const theta=Math.round(u*24)+24*back
      const ring=[4,4,5,6,6,7][row]
      const i=start+ring*48+(theta%48)
      const pt=V().fromBufferAttribute(p,i).multiplyScalar(1000)
      const n=V(pt.x-side*85,0,pt.z-9).normalize()
      pt.addScaledVector(n,[.22,1.02,1.5,1.46,1.15,.55][row])
      pt.y+=[.91,.38,.2,.24,-.72,-.39][row]
      cut.seams?.push({index:cut.p.length/3,weights:[[i,1]],type:'binding'})
      cut.vertex(pt,pigment[row])
      for(let k=0;k<4;k++){
        cut.j[cut.j.length-4+k]=j.getComponent(i,k)
        cut.w[cut.w.length-4+k]=w.array[4*i+k]
      }
    },side>0,false)
  }
}

function rearSeam(cut,surface){
  cut.patch(2,34,(u,v,k)=>{
    const x=(u-.5)*2.87
    surface.vertex(cut,x,level(1000+149*v),u===.5?0x32344f:0x464972,1.11,-1)
  },true,false)
}
function gussets(cut,g){
  const {position:p}=g.attributes
  for(const [start,side,bone] of [[22669,-1,9],[23644,1,17]]){
    cut.bone=bone
    cut.patch(4,4,(u,v)=>{
      const i=start+6*48+22+Math.round(4*u)
      const pt=V().fromBufferAttribute(p,i).multiplyScalar(1000)
      pt.x-=side*(4.6+1.4*v)
      pt.y=lerp(954,pt.y+3,v)
      cut.vertex(pt,v<.19?0x282943:0x373856)
    },side<0,false)
  }
}

function backNormals(g){
  const {position:p,normal:n}=g.attributes
  const smooth=V(),field=V()
  for(let i=22131;i<24124;i++){
    const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
    const weight=ramp(-31,-84,z)*ramp(116,59,Math.abs(x))*ramp(1026,987,y)
    if(weight<=0)continue
    smooth.set(x/161,-.20*ramp(1001,917,y),-.95).normalize()
    field.fromBufferAttribute(n,i).lerp(smooth,weight*.87).normalize()
    n.setXYZ(i,field.x,field.y,field.z)
  }
}

// Let the fly follow the two thighs together under seated compression.
// The taper blends out before the belt and the turned leg openings.
function gussetWeights(g){
  const {position:p,skinWeight:w,skinIndex:j}=g.attributes
  for(let i=22131;i<25606;i++){
    const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000,u=Math.abs(x)
    if(y<965||y>1152||u>76||z<38)continue
    const blend=ramp(76,22,u)*ramp(965,988,y)*ramp(1152,1108,y)*ramp(38,75,z)
    if(blend<.0019)continue
    let right=0,left=0
    for(let k=0;k<4;k++){
      const bone=j.getComponent(i,k)
      if(bone===9)right+=w.getComponent(i,k)
      if(bone===17)left+=w.getComponent(i,k)
    }
    const pull=.453*ramp(1155,1057,y)+.257*ramp(1063,970,y)+.089*ramp(0,55,u)
       +.117*patch(u-35,y-1107,18,27)
    const side=clamp(x/72,-1,1)
    const rw=Math.round(lerp(right,pull*(1-side)*.5,blend)*255)
    const lw=Math.round(lerp(left,pull*(1+side)*.5,blend)*255)
    // Keep each quantized skin weight tuple normalized exactly.
    j.setXYZW(i,1,9,17,0)
    w.array[4*i]=255-rw-lw
    w.array[4*i+1]=rw
    w.array[4*i+2]=lw
    w.array[4*i+3]=0
  }
}

// The back of the opening travels a shorter distance than its front.
// Keep some load on the seat and pass the inseam load to both thighs.
function crossover(g){
  const {position:p,skinWeight:w,skinIndex:j}=g.attributes
  for(let i=22131;i<25606;i++){
    const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
    if(y>1010||Math.abs(x)<.001)continue
    const fly=.109*patch(x,y-951,23,23)*ramp(28,59,z)
    const seam=.207*patch(x,y-940,14,23)*bell((z-8)/36)
             +.039*patch(x,y-934,15,29)*bell((z-10)/33)
    const seat=.166*ramp(1008,951,y)*ramp(-9,-89,z)*ramp(26,59,Math.abs(x))
    if(Math.max(fly+seam,seat)<.0019)continue
    const self=x<0?9:17,other=x<0?17:9
    let own=0,across=0
    for(let k=0;k<4;k++){
      if(j.getComponent(i,k)===self)own+=w.array[4*i+k]
      if(j.getComponent(i,k)===other)across+=w.array[4*i+k]
    }
    const share=Math.min(own,Math.round(255*(fly+seam)))
    own=Math.max(0,own-share-Math.round(255*seat))
    across+=share
    j.setXYZW(i,self,other,1,0)
    w.array[4*i]=own
    w.array[4*i+1]=across
    w.array[4*i+2]=255-own-across
    w.array[4*i+3]=0
  }
}
// The pocket, facing and waist seam rotate as a continuous panel.
function supportPanel(g){
  const {position:p,skinWeight:w,skinIndex:j}=g.attributes
  for(let i=22131;i<25606;i++){
    const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
    const u=Math.abs(x),front=ramp(-76,82,z)
    const t=ramp(985,1025,y)*ramp(1122,1027,y)*ramp(22,74,u)*ramp(-84,-26,z)*.71
    if(t<.0001)continue
    const bone=x<0?9:17
    const coverage=ramp(1180,949,y)
    const target=coverage*(.638+.316*front)
    let own=0,other=0
    for(let k=0;k<4;k++){
      const id=j.getComponent(i,k)
      if(id===bone)own+=w.getComponent(i,k)
      if(id===(x<0?17:9))other+=w.getComponent(i,k)
    }
    const remain=Math.round(255*other)
    const amount=Math.min(255-remain,Math.round(255*lerp(own,target,t)))
    j.setXYZW(i,1,bone,x<0?17:9,0)
    w.array[4*i]=255-amount-remain;w.array[4*i+1]=amount;w.array[4*i+2]=remain;w.array[4*i+3]=0
  }
}

// Binding corrections for the short waist-to-pocket strip, solved
// against limb clearance in high steps and vehicle entry.
function fitPleats(g){
  const {position:p,skinIndex:j,skinWeight:w}=g.attributes
  for(let k=0;k<darts.length;k+=2){
    const i=22131+darts[k],value=darts[k+1]
    const near=p.getX(i)<0?9:17,far=26-near
    let across=0
    for(let b=0;b<4;b++)if(j.getComponent(i,b)===far)across+=w.array[i*4+b]
    j.setXYZW(i,1,near,far,0)
    w.array[i*4]=255-value-across;w.array[i*4+1]=value;w.array[i*4+2]=across;w.array[i*4+3]=0
  }
}
const darts=[
  46,2,47,2,48,2,49,3,50,4,51,5,52,5,53,6,76,6,77,8,78,12,80,21,82,33,83,39,84,46,85,50,
  86,50,87,42,88,32,89,26,90,21,91,18,92,15,93,12,94,10,95,7,97,3,110,17,111,21,112,26,113,32,114,39,
  115,47,116,57,117,68,118,78,119,87,122,76,123,59,124,48,125,38,126,30,127,24,128,19,129,15,130,12,131,8,133,3,
  134,2,144,33,145,36,146,40,147,47,148,54,149,62,150,72,151,82,152,96,153,106,154,107,155,107,156,106,157,93,158,78,
  159,66,160,54,161,42,162,33,163,25,164,20,165,16,166,12,167,9,168,6,169,4,179,65,180,69,181,74,182,82,183,90,
  184,96,185,103,186,106,187,107,188,108,189,108,190,106,191,103,192,97,193,92,194,90,195,73,196,58,197,45,198,36,199,28,
  200,23,201,18,202,15,203,11,204,8,205,5,213,90,214,95,215,101,216,104,217,113,218,125,219,120,220,116,221,113,222,111,
  223,109,224,107,225,105,226,101,227,96,228,92,229,87,232,56,233,45,234,37,235,31,236,25,237,21,238,16,239,12,240,8,
  248,111,249,116,250,119,251,123,252,127,253,130,254,129,255,125,256,120,257,117,258,113,259,110,260,107,261,103,262,98,263,93,
  264,87,265,80,266,72,267,63,268,54,269,46,270,39,271,32,272,26,273,21,274,16,275,11,283,124,284,131,285,135,286,137,
  287,139,288,139,289,138,290,135,291,132,292,128,293,125,294,121,295,117,296,113,297,106,298,100,299,93,300,87,301,80,302,72,
  303,63,304,54,305,45,306,35,307,25,318,136,319,146,320,150,321,151,322,152,323,152,324,150,325,149,326,146,327,143,328,139,
  329,135,330,130,331,125,332,117,333,110,334,103,335,96,336,89,337,81,338,71,339,60,340,48,341,35,353,155,354,166,355,168,
  358,167,359,166,360,165,361,163,362,160,363,156,364,150,365,145,366,138,367,130,368,121,369,114,370,107,371,99,372,90,373,79,
  374,66,375,51,388,171,389,181,391,181,392,180,393,180,395,179,396,177,397,174,398,168,399,162,400,156,401,148,402,139,403,131,
  404,123,405,115,406,107,407,97,408,85,409,70,410,52,424,195,426,196,428,196,431,192,432,186,433,179,434,172,435,164,436,156,
  437,147,438,138,439,130,440,122,441,113,442,103,443,90,444,75,458,196,461,206,465,204,466,199,467,192,468,184,469,176,470,167,
  471,160,472,151,473,142,474,133,475,125,476,117,477,106,478,93,479,78,493,202,494,214,495,214,496,215,498,214,500,212,501,206,
  502,196,503,185,504,176,505,167,506,161,507,155,508,145,509,136,510,128,511,119,512,109,513,96,514,83,549,228,550,228,551,228,
  552,227,553,227,554,227,555,225,556,215,557,199,558,182,559,171,560,164,561,162,562,161,563,152,564,142,565,134,566,126,567,115,
  568,100,604,224,605,193,606,171,607,166,608,165,609,173,610,177,611,167,612,156,613,150,614,143,615,135,657,206,658,195,659,205,
  706,213,754,228,802,235,850,253,898,254,946,254,994,252,1061,2,1062,2,1063,2,1064,3,1065,4,1066,5,1067,5,1068,6,1089,6,
  1090,8,1091,12,1093,21,1095,33,1096,39,1097,46,1098,50,1099,50,1100,42,1101,32,1102,26,1103,21,1104,18,1105,15,1106,12,1107,10,
  1108,7,1110,3,1121,17,1122,21,1123,26,1124,32,1125,39,1126,47,1127,57,1128,68,1129,78,1130,87,1133,76,1134,59,1135,48,1136,38,
  1137,30,1138,24,1139,19,1140,15,1141,12,1142,8,1144,3,1145,2,1153,33,1154,36,1155,40,1156,47,1157,54,1158,62,1159,72,1160,82,
  1161,96,1162,106,1163,107,1164,107,1165,106,1166,93,1167,78,1168,66,1169,54,1170,42,1171,33,1172,25,1173,20,1174,16,1175,12,1176,9,
  1177,6,1178,4,1186,65,1187,69,1188,74,1189,82,1190,90,1191,96,1192,103,1193,106,1194,107,1195,108,1196,108,1197,106,1198,103,1199,97,
  1200,92,1201,90,1202,73,1203,58,1204,45,1205,36,1206,28,1207,23,1208,18,1209,15,1210,11,1211,8,1212,5,1218,90,1219,95,1220,101,
  1221,104,1222,113,1223,125,1224,120,1225,116,1226,113,1227,111,1228,109,1229,107,1230,105,1231,101,1232,96,1233,92,1234,87,1237,56,1238,45,
  1239,37,1240,31,1241,25,1242,21,1243,16,1244,12,1245,8,1251,111,1252,116,1253,119,1254,123,1255,127,1256,130,1257,129,1258,125,1259,120,
  1260,117,1261,113,1262,110,1263,107,1264,103,1265,98,1266,93,1267,87,1268,80,1269,72,1270,63,1271,54,1272,46,1273,39,1274,32,1275,26,
  1276,21,1277,16,1278,11,1284,124,1285,131,1286,135,1287,137,1288,139,1289,139,1290,138,1291,135,1292,132,1293,128,1294,125,1295,121,1296,117,
  1297,113,1298,106,1299,100,1300,93,1301,87,1302,80,1303,72,1304,63,1305,54,1306,45,1307,35,1308,25,1317,136,1318,146,1319,150,1320,151,
  1321,152,1322,152,1323,150,1324,149,1325,146,1326,143,1327,139,1328,135,1329,130,1330,125,1331,117,1332,110,1333,103,1334,96,1335,89,1336,81,
  1337,71,1338,60,1339,48,1340,35,1350,155,1351,166,1352,168,1355,167,1356,166,1357,165,1358,163,1359,160,1360,156,1361,150,1362,145,1363,138,
  1364,130,1365,121,1366,114,1367,107,1368,99,1369,90,1370,79,1371,66,1372,51,1383,171,1384,181,1386,181,1387,180,1388,180,1390,179,1391,177,
  1392,174,1393,168,1394,162,1395,156,1396,148,1397,139,1398,131,1399,123,1400,115,1401,107,1402,97,1403,85,1404,70,1405,52,1417,195,1419,196,
  1421,196,1424,192,1425,186,1426,179,1427,172,1428,164,1429,156,1430,147,1431,138,1432,130,1433,122,1434,113,1435,103,1436,90,1437,75,1449,196,
  1452,206,1456,204,1457,199,1458,192,1459,184,1460,176,1461,167,1462,160,1463,151,1464,142,1465,133,1466,125,1467,117,1468,106,1469,93,1470,78,
  1482,202,1483,214,1484,214,1485,215,1487,214,1489,212,1490,206,1491,196,1492,185,1493,176,1494,167,1495,161,1496,155,1497,145,1498,136,1499,128,
  1500,119,1501,109,1502,96,1503,83,1524,228,1525,228,1526,228,1527,227,1528,227,1529,227,1530,225,1531,215,1532,199,1533,182,1534,171,1535,164,
  1536,162,1537,161,1538,152,1539,142,1540,134,1541,126,1542,115,1543,100,1579,224,1580,193,1581,171,1582,166,1583,165,1584,173,1585,177,1586,167,
  1587,156,1588,150,1589,143,1590,135,1632,206,1633,195,1634,205,1681,213,1729,228,1777,235,1825,253,1873,254,1921,254,1969,252,2004,190,2009,217,
  2018,223,2036,191,2040,222,2054,221,2063,182,2080,176,2097,182,2102,201,2104,188,2107,186,2115,185,2116,185,2123,179,2124,179,2127,176,2132,208,
  2133,208,2137,201,2138,197,2139,197,2140,211,2143,221,2151,211,2152,210,2158,166,2175,215,2176,214,2188,206,2189,206,2190,228,2191,228,2205,189,
  2212,202,2224,221,2243,194,2244,194,2253,170,2256,174,2271,210,2273,196,2274,196,2290,206,2291,206,2292,215,2293,215,2296,228,2297,228,2300,188,
  2308,210,2310,201,2313,221,2318,221,2319,221,2338,196,2339,196,2350,170,2354,221,2357,188,2358,188,2359,180,2360,180,2363,174,2380,188,2384,210,
  2385,221,2390,178,2391,178,2393,188,2394,188,2398,221,2399,215,2400,215,2402,228,2403,228,2406,174,2408,181,2409,181,2410,201,2411,221,2412,221,
  2415,196,2416,196,2429,221,2432,221,2436,181,2437,181,2440,175,2443,173,2444,174,2445,174,2449,173,2450,173,2454,164,2455,164,2456,188,2457,188,
  2472,210,2473,171,2479,221,2480,221,2483,227,2484,227,2491,169,2492,209,2498,180,2499,180,2505,174,2507,210,2508,210,2512,199,2513,199,2519,198,
  2525,174,2526,174,2559,227,2560,227,2570,180,2571,180,2572,174,2573,219,2574,219,2582,194,2583,194,2584,209,2591,201,2592,201,2596,226,2597,226,
  2598,214,2599,214,2600,210,2601,210,2604,173,2605,173,2606,204,2609,173,2611,194,2612,194,2613,185,2614,185,2615,180,2616,180,2621,201,2622,201,
  2623,172,2624,172,2625,171,2628,198,2629,168,2632,170,2633,170,2634,193,2635,193,2640,167,2641,167,2644,179,2645,179,2646,210,2647,210,2699,183,
  2700,203,2701,175,2702,197,2719,216,2722,223,2733,221,2755,219,2756,225,2771,225,2790,210,2813,149,2829,203,2830,183,2831,198,2832,176,2833,216,
  2834,216,2837,218,2838,225,2843,168,2852,217,2857,171,2859,217,2877,225,2900,145,2936,219,2941,171,2942,193,2943,169,2944,190,2949,179,2950,157,
  2964,192,2966,191,2967,187,2988,187,2989,165,2999,211,3000,206,3002,202,3011,166,3025,208,3037,205,3038,171,3059,202,3063,184,3064,162,3074,171,
  3075,193,3076,168,3077,190,3111,195,3112,197,3114,192,3118,171,3120,198,3121,199,3123,216,3127,216,3140,170,3141,195,3142,195,3143,172,3144,172,
  3145,179,3146,200,3147,192,3148,165,3149,187,3154,193,3158,188,3164,157,3165,179,3170,169,3171,192,3176,210,3177,206,3179,202,3180,189,3181,189,
  3182,167,3183,167,3195,150,3205,213,3208,184,3209,180,3212,211,3213,194,3214,211,3215,187,3218,205,3219,205,3224,162,3225,184,3226,192,3239,186,
  3240,164,3242,186,3243,186,3244,179,3245,206,3246,206,3247,201,3250,204,3251,214,3253,208,3255,208,3260,218,3261,218,3264,218,3271,219,3273,191,
  3274,187,3284,209,3285,204,3286,186,3287,164,3289,199,3299,212,3300,208,3303,200,3304,200,3334,203,3369,219,3371,219,3386,222,3387,215,3388,215,
  3389,210,3400,210,3401,208,3402,210,3403,192,3407,222,3408,228,3409,228,3420,214,3421,225,3423,198,3441,206,3442,206,3445,193,3455,222,3456,213,
  3457,210,3462,182,3463,160,3464,160,3465,182
]
