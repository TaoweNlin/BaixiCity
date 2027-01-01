import {BoxGeometry} from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {Build,PI,TAU} from '../../library/kit.js'
import {clearPane} from '../heart/form.js'
import {bottom,cars} from './layout.js'
const cap=new RoundedBoxGeometry(1,1,1,2,.131)
const panes=[-1,1].map(shift=>{
 const g=new BoxGeometry();g.bxSlide=shift
 return g
})
const paint=[0xff6438,0x0db5bc,0xffb236,0xec617a,0x4084ce,0xfc8752]
const gun=0x24435e,cream=0xfff4df,teal=0x6effed,silver=0xd7e3e8,lemon=0xffb657
// Each body is built at its own pivot. Its panels are addressed by the same
// dynamic suspension list as the wheel; only one pair of doors ever opens.
export function pod(p,j){
 const seat=paint[j%paint.length],glow=j%2?teal:0xffe1a3
 const q=p.at(0,-bottom,0)
 q.put(cap,0,-.094,0,2.514,.209,2.362,seat,'coat')
 q.put(cap,0,-.206,0,2.191,.093,2.117,gun,'metal')
 q.box(0,-.018,0,2.338,.031,2.252,0xddc0a1,'wood')
 q.put(cap,0,2.086,0,2.594,.201,2.462,seat,'coat')
 q.put(cap,0,2.211,0,2.148,.131,2.072,cream,'paint')
 q.box(0,1.974,0,1.636,.052,1.356,0xffecba,'lit')
 q.rod(0,bottom,0,.136,2.351,gun,'metal',PI*.5,0,true)
 for(let s of [-1,1]){
    const x=1.197*s
    for(const z of [-1.093,1.093]){
       q.box(x,1.039,z,.092,2.128,.126,gun,'metal')
       q.box(x,1.016,z+.058*Math.sign(z),.124,1.967,.054,cream,'paint')
    }
    q.box(x,1.112,0,.036,1.725,2.12,0xb1e9fb,clearPane)
    q.box(x,.182,0,.087,.378,2.32,seat,'coat')
    q.box(x,.684,0,.066,.046,2.264,silver,'metal')
    q.box(x,1.843,0,.086,.074,2.173,glow,'lit')
    q.box(x*.847,.231,.081,.493,.449,1.801,gun,'rubber')
    q.put(cap,x*.842,.446,.073,.518,.122,1.834,seat,'rubber')
    q.box(x*.952,.765,.066,.136,.667,1.826,seat,'rubber')
    for(const a of [-.476,.456])q.box(x*.876,.671,a,.185,.063,.061,gun,'metal')
    q.rod(0,bottom,s*1.184,.214,.131,silver,'metal',PI*.5,0,true)
    q.rod(0,bottom,s*1.269,.158,.087,seat,'coat',PI*.5)
    q.box(s*.879,.935,-1.106,.531,1.78,.053,0xc2e9f3,clearPane)
    q.box(s*.891,.153,-1.106,.557,.324,.081,seat,'coat')
    q.box(s*.593,.988,-1.134,.046,1.984,.078,gun,'metal')
    const slide=panes[s===1?1:0]
    q.put(slide,s*.292,.997,-1.19,.58,1.953,.036,0xbeeaf4,clearPane)
    q.put(slide,s*.029,.988,-1.211,.035,1.982,.044,gun,'metal')
    q.put(slide,s*.298,.131,-1.211,.589,.267,.078,seat,'coat')
    q.put(slide,s*.298,.811,-1.215,.589,.06,.066,glow,'lit')
    q.put(slide,s*.095,.876,-1.24,.036,.29,.042,gun,'metal')
    q.box(0,1.911,1.166*s,2.362,.063,.097,glow,'lit')
    q.box(0,-.066,1.16*s,2.11,.054,.083,cream,'lit')
 }
 q.box(0,1.108,1.112,2.351,1.648,.039,0xb2deef,clearPane)
 q.box(0,.183,1.109,2.374,.391,.108,seat,'coat')
 q.box(0,.626,1.109,2.374,.067,.08,cream,'metal')
 q.rod(0,.653,.996,.035,2.298,gun,'metal',0,PI*.5)
 q.put('ring',0,.193,1.179,.227,.227,.41,cream,'lit')
}
export function enamel(hub,R,ring){
 const tints=[0xff7031,0xff9742,0xffdf7c]
 const pt=(t,r,z)=>[r*Math.cos(t),r*Math.sin(t),z+Math.sign(z)*.551]
 for(const s of [-1,1]){
   ring(hub,1.625*s,R-.368,.141,0xf77529,'coat')
   ring(hub,1.52*s,R-1.489,.108,0xff8830,'paint')
   ring(hub,2.277*s,4.53,.291,0xf2752e,'metal')
   for(let k=0;k<cars;k++){
      const a=k*TAU/cars
      const b=(k+.5)*TAU/cars
      const e=(k+1)*TAU/cars
      const p=pt(a,R-.49,1.11*s),q=pt(b,R-1.443,1.11*s),r=pt(e,R-.49,1.11*s)
      hub.line(p,q,.055,tints[0],'paint')
      hub.line(q,r,.055,tints[1],'paint')
      hub.line(pt(a,2.5,1.264*s),pt(a+.075,R-1.62,1.071*s),.045,0xe69140,'metal')
      hub.line(pt(a,2.5,1.264*s),pt(a-.075,R-1.62,1.071*s),.028,cream,'metal')
      hub.put('ball',...pt(b,R-1.407,1.306*s),.22,.22,.19,tints[k%3],'lit')
      hub.put('ball',...pt(a,4.531,2.068*s),.21,.21,.19,k%2?teal:0xffeca6,'lit')
   }
 }
}
