// A low, rounded juice bar on the ferry walk. The surveyed chords form
// both the window wall and the radial cuts of a faceted glass lantern.
import {PI,turn,Pad,boundary,streetEdge,entryEdge,windowGlass,reduceLoop,offset,
  mix,blue,ink,steel,frost,light,sun} from './skin.js'
import {portal} from './lobby.js'
import {marque} from '../brand.js'
import {windowBay} from './gallery.js'

const lime=0x9cce48,pulp=0xffc62c,coral=0xff6949,lemon=0xffffbc
const white=0xfff7e4,aqua=0x309d9d,ice=0xc8ebed,turq=0x126f88,sky=0x68c8d6
const ash=0xe8ac64,berry=0xe2596d,citrus=[pulp,coral,lime,berry]
const point=([x,z],y)=>[x,y,z]

function slice(p,lod){
 // Lemon wheel with a raised rind and white pith. This emblem lights
 // both approaches without another texture or per-building material.
 p.rod(0,0,0,.808,.193,blue,'metal',PI*.5,0,lod<2)
 if(lod===2)return
 p.rod(0,0,.106,.725,.102,white,'paint',PI*.5,0,true)
 p.rod(0,0,.158,.654,.095,pulp,'paint',PI*.5,0,true)
 p.rod(0,0,.214,.077,.067,lemon,'lit',PI*.5)
 for(let i=0;i<4;i++)p.box(0,0,.223,1.362,.047,.026,white,'lit',0,i*PI/4+.183)
 p.put('frond',.473,.667,.153,.799,.287,.166,lime,'green',-.182,.134,-.283)
 if(!lod){
    p.line([.074,.822,.207],[.741,.568,.249],.021,white,'paint',true)
    for(let j=1;j<8;j++){
       const t=j*turn/8+.142
       p.rod(.613*Math.cos(t),.613*Math.sin(t),.232,.026,.031,white,'paint',PI*.5)
    }
 }
}

function drinks(p,lod,summer){
 const code=summer?1:0
 p.box(0,.644,-1.074,6.442,.961,1.698,aqua,'ribs')
 p.box(0,1.177,-1.068,6.591,.142,1.892,ash,'wood')
 p.box(0,.652,-.227,6.519,.297,.138,turq,'paint')
 p.box(0,.772,-.144,6.517,.043,.038,ice,'lit')
 p.box(0,2.149,-2.77,5.847,1.668,.184,white,'paint')
 p.box(0,2.949,-2.609,5.932,.133,.454,turq,'metal')
 p.box(0,2.847,-2.464,5.641,.092,.174,lemon,'lit')
 for(let i=0;i<4;i++){
    const x=(i-1.5)*1.391,c=citrus[(i+code)%4]
    const q=p.at(x,0,-2.649)
    q.box(0,2.191,0,1.283,1.214,.144,c,'paint')
    q.box(0,2.071,.092,.414,.575,.081,white,'paint')
    q.box(0,2.338,.113,.57,.112,.083,white,'paint')
    q.box(.081,2.529,.139,.064,.34,.064,turq,'paint',0,-.29)
    if(lod)continue
    q.rod(0,2.141,.153,.139,.057,c,'lit',PI*.5)
    q.box(0,1.697,.109,.827,.066,.044,white,'lit')
 }
 for(const side of [-1,1]){
    const q=p.at(side*2.487,0,-1.098)
    q.box(0,1.434,0,1.393,.375,.814,turq,'metal')
    q.box(0,1.673,-.246,1.363,.383,.333,steel,'metal')
    for(const j of [-1,1]){
       const c=citrus[code+(side>0?0:1)+(j>0?1:0)]
       const r=q.at(j*.319,0,0)
       r.rod(0,2.157,0,.293,.738,c,'coat')
       r.rod(0,2.558,0,.32,.143,white,'paint')
       if(!lod){
          r.rod(0,2.665,0,.105,.094,sun,'paint')
          r.rod(0,1.812,.361,.078,.264,ink,'rubber',.172)
          r.box(0,2.157,.288,.214,.186,.037,white,'paint')
          r.box(-.163,2.193,.24,.036,.534,.047,ice,'lit')
          r.box(0,1.447,.415,.476,.214,.037,c,'paint')
       }
    }
    if(!lod){
       q.rod(side*.394,2.902,-.794,.026,.824,turq,'metal')
       q.rod(side*.394,2.611,-.794,.259,.183,sun,'paint')
       q.rod(side*.394,2.523,-.794,.213,.053,0xfff7ae,'lit')
    }
 }
 p.box(0,1.323,-.517,3.279,.161,.701,white,'paint')
 for(let i=-3;i<=3;i++){
    const x=i*.431,c=citrus[(i+code+3)%4]
    p.rod(x,1.591,-.483,.134,.389,c,'coat')
    p.rod(x,1.777,-.483,.157,.06,white,'paint')
    if(!lod){
       p.box(x+.044,1.883,-.478,.031,.243,.032,turq,'paint',0,-.247)
       p.rod(x,1.624,-.355,.065,.037,white,'lit',PI*.5)
       p.box(x,1.346,-.15,.303,.156,.046,blue,'paint')
       p.box(x,1.383,-.122,.211,.033,.017,white,'lit')
    }
 }
 if(!lod)for(let i=-13;i<=13;i++)p.box(i*.229,.432,-.179,.112,.39,.076,ash,'wood')
}

