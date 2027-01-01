import {V,Q,pm,TAU,blend,paintTone,ease,ramp,gauss,cream,navy,woven,leather,metal,ink,gold,resin} from './tailor.js'
import {form,patch,line,strip,band} from './form.js'
const H='head'
const straw=0xf8d99e,edge=0xdb995b
function ribbon({body:b,trim:t}){
 const {p}=b,color=p.coat
 const a=[-.107,1.736,-.113]
 const target=(x,y,z)=>[a[0]+.73*x+.655*z,a[1]+y,a[2]-.67*x+.746*z]
 for(const s of pm){
    const q=Q(.066,.721,s*-.222)
    b.oval(H,color,target(.029*s,.001,-.003),[.034,.0194,.012],q,woven,.565,b.size(11,6),b.size(6,3))
    if(b.full){
       t.path(H,0x22354d,[target(s*.009,.001,-.014),target(s*.024,.004,-.018),target(s*.047,.004,-.014)],.0022,woven,7,4,.740)
    }
    const stripAt=(u,v)=>{
       const l=1.-v,z=.214*(1.-.119*s)
       const x=ease(.018*s,.009+.036*s,l)+(u-.5)*(.023+.003*l)
       const y=-l*z+.009*l*u*(s<0?-1:1)+.007*gauss(u-.5,.271)*ramp(.879,1.,l)
       const depth=-.011-.075*ramp(0,.126,l)+.039*ramp(.199,.926,l)
       const q=target(x,y,depth)
       const w=ramp(.351,.923,l)*.626
       return {x:q[0],y:q[1],z:q[2],bone:[H,'sweep-1',w]}
    }
    patch(b,color,3,b.size(17,7),stripAt,woven,true)
    if(b.full)line(t,cream,3,u=>stripAt(u,.047),.00174,ink,4)
 }
 b.box(H,edge,target(0,0,-.012),[.013,.014,.009],Q(.011,.721,-.18),leather,.478,b.size(9,6),5)
 if(b.full)t.oval(H,p.accent,target(.0,.0,-.021),[.008,.008,.002],Q(.0,.73),metal,.813,8,5,0)
}
export function sunhat(parts){
 const {body:b,trim:t}=parts,p=b.p
 const radial=(u,v)=>{
    const a=TAU*u,side=Math.sin(a),front=Math.cos(a)
    const r=1.-v
    const x=side*(.129+.076*r)
    const z=front*(.145+.065*r)-.019-.007*r
    const wave=(.016*Math.sin(2.*a+.092)-.014*side+.0027*Math.cos(3.*a))
    const y=1.691-.015*r+wave*r*r-.031*x-.0023*Math.cos(r*Math.PI)
    return {x,y,z,bone:H}
 }
 const brim=(u,v)=>{
   const q=radial(u,v)
   q.ink=paintTone(straw,.914+.101*Math.cos(v*Math.PI)+.039*Math.cos(u*TAU*11))
   q.grain=.177*v
   return q
 }
 patch(b,straw,b.size(40,18),b.size(5,2),brim,woven)
 patch(b,0xdab378,b.size(40,18),b.size(3,1),(u,v)=>{
   const q=radial(u,v);q.y-=.00417;return q
 },woven,true)
 const lip=(u,v)=>{const q=radial(u,.0);q.y-=.00417*(1.-v);return q}
 patch(b,p.coat,b.size(40,18),1,lip,leather)
 if(b.full){
    for(const v of [.033,.116,.487])line(t,v===.033?navy:edge,41,u=>radial(u,v),v===.033?.0022:.00083,ink,3)
 }
 const crown=form(b,[
   [1.674,.137,.151,-.016],[1.689,.148,.162,-.016],
   [1.704,.147,.159,-.016],[1.73,.141,.149,-.016],
   [1.766,.122,.133,-.018],[1.791,.099,.108,-.019],
   [1.799,.075,.086,-.019],[1.803,.048,.056,-.019],[1.805,.0002,.0003,-.02]
 ],{node:H,color:straw,n:b.size(30,13),steps:b.size(2,1),material:woven,
    shape:q=>{
       const v=1.-ramp(1.736,1.803,q.y)
       q.y+=-.031*q.x+.0021*Math.sin(2*q.a)*v
       q.c=paintTone(straw,.929+.055*Math.cos(q.a*2.)+.026*v)
    }})
 band(b,crown,1.696,1.72,p.coat,woven,{n:b.size(31,14),lift:.00216})
 if(b.full){
    line(t,0x9ebfcf,37,u=>crown.fit(u*TAU,1.701,.00285),.00113,ink)
    line(t,p.accent,36,u=>crown.fit(u*TAU,1.716,.00294),.00148,woven)
 }
 ribbon(parts)
}
export function pin(parts){
 const {body:b,trim:t}=parts,p=b.p
 const y=1.601,z=-.229
 const q=Q(-.153,.088,.304)
 const at=V(.009,y,z)
 const point=(x,dy,dz)=>V(x,dy,dz).applyQuaternion(q).add(at).toArray()
 const bone=[H,'lock',.207]
 b.box(bone,0x532333,at.toArray(),[.054,.009,.005],q,leather,.462,b.size(9,6),4)
 if(!b.full)return
 for(const s of pm)t.line(bone,gold,[point(-.057,.006*s,-.005),point(.057,.006*s,-.005)],.0014,metal,5)
 b.oval(bone,gold,point(-.032,0,-.005),[.012,.011,.004],q,metal,1,10,4)
 t.oval(bone,p.accent,point(-.032,0,-.009),[.009,.008,.0034],q,resin,.865,9,4,0)
 t.path(bone,0xecddbc,[point(-.039,.003,-.009),point(-.033,-.0021,-.014),point(-.029,.003,-.011)],.00112,ink,7,3,.62)
}
