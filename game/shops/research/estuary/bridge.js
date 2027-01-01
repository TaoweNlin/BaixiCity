import {PI,brace,window,garden} from '../skyline/kit.js';
import {shopGlass,faceMeta,blockWall} from '../../blocks/skin.js';
import {escapeStair,manifold,condenserBank} from '../habitat/service.js';
import {glowTube} from '../../../library/letters.js';
import {poster,mark} from './prints.js';
import {clock,tideGauge} from './mascot.js';
import {MALL,ROOF,podium} from './site.js';
import {ink,indigo,denim,marine,foam,porcelain,fog,sand,amber,copper,coral,slab,sides,volume,block,porticoLight} from './forms.js';

function gallery(p,l,w){
 const height=ROOF-MALL;
 // An exposed diagonal breezeway. Solid frame and glazing return all the
 // way to a second, recessed curtain, leaving a real void in section.
 p.box(0,-.337,.658,w+.596,.429,4.493,porcelain,'ceramic');
 p.box(0,-.04,.634,w+.534,.213,4.617,indigo,'ribs');
 p.box(0,height-.384,.571,w+.398,.702,4.742,foam,'ceramic');
 p.box(0,height+.044,.624,w+.557,.197,4.976,ink,'metal');
 p.box(0,.022,2.99,w+.588,.208,.208,sand,'brass');
 p.box(0,height-.071,3.093,w+.577,.171,.173,sand,'brass');
 p.box(0,-.469,2.973,w+.691,.079,.126,amber,'lit');
 window(p,0,3.233,-1.943,w+.396,6.569,.321,0x225977);
 if(l===2){
   window(p,0,3.223,2.214,w,6.284,.341,0x264763);
 }else{
   p.plane(0,3.284,2.392,w-.139,6.378,0xffffff,shopGlass());
   const bays=l?6:12;
   for(let j=0;j<=bays;j++){
     const x=w*(j/bays-.5);
     p.box(x,3.201,2.403,.157,6.468,.163,indigo,'metal');
     if(j%2===0){
       p.box(x,.217,.236,.149,.206,4.332,denim,'metal');
       p.box(x,6.196,.236,.149,.239,4.361,denim,'metal');
       if(!l)brace(p,[x,.241,-1.741],[x,6.212,2.201],.096,foam,'ceramic');
     }
     if(j<bays){
       const val=(j%2===0?1:-1);
       brace(p,[x,3.254+3.12*val,2.423],[x+w/bays,3.254-3.12*val,2.423],.133,porcelain,'ceramic');
     }
   }
   if(!l){
     p.box(0,1.066,1.729,w,.108,.139,sand,'brass');
     p.box(0,5.943,.601,w,.067,.152,amber,glowTube());
     p.box(0,3.21,2.481,w,.062,.091,copper,'metal');
     for(let j=0;j<8;j++){
       const x=w*((j+.5)/8-.5);
       p.box(x,5.858,.511,.147,.194,.597,indigo,'metal');
       p.rod(x,5.732,.518,.126,.091,amber,'lit');
     }
   }
 }
 for(const k of [-1,1]){
   p.box(k*(w*.5+.037),3.184,.367,.183,6.637,4.527,indigo,'ribs');
   p.box(k*(w*.5+.098),3.214,2.504,.478,6.871,.629,porcelain,'ceramic');
   p.box(k*(w*.5+.098),3.193,2.844,.167,6.796,.103,sand,'brass');
   if(!l)p.box(k*(w*.5+.098),3.209,2.91,.069,6.351,.082,amber,'lit');
 }
 // Tapered cantilevers leave a clear, shaded 5.5 m walk beneath.
 for(const k of [-1,1]){
   brace(p,[k*6.787,-2.743,-.17],[k*9.61,-.482,2.332],.307,porcelain,'ceramic');
   if(l<2)brace(p,[k*6.803,-2.682,.182],[k*9.587,-.421,2.666],.063,copper,'brass');
 }
 tideGauge(p,l);
}
function banner(p,l,x,h,c,key,along=false){
 const q=p.at(x,0,along?.313:.747,along?0:PI*.5);
 q.box(0,h*.5,.782,.916,h,.817,ink,'metal');
 q.box(0,h*.5,1.429,2.731,h,.523,c,'paint');
 for(const j of [-1,1]){
   q.box(j*1.359,h*.5,1.466,.178,h+.184,.534,sand,'brass');
   q.box(0,h*(.5+j*.5),1.464,2.875,.184,.548,sand,'brass');
 }
 mark(q,key,0,h*.5,1.702,2.391,h-.413);
 mark(q,key,0,h*.5,1.151,2.39,h-.413,PI);
 if(!l){
   for(let i=0;i<3;i++){
     const y=.587+(h-1.174)*i/2;
     q.box(0,y,.512,2.854,.139,.257,denim,'metal');
     q.box(0,y,.735,.384,.303,.827,ink,'metal');
   }
 }
}
function wall(p,l,w,east){
 const accent=east?0x166360:indigo;
 p.box(0,3.232,-.414,w,6.389,.737,accent,'ribs');
 const posterX=east?-w*.175:w*.161;
 window(p,0,3.354,-.016,w-.111,5.861,.118,east?0x2e6772:0x2c4d70);
 p.box(0,.782,.171,w,.873,.571,indigo,'metal');
 p.box(0,5.949,.226,w,1.177,.529,porcelain,'ceramic');
 p.box(0,5.472,.538,w,.139,.19,sand,'brass');
 p.box(0,6.351,.49,w,.127,.172,ink,'metal');
 const x=east?w*.323:-w*.335;
 const skin=p.at(x,0,.022);
 skin.box(0,3.292,.331,6.676,7.262,.657,accent,'ribs');
 if(!east){
   const tower=skin.at(.138,3.771,.61);
   clock(tower,l);
   skin.box(0,1.506,.752,5.888,1.451,.271,ink,'metal');
   mark(skin,'mat',0,1.506,.899,5.617,1.271);
 }else{
   poster(skin,l,'movie',-1.349,3.44,.856,2.718,6.091);
   poster(skin,l,'kiln',1.502,3.44,.856,2.584,6.091);
 }
 const main=p.at(posterX,0,.213);
 if(east){
   poster(main,l,'wave',-.073,3.039,.772,4.292,8.567);
   main.box(2.907,3.023,.562,.726,8.623,.236,ink,'ribs');
   if(l<2)for(let j=0;j<9;j++)main.box(2.972,2.341+j*.384,.72,.614,.127,.105,amber,'lit',0,.364);
 }else{
   poster(main,l,'tide',-.271,3.321,.639,6.83,9.486);
   for(const k of [-1,1]){
     main.box(k*3.697-.261,3.358,.493,.377,9.722,.641,indigo,'ribs');
     main.box(k*3.697-.261,3.287,.853,.097,9.428,.089,amber,glowTube());
   }
 }
 if(l<2){
   for(let i=0;i<=12;i++){
     const X=w*(i/12-.5);
     if(Math.abs(X-posterX)<(east?2.117:3.981)||Math.abs(X-x)<3.454)continue;
     p.box(X,3.258,.155,.112,6.372,.491,porcelain,'ceramic');
     if(!l){
       p.box(X,3.383,.474,.074,3.927,.239,sand,'brass');
       p.box(X,3.377,.617,.04,3.639,.055,east?0x83e3d9:amber,'lit');
     }
   }
   for(const y of [1.276,3.739])p.box(0,y,.139,w,.111,.195,fog,'metal');
   p.box(0,.297,.179,w,.127,.712,amber,'lit');
   p.anchor('light',posterX,2.963,1.467,0,{power:4.514,reach:6.742,color:east?0x67e8d4:0xffac74,fixture:'neon'});
 }
 const i=east?-w*.432:w*.424;
 // Asymmetrical corner blade attached to a real return and its tie rods.
 if(east)banner(p.at(0,-.933,0),l,i,8.291,coral,'blade',true);
 else{
   const blade=p.at(i,.361,.416);
   blade.box(0,3.136,1.443,.574,6.449,2.84,coral,'paint');
   for(const k of [-1,1]){
     mark(blade,'blade',k*.297,3.134,1.456,2.565,6.197,k*PI*.5);
     blade.box(0,3.128+k*3.232,1.422,.693,.173,3.031,sand,'brass');
   }
   blade.box(0,3.115,2.898,.25,6.212,.085,amber,'lit');
 }
}
export function bridge(b,l,seed){
 const {front,side,edge,west,rear}=sides(b,podium,MALL);
 const h=ROOF-MALL;
 slab(b,podium,MALL-.433,.374,porcelain,'ceramic',.42);
 slab(b,podium,MALL-.134,.242,indigo,'metal',.54);
 slab(b,podium,MALL+h*.458,h*.915,ink,'ribs',-2.462);
 slab(b,podium,ROOF-.54,.759,foam,'ceramic',.31);
 slab(b,podium,ROOF-.15,.16,indigo,'ribs',.51);
 slab(b,podium,ROOF-.034,.068,0xc9b69a,'ceramic',.388);
 if(l<2){
   slab(b,podium,MALL-.631,.099,0x9c673f,'ribs',.304);
   slab(b,podium,ROOF-.878,.099,sand,'brass',.364);
 }
 volume(b,podium,'estuary.mall',MALL-.651,h+.651,6,porcelain);
 block(edge.p,'estuary.crossing',0,-.584,.743,edge.w+.602,h+.698,4.632,6,indigo);
 gallery(edge.p,l,edge.w);
 wall(front.p,l,front.w,false);wall(side.p,l,side.w,true);
 for(const [i,{p,w}] of [west,rear].entries()){
   p.box(0,3.164,-.451,w,6.452,.894,faceMeta(3,2,seed+33*i),blockWall());
   p.box(0,1.019,.111,w,.672,.422,indigo,'ribs');
   p.box(0,5.472,.069,w,.316,.312,porcelain,'ceramic');
   if(l===2)continue;
   for(let j=0;j<8;j++){
     const x=w*((j+.5)/8-.5);
     p.box(x,3.41,.081,.219,6.018,.632,foam,'ceramic');
   }
   const direction=i?1:-1;
   const q=p.at(direction*11.816,0,.057);
   q.box(0,3.24,.051,9.691,6.39,.316,indigo,'ribs');
   q.box(0,3.4,.227,8.531,2.141,.317,ink,'metal');mark(q,'mat',0,3.41,.411,8.219,1.897);
   if(!l){
     manifold(p,0,{x:direction*4.341,h:6.181,run:2.971,sign:-direction});
     condenserBank(p,0,-1.914*direction,3.211,.032,{n:3,tint:fog});
     const flight=p.at(-direction*12.611,0,.036);
     escapeStair(flight,0,{heights:[.121,3.167,6.691],span:6.413,colour:denim});
   }
 }
}
