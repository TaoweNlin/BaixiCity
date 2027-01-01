import {PI,TAU,seeded,ivory,pearl,limestone,gold,bronze,smoke,navy,black,warm,brace,orbit,window,garden,drum,equipment} from './kit.js';
import {gable,lantern,arch,disc} from './forms.js';
import {blockWall,faceMeta,grid} from '../../blocks/skin.js';

const copper=0x267571,oxide=0x376260,zinc=0x2c4352,clay=0x993d2e,ochre=0xbd7d4d;
function path(b,x,y,z,w,h,d,storeys,seed,stone=false){
 b.box(x,y,z,w,h,d,faceMeta(1,storeys,seed,stone?2:0),blockWall());
}
function dial(p,l,y){
 p.put(plate(l),0,y,.173,5.515,.228,5.515,navy,'metal',PI*.5);
 p.put(plate(l),0,y,.329,4.899,.132,4.899,0xffe4a3,'lit',PI*.5);
 orbit(p,l,0,y,.348,2.77,.282,.894,gold,'brass');
 if(l<2){
   orbit(p,1,0,y,.48,2.368,.066,.961,bronze,'brass');
   orbit(p,1,0,y,.451,1.913,.036,.982,ochre,'brass');
 }
 const count=l===0?60:12;
 for(let j=0;j<count;j++){
   const a=j*TAU/count,major=l!==0||j%5===0,hour=l?j:Math.floor(j/5);
   const radius=major?2.072:2.185;
   p.box(Math.sin(a)*radius,y+Math.cos(a)*radius,.546,major?(hour%3===0?.182:.124):.038,
     major?.391:.129,.096,black,'metal',0,-a);
 }
 for(const [angle,len,r] of [[-PI*.313,1.296,.116],[PI/3,1.886,.078]]){
   const x=Math.sin(angle),v=Math.cos(angle);
   brace(p,[-x*.251,y-v*.251,.635],[x*len,y+v*len,.635],r,navy,'metal');
   if(!l){
     const a=[x*len,y+v*len,.644];
     for(const s of [-1,1]){
       brace(p,a,[x*(len-.371)+s*v*.17,y+v*(len-.371)-s*x*.17,.644],.04,navy);
     }
   }
 }
 if(!l){
   // The four cardinal hour labels and the lower maker's mark are raised
   // pieces. Their legibility does not depend on a local font.
   const numeral=(word,cx,cy)=>{
     [...word].forEach((token,j)=>{
       const x=cx+(j-(word.length-1)*.5)*.217;
       if(token==='I')p.box(x,cy,.526,.047,.293,.053,navy,'metal');
       else if(token==='V')for(const s of [-1,1])brace(p,[x,cy-.137,.526],[x+.089*s,cy+.154,.526],.022,navy);
       else for(const s of [-1,1])brace(p,[x-.089*s,cy-.137,.526],[x+.089*s,cy+.154,.526],.022,navy);
     });
   };
   numeral('XII',0,y+1.588);numeral('III',1.578,y);
   numeral('VI',0,y-1.571);numeral('IX',-1.578,y);
   orbit(p,2,0,y-.976,.539,.212,.05,.761,bronze,'brass');
   for(const s of [-1,1])p.box(s*.346,y-.984,.529,.23,.057,.044,gold,'brass');
 }
 p.rod(0,y,.711,.224,.114,bronze,'brass',PI*.5);
 p.rod(0,y,.781,.107,.058,gold,'brass',PI*.5);
}
function plate(l){return disc(l);}
function roseWindow(p,l,y,r){
 p.rod(0,y,.141,r,.236,navy,'metal',PI*.5,0,true);
 orbit(p,l,0,y,.286,r*1.149,.318,.828,limestone,'ceramic');
 if(l===2)return;
 orbit(p,1,0,y,.334,r*.819,.186,.911,gold,'brass');
 for(let j=0;j<12;j++){
   const a=TAU*j/12;
   brace(p,[0,y,.359],[Math.sin(a)*r*.876,y+Math.cos(a)*r*.876,.359],.043,ivory,'ceramic');
 }
 p.rod(0,y,.428,.241,.221,warm,'lit',PI*.5);
}
// A real pitched roof, independent bargeboards and standing seams.
function roof(b,l,w,d,y,h,tint,seed,dormers=true){
 const roofSpan=w+.817,run=roofSpan/2,slant=Math.hypot(run,h),pitch=Math.atan2(h,run);
 b.put(gable(),0,y+h*.5,0,w,h,d,0xd6b992,'stucco');
 for(const side of [-1,1]){
   const x=side*run*.5;
   b.box(x,y+h*.5+.158,0,slant+.198,.357,d+.985,tint,'metal',0,-side*pitch);
   b.box(side*run,y+.079,0,.276,.44,d+1.083,navy,'metal');
   b.box(side*(run+.137),y-.072,0,.164,.154,d+.987,bronze,'brass');
   for(const front of [-1,1]){
     const z=front*(d*.5+.531);
     b.box(x,y+h*.5+.163,z,slant+.342,.44,.176,limestone,'ceramic',0,-side*pitch);
     if(l<2)b.box(x,y+h*.5-.164,z-.019,slant+.14,.136,.145,bronze,'brass',0,-side*pitch);
   }
   if(!l){
     const n=Math.ceil(d/1.22);
     for(let j=0;j<=n;j++)b.box(x,y+h*.5+.393,d*(j/n-.5),slant,.069,.067,smoke,'metal',0,-side*pitch);
   }
   if(dormers&&l<2){
     const count=d>18?3:2;
     for(let j=0;j<count;j++){
       const z=(j/(count-1)-.5)*d*.637;
       const p=b.at(side*run*.681,0,z,side*PI*.5),e=y+h*.31;
       p.box(0,e+.884,-.729,2.61,2.273,2.184,limestone,'stucco');
       p.box(0,e+.936,.438,1.638,1.626,.158,blueGlass,'glass');
       p.box(0,e+.936,.552,.108,1.627,.156,ivory,'ceramic');
       p.put(gable(),0,e+2.353,-.804,2.921,1.002,3.11,tint,'metal');
       p.box(0,e+1.883,-.68,3.04,.139,2.907,ivory,'ceramic');
       if(!l)for(const k of [-1,1])p.box(k*.779,e+2.443,-.684,1.91,.139,3.156,bronze,'brass',0,-k*.586);
     }
   }
 }
 b.box(0,y+h+.316,0,.463,.458,d+1.113,tint,'metal');
 if(!l)for(let j=0;j<11;j++)b.rod(0,y+h+.697,d*(j/10-.5),.069,.408,gold,'brass');
}
const blueGlass=0x214153;
function arcade(p,l,w,h,n){
 const step=w/n,diam=step-.234;
 const eave=h-1.35;
 for(let j=0;j<=n;j++){
   const x=step*(j-n*.5);
   p.box(x,eave*.5,.542,.487,eave,1.229,limestone,'ceramic');
   p.box(x,.391,.534,.759,.778,1.4,0x6c5c4c,'stone');
   if(l<2){
     p.box(x,eave-.083,.587,.776,.262,1.448,ivory,'ceramic');
     if(!l)p.box(x,1.913,1.194,.143,2.186,.128,bronze,'brass');
   }
   if(j===n)continue;
   const X=x+step*.5;
   window(p,X,eave*.514,.131,diam-.157,eave,.224,blueGlass);
   p.box(X,eave+.528,.137,diam,.992,.239,navy,'metal');
   p.put(arch(l,.786),X,eave+.666,.547,diam+.051,1.333,1.22,ivory,'ceramic');
   if(l<2){
     p.box(X,eave+1.118,1.261,.391,.622,.191,limestone,'ceramic');
     p.box(X,eave-.348,.359,diam-.223,.118,.145,bronze,'metal');
     p.box(X,eave-.079,.296,diam-.27,.093,.131,warm,'lit');
     if(!l){
       for(let k=-1;k<=1;k++)p.box(X+k*diam*.213,1.677,.393,.076,3.354,.087,bronze,'brass');
       p.box(X,eave-.563,1.351,diam-.11,.08,.861,copper,'paint',0,0,.157);
       p.rod(X,eave-.509,1.674,.104,.319,warm,'lit');
     }
   }
 }
 p.box(0,h+.016,.104,w+1.191,.417,2.39,limestone,'ceramic');
 p.box(0,h+.246,.358,w+1.47,.107,2.269,bronze,'metal');
}
function reveals(b,l,w,d,y){
 if(l===2)return;
 const rows=Math.max(2,Math.round((y-5.219)/3.413)),pitch=(y-5.219)/rows;
 for(let angle=0;angle<4;angle++){
   const side=(angle&1)===1,span=side?d:w,reach=side?w:d;
   const f=b.at(0,0,0,angle*PI*.5).at(0,0,reach*.5);
   const spec=grid(1,span),bay=span/spec.n,aperture=bay*spec.ww;
   for(let row=0;row<rows;row++){
     const Y=5.219+pitch*(row+.502);
     f.box(0,Y-.386*pitch,.037,span-.71,.143,.131,bronze,'metal');
     for(let j=0;j<spec.n;j++){
       const x=(j+.5)*bay-span*.5;
       f.box(x,Y-.347*pitch,.14,aperture+.242,.133,.311,limestone,'ceramic');
       if(!l){
         f.put(arch(1,.813),x,Y+.205*pitch+.325,.039,aperture+.332,.65,.173,0xd0ad79,'stucco');
         f.box(x,Y+.349*pitch,.137,.176,.322,.236,ivory,'ceramic');
         for(const side of [-1,1])f.box(x+side*(aperture*.5+.054),Y-.073*pitch,.061,.124,.548*pitch,.152,ochre,'stucco');
         f.box(x,Y-.09*pitch,.088,.063,pitch*.496,.089,smoke,'metal');
       }
     }
   }
 }
}
function wing(b,l,seed,w,d,y,h,roofTint){
 path(b,0,2.629,0,w,5.214,d,1,seed,true);
 path(b,0,(5.219+y)*.5,0,w,y-5.219,d,Math.max(2,Math.round((y-5.219)/3.413)),seed);
 for(const k of [-1,1]){
   for(const end of [-1,1])b.box(k*(w*.5-.237),y*.5,end*(d*.5-.247),.679,y,.971,limestone,'stucco');
   b.box(0,y-.216,k*d*.5,w+.321,.357,.549,ivory,'ceramic');
   if(l<2){
     const flank=b.at(k*w*.5,0,0,k*PI*.5);
     for(let j=-2;j<=2;j++){
       const x=j*d*.18;
       flank.box(x,4.172,.081,.452,8.333,.541,limestone,'stucco');
       flank.box(x+.369,2.617,.069,.107,5.23,.17,bronze,'metal');
       if(j!==2)window(flank,x+d*.09,2.961,.047,d*.113,3.326,.211,blueGlass);
     }
     for(const end of [-1,1]){
       const x=k*(w*.5-.538),z=end*d*.5;
       b.rod(x,y*.494,z+end*.249,.092,y*.982,bronze,'brass');
       if(!l)for(let j=1;j<=7;j++)b.box(x,y*j/8,z+end*.241,.362,.081,.187,black,'metal');
     }
   }
 }
 b.box(0,y-.021,0,w+.873,.371,d+.813,ivory,'ceramic');
 b.box(0,y-.337,0,w+.546,.264,d+.527,bronze,'brass');
 b.box(0,5.19,0,w+.963,.343,d+.949,limestone,'ceramic');
 b.box(0,.427,0,w+.557,.851,d+.577,smoke,'stone');
 roof(b,l,w,d,y,h,roofTint,seed);
 reveals(b,l,w,d,y);
 const portal=b.at(0,0,d*.5+.021);
 arcade(portal,l,w-.892,5.143,Math.round(w/4.112));
 roseWindow(portal,l,y+h*.343,Math.min(h*.247,w*.093));
 if(l<2){
   const back=b.at(0,0,-d*.5,PI);
   roseWindow(back,1,y+h*.341,Math.min(h*.241,w*.092));
   for(let i=-1;i<=1;i++)window(back,w*.278*i,2.927,.138,w*.211,3.514,.323,blueGlass);
 }
 // Copper lightning strip and paired brick flues.
 for(const k of [-1,1]){
   const x=k*w*.258,z=-d*.278;
   b.box(x,y+h*.717,z,1.264,h*.791,1.519,clay,'stucco');
   b.box(x,y+h*1.113,z,1.55,.384,1.727,limestone,'ceramic');
   if(l<2)for(let j=0;j<2;j++)b.rod(x,y+h*1.113+.457,z+(j-.5)*.61,.218,.858,oxide,'metal');
 }
}
function watch(b,l,seed){
 const stone=limestone;
 path(b,0,12.217,0,9.03,24.42,9.03,6,seed,true);
 path(b,0,27.991,0,8.97,7.27,8.97,2,seed+47,true);
 for(const [y,w,h,t] of [[.447,10.07,.883,smoke],[5.55,9.93,.456,stone],
 [7.06,9.77,.591,ivory],[21.91,9.671,.312,stone],[23.883,10.132,.656,stone],
 [24.37,10.283,.207,bronze],[31.652,10.42,.731,stone],[32.199,10.62,.376,oxide]]){
   b.box(0,y,0,w,h,w,t,t===bronze||t===oxide?'metal':'ceramic');
 }
 for(let j=0;j<4;j++){
   const face=b.at(0,0,0,j*PI*.5).at(0,0,4.522);
   for(const s of [-1,1]){
     face.box(s*3.987,12.041,.137,.792,23.822,.482,stone,'ceramic');
     face.box(s*3.93,28.032,.093,.972,6.997,.501,stone,'ceramic');
     if(!l)for(let i=0;i<11;i++)face.box(s*3.991,1.527+i*1.972,.233,.976,.257,.429,ivory,'ceramic');
   }
   face.box(0,14.647,.053,4.541,11.74,.241,navy,'metal');
   face.put(arch(l,.832),0,20.366,.187,5.01,2.218,.497,ivory,'ceramic');
   for(let i=-1;i<=1;i++){
     window(face,1.397*i,14.327,.209,1.23,10.723,.121,0x395766);
     if(l<2)face.box(1.397*i,13.923,.327,.093,9.469,.157,ochre,'brass');
   }
   for(const y of [9.336,13.026,16.834])face.box(0,y,.338,4.867,.207,.513,ivory,'ceramic');
   if(l<2){
     for(const s of [-1,1])face.box(s*2.34,14.524,.222,.28,10.491,.479,ivory,'ceramic');
     for(let i=0;i<6;i++)face.box(0,19.29+i*.207,.32,3.76-i*.317,.129,.162,bronze,'metal');
   }
   dial(face,l,28.02);
 }
 const entry=b.at(0,0,4.56);
 window(entry,0,2.593,.224,5.781,5.184,.71,blueGlass);
 entry.put(arch(l,.792),0,5.36,.911,6.988,2.271,1.851,ivory,'ceramic');
 for(const s of [-1,1]){
   entry.box(s*3.11,2.111,.929,.679,4.216,1.682,limestone,'ceramic');
   entry.box(s*3.094,.404,.973,.987,.802,2.014,smoke,'stone');
 }
 entry.box(0,3.984,1.809,7.45,.239,3.674,copper,'metal');
 if(l<2)for(const s of [-1,1]){
   entry.box(s*2.641,2.062,.653,.184,3.926,.292,bronze,'brass');
   entry.box(s*1.315,3.728,.724,2.357,.138,.188,bronze,'brass');
   entry.box(s*1.314,.417,.76,2.37,.174,.137,bronze,'metal');
   entry.box(s*.714,3.757,2.64,1.113,.112,.227,warm,'lit');
   entry.rod(s*3.614,2.588,1.351,.217,.849,0xffd599,'lit',0,0,true);
   entry.rod(s*3.614,3.093,1.351,.283,.179,bronze,'metal');
   entry.rod(s*3.614,2.112,1.351,.262,.164,bronze,'metal');
   if(!l)entry.anchor('light',s*3.613,2.641,1.906,0,{power:4.637,reach:4.411,color:0xffb75c});
   brace(entry,[s*3.213,5.734,.469],[s*3.386,4.064,3.613],.067,bronze,'brass');
   entry.box(s*1.294,1.835,.613,2.456,3.668,.104,blueGlass,'glass');
   entry.box(s*.199,1.724,.734,.063,.749,.09,gold,'brass');
 }
 // Open colonnade around a bronze bell with a copper cap and finial.
 b.put(lantern('钟房基座',[[0,1],[.648,.804],[1,.744]],4),0,33.232,0,10.48,1.684,10.48,copper,'metal');
 for(const i of [-1,1])for(const j of [-1,1]){
   b.box(i*3.411,35.977,j*3.411,.633,4.181,.633,ivory,'ceramic');
   b.box(i*3.411,34.244,j*3.411,.811,.461,.811,bronze,'brass');
   if(l<2)b.box(i*3.411,37.67,j*3.411,.948,.424,.948,limestone,'ceramic');
 }
 b.put(lantern('钟体',[[0,1],[.183,.985],[.312,.841],[.73,.717],[1,.471]],12),0,36.219,0,3.638,2.547,3.638,gold,'brass');
 b.rod(0,34.66,0,.339,.82,bronze,'brass');
 b.rod(0,35.196,0,1.847,.084,warm,'lit',0,0,true);
 if(l<2)b.anchor('light',0,35.189,2.823,0,{power:3.7,reach:4.33,color:0xffb164});
 b.rod(0,37.579,0,.157,1.047,navy,'metal');
 b.box(0,38.071,0,8.911,.438,8.911,ivory,'ceramic');
 b.put(lantern('飞檐',[[0,1],[.19,.907],[.63,.574],[1,.464]],4),0,39.614,0,9.524,2.772,9.524,oxide,'metal');
 b.put(lantern('鼓肚',[[0,.691],[.202,.913],[.45,1],[.694,.844],[.931,.432],[1,.28]],8),0,42.457,0,4.136,3.313,4.136,copper,'metal');
 b.put(lantern('针尖',[[0,1],[.43,.448],[1,.073]],8),0,45.6565,0,1.087,3.247,1.087,bronze,'brass');
 b.rod(0,47.306,0,.161,.427,gold,'brass');
 b.rod(0,47.713,0,.044,.573,gold,'brass');
 if(l<2){
   b.box(.11,47.702,0,1.919,.119,.136,gold,'brass');
   for(let i=0;i<4;i++){
     const face=b.at(0,0,0,i*PI*.5);
     face.box(0,34.291,3.598,6.813,.073,.094,warm,'lit');
     face.put(arch(1,.847),0,37.009,3.427,6.628,1.983,.394,limestone,'ceramic');
     for(let j=-3;j<=3;j++)face.box(j*.761,34.541,3.774,.057,.839,.071,navy,'metal');
     face.box(0,34.967,3.76,6.722,.114,.136,bronze,'brass');
     brace(face,[4.697,38.309,4.697],[2.208,40.975,2.208],.083,gold,'brass');
     face.rod(3.856,38.947,3.856,.084,1.631,bronze,'brass');
   }
 }
}
export function chime(b,l,seed){
 const r=seeded(seed+884),mainRoof=r.pick([copper,oxide,zinc]);
 path(b,-2.11,6.24,-5.076,14.853,12.469,17.891,3,seed+57);
 b.box(-2.177,12.614,-5.082,15.259,.453,18.237,oxide,'metal');
 window(b,-3.923,5.742,.416,14.257,11.463,6.141,blueGlass);
 wing(b.at(10.482,0,-1.518),l,seed+2,17.737,26.142,15.862,5.943,mainRoof);
 wing(b.at(-15.212,0,-2.883),l,seed+44,11.247,23.04,12.488,4.541,zinc);
 watch(b.at(-4.257,0,8.097),l,seed+319);
 if(l<2){
   equipment(b,l,-4.201,12.969,-10.221,5.277,3.175);
   for(const k of [-1,1])garden(b,l,10.693+k*5.98,.017,14.173,3.618,seed+51*k,false);
   garden(b,l,-15.373,.012,11.248,7.332,seed+55,false);
   for(let j=0;j<3;j++)b.box(-4.257,.051+j*.092,16.327-j*.436,8.77,.101,.877,0x989188,'stone');
   if(!l)for(const s of [-1,1]){
     const x=-4.257+s*4.086;
     for(let j=0;j<3;j++)b.rod(x,.632,15.144+j*.714,.044,1.062,bronze,'brass');
     brace(b,[x,1.246,15.14],[x,.927,16.641],.057,bronze,'brass');
   }
 }
}
