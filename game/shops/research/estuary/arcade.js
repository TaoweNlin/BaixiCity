import {PI,brace,window,seeded} from '../skyline/kit.js';
import {arch,annulus} from '../skyline/forms.js';
import {shopGlass,blockWall,faceMeta} from '../../blocks/skin.js';
import {shade,pot,doorway,drain,mailbox} from '../habitat/life.js';
import {serviceBay,condenserBank,manifold} from '../habitat/service.js';
import {channelLetters,glowTube} from '../../../library/letters.js';
import {mark,tenancy,poster} from './prints.js';
import {display} from './display.js';
import {showroom} from './showrooms.js';
import {DECK,retail,shops} from './site.js';
import {ink,indigo,denim,marine,foam,porcelain,fog,fawn,amber,copper,sand,marineLight,coral,slab,sides,volume,block} from './forms.js';

function hinged(b,l,w,tint,h=3.391){
 const m=shopGlass(),half=w*.5;
 b.box(0,h+.025,.067,w+.073,.124,.158,tint,'metal');
 for(const side of [-1,1]){
   b.plane(side*half*.5,h*.5+.006,.034,half-.031,h-.049,0xffffff,m);
   b.box(side*half,h*.5,.029,.094,h,.191,tint,'metal');
   b.box(side*.047,h*.5,.053,.072,h,.119,tint,'metal');
   b.box(side*half*.5,.142,.069,half-.053,.221,.094,tint,'metal');
   if(!l){
     b.rod(side*.187,1.371,.256,.031,1.173,sand,'brass');
     for(const k of [-1,1])b.rod(side*.187,1.374+k*.479,.171,.029,.201,sand,'brass',PI*.5);
     b.box(side*half*.5,1.13,.061,half-.223,.037,.012,foam,'paint');
     b.box(side*half*.5,1.195,.063,half-.226,.021,.014,sand,'brass');
     b.box(side*half*.5,h-.179,.082,.289,.118,.09,fog,'metal');
   }
 }
 b.box(0,.034,.158,w+.091,.063,.337,fog,'metal');
}
function merchant(p,l,key,w,reverse){
 const color=tenancy[key][5],metal=['port','slow','clay'].includes(key)?copper:indigo;
 p.box(0,4.881,-.167,w+.012,1.341,.596,color,'ribs');
 p.box(0,.089,-.561,w-.031,.167,1.286,denim,'stone');
 if(l===2){
   window(p,0,2.158,-.101,w-.086,4.134,.192,key==='slow'?0x876249:0x295579);
   mark(p,key,0,4.831,.161,4.432,1.198);
   p.box(0,4.014,.281,w-.326,.092,.273,sand,'lit');
   p.box(w*.5-.083,2.203,.104,.174,4.296,.201,foam,'ceramic');return;
 }
 const sign=reverse?-1:1,doorW=2.373,doorX=sign*(w*.5-.311-doorW*.5);
 const W=w-doorW-.766,X=-sign*(doorW+.058)*.5;
 showroom(p,key,w);
 const displayRoom=p.at(X,0,0);
 display(displayRoom,l,key,W,false);
 if(!l){
   const cool=['floe','dive','books'].includes(key);
   p.anchor('light',X+W*.123,2.642,.272,0,{color:cool?0x9fcdff:0xffc485,power:1.724,reach:2.851});
 }
 display(p.at(doorX,0,0),l,key,doorW,true);
 hinged(p.at(doorX,0,0),l,doorW,metal);
 p.plane(doorX,3.837,-.011,doorW,.831,0xffffff,shopGlass());
 p.plane(X,2.202,.003,W,4.207,0xffffff,shopGlass());
 p.box(0,3.699,.035,w-.092,.103,.158,metal,'metal');
 for(const k of [-1,1]){
   p.box(k*(w*.5-.141),2.65,-.068,.273,5.271,.461,porcelain,'ceramic');
   p.box(k*(w*.5-.163),2.281,.196,.094,4.107,.097,sand,'brass');
   p.box(k*(w*.5-.117),2.092,-1.194,.191,4.154,2.202,0x946448,'wood');
   p.box(X+k*(W*.5-.051),2.171,.019,.109,4.226,.151,metal,'metal');
   p.box(X,2.2+k*1.966,.071,W,.116,.167,metal,'metal');
 }
 p.box(X-W*.106,2.134,.017,.059,4.113,.128,metal,'metal');
 p.box(0,4.836,.127,4.494,1.223,.221,color,'paint');
 mark(p,key,0,4.839,.249,4.363,1.197);
 p.box(0,4.198,.096,w-.256,.133,.427,metal,'metal');
 p.box(0,5.422,.137,w-.272,.067,.341,sand,'brass');
 if(key==='slow'||key==='clay'||key==='leaf'){
   shade(p,l,0,4.193,.317,w-.551,1.58,color,foam);
 }else{
   p.box(0,4.003,.976,w-.47,.133,1.817,metal,'metal');
   p.box(0,4.031,1.884,w-.45,.171,.109,sand,'brass');
   p.box(0,3.917,1.742,w-.714,.069,.058,key==='floe'?marineLight:amber,'lit');
   if(!l)for(const k of [-1,1]){
     brace(p,[k*(w*.5-.738),4.013,1.822],[k*(w*.5-.738),5.148,.191],.036,fog);
     p.box(k*(w*.5-.738),4.973,.184,.144,.373,.126,indigo,'metal');
   }
 }
 if(l>0)return;
 if(key==='leaf'||key==='slow'){
   const x=-sign*(w*.5-.712);
   pot(p,0,x,.014,.595,1.278,color);
 }else{
   p.box(-sign*(w*.5-.51),2.022,.174,.292,1.171,.063,metal,'metal');
   p.box(-sign*(w*.5-.51),2.244,.218,.216,.384,.047,sand,'brass');
   for(let j=0;j<3;j++)p.box(-sign*(w*.5-.51),1.921-j*.092,.214,.187,.036,.026,foam,'ceramic');
 }
 for(const k of [-1,1]){
   const x=k*(w*.5-.453);
   p.box(x,.417,.211,.273,.779,.193,color,'ribs');
   p.box(x,.809,.204,.32,.071,.228,sand,'brass');
 }
 if(key==='floe'||key==='dive'||key==='books'){
   const q=p.at(-sign*(w*.5-.251),0,.258);
   for(const y of [3.36,3.933])q.box(0,y,1.085,.077,.099,2.236,sand,'brass');
   q.box(0,3.105,2.067,.196,.591,1.557,color,'metal');
   for(const k of [-1,1])mark(q,key,k*.112,3.105,2.067,1.517,.529,k*PI/2);
 }
}
function foyer(b,l,w,above){
 // Real shallow vestibule with a coffered ceiling, screen, reception island
 // and upper gallery plinths. Its back wall stays behind both door pairs.
 const inner=above?ink:0x8a593b,dye=above?coral:marine;
 b.box(0,2.201,-2.579,w+.592,4.341,.115,inner,'ribs');
 b.box(0,.067,-1.469,w+.611,.133,2.584,0xb7a698,'stone');
 b.box(0,3.664,-1.368,w+.543,.117,2.461,0x9c633a,'wood');
 b.box(0,3.539,-1.237,w-.298,.061,.149,amber,'lit');
 for(const k of [-1,1]){
   const x=k*w*.157;
   b.box(x,1.883,-2.243,w*.246,2.683,.287,indigo,'metal');
   b.box(x,1.817,-2.088,w*.217,2.493,.074,above?0x244768:0xc7b398,'metal');
   b.box(x,1.783,-2.029,.034,2.367,.062,sand,'brass');
   b.box(k*w*.378,2.044,-1.858,.359,3.688,.867,porcelain,'ceramic');
   b.box(k*w*.378,2.223,-1.381,.052,2.592,.026,amber,glowTube());
   if(!l)for(let i=0;i<3;i++)
     b.box(k*(w*.269+.083*i),1.843,-1.964,.047,3.437,.097,sand,'brass');
 }
 if(above){
   b.box(0,.62,-.874,1.493,.991,.754,porcelain,'ceramic');
   b.box(0,1.149,-.884,1.574,.119,.823,ink,'metal');
   for(let j=0;j<3;j++)b.put(annulus(1,.796),0,1.849,-.863,1.121-.121*j,.163,1.105+.103*j,
     [coral,sand,foam][j],'brass',PI*.5,.228+j*.9,.433);
 }else{
   b.box(0,.693,-.898,3.988,1.137,.817,dye,'ribs');
   b.box(0,1.283,-.872,4.164,.105,.937,porcelain,'stone');
   b.box(0,1.142,-.477,3.933,.039,.039,amber,'lit');
   mark(b,'mat',0,.728,-.466,2.613,.568);
   if(!l)for(const k of [-1,1]){
     b.box(k*1.372,1.435,-.829,.133,.279,.137,ink,'metal');
     b.box(k*1.372,1.646,-.76,.631,.406,.081,ink,'metal',0,0,.173);
     b.box(k*1.372,1.646,-.705,.562,.319,.034,denim,'paint',0,0,.173);
   }
 }
 if(!l){
   for(const k of [-1,1]){
     b.rod(k*1.726,3.198,-.633,.014,.845,ink,'metal');
     b.rod(k*1.726,2.742,-.633,.226,.233,copper,'metal');
     b.rod(k*1.726,2.59,-.633,.194,.095,amber,'lit');
     pot(b,1,k*w*.423,.127,-.921,1.036,porcelain);
   }
   if(!above)b.anchor('light',0,2.722,-.907,0,{color:0xffce9a,power:7.431,reach:3.944});
 }
}
function portal(b,l,w,above){
 const centre=above?5.499:7.013,shade=above?0x274562:ink;
 const flank=(w-centre)*.5;
 b.box(0,.091,-1.238,w-.018,.16,2.564,denim,'stone');
 b.box(0,4.937,-.192,w,1.216,.56,shade,'ribs');
 if(l===2){
   window(b,0,2.242,-.189,w-.213,4.311,.374,0x4c7487);
   mark(b,above?'mat':'sign',0,4.886,.212,6.112,1.172);
   return;
 }
 foyer(b,l,centre,above);
 for(const side of [-1,1]){
   const x=side*(centre+flank)*.5;
   const p=b.at(x,0,0);
   p.box(0,2.223,-1.892,flank+.02,4.396,.291,shade,'ribs');
   const key=above?side>0?'chart':'guide':side>0?'movie':'tide';
   poster(p,l,key,0,2.181,-1.282,above?Math.min(2.177,flank*.727):side>0?1.47:2.331,above?2.41:3.375,ink,sand);
   p.plane(0,2.289,.014,flank,4.35,0xffffff,shopGlass());
   for(const k of [-1,1]){
     p.box(k*(flank*.5-.082),2.721,-.133,.189,5.431,.586,porcelain,'ceramic');
     p.box(k*(flank*.5-.094),2.667,.176,.087,5.266,.08,sand,'brass');
     if(!l&&!above){
       p.box(k*flank*.331,2.151,-.855,.059,4.199,.082,amber,glowTube());
       p.box(k*flank*.325,2.153,-.974,.131,4.163,.159,copper,'metal');
     }
   }
   const q=b.at(side*centre*.206,0,0);
   hinged(q,l,centre*.396,sand,3.177);
   q.plane(0,3.722,-.029,centre*.452,1.024,0xffffff,shopGlass());
   b.box(side*(centre*.5-.277),2.224,-.058,.451,4.339,.611,shade,'ribs');
   b.box(side*(centre*.5-.286),2.195,.255,.139,4.267,.068,sand,'brass');
 }
 b.box(0,3.599,.183,centre+.419,.427,.529,shade,'metal');
 b.box(0,3.461,1.331,centre+.681,.177,2.334,0xa36541,'wood');
 b.box(0,3.611,2.528,centre+.812,.379,.173,shade,'metal');
 b.box(0,3.866,2.572,centre+.876,.146,.203,sand,'brass');
 b.box(0,3.441,2.553,centre+.906,.063,.213,amber,glowTube());
 if(!l){
   for(let k=-5;k<=5;k++){
     b.box(centre*k/10,3.339,1.326,.116,.112,2.306,shade,'metal');
     if(k%2===0)b.rod(centre*k/10,3.263,1.863,.111,.043,amber,'lit');
   }
   for(const side of [-1,1]){
     const X=side*(centre*.5+.109);
     brace(b,[X,3.793,2.421],[X,5.309,.151],.041,sand,'brass');
     b.put(arch(1,.949),X,4.686,.195,.663,.443,.107,sand,'brass');
   }
 }
 const title=above?'滨湾艺廊':'洄湾里';
 if(!l){
   channelLetters(b,title,0,4.731,.239,above?4.906:3.876,1.026,.184,foam);
   for(const s of [-1,1])for(let i=0;i<3;i++)
     b.box(s*((above?2.793:2.316)+i*.204),4.703,.239,.089,.883-i*.171,.134,sand,'brass',0,-.322);
 }else mark(b,above?'mat':'sign',0,4.786,.174,5.126,1.245);
 b.box(0,5.371,.151,w-.177,.063,.082,sand,'brass');
 b.anchor('light',0,3.127,1.719,0,{power:3.819,reach:4.37,color:0xffc78e});
}
function studio(b,l,w){
 b.box(0,.542,-.145,w-.011,1.083,.493,porcelain,'ceramic');
 window(b,0,2.743,-.186,w-.08,3.396,.292,0x447683);
 b.box(0,4.963,-.083,w,1.171,.496,indigo,'ribs');
 if(l===2)return;
 for(let j=0;j<6;j++){
   const x=w*(j/5-.5);
   b.box(x,2.724,.051,.149,3.509,.186,sand,'brass');
   if(!l)b.box(x,2.725,.145,.052,3.401,.042,fog,'metal');
 }
 b.box(0,3.531,.076,w,.117,.129,fog,'metal');
 b.box(0,4.379,.321,w,.203,.836,porcelain,'ceramic');
 b.box(0,4.292,.704,w,.039,.086,amber,'lit');
 b.box(0,1.128,.194,w,.184,.348,indigo,'metal');
 mark(b,'mat',0,4.968,.189,4.334,.883);
}

