import * as T from 'three'
import {Pattern} from '../weave.js'
import {V,Q,TAU,pm,ink,metal,lens,cream,dark,gold,navy,blend} from './tailor.js'
const glaze=0xf6ead8,aqua=0x008282,dusk=0x27464e
const profiles={
 cup(b,k){
    const n=b.p.detail?21:10
    b.loft(k,glaze,[[-.069,.025,.025],[-.066,.031,.031],[.058,.041,.041],[.068,.041,.041]],n)
    b.loft(k,aqua,[[-.044,.034,.034],[.033,.0396,.0396]],n)
    b.loft(k,dusk,[[.058,.042,.042],[.063,.045,.045],[.069,.044,.044],[.074,.04,.04]],n)
    b.oval(k,dusk,[0,.071,0],[.04,.003,.04],null,0,.432,n,4,0)
    if(!b.p.detail)return
    b.oval(k,glaze,[0,-.006,.038],[.014,.014,.0016],Q(-.066),ink,.98,13,6,0)
    b.box(k,aqua,[0,-.006,.0391],[.006,.005,.0011],Q(0,0,-.63),ink,.38,8,4)
    b.box(k,0x8f6949,[.0,.073,-.028],[.011,.003,.005],null,0,.461,9,5)
 },
 mug(b,k){
   const n=b.p.detail?24:12
   b.loft(k,glaze,[[-.059,.026,.026],[-.053,.033,.033],[-.038,.039,.039],[.012,.042,.042],
    [.058,.043,.043],[.062,.042,.042],[.0625,.039,.039],[.058,.038,.038],
    [.0,.037,.037],[-.037,.031,.031],[-.039,.001,.001]],n)
   b.loft(k,aqua,[[.043,.0432,.0432],[.053,.0436,.0436]],n)
   b.loft(k,dusk,[[-.062,.026,.026],[-.058,.03,.03],[-.054,.03,.03]],n)
   b.path(k,glaze,[[.037,.038,0],[.064,.042,.0],[.077,.015,.001],[.068,-.019,.0],[.036,-.034,.0]],.007,0,b.p.detail?17:8,b.p.detail?8:4)
   if(!b.p.detail)return
   b.loft(k,gold,[[.056,.0434,.0434],[.059,.0433,.0433]],n,metal)
   b.oval(k,dusk,[0,.006,.042],[.018,.018,.00168],null,ink,1,16,7,0)
   for(const s of pm)b.oval(k,cream,[s*.0046,.005,.0441],[.0035,.009,.00126],Q(.0,.0,.52),ink,.95,8,5,0)
 },
 rag(b,k){
   const shape=(u,t,off=0)=>{
     const f=u*2-1
     const h=Math.sin(u*Math.PI*3.+4.71*t)*.006
     return [-.009-.024*t*t+.022*f*f+h+off,.063-.169*t+.007*f+.005*Math.sin(u*6.16),f*(.044+.016*t)]
   }
   b.patch(k,0xe3eee8,b.p.detail?12:6,b.p.detail?8:4,(u,t)=>{
     const h=.5+.5*Math.sin(6.28*u*2.56+4.71*t)
     return [...shape(u,t),blend(0x99c7c7,cream,h*.539+.44)]
   },0,0)
   for(const t of [.062,.911]){
     b.patch(k,aqua,b.p.detail?12:6,1,(u,v)=>shape(u,t+v*.024,-.00074),ink,0)
   }
   if(!b.p.detail)return
   for(let i=0;i<9;i++){
     const a=shape(i/8,1,-.001)
     b.line(k,glaze,[a,[a[0]-.0019,a[1]-.0054,a[2]+(i-5)*.00067]],.00113,0,4,0)
   }
 },
 ticket(b,k){
   b.box(k,dusk,[0,0,0],[.0428,.0273,.00173],null,0,.201,10,4)
   b.box(k,aqua,[0,-.002,.0016],[.0411,.0234,.00074],null,0,.233,8,4)
   if(!b.p.detail)return
   b.box(k,cream,[0,-.009,.00245],[.0411,.0043,.00052],null,ink,.372,7,4)
   for(let i=0;i<3;i++)b.box(k,cream,[-.029+.0071*i,.0078,.00269],[.0021,.008-i*.001,.00041],Q(0,0,-.53),ink,.41,8,4)
   b.box(k,0xdcead2,[.023,.009,.00251],[.011,.006,.00071],null,ink,.312,7,4)
   b.box(k,0x1e3446,[0,.011,-.002],[.0411,.0043,.00073],null,ink,.441,8,4)
 }
}
export function residentProps(builder){
 const start=builder.fx.length
 for(const k of ['mug','rag','ticket'])profiles[k](builder,k)
 for(let i=start+2;i<builder.fx.length;i+=3)builder.fx[i]=0
}
// Azure props use the same silhouettes as resident props. They live on a
// dedicated non-skinned node; their placement follows the solved contact.
export function handProp(type){
 const b=new Pattern({detail:true},{[type]:{i:0}})
 profiles[type](b,type)
 const g=b.geometry()
 for(const k of ['weave','skinIndex','skinWeight'])g.deleteAttribute(k)
 const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:type==='mug'?.317:.833})
 const mesh=new T.Mesh(g,m);mesh.castShadow=true;mesh.receiveShadow=true
 mesh.name='Resident / '+type;mesh.visible=false;return mesh
}
