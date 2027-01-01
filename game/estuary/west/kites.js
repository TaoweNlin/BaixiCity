import {PI,TAU,Build} from '../../library/kit.js'
import {drawOnce} from '../heart/ink.js'
import {harrier} from './orca.js'
const {sin,cos}=Math
const sky=0x214488,snow=0xfdfae9,coal=0x283752,aqua=0x13cfe5,coral=0xff6227,gold=0xffc234
export const whales=[
 {index:2,x:-412.35,z:83.19,dx:12.314,dz:14.88,size:.826,h:16.78,phase:.57},
 {index:0,x:-390.54,z:83.19,dx:17.33,dz:21.39,size:1.471,h:24.312,phase:2.87},
 {index:1,x:-333.64,z:83.19,dx:13.916,dz:14.56,size:1.011,h:17.391,phase:4.251}
]
function key(b,s,lod){
 const q=b.at(s.x,.013,s.z,.727)
 const hue=[sky,aqua,coral][s.index]
 q.rod(0,.087,0,.517,.188,coal,'metal',0,0,true)
 q.rod(0,.248,0,.381,.242,hue,'coat',0,0,true)
 q.rod(0,.641,0,.146,.729,snow,'metal',0,0,true)
 q.rod(0,.775,0,.15,.096,coral,'coat')
 q.rod(0,.956,0,.28,.166,coal,'metal')
 q.rod(0,1.244,0,.218,.731,gold,'brass',0,PI*.5,true)
 for(const s of [-1,1]){
    q.rod(.318*s,1.244,0,.299,.068,hue,'metal',0,PI*.5,true)
    q.box(.38*s,1.283,0,.076,.664,.139,coal,'metal')
    q.rod(.418*s,1.244,0,.089,.105,snow,'metal',0,PI*.5)
 }
 q.rod(0,1.643,0,.076,.831,coal,'metal',0,PI*.5)
 q.put('ring',0,1.731,0,.223,.239,.749,gold,'brass',0,PI*.5)
 q.solid(0,0,.913,.899,1.804,0,'kite.drum')
 if(lod===2)return
 for(let i=-7;i<=7;i++)q.rod(.038*i,1.244,0,.229,.021,i%2?0xcbc2ae:snow,'coat',0,PI*.5,true)
 for(let j=0;j<8;j++){
    const a=TAU*j/8
    q.rod(.417*sin(a),.19,.417*cos(a),.033,.037,snow,'metal')
 }
 q.rod(0,.437,0,.157,.083,0xffd856,'lit')
 q.rod(.475,1.051,0,.048,.197,coral,'coat',0,PI*.5)
 q.line([0,1.234,-.222],[0,1.724,0],.014,coal,'metal')
}
function panel(){
 return drawOnce('鲸风日 / 白帆海岸',768,256,c=>{
    c.fillStyle='#153488';c.fillRect(0,0,768,256)
    const art=(path,ink)=>{c.fillStyle=ink;c.fill(new Path2D(path))}
    art('M0 180 Q194 281 566 133 L412 252 H0Z','#2676fc')
    art('M0 211 Q302 280 511 175 L343 256 H0Z','#48ddff')
    c.fillStyle='#ffe249';c.beginPath();c.arc(649,163,132,0,TAU);c.fill()
    art('M499 105 Q546 41 646 101 Q719 129 746 104 L727 80 Q780 89 776 157 L699 146 Q512 200 499 105','#122755')
    art('M503 117 Q568 133 636 143 Q536 173 503 117 M578 93 Q621 73 612 103 Q575 124 578 93','#f4feff')
    c.fillStyle='#fff';c.font='900 83px Microsoft YaHei';c.fillText('风筝观景台',33,122)
    c.fillStyle='#ffca25';c.font='bold 34px Arial';c.fillText('ORCA    /    WIND DAYS',38,181)
 })
}
function lens(b,lod){
 const c=b.at(-344.79,0,82.923,-.913),a=.533
 c.rod(0,.07,0,.394,.152,coal,'metal',0,0,true)
 c.rod(0,.678,0,.17,1.241,sky,'coat',0,0,true)
 c.rod(0,1.136,0,.181,.128,coral,'lit')
 c.rod(0,1.308,0,.272,.143,snow,'metal',0,0,true)
 c.solid(0,0,.731,.664,1.945,0,'kite.lens')
 for(const k of [-1,1]){
    c.box(.283*k,1.482,0,.076,.366,.147,coal,'metal')
    c.rod(.316*k,1.601,0,.104,.206,coral,'coat',0,PI*.5)
    for(const [d,w,r,hue,mat]of [[0,.523,.152,gold,'brass'],[.24,.182,.156,coal,'metal'],[.34,.081,.174,snow,'coat'],[.388,.022,.144,0x1176ab,'glass'],[-.293,.128,.091,coal,'rubber']]){
       c.rod(.148*k,1.63+d*sin(a),d*cos(a),r,w,hue,mat,PI*.5-a,0,lod<2)
    }
 }
 c.anchor('view',0,0,-1.287,0,{action:'look',title:'看虎鲸风筝',fov:24.33,sky:true,pitch:-.554})
 const p=b.at(-346.517,0,83.31,PI)
 p.rod(0,.745,0,.081,1.472,coal,'metal')
 p.box(0,1.465,0,1.957,.711,.114,snow,'coat')
 p.box(0,1.114,0,1.853,.047,.151,coral,'lit')
 p.plane(0,1.465,.061,1.894,.656,0xffffff,panel())
 p.solid(0,0,1.971,.293,1.841,0,'kite.panel')
}
export function windDays(town){
 town.store(town.cells.add({id:'baifan.winds',x:-379,y:1,z:83,radius:37,reach:262,high:31,mid:81,make:lod=>{
    const b=new Build()
    for(const s of whales)key(b,s,lod)
    lens(b,lod)
    return b.finish({name:'海棠市集 · 风筝观景台'})
 }}))
 for(const s of whales)town.cells.add({id:'baifan.orca.'+s.index,x:s.x+s.dx*.826,y:s.h*.678,z:s.z+s.dz*.773,
   radius:26,reach:652,high:49,mid:137,base:2,evict:false,
   make:lod=>harrier(s,lod),run:(item,dt,t,player,night,d)=>item.fly(t,d)})
}
