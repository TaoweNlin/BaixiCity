// The eastern inspection building has a shallow, glass dispatch bay over
// the entrance. Its three folded storeys overlook W185 from the same datum
// as the ground-level service desks, without posts in the access lane.
import {PI,Pad,seq,lerp,boundary,entryEdge,streetEdge,offset,reduceLoop,windowGlass,
   ink,blue,mist,steel,sea,sun,light,frost} from './skin.js'
import {freightTag} from './freight-labels.js'
import {portal,roofPlant} from './lobby.js'
import {windowBay,seat} from './gallery.js'
import {Mark,chalk,edgeBlue,amber,cool} from './marking.js'

const enamel=0xf6f2e8,stone=0xb9cec8,sash=0x267b89,cerulean=0x114976,brass=0xdda757
const sill=5.875,roof=17.421
const station=(roof-sill)/3

function monitor(p,lod,slot){
 p.box(0,.814,-1.652,3.357,1.087,.914,sash,'paint')
 p.box(0,1.343,-1.589,3.527,.135,1.164,enamel,'stone')
 p.box(0,.819,-1.156,3.192,.829,.086,mist,'metal')
 p.box(0,.91,-1.096,2.767,.075,.091,sea,'paint')
 p.box(0,2.985,-2.946,2.898,.938,.137,blue,'metal')
 freightTag(p,slot?'control':'custom',0,2.992,-2.864,2.732,.673)
 for(const side of [-1,1]){
    const d=p.at(side*.899,0,-1.709,side*.238)
    d.box(0,1.621,0,.127,.486,.139,steel,'metal')
    d.box(0,1.802,.089,.971,.571,.111,ink,'rubber',0,0,-.121)
    d.box(0,1.813,.158,.905,.514,.044,cerulean,'glass',0,0,-.121)
    if(lod)continue
    for(let j=0;j<4;j++){
       const v=(j-1.5)*.087
       d.box(-.081,v+1.811,.191-v*.121,.479,.03,.022,slot&&j===2?sun:light,'lit')
       d.box(.291,v+1.811,.192-v*.121,.154,.035,.021,mist,'lit')
    }
    d.box(0,1.431,.398,.713,.048,.238,ink,'rubber')
    d.box(0,1.197,-.874,.591,.764,.117,ink,'rubber')
    d.box(0,.814,-.617,.571,.164,.692,blue,'paint')
    d.rod(0,.543,-.59,.095,.581,steel,'metal')
 }
}

function inspectionFloor(b,pad,loop,lod,e){
 const inner=offset(loop,-3.117)
 pad.slab(loop,.006,.237,steel,'stone')
 pad.slab(loop,4.241,1.547,cerulean,'ribs')
 pad.ledge(loop,4.151,.213,.329,brass,'paint')
 pad.slab(offset(loop,.479),5.486,.392,enamel,'paint')
 if(!lod)pad.ledge(loop,5.421,.093,.457,light,'lit')
 for(const [i,r]of boundary(loop).entries()){
    const {a,c,l,off}=r,door=a===e.a
    const [p]=streetEdge(b,a,c)
    const split=e.t-e.l*.5
    if(door&&lod!==2){
       windowBay(pad,r,inner[i],inner[(i+1)%inner.length],0xcbdedf)
       for(const side of [-1,1]){
          monitor(p.at(side*5.379+split,0,0),lod,side>0)
          const q=p.at(side*9.439+split,0,0)
          seat(q,lod,sash,side>0?0:3)
          q.box(0,2.651,-2.982,2.872,1.944,.123,slate,'metal')
          q.box(0,2.765,-2.888,2.721,1.497,.092,blue,'glass')
          freightTag(q,side>0?'exit':'entry',0,3.124,-2.812,2.568,.546)
          q.box(0,2.323,-2.821,2.534,.324,.042,side>0?sea:sun,'paint')
          p.box(7.111*side+split,3.946,-1.573,8.782,.083,.417,0xffedc1,'lit')
       }
    }else{
       const point=([x,z],y)=>[x,y,z]
       pad.grid([[point(a,.189),point(c,.189)],[point(a,4.321),point(c,4.321)]],
         off[1]<-.9?0xa9c6d7:0x80b0c5,windowGlass(),{uv:(u,v)=>[u*Math.round(l/2.849),v]})
       p.box(0,.943,.029,l,1.431,.184,stone,'stone')
       if(l>18&&off[1]>.9){
          p.box(0,2.941,.214,7.98,2.041,.451,blue,'metal')
          freightTag(p,'custom',0,2.935,.459,7.663,1.831)
       }
    }
    const n=Math.ceil(l/3.46)
    for(let j=0;j<n;j++){
       if(lod===2&&j)break
       const x=l*(j/n-.5)
       if(door&&Math.abs(x-split)<2.9)continue
       p.box(x,2.308,.061,j?.161:.419,4.419,j?.201:.389,enamel,'metal')
       if(!lod){
          p.box(x,.843,.186,.391,1.632,.26,steel,'stone')
          p.box(x,1.784,.206,.296,.128,.257,brass,'metal')
       }
    }
 }
}

