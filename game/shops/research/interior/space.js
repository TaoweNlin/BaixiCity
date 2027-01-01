import {PI,TAU,seeded} from './forge.js';
import {seals} from './plans.js';
import {D,coal,paper,bone,white,brass,silver,wood,ink,register,cupboards,frame,pendant,rackLamp} from './fixtures.js';

export function envelope(b,plan){
 const t=plan.theme;
 // Independent returns leave both the player capsule and the camera a real
 // opening. The 4.5 m parapet accepts library/architecture.upper directly.
 b.box(0,.011,-4.5,12,.022,9,t.floor,t.material);
 b.box(0,4.158,-4.5,12,.684,9,t.base,'plaster');
 b.box(0,1.937,-8.863,12,3.874,.202,t.wall,'plaster');
 b.box(0,3.608,-.114,12,1.711,.227,t.base,t.id==='vinyl'?'paint':'porcelain');
 b.box(0,4.394,-.036,11.986,.198,.536,t.trim,'enamel');
 for(const s of [-1,1]){
   b.box(s*5.881,1.928,-4.481,.238,3.855,8.971,t.wall,'plaster');
   b.box(s*5.868,2.193,-.07,.257,4.386,.338,t.base,'enamel');
   const x=3.57*s;
   b.box(x,.189,-.104,4.78,.377,.244,t.base,'porcelain');
   b.box(x,.404,-.093,4.82,.089,.282,t.trim,'brass');
   b.box(x,2.781,-.115,4.822,.138,.298,t.trim,'brass');
   b.box(s*1.203,1.402,-.081,.106,2.804,.228,t.base,'enamel');
   const count=t.id==='vinyl'?2:3;
   for(let i=1;i<count;i++){
     const X=s*(1.237+i*4.531/count);
     b.box(X,1.611,-.117,.079,2.409,.136,t.base,'enamel');
     if(!b.l)b.box(X,1.616,-.039,.023,2.269,.039,t.trim,'brass');
   }
   b.pane(s*3.466,1.577,-.156,4.566,2.288,.101);
   if(b.l<2){
     b.box(x,.259,.062,4.707,.043,.044,t.trim,'brass');
     b.box(s*5.734,1.941,-4.581,.067,3.721,8.333,t.wall,t.id==='vinyl'?'grille':'plaster');
     b.box(s*5.696,.211,-4.583,.094,.371,8.413,t.base,'porcelain');
     b.box(s*5.69,.407,-4.584,.086,.037,8.424,t.trim,'brass');
     b.box(s*5.681,3.61,-4.53,.17,.326,8.621,t.wood,'oak');
     b.box(s*5.588,3.516,-4.52,.059,.048,8.518,t.beam,'lamp',0,0,0,.856);
   }
 }
 b.box(0,2.801,-.193,2.642,.134,.469,t.base,'enamel');
 b.box(0,2.908,-.138,2.656,.094,.429,t.trim,'steel');
 b.box(0,.028,-.219,2.354,.041,.362,silver,'steel');
 if(b.l===2)return;
 b.box(0,2.797,.045,1.873,.053,.083,t.beam,'lamp',0,0,0,1.282);
 b.soft(0,2.796,.131,.324,.129,.132,.031,coal,'enamel');
 b.box(0,2.788,.208,.129,.028,.027,0x5fffc2,'lamp',0,0,0,1.215);
 b.box(0,.032,-.972,2.013,.018,1.091,0x353a37,'grille');
 b.print(t.id+'Etch',0,.043,-.982,.771,.349,.0,PI,-PI*.5);
 // Interior-facing identifier and exit wayfinding.
 frame(b.at(0,2.981,-.331,PI),'guide',0,0,0,.901,.442,t.base,.641,true,.023);
 const sign=b.at(1.739,1.497,-.042);
 sign.box(0,0,0,.529,.286,.039,t.trim,'brass');
 sign.print(t.id+'Hours',0,0,.024,.485,.241,.353);
 if(b.l)return;
 for(const s of [-1,1]){
   b.box(s*1.188,1.378,.032,.039,2.742,.047,silver,'chrome');
   b.box(s*5.652,1.608,-.091,.196,2.844,.242,t.base,'oak');
   b.box(s*5.731,1.477,-.037,.063,2.587,.336,t.trim,'brass');
   b.box(s*3.404,.441,-.101,4.602,.091,.281,t.wash,'terrazzo');
   b.box(s*.061,.051,-.227,.027,.009,.29,0x536772,'steel');
 }
 for(let i=0;i<2;i++)b.box(0,.052,-.307+i*.153,2.253,.009,.018,0x263344,'rubber');
 // Exterior panels fit flush with the next lot. Rear equipment is recessed.
 const rear=b.at(0,0,-8.951,PI);
 for(const k of [-1,1]){
   rear.box(3.709*k,1.938,.029,3.136,3.782,.034,0x95867a,'brick');
   rear.box(3.709*k,2.75,.039,1.848,.687,.021,D,'grille');
 }
 rear.box(-.346,1.237,.019,1.176,2.473,.041,0x37504c,'enamel');
 rear.box(-.346,1.627,.042,.681,.488,.012,D,'grille');
}
export function slidingLeaf(b,side,t){
 const h=seals.height,w=seals.leaf;
 b.pane(0,h*.5,0,w-.065,h-.089,.119);
 for(const s of [-1,1]){
   b.box(s*(w*.5-.024),h*.5,0,.046,h,.093,t.base,'enamel');
   b.box(0,h*.5+s*(h*.5-.057),0,w,.114,.11,t.base,'enamel');
   if(b.l===0)b.box(s*(w*.5-.017),h*.5,.049,.014,h-.131,.018,t.trim,'brass');
 }
 b.box(0,1.023,.004,w-.044,.038,.016,t.trim,'brass');
 if(b.l)return;
 b.box(0,.182,.012,w-.029,.129,.076,t.base,'enamel');
 b.print('entry',0,1.197,.044,.543,.136,.433);
 b.print('entry',0,1.197,-.044,.543,.136,.316,PI);
 for(let j=-1;j<=1;j++)b.box(.277*side+j*.068,1.551,.012,.029,.101,.013,t.mark,'paint',0,0,side*.307);
}
function overhead(b,t){
 const record=t.id==='vinyl';
 b.box(0,3.803,-4.518,11.479,.057,8.599,record?0x252238:t.wash,record?'grille':'plaster');
 for(const z of [-2.948,-5.844,-8.072]){
   b.box(0,3.641,z,11.488,.249,.246,record?0x2f3440:t.wood,record?'steel':'oak');
   b.box(0,3.511,z-.051,11.324,.028,.061,t.beam,'lamp',0,0,0,.442);
 }
 if(!b.l){
   if(record){
     for(const s of [-1,1]){
       b.cylinder(3.576*s,3.348,-4.553,.173,8.107,silver,'steel',14,PI*.5);
       for(let i=0;i<6;i++)b.cylinder(3.574*s,3.351,-.971-i*1.409,.196,.11,coal,'steel',13,PI*.5);
       b.box(s*3.353,3.353,-4.321,.061,.047,7.632,t.accent,'lamp',0,0,0,.983);
     }
   }else{
     const n=t.id==='coffee'?17:9;
     for(let i=0;i<n;i++){
       const k=(i/(n-1)-.5)*8.862;
       b.box(k,3.703,-4.418,.094,.186,8.443,t.wood,'oak');
     }
   }
   for(let i=0;i<4;i++){
     const x=(i-1.5)*2.399;
     b.cylinder(x,3.579,-4.577,.097,.259,D,'enamel',10);
     b.cylinder(x,3.447,-4.577,.078,.014,t.beam,'lamp',13,0,0,2.077);
   }
   b.box(0,3.695,-1.719,1.637,.131,.827,0x859594,'grille');
   for(const side of [-1,1])b.box(.832*side,3.667,-1.719,.039,.114,.859,t.trim,'brass');
 }
 for(let j=-1;j<=1;j++)pendant(b,.156+1.682*j,2.532+(j===0?.0:.138),-5.602,record?.139:.231,record?(j===0?t.mark:t.accent):t.base,t.beam,3.782,record?1:0);
 if(!record){
   pendant(b,t.id==='coffee'?-3.724:3.783,2.233,-1.393,.279,t.accent,t.beam);
   pendant(b,t.id==='coffee'?-4.171:-4.641,2.419,-4.283,.228,t.base,t.beam);
 }
}
export function counter(b,plan){
 const {theme:t,bar}=plan;
 const p=b.at(bar.x,0,bar.z);
 const rev=t.id==='vinyl';
 // Real clearances behind the bar allow a clerk at z=-7.338 to turn.
 p.box(0,.136,0,bar.w-.238,.241,bar.d-.263,D,'rubber');
 p.soft(0,.564,0,bar.w-.139,.82,bar.d-.13,.046,t.base,rev?'paint':'porcelain');
 p.soft(0,bar.h-.047,0,bar.w,.094,bar.d,.027,rev?0x495262:bone,'terrazzo');
 p.box(0,.924,.448,bar.w-.259,.042,.062,t.trim,'brass');
 p.box(0,.903,.446,bar.w-.32,.031,.055,t.beam,'lamp',0,0,0,.86);
 if(b.l!==2){
   if(!rev){
     const section=bar.w*.407;
     p.box(-.181,.561,.459,section,.662,.108,t.wood,'ripple');
     if(!b.l)for(let j=0;j<22;j++)p.box((j/21-.5)*section-.182,.557,.526,.038,.677,.091,t.wood,'oak');
   }else{
     for(let j=0;j<23;j++){
       const h=.163+.308*(.5+.5*Math.cos(j*2.332));
       p.box((j-11)*.208,.592,.449,.096,h,.058,j%3===0?t.accent:t.mark,'lamp',0,0,0,.47);
     }
   }
   p.sticker(t.id+'Stamp',-.219,.571,.585,.556,.556,.249);
   register(b,.498,bar.h,-6.119,t);
   cupboards(b,.113,-8.371,10.518,.948,.743,9,t.wood,rev?0x435764:bone);
   // The wall cove provides the backwash. Keep the menu's sightline clear.
   p.shade(0,.024,.008,bar.w+.816,bar.d+.663,.361,0,-PI*.5,1);
   const wall=b.at(.056,0,-8.714);
   wall.box(0,2.193,0,11.346,3.131,.091,t.back,rev?'felt':'porcelain');
   wall.box(0,3.546,.093,11.346,.23,.327,t.trim,'brass');
   wall.box(0,3.431,.226,11.309,.113,.384,t.wood,'oak');
   wall.box(0,3.359,.348,11.253,.051,.079,t.beam,'lamp',0,0,0,1.191);
   if(!b.l){
     // A hardwearing threshold protects the wood and hides the step joint.
     b.box(0,.031,-1.556,2.034,.017,.077,t.trim,'brass');
     for(const k of [-1,1])b.box(k*1.029,.031,-.941,.039,.017,1.227,t.trim,'brass');
     p.box(0,.181,.383,bar.w-.469,.027,.083,t.beam,'lamp',0,0,0,.671);
     p.glow(0,.046,.524,bar.w*.942,.446,t.beam,.106,0,-PI*.5,1);
     const stand=b.at(rev?-2.244:-.763,bar.h,-6.014,.193);
     stand.box(0,.132,0,.057,.26,.064,brass,'brass');
     stand.cylinder(0,.018,0,.141,.033,brass,'brass',14);
     frame(stand,t.id+'Hours',0,.256,0,.32,.159,t.trim,.084,false,.009);
     wall.box(-4.963,1.917,.122,.553,.981,.195,0x4b584f,'enamel');
     frame(wall,'permit',-4.964,2.015,.226,.374,.593,coal,.09,false,.011);
   }
   overhead(b,t);
 }
}

