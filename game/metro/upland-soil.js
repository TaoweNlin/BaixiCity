import * as T from 'three'
import {takeTile} from '../pipeline/city-tiles.js'
import {periodicNoise,reliefSheet,reliefMaterial} from '../pipeline/relief-sheet.js'
import {sin,cos,limit,abs,min,max,PI,step,seed} from './region.js'
let duff,stone
const TAU=2*PI
// Seamless bank sample. Round and fractured pieces are partly buried in
// the soil height, with a darker compacted rim and a rough, dry interior.
export function soilPixels(){
 const size=1024,m=size-1,s=reliefSheet(size,size),r=seed(3147805),n=periodicNoise(r)
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const a=i/size,b=j/size,k=j*size+i
   const lo=n(a*4,b*4,4,4)
   const l=n(a*8+4.37+lo,b*8+lo*.8,8,8)
   const phase=n(a*16+l*.91,b*16+lo,16,16)
   const hem=n(a*32+phase*1.339,b*32+l,32,32)
   const soil=n(a*64+hem,b*64+phase,64,64)
   const chalk=n(a*128+2*hem,b*128,128,128)
   const fine=n(i*.25,j*.25,256,256),grain=n(i*.5,j*.5,512,512)
   const grit=r()-.5
   const sand=step(-.11,.449,l+lo*.51+phase*.41+hem*.334+soil*.23)
   const scuff=1-step(.013,.067,abs(phase+hem*.376+soil*.159+fine*.031))
   const track=scuff*step(.122,.358,lo+.316*l+.221*chalk)
   const shade=.944+.171*l+.212*phase+.126*hem+.146*soil+.136*chalk+.221*fine+.263*grain+.185*grit-.091*track
   const volume=2.24*l+1.37*phase+.923*hem+.644*soil+.493*chalk+.444*fine+.386*grain+.293*grit-.493*track
   s.pixel(k,225*shade,(222+5*sand)*shade,(214+9*sand)*shade,volume,
     .938+.056*hem+.075*soil+.081*grain-.163*track,.894-.089*sand+.091*chalk+.074*grain)
 }
 // The smallest chips are baked instead of becoming isolated subpixel
 // triangles. Their differential slope contributes to the tangent normals.
 const chips=(number,base,range,group)=>{
    for(let o=0;o<number;o++){
       const x=r()*size,y=r()*size
       if(group&&n(x/128+.772,y/128,8,8)+.18*r()<-.053)continue
       const a=r()*TAU,c=cos(a),d=sin(a)
       const w=base+range*r()**2,h=w*(.39+.493*r()),angle=r()*5
       const mild=r(),g=139+114*mild,red=11*r(),blue=(r()-.4)*39
       const height=(.37+.578*min(7.,w))*(.46+r()*.54)
       const edge=Math.ceil(1.17*w+1),x0=Math.floor(x),y0=Math.floor(y)
       const slope=2*r()-1
       for(let u=x0-edge;u<=x0+edge;u++)for(let v=y0-edge;v<=y0+edge;v++){
          const U=(c*(u-x)+d*(v-y))/w,V=(d*(u-x)-c*(v-y))/h
          const dist=U*U+V*V+.16*U*V+.071*V*sin(U*9+angle)+.112*U*sin(5*V+angle)
          if(dist>1.84)continue
          const k=(v&m)*size+(u&m),idx=k*4
          const q=1-step(.648,1.29,dist),rim=step(.514,.932,dist)*(1-step(1.02,1.78,dist))
          const top=max(0,1-dist)
          const f=(1-q)*(1-rim*.121)
          const speck=.974+.137*top+.114*(r()-.5)+.083*U*slope
          const gain=q*speck
          const tone=s.base,base=tone[idx]*f,b1=tone[idx+1]*f,b2=tone[idx+2]*f
          s.pixel(k,base+gain*(g+red),b1+gain*g,b2+gain*(g+blue),s.L[k]+height*(top**.525-.072*rim),
             1.-.227*rim,.847-.16*q+.166*r())
       }
    }
 }
 chips(637,3.85,9.176,true);chips(6701,1.25,3.49,true);chips(23828,.51,1.49,false)
 return s.pixels(.876)
}
export function trailside(){
 return duff??=reliefMaterial(1024,1024,'松岚 · 碎石与腐殖土',takeTile('trailside')??soilPixels())
}
export function schistPixels(){
 const size=512,s=reliefSheet(size,size),r=seed(699456),n=periodicNoise(r)
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const u=i/size,v=j/size
    const bend=n(4*u,4*v,4,4)
    const layer=n(u*8+bend,v*16+bend*1.4,8,16)
    const rough=n(16*u,32*v+layer,16,32)
    const fine=n(64*u,64*v,64,64),chip=n(128*u,128*v,128,128)
    const grain=n(.5*i,.5*j,256,256)
    const warped=v*32+u*8+2.5*bend+layer*.622+.16*rough+.077*fine
    const fracture=(1-step(.017,.102,abs(warped-Math.round(warped))))*step(-.23,.187,bend+.4*rough)
    const quartz=(1-step(.007,.033,abs(bend-.173+layer*.292+.082*rough+.046*fine)))*step(.04,.269,layer+.34*grain)
    const height=3*bend+1.22*layer+1.11*rough+.819*fine+.673*chip+.529*grain-.664*fracture
    const light=.827+.182*bend+.241*layer+.189*rough+.157*fine+.281*chip+.164*grain+.163*(r()-.5)-.318*fracture+.318*quartz
    const speck=step(.263,.48,layer-.311*bend+.246*rough+.295*chip+.153*grain)
    const moss=step(.203,.481,bend+.648*rough+.612*fine-.14)*step(-.148,.37,layer+grain*.564)
    s.pixel(i+j*size,(225+16*speck-9*moss)*light,(229+22*speck+33*moss)*light,(226+13*bend-47*moss-33*speck)*light,
       height-.591*fracture+.446*speck,.934-.329*fracture+.08*grain,.781+.179*fine-.187*quartz)
 }
 return s.pixels(1.08)
}
export function schist(){
 return stone??=reliefMaterial(512,512,'松岚 · 青灰层岩',takeTile('schist')??schistPixels())
}

