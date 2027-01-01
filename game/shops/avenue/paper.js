import * as T from 'three'
import {PI,TAU,seeded,drawOnce,Build} from '../../library/kit.js'
import {brush,paper,foil} from './print.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {glowTube} from '../../library/letters.js'
// The book lives in the scene, with one hinge for every die-cut leaf. Geometry,
// cast shadows and the space between pages remain visible from either side.
const navy=0x173c55,dark=0x132c3f,red=0xc44833,teal=0x298d93,cream=0xffe8bc,
  gold=0xfabc61,brass=0xb77c34,aqua=0x44bad4,rose=0xe88882
const binding=new RoundedBoxGeometry(1,1,1,2,.059)
const star=new T.Shape()
for(let j=0;j<8;j++){
 const r=j%2?.217:1
 const x=r*Math.cos(j*PI/4),y=1.44*r*Math.sin(j*PI/4)
 if(!j)star.moveTo(x,y);else star.lineTo(x,y)
}
star.closePath()
const glint=new T.ExtrudeGeometry(star,{depth:.112,bevelEnabled:false})
const cache=new Map()
const ease=(t,a,b)=>{const v=Math.min(1,Math.max(0,(t-a)/(b-a)));return v*v*(3-2*v)}
function cut(b,points,color,z=.011,kind='canvas',thickness=.017){
 const k=JSON.stringify([points,thickness])
 let g=cache.get(k)
 if(!g){
    const p=new T.Shape()
    for(let [i,[x,y]]of points.entries())if(i)p.lineTo(x,y);else p.moveTo(x,y)
    p.closePath()
    g=new T.ExtrudeGeometry(p,{depth:thickness,bevelEnabled:true,bevelThickness:.0016,bevelSize:.0016,bevelSegments:1})
    g.afRigid=true;cache.set(k,g)
 }
 b.put(g,0,0,z,1,1,1,color,kind)
}
function endPaper(){
 return drawOnce('纸上夜航 · 海图',1536,896,(c,w,h)=>{
   const {rect,text,dot,line,ring,star,gradient}=brush(c)
   const r=seeded(4812)
   rect(0,0,w,h,paper)
   rect(14,14,w-28,h-28,'#174354')
   rect(19,19,w-38,h-38,paper)
   rect(32,32,w-64,h-64,gradient(0,h,'#12344f','#328a94','#54adb0','#e8ce8d'))
   for(let i=0;i<286;i++){
      const x=44+r()*1255,y=63+r()*723
      rect(x,y,r()*186+15,1+r()*3,'#fff4c374')
   }
   for(let x=0;x<20;x++)line(52+75*x,52,52+75*x,h-51,'#fff1ac39',1)
   for(let z=0;z<11;z++)line(52,52+77*z,w-52,52+77*z,'#fff1ac36',1)
   for(let i=0;i<38;i++){
      const a=i*.173
      dot(740+586*Math.sin(a),318+139*Math.cos(2*a),3,paper)
   }
   ring(1332,659,104,paper,3);ring(1332,659,98,foil,2)
   star(1332,659,72,paper);text('N',1332,555,33,paper,40,'Georgia')
   text('白 汐 市',165,651,48,paper,185,'SimSun')
   text('SEA   CHART    /    07',165,706,22,paper,192,'Georgia')
   text('A T L A S     O F     T H E     E V E N I N G     T I D E',w*.5,h-72,21,'#194455',762,'Georgia')
   rect(w*.5-12,0,24,h,'#523d315a')
   for(let k of [-1,1])line(w*.5+5*k,32,w*.5+5*k,864,'#433e4159',3)
 })
}
function bindingBlock(q){
 q.put(binding,0,.031,0,2.168,.072,1.323,0x82382c,'paint')
 q.put(binding,0,.081,0,2.107,.091,1.279,cream,'paper')
 q.put(binding,0,.121,0,2.099,.023,1.266,gold,'brass')
 for(let s of [-1,1]){
    q.box(.533*s,.142,0,1.057,.042,1.25,cream,'paper')
    for(let j=0;j<4;j++)q.box(.528*s,.063+j*.019,0,1.044,.004,1.286,0xad8369,'paper')
    q.box(1.041*s,.139,0,.036,.021,1.271,brass,'brass')
    q.box(.581*s,.167,.553,.905,.006,.011,gold,'brass')
 }
 q.plane(0,.167,0,2.083,1.242,0xffffff,endPaper(),0,-PI*.5)
 q.box(0,.134,.698,.116,.016,.311,red,'canvas',0,0,.317)
 q.rod(0,.089,-.001,.075,1.338,0x993029,'canvas',PI*.5)
 for(let i=0;i<6;i++)q.rod(0,.093,-.578+i*.231,.079,.017,gold,'brass',PI*.5)
}
function ridge(q){
 q.rod(.193,.529,0,.473,.017,0xffc75a,'brass',PI*.5,0,true)
 q.rod(.193,.529,.012,.451,.021,0xffe591,'lit',PI*.5,0,true)
 for(let j=0;j<11;j++){
    const a=j*PI/11
    q.line([.193+.476*Math.cos(a),.529+.476*Math.sin(a),0],[.193+.508*Math.cos(a),.529+.508*Math.sin(a),0],.004,gold)
 }
 const pts=[[-.993,.003],[-.989,.253],[-.792,.451],[-.731,.411],[-.582,.632],[-.293,.364],[-.233,.397],[.111,.182],[.36,.282],[.73,.555],[.964,.24],[.976,0]]
 cut(q,pts,teal,.064)
 cut(q,[[-.709,.444],[-.582,.633],[-.448,.503],[-.56,.511],[-.576,.458],[-.635,.499]],cream,.086)
 cut(q,[[-1,0],[-.995,.12],[-.741,.307],[-.663,.233],[-.34,.351],[-.238,.283],[.066,.202],[.402,.079],[.581,.198],[.876,.368],[1.003,.213],[1.003,0]],navy,.109)
 for(let j=0;j<11;j++){
    const x=-.837+j*.164,y=.069+.079*Math.sin(j*.734)
    q.put(glint,x,.37+y+(j*13%5)*.113,.084,.024,.023,.034,gold,'lit')
 }
}
function village(q){
 const r=seeded(984)
 for(let j=0;j<13;j++){
    const x=(j-6)*.148,h=.13+r()*.202,w=.115+r()*.027,c=r.pick([cream,rose,0xf0bf69,0xcce1d3])
    const g=q.at(x,0,0,(j%2-.5)*.22)
    g.box(0,h*.5,0,w,h,.109,c,'paper')
    for(let i=0;i<Math.floor(h/.062);i++)for(let s of [-1,1]){
       g.box(w*.212*s,.036+i*.058,.06,.027,.033,.014,r()>.52?0xffd67e:navy,r()>.72?'lit':'paint')
    }
    cut(g,[[-w*.595,h],[0,h+.058],[w*.595,h]],j%3?red:teal,-.065,'paper',.132)
    if(j%3===0)g.rod(w*.338,h+.052,0,.013,.096,navy)
 }
}
function tower(q){
 const side=(y)=>.123-.093*y
 q.rod(0,.044,0,.203,.088,navy,'paint',0,0,true)
 for(let j=0;j<5;j++){
    const y=.082+.126*j
    const g=new T.CylinderGeometry(side(y+.126),side(y),.13,14)
    q.put(g,0,y+.063,0,1,1,1,j%2===0?cream:red,'paper')
    if(!(j%2))q.box(0,y+.065,side(y),.025,.047,.013,navy,'paint')
 }
 q.rod(0,.713,0,.123,.027,navy,'coat',0,0,true)
 q.rod(0,.791,0,.068,.111,0xffea87,'lit')
 for(let j=0;j<8;j++){
   const k=q.at(0,.792,0,j*PI/4)
   k.rod(0,0,.074,.005,.136,navy)
   k.rod(0,-.028,.116,.004,.081,brass)
 }
 q.rod(0,.851,0,.095,.017,red,'paint')
 q.put(new T.ConeGeometry(.086,.08,12),0,.896,0,1,1,1,red,'paint')
 q.rod(0,.967,0,.006,.092,navy)
 q.put('ball',0,1.01,0,.031,.031,.031,gold,'lit')
 q.put('ring',0,.804,0,.241,.241,.11,brass,'brass',PI*.5)
}
function wheel(q){
 for(let s of [-1,1]){
    q.put('ring',0,0,s*.033,.593,.593,.112,s===1?gold:cream,'brass')
    for(let j=0;j<10;j++){
       const a=j*TAU/10,k=q.at(.311*Math.cos(a),.311*Math.sin(a),0)
       q.line([0,0,.031*s],[.303*Math.cos(a),.303*Math.sin(a),.034*s],.004,cream)
       if(s===1)k.put('ball',0,0,0,.056,.056,.083,j%2?red:teal,'paint')
    }
 }
 q.rod(0,0,0,.043,.164,gold,'brass',PI*.5)
}
function bridge(q){
 q.box(0,.191,0,1.952,.027,.085,cream,'paper')
 q.box(0,.187,.051,1.977,.014,.019,red,'coat')
 for(let j=-3;j<=3;j++){
   const x=j*.309
   q.box(x,.093,0,.041,.191,.077,cream,'paper')
   if(Math.abs(j)===2)q.box(x,.252,0,.027,.499,.096,red,'canvas')
 }
 for(let j=0;j<28;j++){
    const X=i=>(i/14-1)*.617,Y=i=>.249+.242*(X(i)/.617)**2
    q.line([X(j),Y(j),.05],[X(j+1),Y(j+1),.05],.006,cream)
    if(j%2===0)q.line([X(j),Y(j),.05],[X(j),.197,.05],.0033,cream)
 }
}
function train(b){
 for(let j=-1;j<2;j++){
   const x=.173*j
   b.put(binding,x,0,0,.164,.063,.067,cream,'coat')
   b.box(x,.011,.033,.155,.023,.004,navy,'paint')
   b.box(x,-.016,.036,.159,.012,.01,0xeb7226,'paint')
   for(let i=-2;i<=2;i++)b.box(x+.031*i,.012,.036,.022,.015,.008,0xffdb72,'lit')
 }
}
function sail(q){
 cut(q,[[-.144,.079],[-.091,.016],[.09,.016],[.15,.079]],red,-.04,'paper',.081)
 q.box(0,.092,0,.254,.039,.076,cream,'paper')
 q.rod(.018,.243,0,.005,.329,brass)
 cut(q,[[.01,.36],[-.118,.144],[.01,.136]],cream,.002)
 cut(q,[[.026,.322],[.026,.137],[.13,.142]],0xffb033,.005)
}
function wake(q){
 for(let i=0;i<9;i++){
   const x=(i-4)*.221
   const height=.104+.044*Math.cos(i*4.2)
   cut(q,[[x-.121,0],[x-.139,height*.54],[x-.065,height*.421],[x+.037,height],[x+.121,.051],[x+.121,0]],i%2?teal:aqua,.024*(i%2))
   q.line([x-.065,height*.421,.046],[x+.037,height,.046],.004,cream)
 }
}
function node(name,fn){
 const b=new Build()
 fn(b)
 return b.finish({name:'立体书 · '+name}).root
}
export function paperTheatre(town,{x,y,z}){
 const block=node('装帧',bindingBlock)
 block.position.set(x,y,z);block.rotation.y=PI
 function mount(parent,child,x,y,z){
   parent.add(child);child.position.set(x,y,z)
   return child
 }
 const pages=[]
 function page(label,fn,z,open,offsetX=0){
    const leaf=mount(block,node(label,fn),offsetX,.18,z)
    pages.push({leaf,open,z})
    return leaf
 }
 const hills=page('山月',ridge,-.49,.04)
 const townscape=page('坡城',village,-.177,.14)
 const beacon=page('灯塔',tower,-.038,.22,.407)
 const span=page('拱桥',bridge,.189,.395)
 const ring=page('摩天轮座',q=>{
   for(let s of [-1,1])q.line([.139*s,.009,0],[0,.526,0],.017,red,'paper',true)
 },-.121,.323,-.581)
 const gondola=mount(ring,node('观景轮',wheel),0,.526,0)
 const car=mount(span,node('云湾线',train),.27,.25,0)
 const ferry=page('白帆',sail,.382,.426,-.243)
 page('水纹',wake,.513,.425)
 const beam=mount(beacon,node('信号',q=>{q.put(glint,0,0,.081,.058,.083,.068,0xffebac,glowTube())}),0,.799,0)
 const art={x,z,model:true,book:true,label:'纸上夜航',note:'纸上夜航　·　拖动环看，滚轮看细节'}
 const q={name:'display',title:'翻开《纸上夜航》',action:'study',y:0,yaw:.136,art}
 for(let i=0;i<8;i++){
   town.anchors.push({...q,x:x+2.096*Math.cos(i*PI/4),z:z+2.096*Math.sin(i*PI/4)})
 }
 let t=0
 const run=(_,dt,clock,hero)=>{
    const active=hero.status==='look'&&Math.hypot(hero.x-x,hero.z-z)<4.611&&hero.y<1
    t=Math.min(1,Math.max(0,t+(active?.496:-.911)*dt))
    for(const {leaf,open,z:depth}of pages){
       const u=ease(t,open,open+.517)
       leaf.rotation.x=(1-u)*(.906-depth*.411)+.045*Math.sin(u*TAU)*Math.sin(PI*u)
       leaf.scale.y=1-(1-u)*(.689+depth*.091)
    }
    car.position.x=.632*Math.sin(clock*.718)
    ferry.position.x=-.22+.213*Math.sin(clock*.844)
    ferry.rotation.z=.043*Math.sin(clock*2.34)
    gondola.rotation.z=-.219*clock
    beam.rotation.y=clock*2.91
    beam.scale.setScalar(.965+.364*Math.sin(clock*2.91))
 }
 run(null,0,0,{})
 town.cells.static({root:block},{x,z,y:y+.46,radius:1.87,reach:49,run})
}
