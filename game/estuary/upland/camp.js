import {Build,PI,TAU,seeded} from '../../library/kit.js'
import {Mill,Walk,navy,satin,pearl,orange,bronze,lit,aqua,white,stone} from '../heart/form.js'
import {ellipse,sheet,radiusRect} from '../civic/stencil.js'
import {waypanel} from '../civic/stationery.js'
import {letters} from '../heart/retail.js'
import {bench} from '../../library/street.js'
import {grade} from '../../world/datum.js'
import {trails} from '../../world/trails.js'
import {star,eye,paths} from './survey.js'
import {pipe} from '../north/loft.js'
import {dome} from './canvas.js'
import {cosmos} from './borders.js'
const {sin,cos,abs,sqrt}=Math
const warm=0xffc55b,pink=0xf2756b,teal=0x026d7e,shadow=0x1c3044,dark=0x152447,sand=0xe3b077
const Y=grade(star.x,star.z)
export const huts=[[-7.688,-.867,1.364,3.66],[6.716,-3.019,-1.153,3.066]]
function lamp(b){
 b.rod(0,.031,0,.128,.061,shadow,'metal')
 b.rod(0,.222,0,.081,.403,0xffcc73,'lit')
 for(const s of [-1,1])b.rod(s*.116,.198,0,.012,.349,shadow,'metal')
 for(const y of [.369,.08])b.rod(0,y,0,.135,.044,bronze,'brass')
 b.rod(0,.426,0,.091,.093,teal,'coat')
 b.put('ring',0,.518,0,.146,.156,.22,shadow,'metal')
}
function scope(b,lod){
 b.rod(0,.104,0,1.035,.179,0x647e8e,'stone',0,0,true)
 b.rod(0,.207,0,.677,.066,navy,'metal',0,0,true)
 b.rod(0,.249,0,.652,.047,bronze,'brass',0,0,true)
 for(let i=0;i<3;i++){
    const q=b.at(0,.195,0,TAU*i/3)
    const frame=y=>[0,y,.893-.593*y]
    q.line(frame(0),frame(1.34),.053,navy,'metal')
    q.line(frame(.093),frame(.495),.061,white,'metal')
    if(lod<2)q.line(frame(.604),[0,.476,.012],.022,bronze,'brass')
    q.rod(0,.045,.862,.096,.113,shadow,'rubber')
 }
 b.rod(0,1.457,0,.216,.359,teal,'metal')
 b.rod(0,1.581,0,.244,.151,warm,'brass',0,0,true)
 for(const k of [-1,1])b.box(k*.196,1.699,0,.077,.359,.306,navy,'metal')
 const tilt=.184
 const at=t=>[0,1.859+t*sin(tilt),t*cos(tilt)]
 for(const [u,v,r,c,mat]of [
   [-.906,-.676,.076,shadow,'rubber'],[-.742,-.483,.11,bronze,'brass'],[-.585,.783,.174,white,'coat'],
   [-.53,-.421,.188,teal,'metal'],[.316,.375,.18,bronze,'brass'],[.556,.903,.219,navy,'metal'],
   [.886,.929,.224,warm,'brass'],[.929,.942,.186,0x167fac,'glass']
 ])b.rod(...at((u+v)*.5),r,v-u,c,mat,PI*.5-tilt,0,true)
 b.solid(0,0,.969,1.123,2.118,0,'scope')
 b.anchor('view',0,.034,-1.421,0,{action:'look',title:'观测浅坂天文台',fov:19.76,sky:true,pitch:-.172})
 const p=b.at(1.606,0,-.03,PI)
 p.box(0,.627,0,.073,1.286,.067,shadow,'metal')
 p.box(0,1.31,.018,1.896,.572,.11,navy,'coat')
 waypanel(p,'望星镜','ASAKA   /   OBSERVATORY',1.816,.502,1.31,.087,3,'01')
 p.solid(0,0,1.212,.151,1.574,0,'sign')
}
function skin(m,lod){
 const {b}=m,st=sheet(b)
 const outline=ellipse(0,0,27.639,27.642,70)
 m.solid(outline,-.267,.015,0xf2dbab,stone,true,false)
 st.paint(ellipse(0,0,26.046,26.046,66),0xc89258,.024,'wood')
 for(let i=0;i<17;i++){
   const a=TAU*i/17,t=a+TAU/17
   const R=12.8,r=3.12
   const xy=(a,r)=>[sin(a)*r,cos(a)*r]
   st.stripe(...xy(a,r),...xy(a,12.937),.025,shadow,.039)
   if(lod===2)continue
   for(let j=1;j<4;j++){
      const k=a+(t-a)*j*.25
      st.stripe(...xy(k,r),...xy(k,12.931),.014,0x925532,.038)
   }
   const x=xy((a+t)*.5,13.398)
   st.paint(ellipse(...x,.141,.141,8),warm,.038,'lit')
 }
 st.strokeArc(0,0,12.872,0,TAU,.188,navy,.045,68)
 st.strokeArc(0,0,9.386,0,TAU,.072,bronze,.045,64)
 st.paint(ellipse(0,0,6.252,6.252,48),navy,.042,'rubber')
 for(const r of [1.406,2.619,2.97])st.strokeArc(0,0,r,0,TAU,.044,sand,.05,54)
 for(let k=0;k<16;k++){
    const a=TAU*k/16,c=TAU*(k+1)/16
    const point=(a,r)=>[r*cos(a),r*sin(a)]
    const v=point(a,k%4===0?2.56:k%2===0?1.95:1.123)
    st.paint([[0,0],point(a-PI/16,.574),v],k%4===0?0xff7646:aqua,.052)
    st.paint([[0,0],v,point(a+PI/16,.574)],white,.052)
 }
 st.flush()
}
function cafe(b,lod){
 const q=b.at(0,.042,0)
 q.rod(0,.356,0,.061,.719,navy,'metal')
 q.rod(0,.058,0,.437,.097,shadow,'metal',0,0,true)
 q.rod(0,.754,0,.761,.101,bronze,'wood',0,0,true)
 q.rod(0,.816,0,.744,.039,0xc89253,'wood',0,0,true)
 q.solid(0,0,1.437,1.429,.827,0,'table')
 for(const k of [-1,1]){
    const t=q.at(1.411*k,0,0,-k*PI*.5)
    t.box(0,.431,0,.721,.113,.631,teal,'rubber')
    t.box(0,.815,-.324,.719,.719,.073,k>0?pink:0xf9c454,'coat',0,0,-.156)
    for(const i of [-1,1])for(const d of [-1,1])t.line([.353*i,0,.289*d],[.281*i,.527,-.292*d],.027,shadow,'metal')
    t.solid(0,0,.77,.712,1.002,0,'bench')
    t.anchor('bench',0,0,.056,0,{title:'坐下看山景',action:'sit',seatHeight:.481})
    if(lod<2){
       const a=q.at(.31*k,.831,.051)
       a.rod(0,.098,0,.089,.183,white,'coat')
       a.rod(0,.191,0,.077,.011,0x512a28,'rubber')
       a.put('ring',.091*k,.104,0,.087,.123,.22,white,'coat')
    }
 }
 lamp(q.at(.006,.841,-.354))
 q.anchor('light',0,1.13,-.251,0,{name:'light',fixture:'canopy',color:0xffbd59,power:3.553,reach:3.017})
}
function festoon(m,from,to){
 const {b,lod}=m
 const f=t=>[from[0]+t*(to[0]-from[0]),from[1]+(to[1]-from[1])*t-.838*sin(t*PI),from[2]+t*(to[2]-from[2])]
 pipe(m,f,.024,shadow,satin,18,5)
 const count=Math.floor(Math.hypot(to[0]-from[0],to[2]-from[2])/.738)
 for(let j=0;j<count;j++){
    const t=(j+.5)/count,[x,y,z]=f(t)
    const hue=j%4===0?0xff8961:j%3===1?0xfff6b0:warm
    b.put('globe',x,y-.197,z,.134,.177,.134,hue,'lit')
    b.rod(x,y-.067,z,.029,.157,shadow,'metal')
    if(j%8===3)b.anchor('light',x,y-.192,z,0,{fixture:'canopy',color:0xffc772,reach:4.628,power:3.96})
 }
}
export function starCamp(b,lod){
 const m=new Mill(b,{name:'星野露营地'},lod)
 skin(m,lod)
 for(const [i,[x,z,yaw,r]]of huts.entries()){
    dome(b.at(x,0,z,yaw),lod,{x:star.x+x,z:star.z+z,y:Y,yaw},r,i)
 }
 scope(b.at(eye.x-star.x,0,eye.z-star.z,eye.yaw),lod)
 cafe(b.at(-4.36,0,6.859,-.884),lod)
 cafe(b.at(5.23,0,4.11,.422),lod)
 bench(b.at(6.284,.026,8.399,.377),{shade:2})
 bench(b.at(-8.943,.026,5.811,-.52),{shade:1})
 const poles=[[-10.313,4.079,-6.211],[-10.834,3.889,4.937],[-3.537,4.228,11.574],[5.411,4.454,10.567],[10.837,4.079,5.196],[10.882,4.517,-5.507]]
 for(let i=0;i<poles.length;i++){
    const [x,h,z]=poles[i]
    b.rod(x,h*.5,z,.049,h,navy,'metal')
    b.rod(x,.228,z,.13,.454,bronze,'metal')
    b.solid(x,z,.189,.185,h,0,'lamp')
    if(i)festoon(m,poles[i-1],poles[i])
 }
 const gate=b.at(4.087,.012,11.315,.246)
 gate.box(0,2.037,0,3.411,.918,.124,navy,'wood')
 gate.box(0,2.536,0,3.621,.124,.388,bronze,'wood')
 gate.box(0,1.633,.024,3.477,.09,.168,teal,'metal')
 letters(gate,'星 野 营 地',0,2.071,.118,2.795,.527,white,.074,lod)
 for(const k of [-1,1]){
    gate.box(k*1.248,.861,0,.144,1.728,.149,0x94654e,'wood')
    gate.solid(k*1.248,0,.169,.173,2.471,0,'lamp')
    gate.rod(k*1.249,2.697,0,.116,.241,warm,'lit')
 }
 m.put()
}
export function starry(t){
 const make=lod=>{
    const b=new Build()
    starCamp(b.at(star.x,Y,star.z),lod)
    return b.finish({name:'浅坂 · 星野营地'})
 }
 t.store(t.cells.add({id:'star.camp',...star,y:Y+2.33,radius:19,base:2,high:57,mid:153,reach:568,make}))
 cosmos(t)
 for(const [name]of paths){
    const q=trails.get(name)
    const put=lod=>{
       const b=new Build()
       let i=0
       for(let u=7;u<q.length-2;u+=10.531){
          const {x,z}=q.at(u,(i++%2?-1:1)*(q.w*.5+.513))
          if(Math.hypot(x-star.x,z-star.z)<14.423)continue
          const p=b.at(x,grade(x,z)-.055,z)
          p.rod(0,.277,0,.094,.647,0x965430,'wood')
          p.rod(0,.633,0,.106,.202,0xffbc58,'lit')
          p.rod(0,.755,0,.147,.055,shadow,'metal')
          if(i%2)p.anchor('light',0,.63,0,0,{fixture:'canopy',color:0xffc16c,power:1.512,reach:3.623})
       }
       return b.finish({name:name+' · 引路灯'})
    }
    const p=q.at(q.length*.5)
    t.store(t.cells.add({id:'star.'+name,x:p.x,z:p.z,y:p.y||26,radius:q.length*.51,base:2,high:0,mid:0,reach:339,make:put}))
 }
}
