import {drawOnce,decalText} from '../../../library/kit.js'
import {propMaterial} from '../../../library/surfaces.js'
import {ink,chrome,steel,deep} from '../../../actors/streetside/forge.js'

const styles={
 short:{x:-2.434,y:2.343,z:-2.733,w:2.752,h:.644,base:'#125470',mark:'#ffc56c',icon:'P',text:'便利店短停',line:'CORNER MART   /   PARKING',limit:'15',unit:'分钟'},
 ev:{x:0,y:2.677,z:.399,w:2.31,h:.526,base:'#0d555d',mark:'#85f9c2',icon:'EV',text:'白汐快充',line:'BAY CHARGE   /   DC',limit:'90',unit:'kW'},
 loading:{x:3.043,y:2.259,z:-2.727,w:2.176,h:.51,base:'#263648',mark:'#ffb440',icon:'L',text:'货运装卸',line:'FREIGHT   /   LOADING ONLY',limit:'20',unit:'分钟'}
}
export function panel(b,kind,lod){
 const s=styles[kind],r=b.at(s.x,s.y,s.z)
 r.box(0,0,0,s.w,s.h,.118,deep,'metal',.046)
 if(!lod){
  r.box(0,0,.043,s.w-.018,s.h-.024,.039,chrome,'metal',.015)
  r.box(0,s.h*.5+.018,.017,s.w+.057,.047,.216,ink,'metal',.015)
  r.box(0,s.h*.5-.011,.093,s.w-.118,.015,.024,0xffedbe,'led')
  for(const side of [-1,1]){
   r.box(side*(s.w*.5-.076),0,-.065,.054,s.h-.033,.03,steel,'metal')
   r.box(side*(s.w*.5-.017),0,.057,.019,s.h-.104,.015,ink,'rubber')
  }
 }
}
function graphics(kind){
 if(typeof document==='undefined')return propMaterial('solid')
 const s=styles[kind]
 return drawOnce('parking / '+kind,704,160,(g,w,h)=>{
  g.fillStyle=s.base;g.fillRect(0,0,w,h)
  g.fillStyle=s.mark;g.fillRect(8,8,150,h-16)
  const symbol=kind==='ev'
  decalText(g,s.icon,83,86,symbol?78:119,s.base,135,900,'Arial')
  decalText(g,s.text,362,69,73,'#fffbea',321)
  decalText(g,s.line,361,130,21,s.mark,326,800,'Arial')
  g.fillStyle='#b2d6d1';g.fillRect(545,29,2,102)
  decalText(g,s.limit,621,62,82,s.mark,119,900,'Arial')
  decalText(g,s.unit,622,125,31,'#fffbea',114,700,symbol?'Arial':'Microsoft YaHei')
  g.fillStyle=s.mark;g.fillRect(687,8,8,h-16)
 },{bright:1.067})
}
export function face(b,kind){
 const {x,y,z,w,h}=styles[kind]
 b.plane(x,y,z+.065,w-.077,h-.067,0xffffff,graphics(kind))
}
