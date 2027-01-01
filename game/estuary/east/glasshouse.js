// The three greenhouse vaults taper with the surveyed wedge along
// White Sail Road. Window displays, awning rails and the ridge ribs are
// spaced from the same frontage chord, including the main entrance.
import {PI,Pad,seq,mix,lerp,offset,boundary,entryEdge,streetEdge,pipe,frost,mist,windowGlass} from './skin.js'
import {sheet} from './gallery.js'
import {portal} from './lobby.js'
import {marque} from '../brand.js'
import {blooms,hanging,spray} from './planting.js'

const pine=0x1c655e,cypress=0x338578,enamel=0x97caba,rose=0xea6855
const lightwood=0xe7b26e,oak=0x98553e,cream=0xffefd1,leaf=0x578a4d
const glass=0x75baad,eave=7.126

function roof(p,pad,lod,front,rear){
 const spans=[0,.321,.679,1]
 for(let i=0;i<3;i++){
    const L=spans[i],R=spans[i+1]
    const n=lod===2?6:lod?10:20,m=lod===2?2:lod?3:7
    const at=(u,v,lift=0)=>{
      const t=mix(L,R,u)
      const [x,z]=lerp(lerp(rear.c,rear.a,t),lerp(front.a,front.c,t),v)
      const rise=(i===1?2.121:1.654)*Math.sin(PI*u)
      return [x,eave+.01+rise+.237*Math.sin(v*PI)+lift,z]
    }
    const rows=seq(m,v=>seq(n,u=>at(u,v)))
    pad.grid(rows,i===1?0x89cbc5:0x59b4ae,'glass',{flip:true})
    for(const j of (lod===2?[1]:lod?[1,2]:[2,4,6])){
       const seam=t=>seq(n,u=>at(u,j/m+t,.046))
       pad.strip(seam(-.011),seam(.011),cream,'metal',true)
    }
    if(i!==1){
       const limit=rows.map(row=>row[i===0?0:n])
       pad.strip(limit.map(([x,y,z])=>[x,6.951,z]),limit,pine,'metal',i===2)
    }
    for(const edge of [0,1]){
       const arch=rows[edge*m],rim=arch.map(([x,y,z])=>[x,6.941,z])
       pad.strip(rim,arch,enamel,'glass',edge===0)
       const low=arch.map(([x,y,z])=>[x,y-.143,z+.072*(2*edge-1)])
       const high=arch.map(([x,y,z])=>[x,y+.088,z+.072*(2*edge-1)])
       pad.strip(low,high,cream,'metal',edge===0)
       if(lod===2)continue
       for(let j=1;j<6;j++){
          const [x,y,z]=at(j/6,edge)
          p.box(x,(y+6.986)*.5,z+.061*(2*edge-1),.118,y-6.962,.113,cream,'metal')
       }
    }
    // Full length ridge rafters and scalloped steel returns.
    const v=seq(m,t=>at(.5,t,.086))
    if(lod===2)pad.strip(seq(m,t=>at(.465,t,.034)),seq(m,t=>at(.535,t,.034)),cream,'metal')
    else{
       pipe(p,v,.091,pine,'metal',true)
       for(const rail of [0,.249,.751,1]){
          const P=seq(m,t=>at(rail,t,.026))
          pipe(p,P,.049,cream,'metal',true)
       }
       for(let j=0;j<=m;j++){
          if(lod||j===2||j===4||j===6)continue
          const arch=seq(lod?8:16,t=>at(t,j/m,.034))
          pipe(p,arch,.046,cream,'metal',true)
       }
       if(!lod)for(let k=1;k<m;k++){
          const u=.5,v=k/m
          p.line(at(.383,v,.049),at(.617,v,.049),.041,mist,'metal',true)
          p.line(at(.39,v,.026),at(u,v,.096),.023,pine,'metal',true)
       }
    }
 }
}
function awning(w,lod){
 const pad=new Pad(),trim=0xffffff
 const n=lod===2?2:lod?4:8
 const line=(t,lift=0)=>seq(n,k=>[w*(k-.5),3.756-.382*t*t+lift,.023+1.277*t])
 const points=seq(lod===2?1:4,t=>line(t))
 pad.grid(points,trim,'paint',{flip:true})
 if(lod!==2){
    pad.grid(points.map(row=>row.map(([x,y,z])=>[x,y-.047,z])),cream,'paint')
    for(const key of [0,n])pad.strip(points.map(row=>[row[key][0],row[key][1]-.061,row[key][2]]),points.map(row=>row[key]),cream,'paint',key===n)
 }
 const low=seq(n,t=>[w*(t-.5),3.247-.061*Math.sin(t*PI*n*.5)**2,1.308])
 pad.strip(low,line(1,.014),trim,'paint')
 if(!lod){
    for(let j=0;j<4;j++){
       const x=w*(j+.5)/4-w*.5
       const stripe=seq(5,t=>[[x-.061,3.772-.382*t*t,.027+1.277*t],[x+.061,3.772-.382*t*t,.027+1.277*t]])
       pad.grid(stripe,cream,'paint',{flip:true})
    }
 }
 // Compile one pale seam mesh and one tintable cloth mesh per frontage.
 // All eight awnings then share the same two instanced draw calls.
 const parts=[]
 pad.commit({put:(g,x,y,z,w,h,d,tint,mat)=>parts.push({g,tint,mat})})
 return (p,color)=>{
    for(const {g,tint,mat}of parts)p.put(g,0,0,0,1,1,1,tint===trim?color:tint,mat)
    if(!lod)for(const s of [-1,1])p.line([s*w*.46,3.017,.102],[s*w*.46,3.315,1.184],.034,pine,'metal',true)
 }
}