function dispatch(p,lod){
 const pad=new Pad()
 // Cast returns overlap the setback curtain at both ends of the bay.
 const contour=[[-6.728,-1.287],[-5.319,.292],[-3.572,1.043],[3.572,1.043],[5.319,.292],[6.728,-1.287]]
 const path=(y,extra)=>contour.map(([x,z])=>[x,y,z+extra])
 const low=path(sill-.019,-.179),high=path(roof-.318,.213)
 const n=contour.length
 for(let j=0;j<n-1;j++){
    const a=low[j],c=low[j+1],A=high[j],C=high[j+1]
    const whole=Math.hypot(c[0]-a[0],c[2]-a[2])
    pad.grid([[a,c],[A,C]],0x67b7c9,windowGlass(),{uv:(u,v)=>[u*Math.max(1,Math.round(whole/2.352)),v*3]})
    const layers=j===2?4:1
    for(let k=0;k<layers;k++){
       if(lod===2&&k)break
       const L=lerp(a,c,k/layers),H=lerp(A,C,k/layers)
       p.line(L,H,k?.066:.134,k?mist:enamel,'metal',true)
       if(!lod&&!k)p.line([L[0],L[1],L[2]+.193],[H[0],H[1],H[2]+.193],.044,brass,'metal',true)
    }
 }
 p.line(low.at(-1),high.at(-1),.134,enamel,'metal',true)
 for(let k=1;k<=3;k++){
    const y=sill+station*k
    const edge=contour.map(([x,z])=>[x,z-.071+.139*k])
    const depth=k===3?.314:.19
    pad.slab(offset(edge,depth),y-.371,.354,k===3?enamel:slate,'metal')
    if(lod<2){
       const ledge=offset(edge,depth+.052)
       pad.ledge(ledge,y-.173,.105,.062,k===3?brass:mist,'metal')
    }
 }
 // Folded stainless fascia. The route name sits on its own backplate.
 p.box(0,5.067,.967,9.557,1.937,.552,blue,'metal')
 freightTag(p,'custom',0,5.084,1.264,9.292,1.768)
 p.box(0,5.958,.574,9.653,.167,1.448,enamel,'metal')
 if(!lod)for(const k of [-1,1]){
    const x=k*3.476
    p.box(x,5.029,.344,.257,1.527,.779,steel,'metal')
    p.box(k*4.847,5.062,1.024,.117,1.883,.541,brass,'paint')
 }
 const m=lod===2?6:lod?12:24
 const row=(v,h)=>seq(m,t=>{
    const curve=Math.sin(PI*t)
    return [(t-.5)*(13.521-1.68*v),3.922-.116*v+.179*curve+h,.018+v*(1.361+1.271*curve)]
 })
 pad.strip(row(0,.018),row(1,.018),enamel,'metal',true)
 pad.strip(row(0,-.166),row(1,-.166),slate,'metal')
 pad.strip(row(1,-.167),row(1,.019),sash,'paint')
 if(lod<2){
    const band=(dy)=>row(1,dy).map(([x,y,z])=>[x,y,z+.031])
    pad.strip(band(-.114),band(-.069),light,'lit')
    for(const sign of [-1,1]){
       const i=sign<0?0:m
       const sides=[row(0,-.17)[i],row(1,-.17)[i],row(1,.025)[i],row(0,.025)[i]]
       if(sign>0)sides.reverse()
       pad.face(...sides,enamel,'paint')
       for(const k of [0,1]){
          const x=sign*(4.877+k*1.043)
          p.line([x,4.985,.071],[x*.946,3.932,1.338+k*.182],.041,mist,'metal',true)
       }
    }
 }
 pad.commit(p)
 portal(p,lod,4.366,null,sash,{h:3.088,canopy:0})
}
const slate=0x284663

