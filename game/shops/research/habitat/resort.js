import {finishSteps} from '../../../pipeline/approach.js'
import {PI,TAU,seeded,window,round,ring,drum,brace,compass,equipment,garden,ivory,pearl,gold,bronze,black,navy,smoke,warm,silver} from '../skyline/kit.js';
import {arch,lantern} from '../skyline/forms.js';
import {faceMeta,blockWall} from '../../blocks/skin.js';
import {shade,pot,rail,doorway,drain,unit,steps} from './life.js';
import {plaque,channelLetters,glowTube} from './art.js';
import {condenserBank,manifold} from './service.js';

const white=0xf8f5ed,teal=0x126876,sea=0x279495,coral=0xe66d39,wood=0x935839;
const plinth=4.35,pitch=3.25;
// Connected wings share one service spine. Each wing loses two floors toward
// the sea. The small cantilevered decks alternate between lounge and garden.
function* wing(b,l,seed,x,w,n){
 const h=n*pitch,mid=-4.407,d=16.813,top=h+plinth;
 const p=b.at(x,0,mid),r=seeded(seed);
 p.box(0,plinth+h*.5,0,w,h,d,faceMeta(0,n,seed),blockWall());
 p.box(0,top-.094,0,w+.414,.387,d+.511,white,'ceramic');
 p.box(0,top+.183,0,w+.291,.279,d+.36,teal,'metal');
 p.box(0,top+.375,0,w+.623,.163,d+.615,white,'ceramic');
 const rooms=Math.max(2,Math.round(w/3.08));
 const veranda=p.at(0,0,d*.5);
 for(let k=0;k<n;k++){
   if(!l)yield
   const y=plinth+k*pitch;
   if(l)veranda.box(0,y+.029,.649,w+.324,.386,3.091,white,'ceramic');
   else round(veranda,l,0,y+.029,.649,w+.324,.386,3.091,white,'ceramic',.153);
   if(l===2)continue;
   const offset=k%2===0?.356:-.356;
   veranda.box(0,y+.298,1.967,w-.038,.29,.248,white,'ceramic');
   for(let j=0;j<rooms;j++){
     const u=w*((j+.5)/rooms-.5),span=w/rooms;
     const stain=(seed+j+k*3)%5===0;
     if(!l||stain)veranda.box(u+offset,y+1.56,.177,.85,2.491,.263,stain?0x477c81:teal,'ribs');
     if(!l){
       for(const s of [-1,1])veranda.box(u+offset+s*.391,y+1.56,.33,.049,2.55,.071,sea,'metal');
       veranda.box(u-span*.5+.097,y+1.717,.66,.145,2.958,1.489,white,'stucco');
       if((j+k*3+seed)%4===0)shade(veranda,l,u,y+2.962,.112,span*.917,1.811,coral,white);
       if(stain)pot(veranda,l,u-.381,y+.222,1.127,.842,white);
       else if(r()<.478){
         veranda.box(u+.071,y+.551,1.052,.127,.674,.127,wood,'wood');
         veranda.rod(u+.071,y+.89,1.052,.377,.071,ivory,'ceramic');
       }
     }
   }
   rail(veranda,l,0,y+.268,2.034,w-.1,bronze,true);
 }
 if(l===2){
   if(n<6)p.box(.121,top+1.102,6.843,w-.791,1.317,1.398,0x588258,'green');
   else equipment(p,2,1.102,top+.446,-1.736,5.186,3.64,0xa3abb4);
   return;
 }
 const roof=top+.451;
 if(n<6){
   garden(p,l,.12,roof,6.843,w-.779,seed+83,true);
   rail(p,l,.042,roof,8.423,w-.41,teal);
   parasol(p,l,-1.467,roof,1.189,2.982,n===2?coral:teal);
   for(const s of [-1,1])chaise(p.at(-1.535+s*1.223,roof,2.711,.216*s),l);
   if(!l){
     const edge=p.at(w*.5,0,0,PI*.5);
     rail(edge,l,0,roof,0,16.582,white);
     rail(p,l,0,roof,-8.401,w,teal);
   }
 }else equipment(p,l,1.102,roof,-1.736,5.186,3.64,0xa3abb4);
 const rear=p.at(.1,0,-d*.5,PI);
 drain(rear,l,w*.5-.392,.331,.19,top-.187,0xbabda5);
 for(let k=0;k<n;k++){
   const y=plinth+k*pitch;
   if(!l&&k%2)unit(rear,l,-w*.262,y+1.031,.293,k%3);
   rear.box(0,y+.071,.291,w+.281,.197,.825,ivory,'stucco');
 }
}

