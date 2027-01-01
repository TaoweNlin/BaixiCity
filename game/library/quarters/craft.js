import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {PI,foot,seeded} from '../kit.js'
import {channelLetters,glowTube} from '../letters.js'
import {plantBed} from '../../pipeline/understory.js'
export const steel=0x8caaaf,coal=0x19313d,bronze=0xab7247,brass=0xe3a853,cream=0xffedcd,
 ivory=0xfff2da,teak=0xbb7347,oak=0x79412b,warm=0xffce8a,bulb=glowTube(),halves=[-1,1],half=PI*.5
export const pane=new T.MeshStandardMaterial({color:0xffffff,opacity:.041,depthWrite:false,transparent:true,roughness:.147,metalness:.261})
pane.name='Baixi · laminated glass'
export const soft=new RoundedBoxGeometry(1,1,1,1,.086)
export const corner=new RoundedBoxGeometry(1,1,1,1,.027)
export const halo=new T.TorusGeometry(.463,.021,6,32)
export const loop=new T.TorusGeometry(.418,.076,8,36)
export const spoke=new T.TorusGeometry(.467,.013,5,32)
export const wire=new T.TorusGeometry(.469,.018,5,18)
export const rev=(points,n=18)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n)
const stock=new Map()
export function cached(key,create){
 if(!stock.has(key)){const g=create();g.name='白汐街坊 / '+key;stock.set(key,g)}
 return stock.get(key)
}
export function panel(key,points,depth=1,bevel=0){
 return cached(key,()=>{
  const shape=new T.Shape(points.map(v=>new T.Vector2(...v)))
  const g=new T.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1})
  g.translate(0,0,-depth*.5)
  return g
 })
}
export function curve(key,path,r=.02,n=18,q=6){
 return cached(key,()=>new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p))),n,r,q,false))
}
// Arc-length order follows u; a consistent second axis preserves winding on the seams.
export function sheet(key,cols,rows,surface,reverse=false){
 return cached(key,()=>{
  const p=[],uv=[],ix=[]
  for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
   const u=x/cols,v=y/rows
   p.push(...surface(u,v));uv.push(u,v)
   const i=y*(cols+1)+x
   if(x&&y){
    const a=i-cols-2,b=i-cols-1,c=i,d=i-1
    if(reverse)ix.push(a,d,c,a,c,b)
    else ix.push(a,b,c,a,c,d)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix);g.computeVertexNormals()
  return g
 })
}
export function die(b,text,x,y,z,w,h,tint=ivory,depth=.069,opts={}){
 channelLetters(b,text,x,y,z,w,h,depth,tint,opts)
}
export function light(b,x,y,z,color=warm,power=11,width=1.96,reach=5.8,fixture='canopy',yaw=0,height=.89){
 b.anchor('light',x,y,z,yaw,{power,reach,color,fixture,width,height})
}
export function plate(b,x,y,z,w,h,art,rim=brass,back=coal,margin=.04){
 b.box(x,y,z-.029,w+.025,h+.026,.064,back,'coat')
 b.box(x,y,z+.003,w,h,.023,rim,'metal')
 b.plane(x,y,z+.016,w-2*margin,h-2*margin,0xffffff,art)
}
const bowl=rev([[0,-.016],[.069,-.016],[.078,-.031],[.081,-.079],[.109,-.105],[.18,-.132],[.257,-.189],[.272,-.216],[.267,-.23],[.252,-.221],[.148,-.161],[.082,-.137],[.055,-.116],[0,-.116]],22)
export function pendant(b,x,y,z,h=.61,c=coal,scale=1,lod=0){
 b.rod(x,y-h*.5,z,.011*scale,h+.04,coal,'metal')
 const t=b.at(x,y-h,z)
 t.put(bowl,0,0,0,scale,scale,scale,c,'coat')
 t.rod(0,-.188*scale,0,.203*scale,.025*scale,cream,'lit')
 t.put('ball',0,-.207*scale,0,.213*scale,.207*scale,.213*scale,warm,bulb)
 if(!lod){
   t.rod(0,0,0,.061*scale,.079*scale,brass,'brass')
   t.rod(0,-.208*scale,0,.275*scale,.018*scale,brass,'brass',0,0,true)
   b.rod(x,y-.018,z,.076,.047,c,'coat')
 }
}
export function sconce(b,x,y,z,c=coal,lod=0){
 const p=b.at(x,y,z)
 p.rod(0,-.17,0,.109,.097,c,'metal',half,0,true)
 p.put(curve('lamp-arm',[[0,-.17,.035],[0,-.17,.163],[0,.035,.29],[0,.052,.548],[0,-.043,.626]],.021,12),0,0,0,1,1,1,c,'metal')
 pendant(p,0,-.028,.626,.048,c,.94,lod)
 if(!lod)for(const s of halves)p.rod(.072*s,-.17,.061,.011,.028,brass,'brass',half)
}
export function balconyBox(b,x,y,z,w,seed,lod,kind='flower'){
 const p=b.at(x,y,z)
 p.box(0,.121,0,w,.243,.406,0x8e482d,'wood')
 p.box(0,.258,0,w+.06,.063,.45,teak,'wood')
 for(const i of halves)p.box(i*w*.349,.063,0,.062,.368,.451,coal,'metal')
 if(!lod)plantBed(p.at(0,.261,0),{kind,length:w-.061,depth:.382,seed,size:.65,lod:1,mulch:true})
 else for(let i=0;i<5;i++)p.put('frond',w*((i+.5)/5-.5),.336,0,w*.293,.393,.43,i%2?0x658845:0x799d62,'green')
}
const clay=rev([[0,0],[.219,0],[.247,.041],[.304,.468],[.332,.471],[.346,.598],[.288,.598],[.275,.476],[0,.412]],18)
const fan=sheet('lance',4,7,(u,v)=>[(u-.5)*.243*Math.pow(Math.sin(v*PI),.631),v*.891-.411*v**4,.593*v**1.56+.063*Math.abs(u-.5)*v])
const leaf=new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide,roughness:.679})
leaf.name='street.plant'
export function tub(b,x,z,size=1,seed=0,lod=0,c=0xbd7048){
 const p=b.at(x,0,z),r=seeded(seed+418)
 p.solid(0,0,size*.601,size*.603,size*.94,0,'planter')
 if(lod===2)return
 p.put(clay,0,0,0,size,size,size,c,'coat')
 p.rod(0,.509*size,0,.285*size,.023,0x563322,'stone')
 if(lod)p.plant(0,.82*size,0,.94*size,.784*size,.862*size,0x698549)
 else{
  for(let j=0;j<15;j++){
   const q=r()*.48+.49
   p.put(fan,0,.477*size,0,(.58+.57*r())*size,(1.384-q*.46)*size,q*size,r.pick([0x508555,0x6b903d,0x839c4a,0x427865,0x9cb24f]),leaf,-.34+r()*.86,j*2.4,.14*r())
  }
  foot(p,0,0,1.236*size,1.236*size)
 }
}
export function potLight(b,x,z,h=3.63,c=coal,lod=0){
 const p=b.at(x,0,z)
 p.solid(0,0,.235,.235,h+.129,0,'lamp')
 p.rod(0,.173,0,.136,.343,c,'metal')
 p.rod(0,h*.482,0,.063,h*.967,c,'coat')
 p.rod(0,h-.49,0,.081,.164,brass,'metal')
 p.put('ball',0,h-.167,0,.456,.467,.456,0xffda98,bulb)
 if(!lod){
  p.rod(0,h-.403,0,.143,.075,c,'metal',0,0,true)
  p.rod(0,h+.061,0,.114,.072,c,'metal')
  p.put(halo,0,h-.156,0,.614,.705,.529,c,'coat')
 }
 light(p,0,h-.369,0,0xffcea0,10.6,1.1,6.25,'point')
}
export function rails(b,x,y,z,w,h,c=coal,cap=brass,lod=0){
 const p=b.at(x,y,z),n=Math.ceil(w/1.531)
 for(let i=0;i<=n;i++)p.box((i/n-.5)*w,h*.499,0,.056,h,.056,c,'metal')
 p.box(0,h,0,w+.114,.049,.083,cap,'coat')
 p.box(0,.117,0,w,.046,.045,c,'metal')
 if(lod===0)for(let i=0;i<n*6;i++)p.box(((i+.5)/(n*6)-.5)*w,h*.552,0,.017,h-.127,.021,c,'metal')
 else p.box(0,h*.517,0,w,.025,.044,c,'metal')
}
export function boxWindow(b,x,y,z,w,h,lod,{frame=cream,back=0x345768,blind=0x274350,trim=coal,panes=2,hatch=true}={}){
 const p=b.at(x,y,z)
 p.box(0,0,.018,w+.139,h+.126,.074,trim,'rubber')
 p.box(0,0,.069,w,h,.044,back,'glass')
 if(lod===2)return
 for(const s of halves){
  p.box(s*(w*.5-.041),0,.111,.093,h,.111,frame,'coat')
  p.box(0,s*(h*.5-.04),.116,w,.084,.127,frame,'coat')
 }
 for(let i=1;i<panes;i++)p.box(w*(i/panes-.5),0,.112,.057,h,.086,frame,'metal')
 if(hatch)p.box(0,h*.212,.113,w,.061,.088,frame,'coat')
 p.box(0,-.5*h-.027,.125,w+.216,.105,.327,frame,'coat')
 if(!lod){
  p.box(0,h*.325,.104,w-.109,h*.222,.011,blind,'ribs')
  p.box(0,h*.246,.129,w-.117,.027,.013,brass,'brass')
  p.box(0,.5*h+.069,.116,w+.238,.067,.248,trim,'coat',0,0,.039)
 }
}
export function panelDoor(b,x,y,z,w,h,lod,frame=teak,brim=brass){
 const p=b.at(x,y,z)
 p.box(0,h*.5,-.058,w,h,.11,frame,'wood')
 p.box(0,h*.604,.006,w-.197,h*.669,.036,0x325976,'glass')
 for(const s of halves)p.box(s*w*.5,h*.5,.033,.077,h+.051,.123,frame,'wood')
 p.box(0,h-.027,.033,w+.184,.093,.147,frame,'wood')
 if(!lod){
   p.box(0,h*.144,.006,w-.189,h*.138,.08,oak,'wood')
   p.box(0,h*.146,.038,w-.241,h*.117,.057,frame,'wood')
   p.box(0,h*.726,.046,w-.107,.039,.07,frame,'wood')
   for(const s of halves){
    p.rod(w*.319,1.133+s*.177,.078,.022,.144,brim,'brass',half)
    p.box(s*w*.439,h*.5,.071,.017,h,.025,brim,'brass')
   }
   p.rod(w*.319,1.133,.148,.022,.402,brim,'brass')
 }
}
export function roofLedge(b,x,y,z,w,d,c,lod){
 b.box(x,y,z,w+.184,.245,d+.194,c,'ribs')
 b.box(x,y+.139,z,w+.244,.072,d+.261,0x949c9c,'metal')
 if(!lod)for(const s of halves){
   b.box(x,y+.306,z+s*.5*d,w+.073,.426,.106,c,'coat')
   b.box(x+s*.5*w,y+.306,z,.11,.429,d,c,'coat')
   b.box(x,y+.534,z+s*.5*d,w+.137,.039,.177,steel,'metal')
 }
}
export function sidewalkCard(b,x,z,a,w,art,lod,wood=teak){
 const h=w*1.422,q=b.at(x,0,z,a)
 q.solid(0,0,w+.072,.631,h+.244,0,'bench')
 if(lod===2)return
 for(const s of halves){
  const p=q.at(0,0,0,s<0?PI:0)
  for(const k of halves)p.line([k*w*.52,.011,.327],[k*w*.52,h+.288,0],.027,wood,'wood',true)
  const yaw=Math.atan2(.327,h+.288)
  p.box(0,h*.5+.188,.149,w+.018,h+.052,.053,wood,'wood',0,0,-yaw)
  p.plane(0,h*.5+.201,.183,w-.034,h-.023,0xffffff,art,0,-yaw)
 }
 q.rod(0,h+.261,0,.037,w+.165,brass,'metal',0,half)
 if(!lod)foot(q,0,0,w+1.02,1.416)
}