function frames(b,pad,loop,lod){
 const inner=offset(loop,-.934)
 pad.glazed(inner,sill-.027,roof-sill+.026,0x9ac5d6,2.477)
 const walls=boundary(inner)
 for(const [i,r]of walls.entries()){
    const [p]=streetEdge(b,r.a,r.c)
    const east=r.off[0]>.9,n=Math.ceil(r.l/3.018)
    for(let j=0;j<n;j++){
       if(lod===2&&j)break
       const x=r.l*(j/n-.5)
       if(east&&Math.abs(x-.8)<6.824)continue
       const heavy=!j||(!east&&j%3===0)
       p.box(x,(sill+roof)*.5,.161,heavy?.342:.133,roof-sill,heavy?.644:.318,heavy?enamel:mist,'metal')
       if(!lod&&heavy)p.box(x,(sill+roof)*.5,.483,.179,roof-sill-.632,.12,brass,'metal')
       if(lod===2||east||r.l<8)continue
       if(!lod&&r.off[1]>.91){
          for(let k=0;k<3;k++){
             const X=x+(k+.624)*r.l/n/3
             p.box(X,(sill+roof)*.5,.321,.116,roof-sill-.212,.536,k===2?sash:steel,'metal',.474)
          }
       }
    }
 }
 for(let j=1;j<=3;j++){
    const y=sill+j*station
    const w=.554+.063*j
    pad.ledge(inner,y-.437,.429,w,enamel,'paint')
    pad.ledge(inner,y-.529,.126,w+.081,slate,'metal')
    if(!lod)pad.ledge(inner,y-.204,.088,w+.046,sea,'paint')
 }
 pad.slab(offset(loop,-.107),roof-.089,.279,mist,'metal')
 pad.ledge(offset(loop,-.392),roof+.17,.449,.261,enamel,'paint')
 pad.ledge(offset(loop,-.392),roof+.592,.118,.337,slate,'metal')
 const y=roof+.178
 for(const x of [-11.781,-6.412])roofPlant(b.at(x,y,-7.719),lod,4.384,2.899,.934)
 b.box(3.607,y+.547,-6.341,6.914,1.228,6.389,slate,'ribs')
 b.box(3.607,y+1.234,-6.341,7.258,.204,6.669,enamel,'paint')
 if(lod!==2){
    b.box(3.624,y+1.374,-6.341,6.881,.123,6.211,0x2b607d,'glass')
    for(const s of [-2,-1,0,1,2])b.box(3.622+s*1.253,y+1.462,-6.341,.077,.057,6.173,mist,'metal')
    for(let i=0;i<2;i++){
       const z=3.445+i*4.352
       b.box(5.626,y+.549,z,15.379,.121,3.857,slate,'metal',0,0,.177)
       b.box(5.626,y+.621,z,15.2,.116,3.762,0x245a7d,'glass',0,0,.177)
       b.box(5.626,y+.447,z-1.521,14.741,.818,.136,steel,'metal')
       if(!lod)for(let k=-4;k<=4;k++)b.box(5.626+k*1.644,y+.701,z,.047,.054,3.778,steel,'metal',0,0,.177)
    }
 }
}
function checks(p,lod){
 const m=new Mark(lod)
 // Beyond the portico the centred walkway ends before the eastern curb.
 m.block(0,5.389,3.18,8.996,0x95acb7,.019)
 for(const sign of [-1,1]){
    m.block(sign*1.58,5.389,.14,8.996,cool,.033)
    m.line(3.161*sign,1.023,3.161*sign,7.32,.123,amber,.027)
    m.corners(8.183*sign,3.72,6.779,4.883,.722,.149,edgeBlue,.029)
    if(lod===2)continue
    m.bar(8.183*sign,1.826,6.024,.714,.288,amber,.026)
    m.stencil(sign<0?'S1':'S2',8.183*sign,4.08,1.553,0,edgeBlue,.036)
 }
 if(lod!==2)for(const d of [3.117,6.211,9.032])m.vee(0,d,1.963,1.017,PI,chalk,.032)
 m.commit(p)
}

export function customs(b,h,lod,survey){
 const loop=reduceLoop(survey,.001),e=entryEdge(h,loop),pad=new Pad()
 const p=b.at(e.q[0],0,e.q[1],e.yaw)
 inspectionFloor(b,pad,loop,lod,e)
 frames(b,pad,loop,lod)
 dispatch(p,lod)
 checks(p,lod)
 pad.commit(b)
}
