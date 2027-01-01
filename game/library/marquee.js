import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {PI,TAU,drawOnce,seeded,foot} from './kit.js'
import {identities,poster,seal} from './marque.js'
import {channelLetters,glowTube} from './letters.js'
import {tag} from '../shops/blocks/signs.js'
const ink=0x192532,steel=0x5d7278,brass=0xa67942,ivory=0xffe5c2
const rect=new RoundedBoxGeometry(1,1,1,2,.059)
const tubes=new Map()
function bright(tint){return new T.Color(tint)}
function litStroke(b,path,radius,tint,closed=false,depth=.036){
 const key=JSON.stringify([path,radius,closed])
 let g=tubes.get(key)
 if(!g){
  const nodes=path.map(([x,y])=>new T.Vector3(x,y,0))
  g=new T.TubeGeometry(new T.CatmullRomCurve3(nodes,closed),Math.max(7,path.length*3),radius,6,closed)
  tubes.set(key,g)
 }
 b.put(g,0,0,depth,1,1,1,tint,glowTube())
}
function issue(k){
 return drawOnce('issue/'+k,384,1024,(g,w,h)=>{
   const c=identities[k]
   poster(g,k,0,0,w,h)
   g.strokeStyle=c.ink;g.lineWidth=3;g.strokeRect(12,13,w-24,h-26)
   g.fillStyle=c.face;g.fillRect(27,0,95,116)
   seal(g,k,74,64,83)
 },{unlit:false})
}
function plate(k){
 return drawOnce('emblem/'+k,416,416,(g,w,h)=>{
   const c=identities[k]
   g.fillStyle=c.face;g.fillRect(0,0,w,h)
   seal(g,k,208,208,409)
 },{unlit:false})
}
const circle=new T.CircleGeometry(.5,48)
function arms(p,h,d){
 for(const y of [-h*.357,h*.357]){
   p.box(0,y,-d*.5,.146,.118,d,ink,'metal')
   p.box(0,y+.066,-d*.5,.161,.025,d,steel,'metal')
   p.box(0,y,-d,.416,.329,.084,steel,'metal')
   p.box(0,y,-.154,.212,.224,.371,brass,'metal')
   p.line([0,y,-d+.069],[0,y+.318,-d+.725],.024,ink,'coat')
   for(const j of [-1,1])p.rod(j*.146,y,-d+.05,.036,.053,ink,'metal',PI*.5)
 }
}
function projecting(b,k,c,seed,u,y,lod){
 const w=1.147+(k%3)*.116,h=3.722+(seed%5)*.267,d=.26
 const mount=b.at(u,y,1.129)
 arms(mount,h,1.129-c.front-.41)
 const p=mount.at(0,0,0,PI*.5)
 const co=identities[k],wood=bright(co.face),body=bright(co.foil)
 p.put(rect,0,0,0,w,h,d,wood,'paint')
 p.put(rect,.041,-.033,.006,w+.039,h-.162,d+.068,ink,'metal')
 p.solid(0,0,w,d,h,-h*.5,'sign')
 for(const side of [-1,1]){
   const t=p.at(0,0,side*.18,side===1?0:PI)
   t.box(0,0,-.006,w-.054,h-.182,.058,wood,'coat')
   if(lod>0){tag(t,k+16,0,0,.027,w-.111,h-.24,.714);continue}
   const primary=bright(co.ink)
   const line=glowTube()
   t.box(0,0,.026,w-.183,h-.295,.042,wood,'paint')
   if(k===4||k===1){
    for(let j=0;j<5;j++)t.box((j-2)*.147,h*.437,.064,.071,.231,.053,body,line,0,-.36)
   }else{
    t.put(circle,0,h*.379,.052,.669,.669,1,0xffffff,plate(k))
   }
   for(const j of [-1,1]){
    t.box(j*(w*.5-.102),0,.069,.031,h-.423,.048,body,line)
    t.box(j*(w*.5-.065),0,.038,.031,h-.279,.057,brass,'coat')
    for(let i=0;i<7;i++)t.rod(j*(w*.5-.048),h*(i/7-.428),.077,.014,.022,steel,'coat',PI*.5)
   }
   for(const j of [-1,1])t.box(0,j*(h*.5-.184),.079,w-.205,.038,.044,body,line)
   const height=h*.648
   channelLetters(t,co.short,0,-h*.049,.105,w*.585,height,.098,primary,{vertical:true,font:k===6?'宋体':'Microsoft YaHei'})
   t.box(0,-h*.407,.078,w*.442,.031,.072,body,line)
 }
 p.box(0,-h*.5-.063,0,w*.784,.143,d+.068,wood,'coat')
 p.box(0,-h*.5-.142,0,w*.724,.023,d*.581,body,glowTube())
 p.anchor('light',0,-h*.47,.05,0,{power:2.61,reach:4.47,color:body.getHex(),fixture:'neon',width:w*.81,height:.151,secondary:true})
}
function roundel(b,k,c,x,y,lod){
 const mount=b.at(x,y,1.211,0),co=identities[k]
 const bg=bright(co.face),hot=bright(co.foil)
 const diameter=k===4?1.62:k===0?1.315:1.236
 mount.anchor('light',0,-.397,.119,0,{power:3.98,reach:4.98,color:hot.getHex(),fixture:'neon',width:diameter*.83,height:diameter*.76,secondary:k===5||k===7})
 const span=1.121-c.front
 for(const s of [-1,1]){
  mount.box(0,s*.333,-span*.5,.149,.118,span,ink,'metal')
  mount.box(0,s*.333,-span+.112,.302,.319,.085,steel,'metal')
  mount.box(0,s*.333,-span*.58,.151,.026,span*.742,brass,'coat')
 }
 mount.line([0,.68,-span],[0,.31,-.396],.036,steel)
 const p=mount.at(0,0,0,PI*.5)
 p.rod(0,0,0,diameter*.5,.27,ink,'coat',PI*.5,0,true)
 p.rod(0,0,0,diameter*.511,.087,hot,glowTube(),PI*.5,0,true)
 for(const s of [-1,1]){
   const t=p.at(0,0,.14*s,s===1?0:PI)
   t.put('ring',0,0,.018,diameter,diameter,.721,brass,'metal')
   t.put(circle,0,0,.029,diameter*.916,diameter*.916,1,0xffffff,plate(k))
   if(lod)continue
   t.put('ring',0,0,.061,diameter*.94,diameter*.94,.338,hot,glowTube())
   if(k===6){
    litStroke(t,[[-.38,-.047],[-.23,-.036],[-.094,-.081],[0,-.135],[.094,-.081],[.23,-.036],[.38,-.047]],.017,ivory,false,.087)
    litStroke(t,[[.011,.308],[-.104,.266],[-.17,.141],[-.115,.001],[.033,-.057]],.021,hot,false,.083)
   }
   if(k===0){
     litStroke(t,[[-.336,.13],[-.206,.167],[-.07,.104],[0,.042],[.121,.095],[.217,.098],[.329,.052]],.023,ivory,false,.092)
   }
   if(k===4){
    litStroke(t,[[-.074,.412],[-.379,.083],[-.181,.081],[.048,.038],[.119,-.085],[.009,-.342]],.037,0xffcd73,false,.118)
   }
   for(let j=0;j<12;j++){
    const a=j*TAU/12
    t.rod(Math.sin(a)*diameter*.454,Math.cos(a)*diameter*.454,.079,.014,.023,bg,'coat',PI*.5)
   }
 }
}
function flagGeometry(){
 const geom=new T.PlaneGeometry(1,1,12,18),a=geom.attributes.position
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),y=a.getY(i)
  const u=(x+.5),v=(.5-y)
  a.setZ(i,.034*Math.sin(8.4*u+v*3.)*Math.sin(v*PI)+.081*v*v+.023*Math.sin(PI*u))
  a.setY(i,y-.009*Math.sin(u*7.21)*v)
 }
 geom.computeVertexNormals();return geom
}
const cloth=flagGeometry()
function posterFlag(b,k,x,y,lod,dir=1){
 const t=b.at(x,y,.725)
 t.box(0,.815,-.937,.097,.091,1.86,ink,'metal')
 t.box(0,-.873,-.839,.059,.065,1.671,ink,'metal')
 const p=t.at(0,0,0,PI*.5*dir)
 p.box(0,.862,0,.754,.047,.046,brass,'coat')
 p.box(0,-.889,0,.713,.031,.053,steel,'coat')
 const mat=issue(k)
 mat.side=T.DoubleSide;mat.roughness=.718
 if(lod)p.plane(0,0,.031,.633,1.655,0xffffff,mat)
 else{
   p.put(cloth,0,0,.016,.652,1.712,1,0xffffff,mat)
   for(const i of [-1,1])p.box(i*.288,.858,.027,.045,.121,.051,ivory,'canvas')
 }
}
function backlitPoster(b,k,x,y,w,h,seed){
 const p=b.at(x,y,-1.342)
 const metal=seed%2?steel:brass
 p.put(rect,0,0,0,w+.076,h+.075,.114,ink,'coat')
 p.plane(0,0,.061,w,h,0xffffff,issue(k))
 for(const s of [-1,1]){
   p.box(s*(w*.5+.013),0,.065,.026,h+.032,.068,metal,'metal')
   p.box(0,s*(h*.5+.013),.065,w+.032,.026,.068,metal,'metal')
 }
 p.box(0,h*.5+.043,.081,w+.118,.091,.281,ink,'paint')
 p.box(0,h*.5-.011,.137,w-.103,.012,.127,0xffdea9,'lit')
}
export function facadeHardware(b,c){
 const {width:w,id:k,seed,lod}=c,co=identities[k]
 const sign=seed%2?1:-1,r=seeded(3188*seed+2)
 const position=(.271+.097*r())*w
 const high=k===4||k===3||k===6||k===1
 if(lod>=2)return
 // Shape the rhythm of the street at the source, in the store's coordinates.
 // Position each pool outside its own canopy so rotation and lot reuse are safe.
 const focus=k===2||k===0||k===4||k===6
 const temperature=[0xffbc80,0xb9d9f2,0xffc568,0xff9188,0xff9f86,0x96afff,0xffd79e,0x96dee1]
 for(const side of [-1,1]){
   const active=side===sign||focus
   const scale=active?(focus?1.087:.596):.289
   b.anchor('light',side*w*.247,2.857,.784,0,{power:scale*(side===sign?14.93:9.742),reach:active?6.45:4.757,
    color:temperature[k],fixture:'showcase',width:Math.min(4.27,w*.394),height:1.481,secondary:!active})
 }
 if(high)projecting(b,k,c,(seed+1)%5,sign*position,5.563+(seed%3)*.519,lod)
 if(k!==3&&k!==1)roundel(b,k,c,high?-sign*(w*.364):sign*position,4.171+.531*r(),lod)
 if(!high&&k!==5||k===3){
   posterFlag(b,k,-sign*(w*.374),3.49+.41*r(),lod,-sign)
   if(!lod&&k===2)posterFlag(b,k,-sign*(w*.306),3.364,lod,-sign)
 }
 if(lod)return
 if(k!==5){
   const center=-sign*(w*.1677)
   backlitPoster(b,k,center,1.496,.723,1.945,seed)
   if(k===6||k===4)backlitPoster(b,k,sign*w*.298,1.605,.591,1.592,seed)
 }
 if(k===2||k===0||k===6){
   const q=b.at(0,4.338,-.107)
   const name=k===2?'海风里':k===0?'DRIFT':'晴海书房'
   const W=k===6?3.669:k===0?3.27:2.63
   q.put(rect,0,.171,-.151,W+.724,.972,.271,bright(co.face),'paint')
   q.box(0,-.332,-.086,W+.771,.042,.392,brass,'metal')
   channelLetters(q,name,0,.178,.062,W,.611,.141,bright(co.ink),{font:k===6?'宋体':k===0?'Georgia':'幼圆'})
   for(const j of [-1,1])q.box(j*(W*.5+.242),.184,.011,.03,.766,.054,bright(co.foil),glowTube())
 }
}
export function standee(b,{id=6,w=.719,seed=1}={}){
 const k=id%8,co=identities[k]
 const timber=seed%2?0x97633d:0x4c382d
 for(const sign of [-1,1]){
   const x=sign*w*.493
   b.box(x,.629,0,.051,1.301,.047,timber,'wood',0,0,-.126)
   b.box(x,.55,-.279,.042,1.232,.049,timber,'wood',0,0,.242)
   b.rod(x,1.151,-.109,.044,.067,brass,'metal',0,PI/2)
   b.box(x,.23,-.127,.021,.021,.371,steel,'metal')
 }
 b.box(0,.754,-.017,w,1.057,.041,ink,'coat',0,0,-.126)
 b.plane(0,.754,.011,w-.048,1.022,0xffffff,issue(k),0,-.126)
 b.box(0,1.278,-.082,w+.128,.117,.087,timber,'wood')
 b.box(0,.226,.046,w+.063,.069,.074,bright(co.face),'paint')
 b.solid(0,-.114,w+.088,.597,1.33,0,'city.board')
 foot(b,0,-.086,w*1.622,.95)
}
