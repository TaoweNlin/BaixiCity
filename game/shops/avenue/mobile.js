import * as T from 'three'
import {Build,drawOnce,PI,TAU} from '../../library/kit.js'
import {brush,typeset,foil,paper} from './print.js'
import {glowTube} from '../../library/letters.js'
const warm=0xfac168,rim=0xb58549,cream=0xffecc7,ink=0x113239
function foldedSheet(){
 const mesh=new T.BufferGeometry()
 const tip=[0,.05,.219],keel=[0,-.057,-.195],tail=[0,.037,-.108]
 const points=[]
 const fold=(a,b,c)=>points.push(...a,...b,...c,...a,...c,...b)
 for(const s of [-1,1]){
    const hinge=[s*.068,.008,-.139],ridge=[s*.046,.043,.038]
    const wing=[s*.348,.143,-.153],edge=[s*.271,.139,-.161]
    fold(tip,keel,ridge);fold(keel,hinge,ridge);fold(hinge,tail,keel)
    fold(ridge,hinge,edge);fold(edge,ridge,wing);fold(ridge,wing,tip)
 }
 mesh.setAttribute('position',new T.Float32BufferAttribute(points,3));mesh.computeVertexNormals()
 mesh.name='纸燕 · 折线';mesh.afRigid=true;return mesh
}
const swifts=foldedSheet(),ring=new T.TorusGeometry(1,.009,7,80)
const glint=(()=>{
 const shape=new T.Shape()
 shape.moveTo(0,1);shape.lineTo(.148,.252);shape.lineTo(.657,0);shape.lineTo(.148,-.252)
 shape.lineTo(0,-1);shape.lineTo(-.148,-.252);shape.lineTo(-.657,0);shape.lineTo(-.148,.252);shape.closePath()
 return new T.ExtrudeGeometry(shape,{depth:.117,bevelThickness:.009,bevelSize:.021,bevelSegments:1})
})()
export function orrery(q,lod){
 const radius=2.799,H=3.507
 q.put(ring,0,H,0,radius,radius,2.956,rim,'brass',PI/2)
 q.put(ring,0,H+.126,0,radius+.03,radius+.03,1.661,warm,glowTube(),PI/2)
 for(let i=0;i<16;i++){
    const t=q.at(0,H,0,TAU*(i+.5)/16)
    t.rod(0,.077,radius,.017,.17,warm,'metal')
    if(i%2===0)t.rod(0,.358,radius,.012,.735,rim,'brass')
    const y=i%4===1?.451:i%2===0?.346:.266
    t.rod(0,-y*.5,radius,.006,y,rim,'metal')
    const m=t.at(0,-y,radius,PI*.5)
    if(i%2===0){
       const scale=.947+.316*Math.sin(i*2.155)
       m.put(swifts,0,-.036,0,scale,scale,scale,i%4?cream:0xffb75a,'paper',.09,.131,.214*Math.sin(i*1.3))
       if(!lod)m.put(swifts,.206,.143,-.518,scale*.51,scale*.51,scale*.51,cream,'paper',.33,-.374,.24)
    }else{
       m.put(glint,0,-.093,0,.166,.175,.226,warm,glowTube(),0,-PI*.5,.076)
       m.put(glint,0,-.093,0,.166,.175,.226,warm,glowTube(),0,0,.101)
       m.rod(0,.002,0,.024,.077,cream,'brass')
    }
 }
}
// A small checkout screen, sharing the palette used on the print run.
export function registerScreen(q){
 q.box(0,1.239,0,.562,.344,.132,ink,'metal')
 q.rod(0,1.099,0,.088,.159,rim,'brass')
 q.box(0,1.109,0,.66,.052,.239,ink,'coat')
 if(!typeset())return
 q.plane(0,1.236,.069,.517,.288,0xffffff,checkoutScreen())
}
export function checkoutScreen(){
 return drawOnce('书房 · 收银屏',512,288,c=>{
    const {rect,text,star,line}=brush(c)
    rect(0,0,512,288,'#143946');rect(12,10,488,267,'#145458')
    line(29,94,485,94,foil,3)
    text('晴 海 书 房',198,56,45,paper,352,'SimSun')
    star(439,55,23,foil)
    text('欢迎光临',256,156,55,paper,356)
    text('H A R U M I   /   B O O K S',256,233,24,foil,422,'Georgia')
 },{bright:.846})
}
