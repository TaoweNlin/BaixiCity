import {PI,P,lamp,railing,stripe,bolts} from './finish.js'
import {plate} from './plates.js'
import {FLOOR,X0,Z0} from './plan.js'

// Working lights over the outer bollard line. Keep the tower's near face
// outboard of the walkable rail so the flank lanes stay continuous.
function pole(p,height){
 p.box(0,.352,0,1.023,.654,.714,P.iron,'metal')
 p.box(0,.777,0,.678,.194,.679,P.amber,'paint')
 p.rod(0,(height+.706)*.5,0,.182,height-.657,P.grey,'metal')
 for(const y of [1.489,1.844,3.34,6.951,height-.72]){
   p.rod(0,y,0,.206,.171,y<2?P.amber:P.iron,'paint')
 }
 p.box(0,1.225,.22,.482,.625,.088,P.navy,'metal')
 plate(p,'isolate',0,1.28,.271,.451,.239)
 for(const n of [-1,1]){
   p.line([0,height-2.121,0],[n*1.226,height-.092,0],.057,P.trim,'metal')
   p.rod(n*.21,height*.512,-.174,.027,height-.354,P.trim,'metal')
 }
 p.box(0,height,0,3.194,.161,.758,P.iron,'grate')
 railing(p.at(0,height+.07,-.314),3.177,.732,P.grey,1.06)
 for(let i=0;i<(height-1.6)/.528;i++)p.box(0,1.53+i*.528,-.204,.46,.036,.068,P.iron,'metal')
}
function bank(p,height){
 for(const x of [-.905,0,.905])for(const row of [0,1]){
    const y=height+.486+row*.618
    p.box(x,y,.178,.858,.568,.254,P.iron,'metal',0,0,.202)
    p.box(x,y-.021,.302,.776,.49,.074,P.trim,'metal',0,0,.202)
    p.box(x,y-.029,.349,.704,.427,.026,P.white,'lit',0,0,.202)
    for(const k of [-1,0,1])p.box(x+k*.177,y-.044,.371,.024,.465,.036,P.slate,'metal',0,0,.202)
 }
 for(const n of [-1,1])p.box(1.403*n,height+.798,.104,.051,1.529,.17,P.amber,'paint')
 p.rod(0,height+1.588,-.251,.053,.68,P.grey,'metal')
 p.rod(0,height+1.955,-.252,.082,.163,P.coral,'neon')
}
function mast(p,y){
 p.rod(0,y+2.02,0,.083,4.487,P.white,'paint')
 for(const n of [-1,1]){
   p.line([1.21*n,y,0],[.049*n,y+3.01,0],.047,P.iron,'metal')
   p.rod(.78*n,y+.971,.147,.084,1.713,P.trim,'paint')
   p.box(.78*n,y+1.071,.223,.311,1.453,.153,P.white,'paint')
 }
 p.rod(0,y+2.099,0,.092,.691,P.red,'paint')
 p.rod(0,y+3.522,0,.093,.557,P.red,'paint')
 p.rod(0,y+4.26,0,.087,.216,P.coral,'neon')
 p.box(0,y-.772,.229,2.214,1.029,.092,P.navy,'paint')
 plate(p,'shut',0,y-.772,.286,2.131,.981)
 p.rod(0,y+1.513,.081,.436,.298,P.trim,'metal',PI/2)
 p.rod(0,y+1.513,.248,.372,.073,P.navy,'metal',PI/2)
 p.rod(0,y+1.513,.294,.341,.033,P.sky,'glass',PI/2)
}
function emergency(p){
 p.box(0,.793,0,.921,1.413,.124,P.iron,'paint')
 p.box(0,.733,.074,.837,1.257,.059,P.trim,'metal')
 plate(p,'rescue',0,1.201,.123,.808,.348)
 p.rod(0,.638,.115,.398,.078,P.navy,'metal',PI/2)
 for(let j=0;j<16;j++){
   const t=j*PI/8
   p.box(Math.sin(t)*.281,.637+Math.cos(t)*.281,.209,.126,.119,.118,j%4===0?P.white:P.fuel,'paint',0,-t)
 }
 p.box(0,1.48,0,.979,.079,.222,P.blue,'paint')
 p.box(0,1.425,.117,.701,.048,.037,P.mint,'lit')
}
function fender(p){
 for(const x of [-.394,.394]){
   p.rod(x,.276,0,.158,.521,P.iron,'metal')
   p.rod(x,.532,0,.197,.119,P.amber,'paint')
 }
 p.box(0,.19,0,1.222,.172,.57,P.slate,'metal')
}
export function shoreline(b,lamps){
 for(const [s,r,h,isMast] of [[26.68,-16.154,10.354,false],[27.92,16.172,8.671,true],[92.21,-16.131,8.94,false],[115.54,16.164,8.25,false]]){
   const p=b.at(s,0,r,r>0?PI:0)
   pole(p,h)
   if(isMast)mast(p,h)
   else bank(p,h)
   lamps.push(lamp(X0+s,FLOOR+h*.67,Z0+r*.733,47,16,0xf0f5ff))
 }
 for(const side of [-1,1]){
   for(const s of [12.781,34.01,87.56,113.133])emergency(b.at(s,0,15.932*side,side>0?PI:0))
   for(const s of [7.41,21.182,29.815,84.019,97.29,107.447,118.187])fender(b.at(s,0,15.873*side))
 }
 // A cable duct and the port's status board below the damaged aerial.
 const board=b.at(27.932,0,15.793,PI)
 board.box(0,2.463,0,3.445,1.89,.196,P.iron,'metal')
 plate(board,'rule',0,2.493,.112,3.131,1.467)
 stripe(board,0,1.653,.114,3.171,.087,P.signal,P.iron,18)
 bolts(board,0,2.482,.127,3.284,1.644)
 for(const n of [-1,1])board.box(n*1.153,.882,-.146,.152,1.756,.159,P.grey,'metal')
}