function lantern(b,pad,loop,lod){
 const rim=offset(loop,.851),upper=offset(loop,-.441),top=offset(loop,-2.345)
 const n=rim.length
 const high=([x,z])=>5.118+.137*x/8.5-.081*z/6
 const cut=(i,k)=>[mix(upper[i][0],top[i][0],k),mix(4.227,high(top[i]),k),mix(upper[i][1],top[i][1],k)]
 const ledge=(p,y)=>p.map(q=>point(q,y))
 const close=q=>[...q,q[0]]
 pad.strip(close(ledge(upper,4.227)),close(ledge(rim,3.979)),white,'paint',true)
 pad.wall(rim,3.516,.464,aqua,'metal',0,true)
 pad.cap(rim,3.517,white,'paint',true)
 pad.ledge(rim,3.509,.12,.047,white,'metal')
 if(lod!==2){
    pad.ledge(rim,3.701,.052,.045,light,'lit')
    pad.ledge(rim,3.921,.109,.054,ice,'paint')
 }
 for(let i=0;i<n;i++){
    const j=(i+1)%n
    pad.face(cut(i,0),cut(j,0),cut(j,1),cut(i,1),i%3===1?sky:0x75adc5,'glass')
    if(lod===2)continue
    const lifted=(k,t)=>cut(k,t).map((v,index)=>v+(index===1?.036:0))
    b.line(lifted(i,0),lifted(i,1),.053,white,'metal',true)
    b.line(lifted(i,1),lifted(j,1),.071,frost,'metal',true)
    if(!lod){
       const a=lifted(i,.572),c=lifted(j,.572)
       b.line(a,c,.031,turq,'metal',true)
    }
 }
 pad.cap(top,(x,z)=>high([x,z]),0xd3edf2,'glass')
 if(lod!==2){
    for(let k=-3;k<=3;k++){
       const at=z=>[k*1.377,high([k*1.377,z])+.021,z]
       b.line(at(-3.517),at(3.517),.032,ice,'metal',true)
    }
 }
}
export function iceBar(b,h,lod,outline){
 const pad=new Pad(),loop=outline
 const main=entryEdge(h,loop)
 const inner=offset(loop,-2.913)
 const ring=boundary(loop)
 pad.slab(loop,.011,.197,turq,'stone')
 pad.ledge(loop,.182,.104,.068,ash,'wood')
 pad.slab(loop,3.225,.409,turq,'paint')
 for(const [i,r]of ring.entries()){
    const {a,c,l,off}=r,[p]=streetEdge(b,a,c)
    const straight=l>6&&Math.abs(off[1])>.97
    if(straight&&lod<2){
       windowBay(pad,r,inner[i],inner[(i+1)%inner.length],0xf5e5c3,.195,3.268)
       drinks(p,lod,off[1]>0)
    }else{
       pad.grid([[point(a,.188),point(c,.188)],[point(a,3.261),point(c,3.261)]],0x92cdd5,windowGlass(),{uv:(u,v)=>[u*Math.max(1,Math.round(l/2.297)),v]})
    }
    if(lod!==2){
       p.box(-l*.5,1.815,.032,.117,3.515,.163,white,'metal')
       if(!straight&&r.a!==main.a){
          p.box(0,.753,.038,l+.039,1.012,.116,i%3===0?ice:sky,'paint')
          p.box(0,1.264,.108,l+.051,.112,.219,ash,'wood')
          if(!lod)p.box(0,3.147,.067,l-.041,.068,.019,lemon,'lit')
       }
    }
    if(straight){
       p.box(0,3.919,.861,5.231,1.162,.307,turq,'metal')
       marque(p,h,5.043,1.027,3.919,1.016)
       for(const s of [-1,1]){
          p.box(s*2.974,3.762,.851,.117,.468,.117,lemon,'lit',0,s*.337)
          p.box(s*3.182,3.794,.847,.071,.392,.109,citrus[s===1?1:2],'paint',0,s*.337)
          p.box(s*1.677,1.787,.013,.082,3.351,.116,white,'metal')
       }
    }
 }
 const f=b.at(main.q[0],0,main.q[1],main.yaw)
 portal(f,lod,1.749,null,aqua,{h:2.597,canopy:0})
 f.box(0,3.379,.653,2.877,.168,1.438,turq,'metal')
 f.box(0,3.365,1.373,2.904,.112,.083,lemon,'lit')
 f.box(0,3.995,.843,.228,1.259,.306,turq,'metal')
 slice(f.at(0,4.235,1.084),lod)
 lantern(b,pad,lod===2?reduceLoop(loop,.231):loop,lod)
 pad.commit(b)
}
