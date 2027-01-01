import {V,Q,pm,TAU,blend,ease,gauss,ramp,ink,lens,metal,gold,cream,navy,dark,leather,rubber,stretch,woven,resin,shell,guard,paintTone} from './tailor.js'
import {form,patch,line,strip,welt,band,signed} from './form.js'
const chest='chest',head='head',caseBone='case',pack='bag',spineKey='spine'
// A rounded rectangular outline drawn with a tube or stitches. Axis names
// choose the backing panel, so the same stroke fits bag, case and earpad.
function seam(b,k,color,centre,xAxis,yAxis,width,height,thread=.00121,power=.408,material=ink){
 const ex=V(...xAxis),ey=V(...yAxis),at=V(...centre)
 const count=b.size(32,15,8),P=[]
 for(let i=0;i<=count;i++){
    const a=i*TAU/count
    const v=at.clone().addScaledVector(ex,signed(Math.cos(a),power)*width).addScaledVector(ey,signed(Math.sin(a),power)*height)
    P.push(v.toArray())
 }
 strip(b,k,color,P,thread,material,4)
}
function briefcase({body:b,trim:t}){
 const p=b.p,k=caseBone,handle=-p.shoulder+.011
 const x=handle-.019,y=.555,wide=p.feminine?.151:.176,h=p.feminine?.109:.124
 const base=p.feminine?0x633d3c:0x273140
 const coat=blend(base,0x895b47,p.feminine?.23:.073)
 const skin=blend(coat,dark,.384),thread=blend(coat,cream,.293)
 const z=y+h
 const spine=[
   [x,z-.008,-.071],[x,z+.028,-.071],[handle-.002,.737,-.049],
   [handle,.742,.0],[handle-.002,.737,.049],[x,z+.028,.071],[x,z-.008,.071]
 ]
 b.path(k,skin,spine,.00832,leather,b.size(21,11),6)
 b.box(k,skin,[x,y,.0],[.044,h,wide],null,leather,.326,b.size(16,9),b.size(9,5))
 b.box(k,coat,[x-.025,y+.003,.0],[.022,h*.971,wide*.969],null,leather,.309,b.size(16,9),b.size(9,5))
 b.box(k,base,[x-.036,y+.043,.0],[.015,h*.561,wide*.959],null,leather,.383,b.size(16,9),b.size(8,5))
 b.box(k,gold,[x-.053,y+.001,.0],[.004,.021,.019],null,metal,.431,b.size(10,6),5)
 b.box(k,skin,[x-.056,y+.003,.0],[.003,.013,.01],null,leather,.47,8,4)
 if(!b.full)return
 seam(b,k,thread,[x-.048,y+.0,.0],[0,0,1],[0,1,0],wide*.884,h*.891,.00091)
 seam(b,k,skin,[x-.052,y+.044,0],[0,0,1],[0,1,0],wide*.931,h*.511,.00126,.368,leather)
 for(const s of pm){
   b.box(k,gold,[x,z+.003,.071*s],[.015,.008,.012],Q(.026*s),metal,.54,11,5)
   b.box(k,base,[x-.004,z+.014,.071*s],[.011,.008,.01],null,leather,.539,8,5)
   b.box(k,skin,[x-.027,y-h+.023,wide*.891*s],[.018,.022,.019],null,leather,.55,10,5)
   b.box(k,gold,[x-.009,y-h-.001,wide*.774*s],[.016,.003,.009],null,metal,.43,9,4)
 }
 // Key fob and the loose zipper tab.
 b.path(k,gold,[[x,z+.009,-.071],[x-.023,z+.006,-.082],[x-.052,z-.043,-.098]],.00159,metal,9,5)
 b.box(k,p.accent,[x-.053,z-.049,-.099],[.004,.019,.009],Q(-.39),resin,.449,9,5)
 b.box(k,gold,[x-.057,z-.041,-.096],[.0013,.0041,.0041],Q(-.39),metal,.67,8,5)
 for(let j=0;j<4;j++)t.box(k,thread,[x-.054,y+.074,-.08+j*.011],[.001,.003,.004],null,ink,.415,6,3)
}
function shoulderBag({body:b,trim:t},g){
 const p=b.p,k='pouch',thread=blend(p.accent,cream,.461)
 const belt=(u,v,back=1)=>{
   const angle=ease(Math.PI/2,-.981,v**.839)+.263*(u-.5)*Math.sin(v*Math.PI)
   const y=ease(1.128,1.393,v)+(.037-.028*v)*(u-.5)
   const lift=back===1?(.011+.011*gauss(v-.54,.22)):.011
   const p=g.fit(back===1?angle:Math.PI-angle,y,lift)
   p.grain=.049;return p
 }
 for(const a of pm){
   patch(b,navy,3,b.size(23,11),(u,v)=>belt(u,v,a),woven,a===-1)
   if(b.full)line(b,0x5d6a7e,19,v=>belt(.22,v,a),.00109,ink)
 }
 const A=belt(.5,1,1),Z=belt(.5,1,-1)
 strip(b,chest,navy,[[A.x,A.y,A.z],[-.111,1.406,.028],[-.114,1.411,-.016],[-.115,1.401,-.061],[Z.x,Z.y,Z.z]],.01548,woven,7)
 const clasp=belt(.5,.806)
 b.box(chest,0x647185,[clasp.x,clasp.y,clasp.z],[.024,.016,.008],Q(-.27,-.46,-.738),metal,.43,9,5)
 const tilt=Q(.137,.148,-.386)
 const point=(x,y,z)=>V(x,y,z).applyQuaternion(tilt).add(V(.041,1.218,.156)).toArray()
 b.box(k,0x192238,point(0,0,0),[.131,.066,.039],tilt,rubber,.658,b.size(19,10),b.size(11,5))
 b.box(k,p.pants,point(0,.003,.017),[.122,.061,.032],tilt,shell,.584,b.size(18,10),b.size(10,5))
 b.box(k,thread,point(.015,-.006,.043),[.089,.038,.009],tilt,woven,.491,b.size(15,8),b.size(8,4))
 b.box(k,0x25334f,point(.028,.002,.05),[.059,.014,.005],tilt,leather,.346,10,4)
 if(!b.full)return
 seam(b,k,0x141a29,point(0,0,.034),V(1,0,0).applyQuaternion(tilt).toArray(),V(0,1,0).applyQuaternion(tilt).toArray(),.111,.053,.00253,.56,rubber)
 b.path(k,thread,[point(-.127,.001,.001),point(-.081,.058,.001),point(.012,.065,.004),point(.088,.051,.004),point(.124,.019,.0)],.00148,woven,18,4)
 b.box(k,gold,point(-.083,.055,.016),[.011,.005,.007],tilt,metal,.6,10,4)
 b.box(k,p.coat,point(-.083,.032,.021),[.005,.019,.005],Q(.0,.21,.124),resin,.45,8,4)
 for(let i=0;i<3;i++)t.box(k,i?cream:p.coat,point(.004+i*.022,.003,.055),[.005,.007,.00084],Q(.137,.148,-.691),ink,.4,7,3)
}
function headSet({body:b,trim:t}){
 const p=b.p,band=p.accent
 const g=head
 const path=[[-.134,1.584,-.006],[-.133,1.681,-.017],[-.083,1.757,-.022],
    [.0,1.791,-.019],[.087,1.759,-.022],[.132,1.684,-.017],[.135,1.585,-.006]]
 b.path(g,0x192239,path,.0091,rubber,b.size(28,12),6)
 if(b.full)b.path(g,p.pants,path.map(([x,y,z])=>[x,y+.005,z-.005]),.00533,shell,24,6)
 for(const s of pm){
   const x=.129*s,y=1.577
   b.oval(g,0x232438,[x,y,-.003],[.025,.051,.043],Q(.188),leather,.844,b.size(14,8),b.size(10,6))
   b.oval(g,p.coat,[s*.143,y,-.003],[.018,.045,.038],Q(.188),resin,.779,b.size(16,8),b.size(11,6))
   b.oval(g,dark,[s*.155,y,-.003],[.009,.03,.028],Q(.188),rubber,.8,b.size(15,8),b.size(9,4))
   if(b.full){
     seam(t,g,band,[.162*s,y,-.003],[0,0,1],[0,1,0],.019,.022,.00147,.933,lens)
     for(let i=0;i<3;i++)t.box(g,band,[.164*s,y,.0055*i-.009],[.0015,.004+.003*i,.00147],Q(-.388),lens,.449,7,3)
   }
 }
}