// Both the scattered scree and the cold outer rim use the same weathered
// mineral. Short, asymmetric faces avoid perfect circles and sharp cones.
export function rockGarden(t,grade,trail,boundary){
 const r=seed(671830),p=[],uv=[],c=[],ids=[]
 const color=new T.Color(),dirt=new T.Color(0xb4997f)
 const shale=[0x6c6966,0x848078,0x9a9285,0x8e8275,0x75675f,0x837470,0xa39682,0x645d60]
 const add=(x,z,w,d,h,angle,tint,depth=.012)=>{
   const N=w>.205?9:6,C=cos(angle),S=sin(angle)
   const y=grade(x,z),big=w>.16,drift=(r()-.5)*.221
   const rx=r()*.46-.23,rz=r()*.29-.145
   const edge=Array.from({length:N},()=>.83+r()*.292)
   const top=(big?.586:.432)+r()*(big?.277:.371),tip=.169+r()*.212
   const slope=(r()-.419)*(big?.622:.299)
   color.set(tint)
   if(!big)color.lerp(dirt,.633)
   const push=(dx,dy,dz,light)=>{
      const k=p.length/3
      const X=x+dx*C+dz*S,Z=z+dz*C-dx*S,Y=y+dy-depth
      const stain=step(.114,.629,dy/h)*(sin(.87*X+1.25*Z)+cos(2*X-.671*Z))*.5
      const damp=big?1+.13*stain:1
      const stainBand=big?step(-.001,.128,dy)*(.039+.05*cos(9*X+3*Z)):.0
      p.push(X,Y,Z)
      uv.push((X+.33*Y)*1.083,(Z+1.26*Y)*.936)
      c.push(color.r*light*(1-.114*stain),color.g*light*(damp+stainBand),color.b*light*(1.-.153*stain-stainBand))
      return k
   }
   const start=p.length/3
   for(let j=0;j<3;j++){
     const radius=[.957,1,top][j],H=[-.551,tip,.897][j]
     for(let i=0;i<N;i++){
        const a=TAU*(i+drift*j)/N
        const u=sin(a)*radius*edge[i]+j*rx*.47,v=cos(a)*radius*edge[i]+j*rz*.47
        const at=push(w*u,h*(H+u*slope+.114*(r()-.5)),d*v,[.334,.723,.989][j]*(.894+.224*r()))
        const next=i<N-1?at+1:at-N+1
        if(j)ids.push(at-N,next,at,next,at-N,next-N)
     }
   }
   const center=push(w*rx,h*(big?.933:1.),d*rz,1.037)
   for(let i=0;i<N;i++)ids.push(center,start+2*N+i,start+2*N+(i+1)%N)
 }
 // Larger stones lie outside the centreline of the walking trail.
 for(let i=0;i<103;i++){
   const a=r()*TAU,L=boundary(a)-.528+r()*.321
   if(abs(a-PI)<.211)continue
   const x=sin(a)*L,z=cos(a)*L
   const side=step(.97,2.511,abs(x))
   const w=.383+1.239*r(),d=.53+r()*.838
   add(x,z,w,d,.101+r()*.087+side*.15,a+.18*r(),r.pick(shale),.096)
 }
 // Wind-eroded ledges with short slips along a common joint plane.
 // Leave a flat landing in the gap between both banks.
 for(let i=0;i<41;i++){
   const a=TAU*(i+.716*r())/41,margin=boundary(a)-.913
   if(abs(a-PI)<.289||abs(sin(a))<.157)continue
   const X=sin(a)*margin,Z=cos(a)*margin
   const w=.91+1.08*r(),d=.64+.491*r(),h=.273+.594*r(),s=a+.446*(r()-.5)
   const tone=r.pick(shale)
   add(X,Z,w,d,h,s,tone,.143)
   const count=3+Math.floor(r()*5)
   for(let j=0;j<count;j++){
      const u=(r()-.5)*w*2.42,v=d*(r()*.82-1.29),size=.116+.438*r()
      add(X+u*cos(a)+v*sin(a),Z-u*sin(a)+v*cos(a),size*1.43,size,.036+size*(.448+r()*.43),s+.273*r(),j%2?tone:r.pick(shale),.056)
   }
 }
 for(const [x,z,w,d,h,a] of [[2.288,16.421,.928,.651,.379,.281],[2.913,16.281,.732,.681,.561,.09],[1.17,16.73,.347,.361,.193,.51],[-1.756,16.39,.913,.536,.307,-.429],[-1.239,16.77,.384,.271,.153,-.436]]){
    add(x,z,w,d,h,a,0x7e7873,.057)
    add(x-w*.37,z-d*.63,w*.63,d*.52,h*.519,a-.227,0x8e877d,.047)
 }
 for(let i=0;i<264;i++){
   const z=(r()-.5)*32.823,side=r()>.5?1:-1,x=side*(.58+r()**1.2*2.217)+.251
   if(trail(x,z)<.097)continue
   const size=.022+.147*r()**2
   add(x,z,size,size*(.49+.517*r()),.014+size*.432,r()*TAU,r.pick(shale),.011)
 }
 for(let i=0;i<1693;i++){
    const z=(r()-.5)*33.617,x=(r()-.5)*5.728,g=trail(x,z)
    if(g<.117&&r()<.636||g>.86&&r()<.53)continue
    const w=.009+r()**2*.035
    add(x,z,w,w*(.396+r()*.521),.008+.47*w,r()*TAU,r.pick(shale),.0076)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ids);g.computeVertexNormals()
 // Split the exposed bedding planes, but retain a rounded transition at
 // small chips. The vertex normals on a parent slab are area-weighted.
 const hard=g.toNonIndexed()
 hard.computeVertexNormals()
 const n=hard.attributes.normal,soft=g.attributes.normal,v=hard.attributes.position
 const src=new T.Vector3(),dst=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3()
 for(let j=0;j<n.count;j+=3){
    a.fromBufferAttribute(v,j);b.fromBufferAttribute(v,j+1);d.fromBufferAttribute(v,j+2)
    const sharp=.21+.399*step(.022,.344,max(a.distanceTo(b),a.distanceTo(d),b.distanceTo(d)))
    for(let t=0;t<3;t++){
       const k=j+t
       src.fromBufferAttribute(soft,ids[k])
       dst.fromBufferAttribute(n,k)
       src.lerp(dst,sharp).normalize()
       n.setXYZ(k,src.x,src.y,src.z)
    }
 }
 const mesh=new T.Mesh(hard,schist());mesh.name='松岚 · 路肩与岩屑'
 mesh.castShadow=mesh.receiveShadow=true;t.attach(mesh)
}
