import {Build,PI} from '../../library/kit.js'
import {ports} from './sky-ports.js'
import {clearPane} from '../heart/form.js'
import {waypanel} from './stationery.js'
const pearl=0xf6f7f2,dark=0x173651,teal=0x296188,brass=0xd6a55c
const color=[0x59ffec,0xffb369,0xff982c,0x7ff3ff]
const english=['WHITE LIGHT','MOON HALL','DRY DOCK','SKY SAILS']
function landing(b,r,deck,key){
 const x=r.x,z=r.z,yaw=r.yaw,H=deck?r.top:0
 const q=b.at(x,H,z,yaw)
 const stripe=color[r.theme]
 for(const s of [-1,1]){
    const a=q.at(1.291*s,0,1.071)
    a.box(0,1.341,0,.281,2.671,.266,pearl,'coat')
    a.box(0,1.218,.15,.139,.412,.057,dark,'metal')
    for(let i=0;i<2;i++)a.rod(0,1.28-i*.129,.183,.042,.023,deck===!!i?stripe:pearl,'lit',PI*.5)
    a.box(-s*.03,1.989,.151,.066,.746,.047,stripe,'neon')
    a.box(-s*.039,.496,.15,.155,.816,.067,dark,'metal')
    a.box(-s*.039,.861,.181,.191,.069,.075,brass,'brass')
 }
 q.box(0,2.663,1.1,2.989,.581,.319,dark,'metal')
 q.box(0,2.967,1.198,3.268,.128,.878,pearl,'coat')
 q.box(0,2.331,1.192,2.771,.072,.347,stripe,'lit')
 q.box(0,.025,1.154,2.426,.061,.34,0xc0c4bd,'grate')
 if(!deck){
    for(const s of [-1,1])q.box(s*1.453,.052,1.481,.298,.118,.932,dark,'stone')
    q.box(0,.022,1.461,2.92,.054,.155,0xefcc61,'tactile')
 }
 const label=deck?r.title:r.name
 waypanel(q,label,english[r.theme]+'    /    '+(deck?'STREET LEVEL':r.top+' M'),2.501,.527,2.663,1.273,r.theme)
 // Actor waits beyond the moving sill. The two frames share a code but
 // carry independent approach and destination elevations.
 q.anchor('skyLift',0,0,2.117,PI,{action:'skyLift',code:r.id,upper:deck,title:deck?'下楼 · '+r.title:'乘梯 · '+r.name})
 q.anchor('light',0,2.198,1.385,0,{fixture:'canopy',power:3.7,color:stripe,reach:3.42})
}
function shaft(q,r){
 const h=r.top+3.416,accent=color[r.theme]
 const board=q.at(0,0,-1.06)
 board.box(0,h*.5,0,2.882,h,.239,dark,'metal')
 board.box(0,h*.48,.131,1.711,h*.925,.053,0x205077,'ribs')
 board.box(0,h*.5,-.134,2.544,h-.271,.064,0xd9e5ec,'coat')
 for(const s of [-1,1]){
   board.box(.69*s,h*.5,.151,.085,h,.103,brass,'metal')
   board.box(1.03*s,h*.5,-.238,.168,h-.141,.16,teal,'metal')
   board.box(1.31*s,h*.5,-.017,.21,h,.269,pearl,'coat')
   const p=q.at(1.437*s,0,0,s*PI*.5)
   p.box(0,h*.5,0,2.217,h,.057,0x7ec3e1,clearPane)
   const n=Math.ceil(h/3.033)
   for(let i=0;i<=n;i++){
     const y=h*i/n
     p.box(0,y,.083,2.338,.113,.191,dark,'metal')
     p.box(.464,y,.187,.836,.075,.071,accent,'lit')
   }
   p.box(1*s,h*.5,.023,.211,h,.216,pearl,'metal')
   p.box(-s*1.043,h*.5,.028,.11,h,.119,dark,'metal')
   p.box(1*s,h*.5,.167,.06,h,.078,accent,'lit')
   p.box(.62,h*.5,.048,.042,h,.092,brass,'brass')
   const arm=q.at(1.245*s,0,1.063)
   arm.box(0,h*.5,0,.104,h,.135,teal,'metal')
 }
 q.box(0,h-.114,0,3.11,.436,2.46,pearl,'coat')
 q.box(0,h+.031,0,3.141,.073,2.552,accent,'lit')
 q.box(0,h+.221,0,2.687,.121,2.36,dark,'metal')
 q.box(0,h+.35,0,1.63,.174,1.24,0x72a2b7,'grate')
 // A glass screen at the empty segment shows the actual rails behind it.
 if(r.top>3.61)q.box(0,(3.159+r.top)*.5,1.069,2.341,r.top-3.154,.036,0x92d5fa,clearPane)
}
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t)
const lerp=(x,y,t)=>x+(y-x)*t
const angle=(x,y,t)=>x+Math.atan2(Math.sin(y-x),Math.cos(y-x))*t
function cabin(t,r){
 const b=new Build(),q=b.at(r.x,0,r.z,r.yaw),stripe=color[r.theme]
 q.box(0,-.12,0,2.475,.231,2.019,dark,'metal')
 q.box(0,-.031,0,2.432,.067,1.999,0xd4dcd7,'grate')
 q.box(0,-.131,.978,2.386,.056,.106,stripe,'lit')
 q.box(0,2.168,0,2.437,.179,1.955,dark,'metal')
 q.box(0,2.073,0,1.598,.047,1.351,0xfff4e0,'lit')
 q.box(0,1.066,-.921,2.411,2.13,.089,teal,'metal')
 for(const s of [-1,1]){
    q.box(s*.467,1.071,-.847,.81,1.824,.064,0xa0cee7,'glass')
    q.box(s*.993,1.078,-.853,.054,1.837,.095,stripe,'lit')
    q.box(s*1.157,1.018,0,.07,.071,1.891,brass,'metal')
    q.box(s*1.148,1.041,.871,.077,2.172,.097,0x335b87,'metal')
 }
 q.box(0,.921,-.776,2.236,.053,.083,brass,'metal')
 const head=b.finish({name:'列风梯 · '+r.id}),root=head.root
 const shutters=[]
 for(const s of [-1,1]){
    const leaf=new Build()
    leaf.box(0,.988,0,1.094,2.014,.054,0xa5e6f7,clearPane)
    leaf.box(-s*.537,.998,0,.035,2.044,.077,pearl,'metal')
    leaf.box(0,.766,0,1.059,.088,.08,dark,'metal')
    leaf.box(0,.863,0,1.057,.045,.078,stripe,'lit')
    const pane=leaf.finish({shadows:false}).root
    pane.rotation.y=r.yaw;root.add(pane)
    shutters.push([s,pane])
 }
 function doors(open){
    for(const [s,pane]of shutters){
       const [x,z]=r.at(.954,s*(.548+.504*open))
       pane.position.set(x,0,z)
    }
 }
 doors(0)
 t.fixed(r.x,r.z,r.top+5,head,228,()=>{})
 function run(actor,upper){
   const fromY=upper?r.top:0,toY=upper?0:r.top
   const level=root.position.y,wait=Math.abs(level-fromY)>.01?1.23+.041*r.top:0
   const board=wait+.367,rise=board+1.044,time=1.217+r.top*.119,end=rise+time
   const land=end+.387,duration=land+1.167
   const begin={x:actor.x,yaw:actor.yaw,z:actor.z}
   const [endX,endZ]=r.at(2.543)
   const to={x:endX,y:toY,z:endZ,yaw:r.yaw}
   function sample(t){
     const arrive=ease((t-wait)/.31),enter=ease((t-board)/.817)
     const lift=ease((t-rise)/time),exit=ease((t-land)/.946)
     const v=lerp(fromY,toY,lift)
     root.position.y=t<wait?lerp(level,fromY,ease(t/wait)):v
     doors(arrive-ease((t-rise+.286)/.281)+ease((t-end)/.329)-ease((t-land-.792)/.367))
     const x=lerp(lerp(begin.x,r.x,enter),endX,exit),z=lerp(lerp(begin.z,r.z,enter),endZ,exit)
     const turning=ease((t-rise+.172)/.852)
     const yaw=angle(begin.yaw,r.yaw+PI,ease(t/(board+.1)))+turning*PI
     const walking=enter>0&&enter<1||exit>0&&exit<1
     return {x,y:v,z,yaw,speed:walking?1.806:0,vx:0,vz:0,turn:0,mode:walking?'walk':'idle',complete:t>=duration}
   }
   return {tag:'gallery',elapsed:0,duration,to,plan:{sample,duration},moved:r.name,reset(){root.position.y=toY;doors(0)}}
 }
 return {run,r}
}
export function elevators(t){
 const carriages=t.glides=new Map()
 for(const r of ports){
    const b=new Build(),q=b.at(r.x,0,r.z,r.yaw)
    shaft(q,r);landing(b,r,false);landing(b,r,true)
    t.contacts.push({x:r.x,z:r.z,y:0,yaw:r.yaw,w:2.92,d:2.334,h:r.top+3.821,id:'gallery.cab',mask:5})
    t.fixed(r.x,r.z,r.top+6,b.finish({name:'升降厅 · '+r.id}),692)
    carriages.set(r.id,cabin(t,r))
 }
}
