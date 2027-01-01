// One draw per open umbrella, at every tier. The locus of a sprung rib
// is an arc of fixed length. A small palette transports the shell through
// all angles without streaming vertices or changing the actor's skeleton.
import {Tailor,blend,paintTone,Q,ramp,ease,TAU,ink,metal,
   leather,shell,stretch} from './tailor.js'
export const top=.812,length=.598,bend=.829
export const runner=.497,hinge=.4
const steel=0x868d9b,black=0x263049,pearl=0xfff1ce
export const umbrellaPatterns=Object.freeze({
  citrus:{n:8,field:0xf88832,low:0x992f35,lining:0xf8b56e,contrast:0x203556,tape:0xffe7ac,
    trim:0x21dcde,end:0x244479,boss:0xefaa57},
  cay:{n:8,field:0x148284,low:0x203958,lining:0xd1ddd0,contrast:0xf4ecd3,tape:0xfed673,
    trim:0x83e6cc,end:0x214655,boss:0xe59856},
  peony:{n:10,field:0xb94557,low:0x6e1f42,lining:0xffb7a6,contrast:0x7f294e,tape:0xffdcad,
    trim:0xff9693,end:0x532438,boss:0xdba174},
  dusk:{n:8,field:0x2b466e,low:0x131e39,lining:0x6483a2,contrast:0x355584,tape:0xb3cdec,
    trim:0xe6b26d,end:0x372128,boss:0xc7935e},
  straw:{n:10,field:0xf3cc83,low:0x926548,lining:0xf3d9b3,contrast:0xffeed1,tape:0x486186,
    trim:0xe38248,end:0x754235,boss:0xc99064}
})
export const bones=['grip','collar','slide','r0','r1','r2','r3','r4','r5','lanyard']
const names=Object.fromEntries(bones.map((name,i)=>[name,{i}]))
export const radius=t=>length/bend*Math.sin(bend*t)
export const drop=t=>length/bend*(1-Math.cos(bend*t))
const slot=t=>{
 const x=5*Math.max(0,Math.min(1,t))
 const i=Math.min(4,Math.floor(x))
 return ['r'+i,'r'+(i+1),x-i]
}
// A fabric gore is supported at its side seams. The centre bows upward
// and the bias-cut hem pulls inward, more so toward the very edge.
function canopy(pattern,p,i,t,u,h=0){
 const a=(i+u-.5)*TAU/p.n
 const f=Math.sin(Math.PI*u),rim=t*t*(.216+.784*t)
 const bite=(pattern==='peony'?.035:pattern==='straw'?.029:.022)*f*rim
 const scallop=pattern==='peony'||pattern==='straw'?-.015*rim*f*f:0
 const r=radius(t)-bite+.074*rim*bite
 const y=top-drop(t)+f*(.0188*t+.009*Math.sin(Math.PI*t))+h+scallop
 return [Math.sin(a)*r,y,Math.cos(a)*r]
}
function textile(k,p,i){
 if(k==='citrus')return [1,5,6].includes(i)?p.contrast:i===3?0xf96337:p.field
 if(k==='cay')return i===2||i===5||i===6?p.contrast:p.field
 if(k==='peony')return i%5===0?p.contrast:p.field
 return i%2?p.contrast:p.field
}
function gore(b,k,p,i){
 const main=textile(k,p,i),pale=main===p.contrast&&k==='cay'
 const band=pale?p.end:p.tape,trim=pale?p.field:p.trim
 // Pitch and hem samples are shared on both sides of each seam.
 const m=b.size(8,4,2)
 const shellPoint=(u,t,h=0)=>canopy(k,p,i,t,u,h)
 const cols=b.size(8,4,2)
 const rows=b.size(10,6,2)
 b.patch('r0',main,cols,rows,(u,v)=>{
   const t=1.-.994*v,s=Math.sin(Math.PI*u),c=Math.cos(4.41*u+1.51*t-.24*i)
   const rim=ramp(.642,1.,t)
   const value=.77+.281*s+.111*t-.152*(1.-rim)*(1.-t)+.056*c+.031*Math.sin(8*u+t*11.3)
   const dye=paintTone(main,value)
   return [...shellPoint(u,t),dye,slot(t)]
 },stretch)
 if(b.small)return
 const facing=(dye,a,z,h=.0026,wave=0)=>{
    b.patch('r0',dye,m,1,(u,v)=>{
      const t=ease(a,z,v)+Math.sin(Math.PI*u)*wave
      return [...shellPoint(u,t,h),dye,slot(t)]
    },stretch)
 }
 facing(p.end,1.006,.969,b.full?.0024:.0063)
 facing(band,.963,.944,b.full?.0026:.0065)
 if(!b.full)return
 b.patch('r0',p.lining,cols,rows,(u,v)=>{
   const t=.009+.992*v
   const liner=blend(main,p.lining,k==='citrus'||k==='peony'?.598:.717)
   const value=.74+.259*Math.sin(Math.PI*u)+.089*t
   return [...shellPoint(u,t,-.0029),paintTone(liner,value),slot(t)]
 },stretch)
 facing(trim,.924,.916,.0028,k==='peony'?-.046:0)
 facing(band,.907,.902,.0028,k==='peony'?-.045:0)
 facing(p.end,.994,.989,-.0041)
 facing(band,.981,.968,-.0046)
 facing(trim,.953,.946,-.0048)
 // The heat-welded strip follows the curve of a seam. Its dark edge
 // makes the facet junction readable at grazing camera angles.
 const stitch=Array.from({length:11},(_,j)=>{
    const t=.031+j*.095
    return [...shellPoint(.0,t,.0021),.00142,slot(t)]
 })
 b.line('r2',blend(p.low,p.field,.261),stitch,.0012,stretch,4)
 const needle=(dye,a,z,edge=false)=>{
   b.patch('r0',dye,m,1,(u,v)=>{
      const t=ease(a,z,v)
      return [...shellPoint(edge?.1+.8*u:u,t,.0036),dye,slot(t)]
   },stretch)
 }
 if(k==='dusk'){
    needle(p.trim,.132,.12)
    if(i%4===0)needle(p.tape,.876,.871)
 }
 if(k==='cay'&&pale)needle(p.field,.889,.866,true)
}
function stays(b,k,p,i){
 const rod=t=>canopy(k,p,i,t,0,-.0091)
 const ad=rod(hinge)
 if(!b.full)return
 const knots=Array.from({length:11},(_,j)=>{
   const t=.028+.0977*j
   return [...rod(t),.00242,.00178,slot(t)]
 })
 b.tube('r0',black,knots,5,metal)
 // Stretchers keep their length as the runner travels down the shaft.
 const a=(i-.5)*TAU/p.n
 b.tube('slide',steel,[
   [.011*Math.sin(a),runner,.011*Math.cos(a),.00269,.0021],
   [...ad,.00261,.0021,'r2']
 ],5,metal)
 b.oval('r2',black,ad,[.0057,.005,.0057],null,metal,.61,6,4)
 const cap=rod(1.003)
 b.oval('r5',p.boss,cap,[.0068,.0074,.0068],null,metal,.631,7,4)
 // Beads gather at a few low points. A narrow neck, soft core and
 // single highlight survive close side views without a transparent pass.
 if(i===1||i===5||i===p.n-1){
   const [x,y,z]=cap,d=i===5?.0098:i===1?.0051:.0069
   b.loft('r5',0xa4cde2,[
      [y-.0063-d,.0006,.0006,x,z],[y-.0043-d,.0032,.0032,x,z],
      [y-.002-d,.0034,.0034,x,z],[y-.0052,.00119,.00119,x,z]
   ],6,metal)
   b.oval('r5',0xe6fcff,[x+.0025,y-.003-d,z+.0011],[.0013,.00153,.00148],null,ink,1,5,3)
 }
 if(i===1||i===6){
   for(const u of [.323,.395,.688]){
      const t=u===.395?.813:u===.688?.719:.767
      const loc=canopy(k,p,i,t,u,.0017)
      const r=u===.323?.0044:u===.395?.00224:.0031
      b.oval(slot(t),blend(p.field,0x9fc9dd,.296),loc,[r,r*.814,r*1.17],null,metal,1,6,4)
   }
 }
 const patch=blend(p.end,p.field,.41)
 for(const t of [.628,.88]){
   const a=rod(t-.014),z=rod(t+.019)
   b.line('r5',patch,[[...a,.0045,slot(t-.014)],[...z,.0045,slot(t+.019)]],.0045,stretch,6)
 }
}
function print(b,k,p,i){
 if(!b.full)return
 const name=mainMark(k,i)
 if(!name)return
 const ground=textile(k,p,i),size=p.n===10?.884:1
 const white=ground===p.contrast&&k==='cay'||k==='straw'?p.end:pearl
 const red=ground===p.contrast&&k==='citrus'?0xff9039:p.trim
 // Inks are draped onto a gore before it is closed. Both ring weights
 // follow the local rib stations, including the lower edge of the emblem.
 const mark=(x,y,dye,height=.0068)=>{
    const u=.5+x*.418*size,t=.771-y*.22*size
    return [...canopy(k,p,i,t,u,height),dye,slot(t)]
 }
 const curve=(dye,n,fn,width=.021,h=.0076)=>{
    b.patch('r4',dye,n,1,(u,v)=>{
       const [x,y,w=width]=fn(u)
       return mark(x,y+w*(v-.5),dye,h)
    },ink)
 }
 const oval=(dye,x,y,rx,ry,q=0,h=.0087)=>{
    const c=Math.cos(q),s=Math.sin(q)
    b.patch('r4',dye,12,1,(u,v)=>{
       const a=TAU*u,dx=v*rx*Math.cos(a),dy=v*ry*Math.sin(a)
       return mark(x+dx*c-dy*s,y+dx*s+dy*c,dye,h)
    },ink)
 }
 const star=(x,y,r,dye)=>curve(dye,8,u=>[x+r*(2*u-1),y,2*r*(1.-Math.abs(2*u-1))**2+.002])
 if(name==='horizon'||name==='foam'){
    oval(red,.0,.166,.169,.163)
    for(const j of [0,1]){
      curve(white,19,u=>[u*1.123-.5615,.051*Math.cos(TAU*(u+.117*j))-.091-j*.116,.061*Math.sin(Math.PI*u)**.62])
    }
    if(k==='cay')star(.341,.246,.077,white)
 }else if(name==='petals'){
    for(let j=0;j<5;j++){
       const a=j*TAU/5.
       oval(white,.187*Math.sin(a),.187*Math.cos(a)+.061,.085,.135,-a)
    }
    oval(p.trim,.0,.061,.065,.064)
    star(-.364,.323,.087,p.trim)
    star(.407,-.039,.077,p.tape)
 }else if(name==='star'){
    star(.0,.066,.187,p.trim)
    star(.216,.227,.075,p.tape)
    star(-.242,-.11,.068,p.tape)
    curve(p.tape,10,u=>[u*.622-.311,-.228,.015])
 }else{
    // Fold of an origami gull above the paired collar stripes.
    oval(red,.077,.116,.245,.24)
    curve(white,20,u=>[(u-.5)*1.31,.052-.276*Math.cos(Math.PI*(u-.5))+.135*Math.abs(u-.5),.157*Math.sin(Math.PI*u)**.88],.1,.0115)
    star(-.294,.237,.114,white);star(.439,.324,.077,red)
    for(const sign of [-1,1])curve(white,6,u=>[sign*(.053+u*.127),-.375+.075*u,.038],.1,.0089)
 }
}
function mainMark(k,i){
 if(k==='citrus')return i===0||i===4?'gull':i===6?'horizon':null
 if(k==='cay')return i===0||i===5?'foam':null
 if(k==='dusk')return i===0||i===4?'star':null
 if(k==='straw')return i===0||i===5?'horizon':null
 return i===0||i===2||i===5?'petals':null
}
function handle(b,k,p){
 const radius=k==='dusk'?.0147:.0142
 b.loft('grip',p.end,[[-.085,radius,radius],[.076,radius,radius]],b.size(13,7,5),leather)
 b.loft('grip',black,[[.072,.0092,.0092],[top-.003,.0064,.0064,0,0,'collar']],b.size(10,6,4),metal)
 if(b.small)return
 b.loft('slide',black,[[runner-.039,.013,.013],[runner,.017,.017],[runner+.014,.018,.018]],b.size(12,6),metal)
 b.loft('collar',p.end,[[top-.023,.02,.02],[top+.011,.026,.026],[top+.023,.008,.008],[top+.061,.006,.006]],b.size(14,7),shell)
 b.loft('grip',p.boss,[[.054,.015,.015],[.083,.015,.015],[.088,.011,.011]],b.size(14,6),metal)
 b.path('grip',p.end,[[0,-.08,.0],[.001,-.106,-.004],[.0,-.122,-.027],[.001,-.11,-.051],[.001,-.084,-.056]],radius,leather,b.size(13,5),b.size(10,5))
 if(!b.full)return
 b.oval('grip',p.boss,[.001,-.083,-.056],[.0141,.012,.0141],null,metal,.738,11,6)
 b.loft('collar',p.boss,[[top+.002,.026,.026],[top+.006,.0269,.0269],[top+.012,.0269,.0269]],14,metal)
 b.loft('collar',black,[[top+.052,.0078,.0078],[top+.061,.0083,.0083],[top+.064,.006,.006]],9)
 b.oval('collar',p.boss,[0,top+.063,0],[.0064,.004,.0064],null,metal,1,9,4)
 b.loft('slide',p.boss,[[runner-.013,.0169,.0169],[runner-.007,.0171,.0171]],11,metal)
 for(const h of [-.08,-.07,.049])b.loft('grip',p.boss,[[h,.0148,.0148],[h+.0036,.015,.015]],14,metal)
 b.loft('grip',steel,[[.079,.009,.009],[.167,.009,.009],[.171,.008,.008]],10,metal)
 b.oval('grip',p.end,[0,.067,.014],[.0064,.0087,.0027],null,shell,.58,10,5)
 b.oval('grip',p.trim,[0,.067,.0153],[.0049,.0069,.0024],null,metal,.58,9,4)
 b.oval('grip',black,[0,.147,.008],[.0037,.0094,.0024],null,metal,.59,7,4)
 const loop=[[.01,-.086,-.031],[.038,-.121,-.031],[.052,-.181,-.044],
    [.041,-.214,-.062],[.029,-.198,-.074],[.029,-.133,-.061],[.011,-.087,-.034]]
 const start=b.xyz.length/3
 b.path('grip',p.end,loop,.0035,stretch,19,5)
 for(let i=start;i<b.xyz.length/3;i++){
    const t=ramp(-.101,-.147,b.xyz[3*i+1])
    b.j[4*i+1]=names.lanyard.i
    b.w[4*i]=1.-t;b.w[4*i+1]=t
 }
 b.box('grip',p.trim,[.026,-.106,-.039],[.0076,.012,.0073],Q(-.2,.0,.57),shell,.381,8,5)
}
export function cutUmbrella(k,lod){
 const p=umbrellaPatterns[k]
 const b=new Tailor({lod,detail:!lod,fit:'rain.'+k},names,'street')
 handle(b,k,p)
 for(let i=0;i<p.n;i++){
   gore(b,k,p,i);stays(b,k,p,i);print(b,k,p,i)
 }
 return b.seal()
}