function turret(b,l,seed){
 const x=-13.318,z=4.332,r=5.329,top=23.85;
 const p=b.at(x,0,z);
 const count=l===2?10:18;
 drum(p,l,0,top*.5,0,2*r,top,2*r,0x175365,'glass');
 for(let n=0;n<=6;n++){
   const y=plinth+n*pitch;
   drum(p,l,0,y-.068,0,12.528,.47,12.528,white,'ceramic');
   if(l===0){
     drum(p,1,0,y+.273,0,12.129,.26,12.129,teal,'metal');
     ring(p,l,0,y+1.029,0,12.117,.64,12.117,white,'stucco',.952);
     ring(p,1,0,y+1.397,0,12.227,.097,12.227,gold,'brass',.947);
   }else drum(p,l,0,y+.984,0,12.151,.787,12.151,white,'stucco');
 }
 for(let j=0;j<count;j++){
   const angle=TAU*j/count,pier=p.at(0,0,0,angle);
   if(Math.sin(angle)>.423&&Math.cos(angle)<-.2)continue;
   pier.box(0,top/2,r-.017,.124,top,.167,gold,'brass');
   if(l<2&&j%2===0)pier.box(0,2.146,r+.337,.483,4.292,.536,white,'ceramic');
 }
 drum(p,l,0,24.883,0,6.681,1.841,6.681,teal,'ribs');
 drum(p,l,0,25.779,0,7.112,.306,7.112,white,'ceramic');
 p.put(lantern('白帆海亭',[[0,1],[.25,.958],[.69,.671],[.961,.315],[1,.157]],l===2?8:16),
       0,26.69,0,6.817,1.519,6.817,sea,'metal');
 p.rod(0,27.668,0,.132,.664,gold,'brass');
 if(l===2)return;
 for(let j=0;j<8;j++)p.at(0,0,0,TAU*j/8).box(0,24.839,3.356,.214,1.695,.263,white,'ceramic');
 const badge=p.at(0,0,0,-.385);
 badge.rod(0,18.31,6.127,1.777,.341,teal,'metal',PI*.5,0,true);
 compass(badge,l,0,18.31,6.347,1.427);
 if(!l)for(let j=0;j<6;j++)p.at(0,0,0,(j-2)*.624).box(0,4.003,5.605,2.618,.094,.091,warm,'lit');
}
function parasol(b,l,x,y,z,w,c=coral){
 const p=b.at(x,y,z);
 p.rod(0,1.407,0,.052,2.811,wood,'wood');
 p.rod(0,.066,0,.374,.124,ivory,'concrete');
 p.put(lantern('沙滩遮阳伞',[[0,.982],[.19,1],[.641,.693],[1,.063]],8),0,2.454,0,w,.694,w,c,'canvas');
 if(l)return;
 const r=.5*w/Math.cos(PI/8);
 for(let j=0;j<8;j++){
   const a=(j+.5)*PI/4;
   brace(p,[0,2.076,0],[Math.sin(a)*r*.74,2.425,Math.cos(a)*r*.74],.019,bronze);
   p.at(0,0,0,j*PI/4).box(0,2.124,w*.493,w*.409,.056,.041,white,'canvas');
 }
 p.rod(0,2.846,0,.099,.129,ivory,'ceramic');
}
function chaise(b,l){
 b.box(0,.337,0,.863,.121,2.177,wood,'wood');
 b.box(0,.449,.324,.793,.138,1.468,ivory,'canvas');
 b.box(0,.66,-.743,.797,.134,.877,white,'canvas',0,0,.537);
 if(l)return;
 b.box(0,.851,-.914,.647,.156,.338,sea,'canvas',0,0,.537);
 for(const s of [-1,1])for(const k of [-1,1])b.box(s*.346,.16,k*.831,.076,.32,.142,wood,'wood');
}
function veranda(b,l,seed){
 b.box(1.057,plinth*.5,-4.381,32.897,plinth,16.719,faceMeta(6,1,seed,1),blockWall());
 b.box(1.018,4.283,-3.211,33.768,.36,19.772,white,'stucco');
 b.box(1.021,.177,-2.316,34.624,.354,22.063,ivory,'stone');
 const p=b.at(-7.21,.354,6.162);
 const span=4.164,count=6;
 for(let i=0;i<=count;i++){
   const x=i*span;
   p.box(x,1.749,0,.451,3.523,.741,white,'stucco');
   if(l<2){
     p.box(x,.218,0,.532,.441,.817,teal,'ceramic');
     p.box(x,2.367,0,.544,.193,.828,ivory,'stone');
   }
   if(i===count)continue;
   p.put(arch(l,.826),x+span*.5,3.142,0,span,1.524,.721,white,'stucco');
   if(l===2)continue;
   if(i!==2)shade(p,l,x+span*.5,2.423,.253,span-.632,1.286,i%2?coral:teal,white);
   else doorway(p,l,x+span*.5,.096,-1.985,3.277,3.121,gold);
   if(!l&&i!==2)pot(p,l,x+.847,0,-.491,1.173,teal);
 }
 if(l===2){
   p.box(2.5*span,3.395,.955,5.216,.329,2.991,teal,'metal');
   for(let j=0;j<6;j++)if(j!==2)p.box((j+.5)*span,2.27,.941,span-.622,.233,1.173,j%2?coral:teal,'canvas',0,0,.276);
   return;
 }
 const entry=2.5*span;
 p.box(entry,3.395,.955,5.216,.315,2.991,teal,'metal');
 p.box(entry,3.417,2.453,5.196,.129,.121,gold,'brass');
 p.box(entry,3.206,2.212,4.817,.091,.117,warm,'lit');
 if(!l){
   channelLetters(p,'白帆旅馆',entry,3.799,2.382,3.591,.61,.112,white);
   for(const side of [-1,1])brace(p,[entry+2.126*side,3.555,2.314],[entry+2.126*side,4.794,.073],.036,gold);
 }
 plaque(p,'tide',entry-2.549,1.654,.504,1.241,1.754,l);
 steps(b,entry-7.21,9.242,4.639,2,.174,.358);
 b.anchor('light',3.202,3.186,8.454,0,{color:warm,power:2.1,reach:5.2});
 garden(b,l,-12.371,.011,11.469,7.361,seed+15);
 garden(b,l,16.428,.01,-13.787,4.159,seed+16,false);
 const east=b.at(17.589,0,-3.87,PI*.5);
 shade(east,l,0,3.894,0,8.683,1.621,teal,white);
 if(!l){
   doorway(east,l,-.691,.107,.048,2.691,3.141);
   drain(east,l,7.239,.295,.163,10.393);
 }
}
function service(b,l,seed){
 const p=b.at(-3.921,0,-12.792,PI);
 p.box(0,10.793,.567,3.876,21.586,2.767,white,'ceramic');
 p.box(0,21.713,.593,4.358,.341,3.031,teal,'metal');
 p.box(0,12.593,1.927,2.73,17.584,.29,0x255966,'ribs');
 if(l===2)return;
 p.box(0,3.612,1.943,4.141,.32,1.782,teal,'metal');
 doorway(p,l,0,.214,1.991,2.336,2.987,smoke);
 steps(p,0,2.826,2.478,1,.207);
 for(let k=0;k<5;k++){
   const y=plinth+k*pitch+1.146;
   window(p,0,y,2.123,2.472,1.496,.264,0x2f6176);
   p.box(0,y+.786,2.237,2.717,.173,.423,0xc09a59,'brass');
 }
 if(l)return;
 for(let j=0;j<7;j++)p.box(-1.184+.393*j,11.599,2.388,.109,14.614,.22,wood,'wood',.347);
 const bay=p.at(5.982,0,0);
 bay.box(.23,10.839,.159,4.863,13.483,.382,0xe4e3dc,'ceramic');
 for(const k of [0,1,3])condenserBank(bay,l,.413,plinth+pitch*k+1.691,.212,{n:2,tint:teal,variant:k%2});
 manifold(bay,l,{x:2.972,h:17.541,run:1.991,sign:-1});
 const west=b.at(-15.32,0,-4.337,-PI*.5);
 for(let j=0;j<4;j++){
   const y=plinth+j*pitch;
   west.box(.618,y+.171,.483,4.712,.361,1.586,white,'ceramic');
   rail(west,l,.552,y+.342,1.178,4.464,teal,true);
   if(j%3===0)shade(west,l,.597,y+3.065,.026,4.621,1.586,teal,white);
   if(j%2)pot(west,l,-.271,y+.371,.748,.841,coral);
 }
 garden(west,l,-1.216,.021,1.393,5.79,seed+21,true);
 const front=b.at(-13.353,0,4.414);
 for(let j=0;j<5;j++){
   const q=front.at(0,0,0,(j-2)*.704);
   q.box(0,23.898,6.223,.961,.068,.036,0xffd59b,glowTube());
 }
}
function terrace(b,l,seed){
 const p=b.at(11.602,0,11.874);
 round(p,l,0,.164,0,14.265,.328,7.025,0xbc9675,'wood',.098);
 round(p,l,2.462,.341,0,7.961,.197,5.879,white,'ceramic',.16);
 round(p,l,2.462,.465,0,7.497,.105,5.421,0x4ca9ba,'glass',.165);
 if(l===2)return;
 for(const s of [-1,1]){
   chaise(p.at(-3.429+s*1.315,.333,1.616,s*.173),l);
   parasol(p,l,-3.429+s*1.487,.33,-.547,2.886,s<0?coral:teal);
 }
 if(l)return;
 for(let j=0;j<3;j++)for(const s of [-1,1])
   p.box(2.465+s*(3.121+j*.261),.527,.171,.044,.016,3.816,0x93ced4,'ceramic');
 for(const s of [-1,1]){
   p.rod(1.141+s*.366,.805,2.664,.037,.763,silver,'metal');
   p.rod(1.141+s*.366,1.159,2.407,.037,.561,silver,'metal',PI*.5);
   p.rod(1.141+s*.366,.819,2.176,.037,.657,silver,'metal');
 }
}
export function resort(b,l,seed){
 return finishSteps(resortSteps(b,l,seed))
}
export function* resortSteps(b,l,seed){
 veranda(b,l,seed);
 yield* wing(b,l,seed,-9.359,12.04,6);
 yield* wing(b,l,seed+123,1.939,10.56,4);
 yield* wing(b,l,seed+23,12.367,10.281,2);
 yield
 turret(b,l,seed);terrace(b,l,seed)
 yield
 service(b,l,seed)
}