function helmet({body:b,trim:t}){
 const p=b.p,k=head,paint=p.coat,light=p.accent
 const shellSurface=form(b,[
  [1.59,.137,.151,-.011],[1.598,.147,.162,-.008],[1.614,.153,.171,-.008],
  [1.636,.157,.174,-.007],[1.678,.155,.173,-.006],[1.719,.148,.162,-.006],
  [1.752,.138,.151,-.007],[1.776,.108,.136,-.007],[1.801,.064,.08,-.009],
  [1.808,.029,.029,-.009],[1.809,.002,.004,-.009]
 ],{node:k,color:paint,n:b.size(39,20,12),steps:b.size(2,1,1),material:resin,shape:q=>{
    const front=ramp(-.183,.723,q.cos)
    const rear=Math.max(0,-q.cos)
    q.y+=.073*front*(1.-ramp(1.594,1.756,q.y))
    q.y-=.028*rear*(1.-ramp(1.604,1.732,q.y))
    const rib=gauss(Math.abs(q.sin)-.324,.047)
    q.y+=.0031*rib*ramp(1.702,1.816,q.y)
    q.c=blend(0x202940,paint,ramp(1.606,1.623,q.y-.069*front))
  }})
 band(b,shellSurface,1.598,1.611,navy,rubber,{n:b.size(40,21)})
 band(b,shellSurface,1.687,1.7,light,guard,{n:b.size(41,20),lift:.0019})
 // The visor projects out over the brow, with a clear edge below its lip.
 const peak=(u,v)=>{
    const a=ease(-1.164,1.164,u)
    const pt=shellSurface.fit(a,1.606,.0018)
    const curve=Math.max(0.,1.-(Math.abs(a)/1.178)**2)
    pt.x+=.012*Math.sin(a)*v;pt.y-=.018*curve*v**1.68+.0024*v;pt.z+=.061*curve*v
    return pt
 }
 patch(b,navy,b.size(23,12),3,peak,guard,true)
 line(b,0x466776,b.size(28,13),u=>peak(u,1),.00261,resin,5)
 const mark=shellSurface.fit(0,1.688,.0041)
 b.box(k,cream,[mark.x,mark.y,mark.z],[.029,.0127,.0041],Q(-.291),resin,.507,11,6)
 if(b.full){
   for(let i=0;i<3;i++)t.box(k,i===1?paint:navy,[mark.x-.011+i*.011,mark.y,mark.z+.0042],[.0033,.0067,.0011],Q(-.222,0,-.402),ink,.514,7,4)
   welt(b,shellSurface,1.686,cream,.00158,shell)
   for(const s of pm){
     line(b,0x29344b,18,u=>shellSurface.fit(s*(.339+.076*Math.sin(u*3.616)),ease(1.719,1.796,u),.0026),.00437,rubber,5)
     line(b,paint,14,u=>shellSurface.fit(s*(.41+.08*Math.sin(u*3.616)),ease(1.717,1.796,u),.0032),.00221,metal,5)
   }
 }
 for(const s of pm){
   const x=.131*s,y=1.593
   b.oval(k,0x17263e,[x,y,.0],[.023,.05,.046],Q(-.081),rubber,.776,b.size(14,8),b.size(10,5))
   b.oval(k,paint,[s*.144,y+.004,.005],[.021,.042,.041],Q(-.141),resin,.692,b.size(12,8),b.size(9,5))
   b.box(k,light,[s*.164,y+.013,.008],[.0022,.014,.021],Q(-.226),guard,.59,10,4)
   b.path(k,0x1a202e,[[s*.13,1.583,.016],[s*.112,1.536,.026],[s*.083,1.501,.036],[s*.047,1.479,.044],[.0,1.469,.056]],
     .00622,rubber,b.size(16,8),5)
   if(b.full){
     b.oval(k,0xb4c1cf,[s*.129,1.568,.027],[.011,.009,.011],null,metal,.863,9,5)
     b.box(k,0x2a374b,[s*.098,1.518,.029],[.009,.014,.009],Q(.17,.0,-s*.559),leather,.409,8,4)
   }
 }
 b.box(k,0x323c4c,[-.021,1.474,.054],[.021,.011,.009],Q(),rubber,.511,10,5)
 b.box(k,paint,[-.022,1.474,.063],[.009,.005,.002],null,resin,.478,8,4)
}
function insulated({body:b,trim:t},g){
 const p=b.p,body=blend(p.pants,dark,.368),trim=blend(p.coat,dark,.128),k=pack
 const frame='carrier'
 b.box(frame,0x121927,[0,1.216,-.161],[.153,.176,.048],Q(-.018),rubber,.565,b.size(14,8),b.size(7,5))
 b.box(k,body,[0,1.216,-.264],[.172,.173,.107],null,shell,.366,b.size(17,9),b.size(9,5))
 b.box(k,trim,[0,1.222,-.268],[.188,.145,.116],null,shell,.294,b.size(22,10),b.size(12,6))
 b.box(k,navy,[0,1.064,-.265],[.192,.036,.123],null,rubber,.42,b.size(18,10),b.size(9,5))
 b.box(k,navy,[0,1.389,-.264],[.195,.038,.124],null,rubber,.381,b.size(17,9),b.size(8,5))
 b.box(k,trim,[0,1.417,-.264],[.184,.014,.118],null,shell,.393,b.size(14,8),b.size(6,4))
 b.box(k,body,[0,1.213,-.385],[.156,.108,.012],null,woven,.42,b.size(16,8),b.size(9,4))
 for(const s of pm){
   const strap=(u,v)=>{
     const y=ease(1.132,1.387,v)
     const x=s*ease(.137,.098,v)+(u-.5)*.043
     const pt=g.xy(x,y,.011+.0116*Math.sin(v*Math.PI))
     return pt
   }
   patch(b,dark,4,b.size(21,9),strap,rubber)
   const last=strap(.5,0),side=g.fit(s*1.629,1.105,.0119)
   b.tube(chest,dark,[
    [last.x,last.y+.009,last.z,.017,.0081,last.bone],
    [side.x,side.y,side.z,.02,.0096,side.bone],
    [side.x*.966,1.092,-.093,.019,.0086,spineKey],
    [s*.16,1.103,-.172,.019,.0081,frame]
   ],b.size(8,5),leather,V(0,1,0),.62)
   if(b.full){
     for(const edge of [.12,.87])line(b,0x46536b,17,f=>strap(edge,f),.0012,woven)
     const buckle=strap(.493,.47)
     b.box(chest,0x4c5a71,[buckle.x,buckle.y,buckle.z+.006],[.023,.024,.008],Q(-.037,.466*s,s*.136),metal,.392,10,5)
     b.box(chest,0x121c2d,[buckle.x,buckle.y,buckle.z+.012],[.017,.018,.009],Q(-.037,.466*s,s*.136),rubber,.42,8,5)
     b.box(chest,p.accent,[buckle.x,buckle.y+.001,buckle.z+.021],[.012,.003,.002],Q(.0,.466*s,s*.136),resin,.63,8,4)
   }
   const a=strap(.5,1)
   b.tube(chest,dark,[[a.x,a.y,a.z,.021,.013],[s*.099,1.411,.036,.023,.014],
      [s*.103,1.415,-.026,.023,.015],[s*.121,1.393,-.113,.025,.015],
      [s*.126,1.353,-.183,.024,.013,frame]],b.size(8,5),leather,V(1,0,0))
   b.box(k,body,[s*.184,1.181,-.251],[.014,.063,.089],null,rubber,.421,b.size(13,8),b.size(8,4))
   b.box(k,p.accent,[s*.198,1.222,-.248],[.004,.009,.08],null,resin,.483,8,4)
   if(b.full){
     b.box(k,navy,[s*.129,1.343,-.396],[.023,.043,.008],null,leather,.379,9,4)
     b.box(k,0x596375,[s*.129,1.332,-.402],[.021,.02,.006],null,metal,.328,9,4)
     b.box(k,body,[s*.129,1.333,-.409],[.014,.012,.003],null,rubber,.44,8,4)
     b.oval(k,p.accent,[s*.143,1.084,-.389],[.011,.011,.006],null,resin,.82,9,4)
   }
 }
 if(b.full){
   seam(b,k,p.accent,[0,1.213,-.396],[1,0,0],[0,1,0],.142,.092,.00187,.38,resin)
   b.path(k,dark,[[-.06,1.414,-.254],[-.048,1.454,-.261],[0,1.459,-.26],[.051,1.454,-.261],[.06,1.414,-.254]],.0089,rubber,13,6)
 }
 for(let i=0;i<3;i++){
    b.box(k,i===1?cream:p.accent,[.051-.052*i,1.23,-.399],[.0135,.043-i*.006,.0033],Q(.0,.0,-.421),resin,.415,9,4)
    if(b.full)t.box(k,cream,[.03-.03*i,1.167,-.401],[.009,.003,.0011],null,lens,.47,7,3)
 }
}
// A hanging compact camera and a set of resting headphones occupy the
// attachment stations that otherwise hold the passenger's crossbody bag.
function camera({body:b,trim:t},g){
 const p=b.p,y=1.105,k='pouch',z=.155
 const brown=0x533033
 for(const side of pm){
    const tape=(u,v)=>{
       const x=side*(.077+.042*Math.sin(v*2.49)+(u-.5)*.012)
       const h=ease(y+.022,1.391,v)
       const q=g.xy(x,h,.023+.021*gauss(v,.237)+.006*Math.sin(Math.PI*v))
       q.z+=.026*(1.-ramp(0,.251,v))
       return q
    }
    patch(b,brown,2,b.size(17,8),tape,leather,side<0)
    if(b.full)line(t,0xad805a,16,v=>tape(.239,v),.00088,ink,3)
    const arch=(u,v)=>{
       const from=tape(u,1)
       const x=ease(from.x,side*(.057+.011*u),v)
       const y=ease(from.y,1.393,v)+.0234*Math.sin(v*Math.PI)**.747
       const z=ease(from.z,-.068,v)
       return {x,y,z,bone:chest}
    }
    patch(b,brown,2,b.size(9,5),arch,leather,side<0)
    if(b.full)line(t,0xb67c61,11,v=>arch(.233,v),.00089,ink,3)
    const holder=tape(.49,.12)
    b.box(holder.bone,gold,[holder.x,holder.y,holder.z],[.008,.009,.003],Q(.152,.277*side),metal,.486,8,4)
 }
 const shellColor=0xffdfab
 b.box(k,navy,[0,y,z],[.078,.046,.029],Q(),rubber,.364,b.size(14,8),b.size(7,4))
 b.box(k,0x512f33,[0,y-.003,z+.015],[.077,.035,.022],Q(),leather,.361,b.size(14,8),b.size(7,4))
 b.box(k,shellColor,[0,y+.031,z+.007],[.079,.013,.031],Q(),metal,.394,b.size(14,8),5)
 b.box(k,cream,[-.014,y+.042,z+.001],[.023,.016,.017],Q(),metal,.411,9,4)
 b.box(k,dark,[-.014,y+.049,z+.02],[.016,.008,.006],Q(),rubber,.49,8,4)
 b.oval(k,p.accent,[.051,y+.048,z+.004],[.011,.006,.012],null,metal,.731,9,4)
 const optic=(rows,tone,m=metal,n=17)=>{
    b.tube(k,tone,rows.map(([r,h])=>[-.009,y-.004,z+h,r]),b.size(n,8),m)
 }
 optic([[.036,.027],[.038,.04],[.035,.05],[.034,.061],[.029,.062]],0x312b37,rubber)
 optic([[.034,.059],[.0345,.062],[.031,.064],[.027,.0645]],0xdbb876)
 optic([[.029,.062],[.027,.065],[.001,.07]],0x183951,lens)
 if(b.full){
   optic([[.0371,.042],[.0365,.044]],0x9ca2a9)
   optic([[.022,.066],[.018,.07],[.0005,.071]],0x161827,lens)
   t.oval(k,0x9fc6cb,[-.021,y+.007,z+.071],[.0061,.0081,.0019],Q(.073,.192,.719),lens,1,8,4,0)
   b.oval(k,0xd59e61,[.051,y+.009,z+.038],[.005,.005,.002],null,metal,.947,8,4)
   for(let i=0;i<3;i++)t.box(k,navy,[.029+.01*i,y+.034,z+.038],[.0036,.0023,.0016],Q(.073,.114,.157),ink,.471,7,3)
 }
}
function studioSet({body:b,trim:t},g){
 const p=b.p
 const color=0x222b38
 const bridge=[[-.108,1.338,.115],[-.125,1.38,.073],[-.084,1.426,-.007],
   [0,1.423,-.087],[.084,1.426,-.007],[.125,1.38,.073],[.108,1.338,.115]]
 b.path(chest,color,bridge,.0108,rubber,b.size(24,11),6)
 if(b.full)b.path(chest,0x676b68,bridge.map(([x,y,z])=>[x,y+.008,z+.005]),.00441,leather,21,5)
 for(const s of pm){
    const h=1.33-.006*s
    const orient=Q(-.41,.616*s,.131*s)
    const at=V(s*.091,h,.116)
    const target=(x,y,z)=>V(x,y,z).applyQuaternion(orient).add(at).toArray()
    b.oval(chest,0x151a25,target(0,0,.0),[.039,.046,.021],orient,leather,.851,b.size(14,8),b.size(8,4))
    b.oval(chest,color,target(0,0,.022),[.036,.043,.019],orient,rubber,.766,b.size(14,8),b.size(7,4))
    b.oval(chest,p.accent,target(0,0,.035),[.027,.034,.009],orient,resin,.893,b.size(12,8),5)
    if(!b.full)continue
    b.oval(chest,color,target(.0,.0,.041),[.024,.031,.006],orient,metal,.864,12,6)
    for(let i=0;i<3;i++)t.box(chest,0xffddab,target((i-1)*.009,.0,.047),[.0021,.008-.003*Math.abs(i-1),.0011],orient,lens,.321,6,4)
    b.box(chest,0xa0a69b,target(.0,.037,.021),[.012,.012,.0057],orient,metal,.341,8,4)
 }
}
export function carry(parts,g){
 const {p}=parts.body
 if(p.runner)return
 if(p.courier){helmet(parts);insulated(parts,g)}
 else if(p.commuter)briefcase(parts)
 else if(p.sailor)camera(parts,g)
 else if(p.field)studioSet(parts,g)
 else if(p.passenger){shoulderBag(parts,g);if(!p.feminine||p.key===1)headSet(parts)}
}
