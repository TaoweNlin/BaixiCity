import * as T from 'three'
import {Forge,bake,both,PI,X,Z,bolt,slats,bevelRect,tube,profile,stamped,
  swatch,waveMark,barcode,ink,graphite,iron,slate,orange,gold,alloy,steel,rubber} from '../craft/assembly.js'

function girder(b,z,h){
 const q=b.at(0,h,z,Math.PI)
 for(const s of both){
   q.box(s*9.718,-.126,0,1.886,1.196,1.77,iron,'metal',.064)
   q.box(s*9.718,.12,.964,2.148,.924,.179,slate,'metal')
   slats(q,s*9.731,.08,1.049,1.287,.535)
   q.cylinder(s*9.419,-.65,.422,.31,.681,rubber,'rubber',Z)
   q.cylinder(s*9.419,-.65,.826,.183,.277,orange,'metal',Z)
   q.box(0,s*.526,0,19.56,.12,1.177,graphite,'metal')
   q.box(0,s*.52,.533,19.47,.081,.155,ink,'metal')
 }
 q.box(0,0,0,18.47,.952,.834,0xb9431b)
 for(let i=0;i<9;i++){
    const x=(i-4)*1.996
    q.box(x,0,.466,1.973,.927,.118,i%3===1?0xff741e:0xeb5c19,'paint',.023)
    for(const s of both)for(const k of both)bolt(q,x+.86*s,k*.352,.537,.038,iron,false)
    for(let j=0;j<5;j++)q.box(x-.613+j*.169,-.414,.534,.096,.048,.017,0xcd4518,'metal')
    if(i%2===1){
       q.box(x,-.645,-.16,1.368,.167,.887,iron,'metal',.037)
       q.box(x,-.74,-.16,1.199,.064,.569,0xffe4b2,'neon')
    }
 }
 for(let i=-4;i<5;i++){
    const x=i*1.989
    q.box(x,-.486,.508,.119,.307,.281,ink,'rubber')
    q.box(x,.574,.12,.067,.107,.723,slate,'metal')
    if(i>=1)continue
    const sag=.471+Math.cos(i*1.7)*.332
    for(const k of [0,.082]){
       tube(q,[[x,-.58,.543],[x+.267,-.959,.641],[x+.931,-1.002-sag+k,.493+k],[x+1.646,-1.091,.572],[x+1.989,-.58,.543]],.05,0x181d29,'rubber',22)
    }
 }
 q.box(0,.659,0,19.34,.101,.35,alloy,'metal')
}
export function gantry(scene,b,light){
 const z=.395,h=8.146
 girder(b,z,h)
 // Upper guide rails and depth trusses.
 for(const s of both){
    b.box(s*10.216,7.313,.08,.53,.582,26.9,iron,'metal')
    for(const k of both)b.box(s*10.216,7.313+.353*k,.08,.982,.126,26.92,orange,'paint')
    for(let i=0;i<5;i++){
      const d=-9.3+i*4.61
      b.line([s*11.08,5.364,d],[s*10.074,7.21,d],.103,iron,'metal',true)
      b.box(s*10.535,6.946,d,1.319,.276,.394,slate,'metal')
    }
 }
 const trolley=new T.Group()
 scene.add(trolley)
 const f=new Forge()
 bevelRect(f,0,0,.724,2.507,1.638,1.78,.177,ink,'metal',.058)
 bevelRect(f,0,0,1.446,2.336,1.675,.4,.187,orange,'paint',.034)
 for(const s of both){
    f.box(s*.807,.107,1.682,.061,1.257,.07,0xb84514,'metal')
    f.cylinder(s*1.399,-.23,.964,.516,.702,graphite,'metal',X)
    f.cylinder(s*1.699,-.23,.964,.394,.211,0xcc5420,'metal',X)
    for(const k of both){
       f.box(1.178*s,.649*k,.639,.276,.396,1.845,iron,'metal',.049)
       f.box(1.178*s,.649*k,1.561,.375,.363,.105,slate,'metal',.016)
       bolt(f,s*1.178,.649*k,1.627,.085,alloy)
       f.box(s*.557,.671*k,1.668,.456,.095,.071,rubber,'rubber',.027)
    }
    slats(f,s*.598,.452,1.677,.34,.29,5)
    for(const k of [-1,0,1])bolt(f,.946*s,k*.49,1.689,.047,iron,false)
    f.box(s*.805,-.855,1.055,.276,.17,.472,ink,'rubber')
    f.box(s*.827,-.944,1.167,.19,.081,.271,0xffe5ba,'neon')
    f.cylinder(s*.51,.895,.687,.128,1.113,slate,'metal',Z)
    for(let i=0;i<15;i++)f.cylinder(s*.51,.895,.224+i*.064,.146,.025,ink,'rubber',Z)
 }
 f.cylinder(0,-.744,.791,.298,1.235,steel,'metal',X)
 for(let i=-9;i<=9;i++)f.cylinder(i*.054,-.744,.791,.323,.032,rubber,'rubber',X,1,14)
 bake(trolley,f,'Travelling hoist')
 const mark=swatch(448,246,(g,w,h)=>{
    g.fillStyle='#f0641e';g.fillRect(0,0,w,h)
    g.save();g.translate(w*.5,h*.677);waveMark(g,0,0,364,'#ffedcf');g.restore()
    barcode(g,351,205,73,23,'#612614',23)
 },'Wave-line emblem')
 stamped(trolley,mark,0,-.146,1.693,1.276,.703,0,0,.405,.149)
 trolley.position.set(-2.388,h,z);trolley.rotation.y=PI
 const tackle=new T.Group()
 trolley.add(tackle);tackle.position.set(0,-.972,.791)
 const hook=new Forge()
 for(const s of both){
    hook.line([s*.392,0,0],[s*.288,-1.394,0],.025,rubber)
    for(let i=0;i<12;i++){
       const y=-.08-i*.1062,u=.39-i*.0076
       hook.ring(s*u,y,0,.053,.0115,ink,'metal',[0,i%2?1.571:.05,0],8,4)
    }
 }
 bevelRect(hook,0,-1.635,0,.786,.739,.501,.084,ink,'metal',.021)
 bevelRect(hook,0,-1.635,.228,.749,.706,.141,.085,gold,'paint',.011)
 for(let i=0;i<2;i++){
   const x=i*.329-.352
   profile(hook,[[x,-1.86],[x+.13,-1.86],[x+.345,-1.403],[x+.219,-1.403]],.304,.008,.002,ink)
 }
 for(const s of both)for(const k of both)bolt(hook,s*.285,-1.635+k*.279,.317,.027)
 hook.cylinder(0,-2.034,0,.122,.29,steel,'metal')
 tube(hook,[[0,-2.163,0],[.026,-2.261,0],[.213,-2.462,0],[.206,-2.688,0],[.047,-2.816,0],[-.165,-2.79,0],[-.296,-2.592,0],[-.246,-2.471,0]],.085,orange,'paint',31)
 hook.line([-.25,-2.53,0],[.031,-2.351,0],.023,steel)
 bake(tackle,hook,'Swivel and load block')
 for(const s of both)light(s*4.38,7.12,z-.08,0xffcc8c,35,9)
 return time=>{
    tackle.rotation.z=.049*Math.sin(.771*time)+.019*Math.sin(1.173*time)
    tackle.rotation.x=.018*Math.cos(.636*time)
    trolley.position.x=-2.51+.35*Math.cos(.328*time)
 }
}
