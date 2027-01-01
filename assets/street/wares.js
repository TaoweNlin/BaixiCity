// Objects use metres and a counter-top origin. The same stock populates
// display cases, outdoor stalls and walk-in interiors at different densities.
import * as T from 'three'
import {PI,TAU,seeded} from './kit.js'
import {lathe} from './fittings.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {label} from './print.js'
import {shelving,edition} from './editions.js'
const gold=0xd09a57,iron=0x253243,cream=0xffead2,walnut=0x985634,ash=0xbb8f64
const soft=new RoundedBoxGeometry(1,1,1,1,.096)
const bread=[0xf4bb62,0xd99539,0xc77932,0xf3c077]
const dye=[0x37b0bf,0xededdb,0x3d6277,0xf39678,0xe9bf6a,0x693538,0x456374]
const colors=[0xe2bac3,0xf7e486,0xe9716a,0x56b6cc,0x9f9dd9,0x487291]
const glass=lathe([[0,0],[.044,.002],[.052,.008],[.058,.151],[.053,.176],[.021,.218],[.021,.264],[.024,.27],[.024,.282],[0,.282]],12)
const jug=lathe([[0,.002],[.058,.002],[.073,.022],[.119,.16],[.088,.216],[.048,.243],[.048,.283],[.034,.285],[.034,.257]],18)
const cuff=new T.TorusGeometry(.495,.032,5,18)
const shirt=(()=>{
 const p=new T.Shape();p.moveTo(-.07,.58);p.quadraticCurveTo(0,.431,.084,.58)
 for(const [x,y] of [[.21,.536],[.329,.305],[.213,.239],[.171,.318],[.195,.01],[.063,0],[-.188,.018],[-.16,.321],[-.213,.24],[-.322,.301],[-.207,.538]])p.lineTo(x,y)
 p.closePath();return new T.ExtrudeGeometry(p,{depth:.044,bevelThickness:.007,bevelSize:.008,bevelSegments:1})
})()
export function juice(b,tint=0xff882e,s=1){
 b.put(glass,0,0,0,s,s,s,tint,'coat')
 b.rod(0,.122*s,0,.058*s,.094*s,cream,'canvas')
 b.rod(0,.118*s,.057*s,.031*s,.013*s,tint,'paint',PI/2)
 b.rod(0,.28*s,0,.026*s,.034*s,iron,'metal')
}
export function plush(b,tint,s=1){
 const part=(x,y,z,w,h,d,c,m='canvas',r=0)=>b.put('ball',x*s,y*s,z*s,w*s,h*s,d*s,c,m,0,0,r)
 part(0,.151,0,.265,.312,.216,tint)
 part(0,.325,.024,.352,.274,.291,tint)
 part(0,.303,.093,.293,.194,.207,0xfff4df)
 for(const i of [-1,1]){
    part(i*.119,.427,.021,.11,.165,.117,tint,'canvas',-i*.5)
    part(i*.122,.441,.067,.063,.084,.043,0xffafa7,'paint',-i*.5)
    part(i*.064,.317,.187,.028,.043,.028,iron,'coat')
    part(i*.062,.328,.2,.011,.011,.011,cream,'lit')
    part(i*.091,.286,.176,.036,.022,.019,0xff9899)
    part(i*.104,.057,.083,.119,.111,.147,tint)
    part(i*.131,.158,.018,.085,.187,.089,tint,'canvas',i*.614)
 }
 part(0,.288,.197,.03,.019,.017,0x603947)
 b.rod(0,.217*s,0,.112*s,.035*s,0xc3493b,'canvas')
 part(0,.199,.11,.049,.05,.049,0xefbb4f,'brass')
}
export function flowers(b,seed=1,lod=0,scale=1){
 const r=seeded(seed),t=r.pick([0xffdeaf,0x9bc5b8,0x2f706b,0xf7eee4,0x885237])
 b.put(jug,0,0,0,scale,scale,scale,t,'ceramic')
 const count=lod?5:11
 for(let i=0;i<count;i++){
   const a=i*2.4,d=(.05+r()*.21)*scale,x=Math.cos(a)*d,z=Math.sin(a)*d
   const y=(.368+.172*r()+.151*(1-i/count))*scale
   b.line([0,.255*scale,0],[x,y,z],.0058*scale,0x246940,'green')
   for(let j=0;j<2;j++){
     const m=b.at(x*.58,y*.58+.104*scale,z*.58,a+j*PI)
     m.put('frond',0,.023,.056*scale,.059*scale,.016*scale,.169*scale,r.pick([0x277650,0x89ad45,0x25985e]),'green',-.461)
   }
   const q=b.at(x,y,z,a)
   const tone=r.pick([0xffdec7,0xfc95aa,0xe76a88,0xf79058,0xffedd1,0xffdd7b])
   if(!lod)for(let j=0;j<6;j++)q.at(0,0,0,j*TAU/6).put('frond',0,.014,.027*scale,.039*scale,.025*scale,.071*scale,tone,'canvas',-.467)
   q.put('frond',0,.026,0,(lod?.092:.039)*scale,.041*scale,.051*scale,lod?tone:0xffac2e,'coat')
 }
}
export function pastries(q,k,i,r,lod){
 const tone=r.pick(bread)
 if(k==='ice'||k==='crepe'){
   q.rod(0,.061,0,.086,.118,k==='ice'?0x2a8c98:0xe5a860,'ceramic')
   q.rod(0,.119,0,.096,.023,cream,'coat')
   for(let j=-1;j<=1;j++)q.put('ball',j*.041,j===0?.203:.157,j*.029,.115,.126,.127,r.pick([0xffb3ae,0xffcf78,0xefe2bb,0x9fc689]),'canvas')
   q.line([0,.144,-.039],[.076,.283,-.125],.009,gold,'brass')
   q.put('frond',0,.273,0,.053,.071,.059,0xcc3425,'coat')
 }else if(i%3===0){
   q.put('ball',0,.107,0,.239,.216,.281,tone,'canvas')
   for(let j=-1;j<=1;j++)q.put('frond',0,.209,.076*j,.131,.015,.036,cream,'canvas',0,-.25)
 }else if(i%3===1){
   q.put(cuff,0,.091,0,.212,.212,.319,0xb86b24,'canvas',PI/2)
   for(let j=-3;j<=3;j++){
     const a=j*.497
     q.put('ball',.125*Math.sin(a),.072,.115*Math.cos(a)-.054,.156-.028*Math.abs(j),.159-.033*Math.abs(j),.169-.026*Math.abs(j),tone,'canvas',0,a)
   }
 }else{
   q.rod(0,.081,0,.106,.157,0xdca674,'canvas')
   for(let j=0;j<3;j++)q.rod(0,.047+j*.055,0,.107,.024,cream,'canvas')
   q.put('ball',0,.183,0,.135,.067,.123,cream,'canvas')
   q.put('frond',.025,.214,0,.066,.084,.069,0xe54547,'coat')
 }
}
function clothing(b,p,w,k,r,lod){
 const W=w-.165,N=Math.max(1,Math.floor(W/.611))
 b.rod(0,2.247,-.523,.023,W,gold,'brass',0,PI/2)
 for(const j of [-1,1])b.rod(j*W*.466,2.51,-.523,.01,.55,iron,'metal')
 for(let i=0;i<N;i++){
   const x=W*((i+.5)/N-.5)
   const q=b.at(x,2.244,-.513,(r()-.48)*.671)
   q.put(cuff,0,-.021,0,.113,.128,.135,iron,'metal')
   const tone=i%3===0?p.brand.base:r.pick(dye)
   for(let s of [-1,1])q.line([0,-.073,0],[s*.199,-.172,0],.014,ash,'wood')
   q.put(shirt,0,-.771,0,1,1.137,1,tone,'canvas')
   if(!lod){
      q.box(-.09,-.312,.056,.073,.076,.01,p.brand.accent,'canvas')
      q.box(-.09,-.286,.066,.044,.014,.011,cream,'canvas')
      q.box(.067,-.201,.073,.041,.094,.014,cream,'canvas',0,.11)
   }
   for(let j=0;j<2+(i+k)%3;j++)q.put(soft,0,-1.495+j*.064,0,.416,.072,.307,r.pick(dye),'canvas')
 }
 b.box(0,.649,-.558,W,.123,.731,ash,'wood')
}
function shelves(q,p,w,k,r,lod){
 const {trade,base,accent}=p.brand
 const food=['crepe','ice','bakery'].includes(trade),floral=trade==='garden'
 const count=floral?2:trade==='toy'||trade==='games'?3:4
 const start=food?.79:.453,step=(2.336-start)/count
 for(let j=0;j<count;j++){
   const h=start+j*step
   q.box(0,h,-.475,w-.145,.069,.637,j%2?ash:walnut,'wood')
   q.box(0,h+.028,-.15,w-.127,.032,.031,gold,'metal')
   if(!lod)q.box(0,h-.043,-.261,w-.192,.026,.052,0xffdf97,'lit')
   const spacing=food?.338:floral?.697:trade==='soda'?.26:.482
   const N=Math.max(1,Math.floor((w-.185)/spacing))
   for(let i=0;i<N;i++){
      const x=(w-.216)*((i+.5)/N-.5)
      const b=q.at(x,h+.036,-.451,(r()-.5)*.291)
      const n=i+j+k
      if(trade==='toy'||trade==='games'){
         if(!lod&&n%3!==0)plush(b,r.pick(colors),.997)
         else{
           b.put(soft,0,.175,0,.372,.345,.263,r.pick(colors),'paint')
           label(b,p,'button',0,.186,.141,.218,.218)
         }
      }else if(food)pastries(b,trade,n,r,lod)
      else if(floral)flowers(b,n*1267,lod,.918)
      else if(trade==='records'){
         b.box(0,.208,0,.407,.404,.039,r.pick(dye),'canvas')
         b.rod(0,.216,.035,.174,.024,0x1d1d2a,'coat',PI/2,0,true)
         b.rod(0,.216,.056,.069,.013,r.pick(colors),'lit',PI/2)
      }else if(trade==='craft'){
         b.put(jug,0,0,0,.86+r()*.41,1+r()*.32,1,r.pick(dye),'ceramic')
         b.rod(0,.277,0,.067,.015,gold,'brass')
      }else if(trade==='photo'){
         b.put(soft,0,.134,0,.329,.229,.151,r.pick([iron,0x6e645c,0x263442]),'rubber')
         b.box(-.08,.26,0,.11,.031,.111,cream,'metal')
         b.rod(0,.108,.116,.09,.175,0x2c3041,'metal',PI/2)
         b.rod(0,.108,.199,.064,.032,0x2368a4,'glass',PI/2)
      }else if(trade==='soda')juice(b,r.pick([0xefa83e,0xff6c1b,0x3aa7c1,0xe04d49]),1.221)
      else if(trade==='pigments'){
         b.rod(0,.139,0,.159,.258,r.pick(colors),'paint')
         b.rod(0,.272,0,.168,.031,0x716c78,'metal')
      }else{
         b.box(0,.168,0,.34,.322,.349,n%3===0?base:accent,'paint')
         b.box(0,.232,.179,.176,.078,.014,cream,'canvas')
      }
      if(!lod&&i%2===1)b.box(0,.027,.302,.086,.06,.013,0xfff5ce,'paint',-.02,0,-.21)
   }
 }
}
export function arrangement(q,p,width,k,lod){
 const {trade,base,accent}=p.brand
 const r=seeded(p.seed+k*357)
 if(trade==='books'){
   shelving(q.at(0,0,-.614),{w:width-.068,height:2.021+.147*(k%3),start:.474,lod,seed:k*117+2})
   if(!lod)for(let j=0;j<3;j++)edition(q,j*7+k,(j-1)*width*.281,2.273+.147*(k%3),-.514,.376)
 }else if(trade==='apparel')clothing(q,p,width,k,r,lod)
 else if(['hotel','screen','theatre'].includes(trade)){
    const w=Math.min(1.135,width*.813)
    q.box(0,1.516,-.39,w+.09,1.98,.192,gold,'metal')
    label(q,p,'poster',0,1.516,-.281,w,1.904)
    for(const j of [-1,1])q.box(j*(w*.5+.099),1.516,-.344,.033,2.177,.085,0xffce76,'lit')
 }else shelves(q,p,width,k,r,lod)
}
