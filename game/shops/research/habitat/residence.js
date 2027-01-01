import {finishSteps} from '../../../pipeline/approach.js'
import {PI,seeded,pearl,ivory,limestone,silver,smoke,navy,bronze,gold,warm,brace,window,garden,equipment,antenna} from '../skyline/kit.js';
import {blockWall,faceMeta,grid} from '../../blocks/skin.js';
import {wear} from '../../blocks/weather.js';
import {escapeStair,condenserBank,manifold} from './service.js';
import {channelLetters,plaque,print,stripTitle} from './art.js';
import {drain,unit,rail,pot,bench,steps,shade,linen,mailbox,doorway,cable} from './life.js';
const cream=0xf1e8ce,wood=0xac7547,teal=0x23534e,stone=0x989686;
const floor=3.232,base=4.427,levels=7,width=17.575,depth=16.676;
const roof=base+levels*floor,west=-2.693,mid=-.771,front=mid+depth*.5,back=mid-depth*.5;
function balcony(b,l,w,seed,mode,tint){
 const r=seeded(seed),side=r()>.5?1:-1;
 const reach=mode===1?1.427:1.883;
 b.box(0,.137,reach*.493,w,.287,reach+.133,cream,'ceramic');
 b.box(0,.018,reach-.018,w+.083,.103,.154,smoke,'metal');
 if(l===2){
   b.box(0,.789,reach,w,1.121,.147,tint,'ribs');
   if(mode===2)b.box(0,2.783,.96,w-.462,.13,1.622,0x7a8882,'canvas',0,0,.287);
   return;
 }
 rail(b,l,0,.268,reach,w,tint,mode!==1);
 for(const sign of [-1,1]){
   const p=b.at(sign*w*.49,0,reach*.5,sign*PI*.5);
   rail(p,l,0,.268,0,reach,tint,mode===0);
   if(!l)b.box(sign*(w*.5-.156),-.047,reach*.368,.153,.286,reach*.679,pearl,'ceramic');
 }
 if(l){
   if(mode===2)shade(b,l,.041,2.949,.107,w-.482,1.72,0x7a573b,cream);
   if(mode===3)b.box(0,1.331,.98,w-.643,.546,1.083,0x547c45,'green');
   return;
 }
 if(mode===0){
   bench(b,l,-side*w*.241,.298,.683,1.479,wood);
   pot(b,l,side*w*.321,.304,1.137,.792,0xd76143);
   pot(b,l,side*w*.204,.305,1.073,.524,0x91aea7,0x669654);
 }else if(mode===1){
   linen(b,0,2.32,.936,w*.71,seed);
   unit(b,l,side*(w*.5-.799),.872,.322,1);
 }else if(mode===2){
   shade(b,l,.041,2.949,.107,w-.482,1.72,r.pick([0x38664d,0xa7503c,0x536972]),cream);
   b.rod(0,.667,.842,.051,.737,smoke,'metal');
   b.rod(0,1.059,.842,.426,.076,wood,'wood');
   b.rod(0,.334,.842,.194,.086,smoke,'metal');
   bench(b,l,1.287,.31,.721,1.305);
 }else{
   garden(b,l,0,.287,.971,w-.66,seed,false);
   b.box(0,2.827,1.2,w-.136,.049,.037,warm,'lit');
 }
}
function* homeFront(b,l,seed){
 const step=width/3;
 const p=b.at(west,0,front);
 const tint=seed%2?teal:smoke;
 for(let j=0;j<levels;j++){
   if(!l)yield
   const y=base+j*floor;
   const shelf=p.at(0,y,0);
   for(let k=-1;k<=1;k++){
     const x=step*k;
     if(k===0&&j%3===1){
       shelf.box(0,1.636,.527,step-.844,2.893,.967,cream,'ceramic');
       window(shelf,0,1.639,1.036,step-1.071,2.34,.219,0x578195);
       shelf.box(0,2.912,1.094,step-.498,.319,.671,tint,'metal');
       if(!l)for(let i=-2;i<=2;i++)shelf.box(.825*i,1.667,1.192,.091,2.261,.125,wood,'wood');
     }else{
       const layout=[[1,2,3],[0,0,1],[2,0,3],[0,1,0],[3,0,2],[2,3,0],[0,0,1]];
       const mode=layout[j][k+1];
       balcony(shelf.at(x,0,0),l,step-.31,seed+37*j+13*k,mode,tint);
     }
   }
   if(l<2){
     shelf.box(0,.157,.226,width+.21,.317,.63,ivory,'ceramic');
     if(!l)for(const x of [-step*.5,step*.5]){
       shelf.box(x,floor*.5,.537,.144,floor,1.152,limestone,'stucco');
     }
   }
 }
 for(const s of [-1,1]){
   p.box(s*(width*.5-.056),(roof+base)*.5,.766,.349,roof-base+.064,1.843,cream,'ceramic');
   if(l<2){
     p.box(s*(width*.5-.054),(roof+base)*.5,1.704,.073,roof-base,.096,bronze,'brass');
     drain(p,l,s*(width*.5+.168),.311,.622,roof-.228,silver);
   }
 }
 // Sheltered mail lobby and a row of individual timber screens.
 p.box(0,1.936,-.124,width,3.769,.183,navy,'ribs');
 p.box(0,3.916,.768,width+.691,.477,2.431,cream,'ceramic');
 p.box(0,4.217,.777,width+.523,.174,2.236,tint,'metal');
 window(p,2.942,1.914,.241,5.441,3.02,.307,0x567478);
 doorway(p,l,-1.718,.212,.237,3.548,3.179,bronze);
 steps(p,-1.728,1.713,4.09,2,.116,.369);
 if(l<2){
   plaque(p,'cloud',-5.339,2.021,.541,1.761,2.06,l);
   if(l===1)stripTitle(p,'cloud',4.374,3.857,2.098,4.205,.435);
   if(!l){
     channelLetters(p,'云庭公寓',4.374,3.857,2.098,4.205,.402,.109,0xffdc9a);
     mailbox(p,6.847,1.617,.284,5);
     plaque(p,'call',.642,1.32,.536,.217,.419,l);
     plaque(p,'notice',-7.427,1.722,.434,1.347,1.273,l);
     bench(p,l,2.841,.026,1.057,2.157);
     pot(p,l,-4.314,.029,1.352,1.242);
     p.box(-1.723,3.621,1.312,3.147,.084,.176,warm,'lit');
   }
   for(let j=0;j<6;j++)p.box(4.114+j*.197,1.971,.483,.087,3.342,.291,wood,'wood',.337);
   garden(p,l,-6.711,.017,1.29,3.316,seed+222,false);
   p.anchor('light',-2.211,2.884,1.653,0,{power:6.209,reach:4.863,color:0xffd39b});
 }
}
function* access(b,l,seed){
 const core=b.at(8.039,0,-.383);
 core.box(0,14.778,-.844,6.481,29.556,14.486,faceMeta(2,9,seed,2),blockWall());
 core.box(.314,14.726,6.546,5.067,29.154,1.287,teal,'ribs');
 window(core,.383,15.648,7.287,3.919,25.517,.584,0x1e3942);
 for(let i=0;i<7;i++){
   const x=-1.236+.532*i;
   core.box(x,15.721,7.692,.163,26.729,.473,i%3===0?wood:bronze,'wood',-.24);
 }
 core.box(.309,29.476,-.542,7.1,.468,15.747,ivory,'ceramic');
 core.box(.352,3.831,8.031,6.31,.331,2.163,ivory,'ceramic');
 doorway(core,l,.341,.134,7.371,2.171,3.006,smoke);
 if(l===2){
   window(core,3.232,15.776,-.684,.414,22.712,12.624,0x31505e);
   for(let j=0;j<levels;j++)
     core.box(3.726,base+j*floor+.464,-.684,1.103,.997,12.812,teal,'ribs');
   core.box(.798,13.859,-9.201,5.213,27.707,2.269,teal,'ribs');
   return;
 }
 const side=core.at(3.441,0,-.67,PI*.5);
 for(let j=0;j<levels;j++){
   if(!l)yield
   const y=base+j*floor;
   side.box(0,y+.089,.529,12.947,.234,1.441,pearl,'ceramic');
   rail(side,l,0,y+.203,1.133,12.423,smoke);
   for(let k=-1;k<=1;k++){
     window(side,k*4.06,y+1.821,.079,2.463,1.896,.299,0x31505e);
     if(!l&&k===1&&j!==2&&j!==5)unit(side,l,k*4.06-1.034,y+2.544,.46,j%2);
   }
   if(!l){
     side.box(0,y+2.826,.474,2.013,.081,.099,warm,'lit');
     side.box(2.61,y+1.66,.139,.222,3.244,.691,teal,'metal');
   }
 }
 for(const s of [-1,1])side.box(s*6.367,14.814,.596,.381,29.112,1.273,cream,'ceramic');
 if(!l){
   core.box(.242,28.861,7.281,4.131,1.158,.259,teal,'metal');
   channelLetters(core,'CLOUD',.224,28.887,7.48,3.178,.571,.122,0xffe6c8);
   plaque(core,'call',1.956,1.601,7.745,.296,.471,l);
 }
}
function* rear(b,l,seed){
 const p=b.at(west,0,back,PI);
 if(l===2)return;
 const span=width/3;
 const outer=b.at(8.922,0,-8.471,PI);
 escapeStair(outer,l,{heights:[.149,...Array.from({length:levels+1},(_,i)=>base+floor*i)],span:5.289,colour:0x365955});
 drain(p,l,-7.843,.336,.279,roof-.274);
 manifold(p,l,{x:7.672,h:roof,run:2.319,sign:-1});
 for(let j=0;j<levels;j++){
   if(!l)yield
   const y=base+j*floor;
   p.box(0,y+.161,.21,width+.053,.276,.412,pearl,'concrete');
   for(let k=-1;k<=1;k++){
     if((j+k+1)%3===1&&k!==1){
       const q=p.at(k*span,y,0);
       q.box(0,.398,.583,4.763,.228,1.087,cream,'ceramic');
       rail(q,l,0,.514,.981,4.414,smoke);
       if(!l)linen(q,0,2.328,.721,3.76,seed+j*7+k);
     }else if(k===1&&j!==3&&j!==6){
       condenserBank(p,l,5.831,y+1.562,.027,{n:j===2?1:2,tint:teal,variant:j%2});
     }else if(!l&&k===0&&j%2){
       unit(p,l,.914,y+1.043,.332,j%2);
       wear(p,1.523,y+.586,.018,.763,1.223,1,.403);
     }
   }
 }
 const westWall=b.at(-11.484,0,-.771,-PI*.5);
 const timber=westWall.at(1.139,0,0);
 manifold(westWall,l,{x:6.437,h:17.487,sign:-1,run:2.007});
 for(const j of [0,1,3,4,5]){
   const y=base+j*floor;
   const x=j<3?-3.731:4.157;
   const pane=timber.at(x,y,0);
   pane.box(0,.293,.374,3.161,.184,.914,ivory,'ceramic');
   pane.box(0,2.888,.372,3.336,.214,1.036,ivory,'ceramic');
   for(let i=0;i<4;i++)pane.box((i-1.5)*.327-1.012,1.61,.683,.113,2.59,.632,wood,'wood',.287);
   rail(pane,l,.339,.359,.777,2.446,teal);
   if(!l&&j%3===1)pot(pane,l,.614,.392,.397,.715,0xc19b79);
 }
 if(!l)shade(westWall,l,-3.393,3.954,.083,5.693,1.813,teal,cream);
 doorway(p,l,-3.31,.171,.089,2.137,2.724,navy);
 if(!l){
   for(let j=0;j<3;j++){
     p.box(3.025+j*.927,1.025,.221,.823,2.018,.429,0x919995,'ribs');
     p.box(3.025+j*.927,1.233,.454,.122,.203,.029,navy,'metal');
   }
   cable(p,l,[-8.,3.762,.338],[5.624,3.669,.282],.478);
 }
}
function roofGarden(b,l,seed){
 const p=b.at(west,roof,mid);
 p.box(0,.164,0,width+.674,.396,depth+.664,cream,'ceramic');
 p.box(0,.439,0,width+.396,.19,depth+.431,teal,'metal');
 p.box(-1.646,1.911,-.482,6.467,3.027,5.954,cream,'ribs');
 p.box(-1.617,3.563,-.483,6.86,.287,6.28,smoke,'metal');
 antenna(p,l,-2.224,3.712,-1.26,33-roof-3.712);
 if(l===2)return;
 for(const sign of [-1,1]){
   rail(p,l,0,.53,sign*(depth*.5-.172),width+.115,teal);
   rail(p.at(sign*(width*.5-.14),0,0,sign*PI*.5),l,0,.53,0,depth+.018,teal);
 }
 garden(p,l,1.77,.546,6.639,11.863,seed+898,true);
 equipment(p,l,-5.764,.536,-4.661,3.241,3.046);
 for(let k=0;k<3;k++){
   const q=p.at(4.995,.544,-5.373+k*2.91);
   q.box(0,.671,0,4.2,.19,2.491,0x234564,'glass',0,0,.22);
   for(const a of [-1,1])q.box(a*2.074,.702,0,.064,.193,2.531,silver,'metal',0,0,.227);
   if(!l){
     for(let j=-2;j<=2;j++)q.box(j*.676,.781,0,.026,.029,2.483,silver,'metal',0,0,.22);
     for(const s of [-1,1])q.box(s*1.77,.448,-.751,.08,.897,.077,smoke,'metal');
   }
 }
}
export function residence(b,l,seed){
 return finishSteps(residenceSteps(b,l,seed))
}
export function* residenceSteps(b,l,seed){
 b.box(west,base*.5,mid,width,base,depth,faceMeta(2,1,seed,1),blockWall());
 b.box(west,base+levels*floor*.5,mid,width,levels*floor,depth,faceMeta(2,levels,seed),blockWall());
 b.box(west,base-.042,mid,width+.633,.361,depth+.689,cream,'ceramic');
 yield* homeFront(b,l,seed)
 yield
 yield* access(b,l,seed)
 yield* rear(b,l,seed)
 yield
 roofGarden(b,l,seed);
}