function tenantRow(b,l,w,keys,side){
 const n=keys.length;
 for(let i=0;i<n;i++){
   const key=keys[i],q=b.at(w*((i+.5)/n-.5),0,0);
   if(key==='gallery')studio(q,l,w/n);
   else {
     merchant(q,l,key,w/n,(i+(side?1:0))%2===0);
     if(key==='leaf'||key==='slow'){
       const sign=(i+(side?1:0))%2===0?-1:1;
       block(q,'planter',-sign*(w/(2*n)-.712),0,.594,.889,1.442,.799,5,0x315546);
     }
   }
 }
}
function logistics(b,l,w,side,above,seed){
 const h=5.587,orient=side?-1:1;
 b.box(0,h*.5,-.218,w,h,.436,faceMeta(6,1,seed,2),blockWall());
 b.box(0,.215,.05,w-.046,.421,.162,ink,'stone');
 b.box(0,5.074,.079,w,.699,.259,indigo,'ribs');
 if(l===2)return;
 for(let j=0;j<=6;j++){
   const x=w*(j/6-.5);
   b.box(x,2.634,.041,.144,5.261,.181,porcelain,'ceramic');
   if(!l)b.box(x,2.783,.138,.051,4.921,.041,fawn,'brass');
 }
 if(above){
   for(const [j,x] of [-10.54,-2.021,5.529,11.223].entries()){
     const X=x*orient;
     if(j===1)doorway(b,l,X,.086,.127,2.539,3.311,indigo);
     else {
       window(b,X,2.767,.093,j===3?3.5:4.661,2.737,.153,0x2a5466);
       b.box(X,1.363,.186,j===3?3.724:4.907,.161,.422,copper,'metal');
       for(const k of [-1,1])b.box(X+.824*k,2.771,.178,.077,2.824,.146,indigo,'metal');
     }
   }
   if(side)poster(b,l,'chart',1.468,2.017,.212,1.523,1.761);
   else poster(b,l,'guide',-5.215,2.083,.216,1.621,1.622);
   return;
 }
 serviceBay(b.at(-orient*8.333,0,0),l,{w:6.516,h:3.961,tint:denim});
 doorway(b,l,orient*1.487,.092,.097,2.761,3.098,indigo);
 poster(b,l,'works',orient*(-1.16),1.928,.218,.691,.937,ink);
 manifold(b,l,{x:-15.484*orient,h:5.438,run:2.869,sign:orient});
 condenserBank(b,l,5.569*orient,3.454,.036,{n:2,tint:fog});
 if(!l){
   for(const x of [3.378,7.692])drain(b,0,x*orient,.312,.361,5.233);
   mailbox(b,orient*(-3.582),1.409,.132,3);
   b.box(1.429*orient,3.46,.729,3.894,.13,1.556,indigo,'metal');
   b.box(1.429*orient,3.384,1.393,3.746,.053,.089,amber,'lit');
   for(const x of [.183,2.801])brace(b,[x*orient,4.266,.146],[x*orient,3.511,1.443],.028,fog);
 }
}
export function arcade(b,l,seed){
 for(const [h,q] of [[0,retail],[DECK,shops]]){
   const p=b.at(0,h,0),upper=h>0;
   const {front,side,edge,west,rear}=sides(p,q);
   slab(p,q,2.786,5.541,indigo,'metal',-2.823);
   slab(p,q,5.479,.177,ink,'metal');
   volume(p,q,'estuary.retail',0,5.592,7,porcelain);
   portal(edge.p,l,edge.w,upper);
   tenantRow(front.p,l,front.w,upper?['vinyl','gallery']:['floe','port','clay'],false);
   tenantRow(side.p,l,side.w,upper?['gallery','books']:['slow','dive','leaf'],true);
   logistics(west.p,l,west.w,false,upper,seed);
   logistics(rear.p,l,rear.w,true,upper,seed+156);
   if(!upper){
     for(const p of [rear.p.at(8.333,0,0),west.p.at(-8.333,0,0)])
       block(p,'estuary.shutter',0,0,.333,6.851,3.956,.751,7,indigo);
   }
 }
}
