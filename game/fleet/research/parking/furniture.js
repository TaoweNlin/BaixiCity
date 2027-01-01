import * as T from 'three'
import {pm,top,X,Z,steel,chrome,ink,rubber,deep,enamel,mint,orange,yellow,red} from '../../../actors/streetside/forge.js'
import {plan} from './plan.js'

const coal=0x293443,slate=0x4c626b,steelBlue=0x456078
const stopShape=new T.BoxGeometry(.596,.097,.198)
const ps=stopShape.attributes.position
for(let i=0;i<ps.count;i++)if(ps.getY(i)>0){
 ps.setX(i,ps.getX(i)*.829);ps.setZ(i,ps.getZ(i)*.451)
}
stopShape.computeVertexNormals()
function stop(b,accent,lod){
 b.mesh(stopShape,0,.0485,0,rubber,'rubber')
 if(lod===2)return
 b.box(0,.0983,0,.264,.003,.062,accent)
 for(const s of pm){
  // Sloped, recessed retroreflectors follow both faces of the rubber block.
  b.sheet(.119*s,.046,.0758,.135,.068,accent,'paint',[-.51,0,0])
  if(lod)continue
  b.cylinder(s*.194,.098,0,.022,.006,deep,'rubber',0,1,9)
  b.cylinder(s*.194,.102,0,.013,.006,chrome,'metal',0,1,6)
 }
 if(!lod)b.shade(0,.003,0,.819,.376,top,.41,.474)
}
function channel(b,lod){
 if(lod===2)return
 const z=2.808
 b.box(0,.002,z,8.178,.004,.13,coal,'metal')
 for(const s of pm)b.box(0,.005,z+s*.057,8.156,.005,.008,steel,'alloy')
 if(lod)return
 // Flat steel bridges across the slot leave the darker trench exposed.
 for(let j=0;j<9;j++){
   const t=b.at((j-4)*.902,0,z)
   for(let i=0;i<15;i++)t.sheet((i-7)*.059,.005,0,.032,.103,slate,'metal',top)
   t.box(.421,.006,0,.027,.004,.111,steel,'metal')
   t.cylinder(.421,.009,0,.006,.003,chrome,'alloy',0,1,6)
 }
}
export function groundwork(b,kind,lod){
 const {centres,track,stop:depth,paint}=plan[kind]
 for(const x of centres)for(const s of pm)stop(b.at(x+track*s,0,depth),paint,lod)
 const parts=lod===2?1:8,span=8.34/parts
 for(let i=0;i<parts;i++)b.box(-4.17+(i+.5)*span,.072,-2.749,span-.01,.144,.272,0xb5b7b1,'stone')
 channel(b,lod)
 if(!lod){
  for(const [i,x] of centres.entries())for(const s of pm){
   // Dark rolls sit between the asphalt and the mineral paint.
   const xx=x+s*track
   b.shade(xx,.0018,.13+i*.06,.289,4.861,top,.094,.481,1)
   b.shade(xx+.026,.0025,-1.362,.281,.583,top,.146,.471,1)
   b.shade(xx-.019,.0022,1.039+i*.13,.172,1.82,top,.066,.41,1)
  }
  for(const s of pm){
   b.box(s*4.167,.003,0,.037,.006,5.782,0x52575e,'stone')
   b.box(s*3.872,.086,-2.612,.154,.047,.008,paint)
  }
  b.shade(0,.003,-2.59,8.35,.374,top,.281,.579)
 }
}
export function pedestal(b,height=2.249,colour=steel,lod=0){
 b.box(0,(.144+height)*.5,0,.084,height-.144,.092,colour,'metal')
 if(lod)return
 b.box(0,.16,0,.191,.032,.194,steelBlue,'metal',.006)
 b.box(0,.213,0,.105,.093,.107,coal,'rubber')
 for(const s of pm)for(const z of pm)b.cylinder(.072*s,.186,.071*z,.012,.024,chrome,'alloy',0,1,6)
}
export function guard(b,accent,high,lod){
 const y=high?.731:.507
 b.cylinder(0,.5*y,0,.067,y,accent,'paint',0,1,12)
 if(lod===2)return
 b.cylinder(0,.054,0,.091,.108,coal,'rubber')
 b.cylinder(0,y-.003,0,.068,.026,deep,'rubber',0,.829)
 for(const f of [.635,.833])b.cylinder(0,f*y,0,.069,.041,enamel,'label')
 if(!lod){
  b.cylinder(0,.017,0,.115,.034,steelBlue,'metal',0,1,14)
  for(const s of pm)b.cylinder(.09*s,.039,0,.012,.014,chrome,'alloy',0,1,6)
  b.shade(0,.002,0,.399,.404,top,.414,.526,1)
 }
}
export function rail(b,kind,lod){
 const cargo=kind==='loading',short=kind==='short'
 const span=cargo?5.976:7.167
 const mid=cargo?-1.036:-.273
 const count=3
 const t=b.at(mid,0,-2.731)
 const tint=cargo?yellow:steelBlue
 for(let i=0;i<count+1;i++){
  const x=span*(i/count-.5)
  t.box(x,.393,0,.083,.516,.085,tint,'metal')
  if(!lod){
   t.box(x,.161,0,.17,.037,.164,slate,'metal',.008)
   t.box(x,.478,.004,.091,.091,.101,cargo?deep:enamel)
   t.box(x,.661,0,.093,.032,.095,deep,'rubber')
  }
 }
 t.box(0,.568,.067,span+.126,.102,.067,tint,'paint')
 if(lod!==2){
  t.box(0,.315,.041,span+.038,.05,.045,slate,'metal')
  for(let i=0;i<count*2;i++){
   const x=span*((i+.5)/(count*2)-.5)
   t.box(x,.568,.103,.198,.072,.012,cargo?ink:orange)
   if(!lod&&short)t.sheet(x,.568,.111,.101,.04,enamel,'label')
  }
 }
}
export function shortBay(b,lod){
 rail(b,'short',lod)
 for(const x of [-3.137,-1.731])pedestal(b.at(x,0,-2.787),2.56,steelBlue,lod)
 const k=b.at(3.75,0,-2.364)
 // Free-standing pay station with a shielded display and receipt chute.
 k.box(0,.069,0,.646,.138,.444,0xacb3b3,'stone',.03)
 k.box(0,.808,0,.505,1.345,.331,0x165971,'paint',.046)
 k.box(0,1.519,0,.514,.609,.376,enamel,'paint',.048)
 k.box(0,2.012,-.093,.139,.598,.117,steelBlue,'metal')
 k.box(0,2.247,0,.613,.613,.112,deep,'metal',.042)
 k.label('park',0,2.247,.06,.55,.55)
 if(lod===2)return
 k.box(0,1.55,.189,.442,.45,.036,ink,'rubber',.017)
 k.label('code',.083,1.513,.211,.149,.149)
 k.box(0,1.814,.11,.578,.043,.339,0xf3854e,'paint',.012)
 k.box(0,1.681,.213,.37,.037,.013,mint,'led')
 k.box(0,1.168,.174,.387,.074,.065,coal,'metal')
 k.box(0,.426,.166,.421,.409,.018,steelBlue,'metal')
 k.label('brand',0,.899,.169,.213,.213)
 if(lod)return
 k.box(0,1.171,.209,.263,.019,.011,rubber,'rubber')
 k.box(0,1.134,.212,.34,.015,.057,chrome,'metal')
 k.label('serial',0,.592,.178,.23,.08)
 k.box(-.108,1.522,.211,.128,.092,.018,0x416071,'screen',.008)
 k.cylinder(-.107,1.421,.217,.021,.018,yellow,'led',Z)
 k.cylinder(.143,1.287,.198,.026,.028,red,'paint',Z)
 k.box(0,.173,0,.553,.068,.371,ink,'rubber',.01)
 for(let i=0;i<5;i++)k.box(0,.291+i*.046,.177,.311,.011,.015,ink,'rubber')
 for(const s of pm)k.box(s*.256,.933,0,.016,.535,.224,orange)
 k.shade(0,.003,0,.834,.78,top,.431,.41)
}