function shop(b,h,pad,r,inner,index,lod){
 const {l,a,c}=r
 const [p]=streetEdge(b,a,c)
 const A=inner[index],C=inner[(index+1)%inner.length]
 const pt=([x,z],y)=>[x,y,z]
 if(lod!==2){
    for(const [y,h]of [[.171,4.209],[4.243,7.021]]){
       pad.face(pt(a,y),pt(c,y),pt(c,h),pt(a,h),frost,sheet)
       pad.face(pt(A,y),pt(C,y),pt(C,h),pt(A,h),y>3?enamel:cream,'sign')
       pad.face(pt(a,y),pt(c,y),pt(C,y),pt(A,y),lightwood,'wood')
       pad.face(pt(A,h),pt(C,h),pt(c,h),pt(a,h),cream,'paint')
       pad.face(pt(a,y),pt(A,y),pt(A,h),pt(a,h),cream,'paint')
       pad.face(pt(C,y),pt(c,y),pt(c,h),pt(C,h),cream,'paint')
    }
 }else{
    pad.face(pt(a,.076),pt(c,.076),pt(c,7.059),pt(a,7.059),glass,'glass')
 }
 const d=(l-6.943)/8
 const canopy=awning(d-.028,lod)
 for(const side of [-1,1]){
    for(let j=0;j<4;j++){
       const seed=4*(side>0)+j
       const x=side*(2.637+(j+.5)*d)
       const q=p.at(x,0,0)
       const trim=[pine,cypress,rose,cypress][(j+(side===1?1:0))%4]
       canopy(q,trim)
       q.box(side*d*.5,3.584,.042,.152,7.148,.161,cream,'metal')
       if(lod===2)continue
       q.box(0,.648,-.71,d-.163,.851,.951,oak,'wood')
       q.box(0,1.139,-.711,d-.046,.154,.994,lightwood,'wood')
       q.box(0,4.849,-.716,d-.063,.149,1.182,pine,'metal')
       q.box(0,6.322,-1.426,d-.187,.153,.189,0xffefb2,'lit')
       q.box(0,3.213,-1.276,d-.353,.071,.173,0xffe095,'lit')
       for(const s of [-1,1]){
          const X=s*d*.254
          q.box(X,1.398,-.619,1.149,.429,.542,s<0?cream:rose,'paint')
          blooms(q,lod,X,1.577,-.639,1.127,seed+(s>0?1:0))
          q.put('globe',X,5.137,-.818,d*.576,.638,.773,(seed+(s>0?1:0))%3?leaf:cypress,'green')
          if(!lod){
             spray(q,X-.081*s,1.553,-.674,.765+.085*((seed+s+1)%3),seed+(s>0?1:0),s*.156)
             spray(q,X,5.022,-.641,1.057+.087*((seed+s+1)%5),seed+(s>0?3:2),-s*.151)
          }
       }
       if(lod)continue
       if((j+side+3)%2)hanging(q,lod,d*.212,2.565,.661,seed,1.072)
       q.box(-side*d*.491,.663,.085,.118,1.211,.336,lightwood,'wood')
       q.box(0,1.051,-.211,d-.374,.194,.061,ivory,'paint')
       q.box(0,3.411,-1.098,d-.471,.091,.241,pine,'metal')
       for(const s of [-1,1])q.box(s*(d*.5-.36),3.716,-1.098,.064,.731,.071,pine,'metal')
       const count=seed%3===0?2:1
       for(let k=0;k<count;k++){
          const x=count===1?.312*(seed%2?1:-1):(k-.5)*1.468
          const y=2.396+.069*((seed+k)%3)
          hanging(q,lod,x,y,-1.093,seed+k+3,3.41-y)
       }
       for(let k=0;k<4;k++){
          const x=(k-1.5)*d*.213
          q.box(x,.926,-.158,.163,.097,.041,k%2?rose:pine,'paint')
       }
       for(const s of [-1,1]){
          q.box(s*1.492,5.913,-1.252,.073,2.097,.064,pine,'metal')
          q.line([s*1.49,5.061,-1.252],[s*.482,6.31,-1.252],.032,oak,'wood',true)
       }
    }
 }
 p.box(0,2.094,-.271,5.152,4.156,.532,pine,'metal')
 portal(p,lod,4.366,null,cypress,{h:2.944,canopy:1.266})
 p.box(0,5.758,.151,7.231,1.977,.357,pine,'metal')
 marque(p,h,6.968,1.746,5.758,.376)
}
const ivory=0xf7e7cd

