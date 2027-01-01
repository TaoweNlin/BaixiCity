import * as T from 'three';
import {PI,seeded} from '../../library/kit.js';
import {shopGlass,steel,silver,light,bronze,dark,pale} from './skin.js';
import {shopDepth} from './interior.js';
import {wear,skirt} from './weather.js';
import {board} from './screens.js';
import {segment,roundPlate,belt,portal,curvedScreen} from './arc.js';
import {planter} from './service.js';
import {croissantSculpture} from './mascot.js';
const orange=0xfb722d,red=0xd42d22,yellow=0xffcf45,aqua=0x57def8,brown=0x774328,teal=0x156556;
const roll=new T.SphereGeometry(.5,8,4);
const cream=new T.CylinderGeometry(.5,.465,1,8);
function games(p,w,i,lod){
 const key=i%3?'race':'drop',tone=i%2?red:0x154773;
 if(lod===1){board(p,key,0,1.811,-.614,w*.808,2.432,.436,true);return}
 const span=Math.min(1.28,w*.826);
 p.box(0,.716,-.664,span,.976,.706,tone,'metal');
 p.box(0,1.804,-.814,span,1.47,.539,dark,'metal',0,0,-.138);
 shopDepth(p,i%2?2:3,0,1.828,-.499,span*.81,1.242,-.138);
 p.box(0,1.211,-.502,span+.096,.149,.809,tone,'metal',0,0,.156);
 p.box(0,2.575,-.731,span+.051,.281,.698,tone,'paint');
 board(p,'play',0,2.579,-.377,span-.062,.243,.669,false);
 p.box(0,.884,-.284,span*.317,.18,.063,dark,'metal');
 p.box(0,.875,-.236,span*.196,.038,.027,yellow,'lit');
 p.box(0,1.213,-.096,span+.057,.036,.031,yellow,'lit');
 p.box(-span*.299,1.326,-.288,.029,.21,.041,steel,'metal');
 p.put('globe',-span*.299,1.454,-.286,.146,.142,.14,red,'lit');
 for(let j=0;j<3;j++)p.box(span*(.053+.133*j),1.269,-.289,.108,.056,.096,j%2?yellow:aqua,'lit');
 for(const s of [-1,1])p.box(s*(span*.5-.038),1.874,-.507,.036,1.259,.066,i%2?aqua:orange,'lit',0,0,-.138);
 p.box(0,3.141,-.837,w*.879,.097,.123,i%2?orange:aqua,'lit')
}
function pastry(p,w,i,lod,r){
 if(lod===1){board(p,i%2?'bread':'cake',0,1.793,-.613,w*.671,1.674,.247);return}
 p.box(0,.59,-.672,w-.083,.719,.863,brown,'paint');
 p.box(0,.709,-.232,w-.141,.254,.042,teal,'paint');
 p.box(0,.893,-.614,w-.051,.041,.992,bronze,'metal');
 p.box(0,1.83,-1.161,w-.093,1.791,.139,0x9c6537,'paint');
 board(p,i%2?'bread':'cake',0,2.366,-1.081,.994,.987,.212);
 for(let j=0;j<2;j++){
  const y=1.051+j*.594,n=Math.max(2,Math.floor(w/.498));
  p.box(0,y-.087,-.547,w-.22,.048,.702,0xdd9858,'paint');
  p.box(0,y-.109,-.186,w-.219,.039,.044,light,'lit');
  for(let k=0;k<n;k++){
    const u=(k-(n-1)*.5)*(w-.276)/n;
    if((i+j+k)%5===2){
      const t=p.at(u,y+.116,-.437,.063);
      t.xf.scale(new T.Vector3(.128,.124,.116));
      croissantSculpture(t,2)
    }else if(i%3===2&&j===0){
      p.put(cream,u,y+.073,-.519,.339,.241,.346,0xcd855a,'paint');
      p.put(cream,u,y+.184,-.519,.351,.061,.351,pale,'paint');
      p.put('globe',u+.023,y+.251,-.519,.109,.105,.101,red,'paint')
    }else{
      p.put(roll,u,y+.066,-.463,.351,.237,.331,i%2?0xef9d3c:0xd77c37,'paint',0,r()*.737,.079);
      p.box(u,y+.182,-.46,.046,.016,.207,0xffd793,'paint',-.21)
    }
  }
  p.box(.166,y+.038,-.146,.294,.131,.041,teal,'metal');
  board(p,'oven',.166,y+.041,-.121,.288,.111,.117)
 }
 p.box(0,3.012,-.572,w*.77,.083,.176,light,'lit')
}
function display(p,w,i,ctx){
 const {isGame:game,lod,rnd}=ctx;
 if(game)games(p,w,i,lod);else pastry(p,w,i,lod,rnd);
 const frame=game?dark:bronze;
 for(const s of [-1,1])p.box(s*(w*.5-.036),1.86,.028,.087,3.542,.165,frame,'metal');
 if(game){
   if(lod===0){
     p.box(0,3.345,.043,w,.14,.154,frame,'metal');
     p.box(0,.774,.037,w,.087,.136,orange,'lit')
   }
 }else if(lod===0){
   portal(p,{z:.023,y:.531,w:w-.074,h:2.923,top:.242,tint:bronze});
   p.box(0,.373,.056,w-.013,.427,.27,pale,skirt())
 }
}
function mainDoor(b,q,ctx){
 const {isGame:game,lod,base,trim,entryWidth:w}=ctx;
 const p=b.at(0,0,-q.inset);
 p.box(0,1.882,-.518,w,3.728,.137,dark,'metal');
 shopDepth(p,game?0:1,0,1.767,-.414,w-.086,3.498);
 p.plane(0,1.812,-.247,w,3.586,0xffffff,shopGlass());
 const inner=w*.525;
 p.box(0,1.344,-.181,.083,2.671,.138,base,'metal');
 for(const s of [-1,1]){
   p.box(s*inner*.5,1.391,-.109,.156,2.767,.327,trim,'metal');
   p.box(s*.163,1.171,-.022,.059,.85,.05,silver,'metal');
   p.box(s*w*.231,.107,-.071,w*.437,.181,.066,base,'metal');
   p.box(s*inner*.25,1.361,-.069,inner*.409,.127,.063,base,'metal')
 }
 portal(p,{w,h:3.895,z:.064,top:.327,lod,tint:trim});
 p.box(0,.043,.19,w+.132,.079,.72,steel,'metal');
 if(lod===0){
   wear(p,0,.085,.451,w+.162,1.316,0,.475,true);
   for(const s of [-1,1]){
    const x=s*(w*.5+.072);
    p.box(x,2.039,-.061,.331,4.064,.427,base,'metal');
    p.box(x,1.566,.179,.079,2.41,.039,game?yellow:light,'lit')
   }
 }
}
function easel(b,x,yaw,ctx,key){
 const t=b.at(x,0,-.831,yaw),{base,trim}=ctx;
 for(const u of [-.363,.363]){
   t.box(u,.691,-.038,.053,1.28,.064,trim,'metal',0,0,-.179);
   t.box(u,.624,-.284,.053,1.132,.064,trim,'metal',0,0,.192);
   t.box(u,.357,-.133,.044,.047,.431,steel,'metal')
 }
 t.box(0,.777,0,.738,.983,.071,base,'metal',0,0,-.172);
 board(t,key,0,.791,.041,.691,.891,.312,false,0,-.172)
}
export function showroom(b,q,ctx){
 const {isGame:game,lod,base,trim,entryWidth,seed}=ctx;
 roundPlate(b,q,1.997,3.994,-1.347,game?0x232d43:0x8e5b39,'paint',lod);
 roundPlate(b,q,.119,.233,.186,base,'metal',lod);
 belt(b,q,3.62,.223,.136,trim,'metal',lod);
 if(lod===2)return;
 const start=Math.min(q.far,q.cx),end=Math.max(q.far,q.cx),gap=entryWidth*.5+.241;
 let counter=0;
 function run(p,left,right,side=false){
  const width=right-left;
  if(width<.669)return;
  const count=Math.max(1,Math.round(width/(game?1.994:2.533))),span=width/count;
  for(let k=0;k<count;k++){
   const u=left+(k+.5)*span,a=p.at(u,0,0);
   a.plane(0,1.869,.022,span-.041,3.226,0xffffff,shopGlass());
   display(a,span,counter++,ctx)
  }
 }
 const p=b.at(0,0,-q.inset);
 run(p,start,-gap);run(p,gap,end);
 run(q.face(b,true),-q.flank*.5,q.flank*.5,true);
 mainDoor(b,q,ctx);
 segment(b,q,1.909,3.217,.063,0xffffff,shopGlass(),lod);
 const n=game?8:5,span=2*q.r*Math.tan(PI/(4*n));
 for(let i=0;i<n;i++){
  const t=q.at(b,(i+.5)/n,-.099);
  display(t,span,i,ctx)
 }
 if(!lod){
  if(game){
    for(const x of [4.559,6.293])easel(b,x,.132,ctx,x<5?'race':'drop');
    planter(p,10.86,.729,2.616)
  }else{
    for(let j=0;j<3;j++)easel(b,-3.181-.931*j,-.169,ctx,j%2?'cake':'bread');
    planter(p,-7.746,.801,2.443)
  }
 }
}
