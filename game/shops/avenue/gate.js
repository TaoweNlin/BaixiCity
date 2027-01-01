import * as T from 'three'
import {PI,TAU,drawOnce} from '../../library/kit.js'
import {glowTube,channelLetters} from '../../library/letters.js'
import {brush,typeset} from './print.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const deep=0x134750,gold=0xf3bf6d,steel=0x1a3445,ivory=0xffecd1,ruby=0xc8403a,amber=0xe67952
const edge=new RoundedBoxGeometry(1,1,1,2,.123)
const petals=(()=>{
 const p=new T.Shape()
 p.moveTo(0,0);p.quadraticCurveTo(-.64,.61,-.138,1);p.lineTo(0,.858);p.lineTo(.138,1);p.quadraticCurveTo(.64,.61,0,0)
 return new T.ExtrudeGeometry(p,{depth:.061,curveSegments:8,bevelThickness:.01,bevelSize:.01,bevelSegments:2})
})()
function blossom(q,r){
 for(let k=0;k<5;k++){
   const a=k*TAU/5
   q.put(petals,0,0,0,r,r,.9,0xffc3b7,'coat',0,0,a)
   q.rod(-r*.29*Math.sin(a),r*.29*Math.cos(a),.091,.012,.023,gold,'lit',PI*.5)
 }
 q.rod(0,0,.116,r*.194,.098,gold,'brass',PI/2,0,true)
}
export function gateway(q,{width:w=10.5,clearance:h=5.49,title='杏花里',legend='X I N G H U A L I',small=false}={}){
 const Y=h+.641
 for(let s of [-1,1]){
   const t=q.at(w*.5*s,.004,0)
   t.box(0,.322,0,.449,.636,.482,steel,'paint')
   t.box(0,.611,0,.491,.08,.533,gold,'brass')
   t.rod(0,(h+.59)*.5,0,.134,h+.615,deep,'paint',0,0,true)
   t.solid(0,0,.446,.468,h+.593,0,'arcade.post')
   for(let i=0;i<3;i++)t.rod(0,1.531+i*.114,0,.14,.032,gold,'brass')
   t.rod(0,h-.49,0,.189,.146,gold,'brass')
   t.rod(0,h+.426,0,.219,.356,steel,'metal')
   for(let u of [-1,1]){
      t.line([0,h-.474,u*.081],[-s*1.301,h+.184,u*.08],.048,steel,'metal')
      t.line([0,h-.081,u*.095],[-s*.538,h+.179,u*.091],.027,gold,'brass')
   }
   t.rod(0,h+.71,0,.066,.326,steel,'metal')
   t.put('ball',0,h+.93,0,.201,.217,.202,gold,'lit')
   const x=-s*(small?.483:.606)
   t.rod(x,h+.002,0,.036,.466,steel,'metal')
   t.put('ball',x,h-.411,0,.396,.585,.396,amber,'lit')
   for(let i=-3;i<=3;i++)t.rod(x,h-.411+.071*i,0,Math.sqrt(.21**2-(i*.05)**2),.013,0xa63125,'paint')
   t.rod(x,h-.748,0,.033,.192,ruby,'canvas')
   for(let i of [-1,1])t.rod(x,h-.411+i*.267,0,.136,.054,steel,'metal')
   t.anchor('light',x,h-.602,0,0,{power:6.62,reach:5.1,color:0xffac6b,fixture:'canopy'})
 }
 const n=40
 for(let i=0;i<n;i++){
    const pt=(u,a=0,z=0)=>[(u-.5)*w,Y-.428+a+.557*Math.sin(PI*u),z]
    const a=i/n,b=(i+1)/n
    for(let j of [-1,1]){
      q.line(pt(a,.164,j*.1),pt(b,.164,j*.1),.034,steel,'metal')
      q.line(pt(a,.072,j*.1),pt(b,.072,j*.1),.015,gold,'lit')
      q.line(pt(a,-.103,j*.11),pt(b,-.103,j*.11),.046,deep,'paint')
    }
    q.line(pt(a,-.113,.06),pt(b,.173,.06),.021,steel,'metal')
    q.line(pt(a,.162,.06),pt(b,-.099,.06),.021,steel,'metal')
 }
 const W=small?3.38:4.163,H=small?1.046:1.261
 const panel=q.at(0,Y+.123,0)
 panel.put(edge,0,.014,0,W+.153,H+.138,.333,gold,'brass')
 for(let s of [-1,1]){
    const a=panel.at(0,0,s*.174,s>0?0:PI)
    a.put(edge,0,0,0,W,H,.191,deep,'paint')
    if(typeset()){
       channelLetters(a,title,0,.093,.186,W*.583,H*.556,.11,ivory,{font:'SimSun'})
       const m=drawOnce('门匾 / '+legend,768,88,(g,w,h)=>{
          const {rect,text}=brush(g)
          rect(0,0,w,h,'#17464d');text(legend,w*.5,h*.49,58,'#ffdf94',w*.89,'Georgia')
       })
       a.plane(0,-H*.313,.109,W*.5,.199,0xffffff,m)
    }
    for(let k of [-1,1]){
       blossom(a.at(W*.391*k,0,.104),H*.212)
       a.box(0,k*(H*.5-.021),.074,W-.184,.021,.029,gold,glowTube())
    }
 }
 q.solid(0,0,w,.181,H+.395,h-.031,'arcade.gate')
}