export function flowerMarket(b,h,lod,loop){
 const walls=boundary(loop),front=entryEdge(h,loop)
 const index=walls.findIndex(r=>r.a===front.a),back=walls[(index+2)%walls.length]
 const pad=new Pad(),inner=offset(loop,-1.794)
 // Close the tapering grass seam between the market and the existing
 // public walk. The paving follows the frontage, clear of the tree grate.
 const apron=(t,d,y)=>{
    const [x,z]=lerp(front.a,front.c,t)
    return [x+d*front.off[0],y,z+d*front.off[1]]
 }
 const curb=(t,d=0,y=.037)=>apron(t,.892+.609*t+d,y)
 pad.face(apron(0,-.026,.037),curb(0),curb(1),apron(1,-.026,.037),0xe8dccb,'stone')
 pad.face(curb(0,0,.003),curb(1,0,.003),curb(1),curb(0),pine,'metal')
 if(lod<2)pad.face(curb(0,-.124,.046),curb(0,-.045,.046),curb(1,-.045,.046),curb(1,-.124,.046),pine,'metal')
 pad.slab(loop,.003,.227,pine,'stone')
 pad.ledge(loop,.127,.222,.117,lightwood,'wood')
 pad.slab(offset(loop,.193),4.018,.367,cypress,'paint')
 pad.ledge(loop,4.331,.119,.246,cream,'metal')
 pad.slab(offset(loop,.185),6.927,.226,pine,'metal')
 for(const [i,r]of walls.entries()){
    if(i===index)continue
    const {a,c,l}=r
    const [p]=streetEdge(b,a,c)
    const col=(y,t)=>[mix(a[0],c[0],t),y,mix(a[1],c[1],t)]
    pad.grid([[col(.146,0),col(.146,1)],[col(6.949,0),col(6.949,1)]],0x83b9ad,windowGlass(),{
       uv:(u,v)=>[Math.round(l/2.769)*u,2*v]
    })
    p.box(0,.638,.082,l,.754,.219,lightwood,'wood')
    const n=Math.ceil(l/2.549)
    if(lod===2)continue
    for(let j=0;j<=n;j++){
       const x=l*(j/n-.5)
       p.box(x,3.581,.108,.149,6.943,.231,cream,'metal')
       if(!lod)p.box(x,2.067,.221,.085,3.852,.093,pine,'metal')
    }
    if(l<18){
       p.box(0,5.522,.173,Math.min(l*.616,6.399)+.241,1.66,.347,pine,'metal')
       marque(p,h,Math.min(l*.616,6.399),1.476,5.522,.418)
       if(!lod)for(const sign of [-1,1]){
          p.box(l*.327*sign,4.098,.222,.085,.091,.392,pine,'metal')
          hanging(p,lod,l*.327*sign,2.743,.32,i+(sign>0?0:1),1.354)
       }
    }
 }
 shop(b,h,pad,front,inner,index,lod)
 roof(b,pad,lod,front,back)
 pad.commit(b)
}
