import {PI,TAU,seeded,brace,window,antenna,equipment,garden,terraceTree,round} from '../skyline/kit.js';
import {shopGlass,blockWall,faceMeta} from '../../blocks/skin.js';
import {pot,linen,drain} from '../habitat/life.js';
import {condenserBank} from '../habitat/service.js';
import {annulus} from '../skyline/forms.js';
import {bush} from '../skyline/green.js';
import {glowTube} from '../../../library/letters.js';
import {ROOF,podium,plate} from './site.js';
import {summerCanopy,terraceClub,privacy,poolFinish} from './weatherdeck.js';
import {ink,indigo,denim,marine,foam,porcelain,fog,fawn,sand,amber,copper,marineLight,
 slab,pin,sides,block} from './forms.js';

const STOREY=3.48;
const towerA=[
 {l:-8.61,r:8.985,b:-7.273,f:15.10,cut:20.14,n:4},
 {l:-8.61,r:7.674,b:-7.273,f:11.52,cut:15.53,n:3},
 {l:-8.61,r:6.147,b:-7.273,f:8.16,cut:10.72,n:3}
];
const towerB=[
 {l:-8.277,r:8.193,b:-6.778,f:7.984,cut:13.05,n:3},
 {l:-7.053,r:8.193,b:-6.778,f:5.987,cut:10.84,n:2},
 {l:-5.616,r:8.193,b:-6.778,f:3.426,cut:8.72,n:2}
];
const X1=-10.49,Z1=0,X2=11.486,Z2=-10.226;
function ledge(p,l,w,tint=indigo,deep=false){
 p.box(0,1.129,0,w+.061,.084,.107,tint,'metal');
 if(l===0){
   p.box(0,.224,0,w+.018,.079,.109,tint,'metal');
   const n=Math.max(1,Math.ceil(w/2.298));
   for(let j=0;j<=n;j++)p.box(w*(j/n-.5),.675,.013,.057,.922,.084,tint,'metal');
 }
 if(l===0&&deep)for(const s of [-1,1])p.plane(0,.651,.021*s,w-.083,.967,0xffffff,shopGlass(),s===1?0:PI);
 else if(l<2)p.box(0,.652,0,w-.011,.905,.047,deep?0x39647a:0x42616b,'glass');
}
function shutter(p,l,x,y,height,z,color,left){
 const sign=left?-1:1;
 p.box(x,y+height*.5,z,.192,height,1.617,porcelain,'ceramic');
 if(l===0){
   p.box(x+sign*.113,y+height*.5,z,.066,height-.333,1.338,color,'ribs');
   for(let k=0;k<4;k++)p.box(x+sign*.122,y+height*.5,z-.537+k*.328,.156,height-.204,.107,color,'metal',sign*.329);
 }
}
function balcony(b,l,q,index,tier,east,top,seed){
 const room=b.at(0,index*STOREY,0),main=tier===0||index===0;
 const r=seeded(seed+index*117),warm=east?0xc7a985:0xe9dec9;
 const trim=east?indigo:porcelain;
 const projection=main?1.603:1.376;
 slab(room,q,.044,main?.392:.273,main?foam:trim,'ceramic',projection);
 if(l<2){
   slab(room,q,-.142,.089,east?copper:indigo,'metal',projection+.017);
   if(main)slab(room,q,-.232,.097,sand,'brass',projection-.022);
 }
 if(l===2)return;
 const outer=plate(q,projection-.161);
 for(const face of [[4,3],[3,2],[2,1],[0,4]]){
   const [a,z]=face,{p,w}=pin(room,outer[a],outer[z]);
   const front=a===4,corner=a===3,service=east?a===2:a===0;
   if(!east&&index===3&&a===2){
     // The enclosed cross-wing passage interrupts a balcony. Leave an
     // opening in its guard instead of carrying a rail through the glass.
     const centre=(outer[a][1]+outer[z][1])*.5+3.777;
     for(const [u,v] of [[-w*.5,centre-2.133],[centre+2.133,w*.5]])
       if(v>u+.112)ledge(p.at((u+v)*.5,0,0),l,v-u,indigo,true);
     for(const k of [-1,1])p.box(centre+k*2.106,1.688,-.533,.211,3.391,1.935,foam,'ceramic');
     continue;
   }
   if(!service)ledge(p,l,w,main?copper:indigo,true);
   if(corner){
     if(main||index%3===2){
       p.box(0,.344,-.752,w*.828,.483,1.066,porcelain,'ceramic');
       for(let k=0;k<(l?1:3);k++){
         const x=l?0:w*(k-1)*.271;
         bush(p,l?2:1,x,1.042,-.781,l?w*.869:w*.439,.953+r()*.463,1.291,0x497b49,r()*3.23);
       }
     }
     if(!l){
       p.box(0,3.21,-.289,w*.89,.056,.092,amber,'lit');
       for(const j of [-1,1])p.box(w*j*.396,1.849,-1.183,.188,3.167,.372,warm,'ceramic');
     }
     continue;
   }
   if(service){
     p.box(0,.706,.001,w,.817,.083,east?indigo:porcelain,'ribs');
     if(!l&&!top)for(const sign of [-1,1])p.box(sign*w*.349,1.822,-.463,.214,3.148,.851,east?porcelain:indigo,'ceramic');
     continue;
   }
   privacy(p,l,index,w,front,east,seed);
   const bays=front?3:Math.min(4,Math.max(2,Math.round(w/5.5)));
   for(let k=1;k<bays;k++)shutter(p,l,w*(k/bays-.5),.204,STOREY-.407,-.758,(k+index)%3?denim:copper,k%2===0);
   if(l===0){
     const x=(r()-.5)*w*.681;
     p.box(x,3.171,-.647,w*.229,.111,.097,indigo,'metal');
     if((index+seed+(front?3:0))%4===2)
       p.box(x,3.091,-.627,w*.179,.044,.068,amber,'lit');
     if((index+seed+(front?1:0))%3===1)
       pot(p,1,x,.203,-.693,.949,r()>.41?sand:denim);
     if(front&&index===2)linen(p,w*.137,2.401,-.674,3.678,seed);
     if(front&&index===5&&!east)linen(p,-w*.173,2.422,-.744,2.861,seed+93);
     if(index%3===0){
       const tone=r()>.36?0xe9bd76:0x487982;
       p.box(-w*.239,2.651,-.694,w*.245,.097,1.271,tone,'canvas',0,0,.19);
       p.box(-w*.239,2.438,-.077,w*.238,.192,.061,tone,'canvas');
     }
   }
 }
}
function shell(p,l,q,row,offset,east,seed){
 const bottom=row*STOREY,h=q.n*STOREY;
 const u=p.at(0,bottom,0),faces=sides(u,q);
 slab(u,q,h*.5,h-.123,indigo,'ribs',-.306);
 for(const name of Object.keys(faces)){
   const {p:r,w}=faces[name];
   const back=name==='rear'||(!east&&name==='west')||(east&&name==='side');
   if(back){
     r.box(0,h*.5,-.26,w,h-.094,.511,faceMeta(east?3:2,q.n,seed+row*3),blockWall());
     if(l<2)for(const k of [-1,1])r.box(k*(w*.5-.689),h*.5,.209,.773,h,.564,east?indigo:foam,'ceramic');
     continue;
   }
   window(r,0,h*.5,-.122,w+.041,h-.06,.233,east?0x1d4e63:0x355c7f);
   if(l===2){
     if(name!=='edge')for(const s of [-1,1])r.box(s*w*.211,h*.5,.736,.184,h,1.343,east?fog:porcelain,'ceramic');
     continue;
   }
   if((name==='front'||name==='edge')&&row>0){
     r.box(0,h-.127,.628,w,.104,1.196,east?indigo:copper,'metal');
     r.box(0,h-.246,1.077,w-.212,.046,.064,amber,'lit');
   }
   const n=Math.max(2,Math.round(w/3.884));
   for(let j=0;j<=n;j++){
     const X=w*(j/n-.5);
     r.box(X,h*.5,.067,.122,h,.218,indigo,'metal');
     if(!l&&j%2===1)r.box(X,h*.5,.187,.048,h,.046,sand,'brass');
   }
   if(l===0)for(let j=0;j<q.n;j++)
     r.box(0,j*STOREY+2.58,.043,w,.084,.131,denim,'metal');
 }
 for(let i=0;i<q.n;i++)balcony(p,l,q,row+i,i,east,offset===2&&i===q.n-1,seed);
}
function crown(p,l,last,east,storeys){
 const y=storeys*STOREY,q=p.at(0,y,0),accent=east?porcelain:sand;
 const w=last.r-last.l,d=last.f-last.b,x=(last.r+last.l)*.5,z=(last.f+last.b)*.5;
 slab(q,last,.19,.486,porcelain,'ceramic',1.617);
 slab(q,last,.489,.142,indigo,'metal',1.671);
 slab(q,last,-.108,.106,copper,'brass',1.597);
 const px=x-.659,pz=z-.337,W=w*.754,D=d*.621;
 window(q,px,1.853,pz,W,2.813,D,east?0x1c5665:0x264764);
 q.box(px,3.408,pz,W+.927,.314,D+.93,indigo,'ribs');
 q.box(px,3.688,pz,W+1.744,.268,D+1.788,foam,'ceramic');
 q.box(px,3.849,pz,W+1.812,.071,D+1.842,accent,'brass');
 summerCanopy(q,l,east);
 const canopy=q.at(px,0,pz+D*.5);
 for(const k of [-1,1]){
   canopy.box(k*(W*.5-.123),1.861,.224,.461,2.814,.744,porcelain,'ceramic');
   q.box(px+k*(W*.5+.584),4.021,pz,.143,.361,D+.851,indigo,'metal');
 }
 if(l===2)return;
 const run=W/7;
 for(let j=1;j<7;j++)canopy.box(W*(j/7-.5),1.902,.063,.127,2.879,.297,copper,'brass');
 canopy.box(0,3.182,.419,W,.071,.086,amber,'lit');
 for(let j=0;j<4;j++){
   const X=px+(j-1.5)*run*1.438;
   q.box(X,4.309,pz-.638,run*1.331,.099,D*.631,0x1b3553,'metal',0,0,.164);
   if(!l){
     for(const k of [-1,1])q.box(X,4.328,pz-.638+k*D*.206,run*1.337,.046,.073,fog,'metal',0,0,.164);
     q.box(X,4.053,pz-.896,.601,.479,2.326,indigo,'metal');
   }
 }
 const edge=plate(last,1.397);
 for(const [a,z] of [[4,3],[3,2],[2,1],[0,4],[1,0]]){
   const {p:r,w:width}=pin(q,edge[a],edge[z],.532);
   ledge(r,l,width,copper,true);
 }
 if(!l)garden(q,1,px,.573,pz+D*.5+1.047,W*.674,Math.floor(17*y),false);
}
function fins(b,l,plan,east,levels){
 const y=levels*STOREY;
 const x=east?plan.r+.321:plan.l-.352,z=plan.b+3.893;
 const q=b.at(x,0,z,east?PI/2:-PI/2),h=y+(east?4.543:3.716);
 q.box(0,h*.5,0,5.561,h,3.017,east?porcelain:indigo,'ribs');
 q.box(0,h+.143,0,5.946,.286,3.386,porcelain,'ceramic');
 q.box(0,h+.389,0,5.868,.2,3.249,denim,'metal');
 for(const k of [-1,1])q.box(0,h+.189,k*1.711,5.932,.09,.082,east?marineLight:amber,glowTube());
 window(q,.313,h*.51,1.526,2.987,h*.889,.169,east?0x184e6b:0x346174);
 for(const k of [-1,1])q.box(k*2.45,h*.5,1.597,.633,h,.718,east?indigo:foam,'ceramic');
 if(l<2){
   for(let j=0;j<levels;j++){
     const y0=j*STOREY;
     q.box(.319,y0+.516,1.697,3.079,.417,.286,east?indigo:porcelain,'metal');
     if(!l&&j%2===1)q.box(.319,y0+.761,1.813,2.898,.054,.101,amber,'lit');
   }
   for(let i=0;i<3;i++)q.box(-1.867+i*.228,h*.49,1.844,.13,h*.939,.583,sand,'brass');
   q.box(0,h*.975,1.617,3.987,.143,.236,amber,'lit');
 }
 if(east){
   antenna(q,l,-1.257,h+.46,.094,3.379);
 }else{
   // The mast is the sole datum at 61.80 m, not a volume stretched to fit.
   const foot=h+.489;
   antenna(q,l,.924,foot,-.267,61.8-ROOF-foot);
 }
}

// Different extents at each setback. First two occupied levels read as
// a broad plinth, upper rows leave shared, planted ledges.
function plantedStep(p,l,low,high,y,seed){
 const depth=low.f-high.f,x=(low.l+low.cut-low.f)*.5;
 const w=low.cut-low.f-low.l;
 const group=p.at(x,y,low.f+.437);
 group.box(0,.019,0,w+1.167,.109,1.536,0xaa7047,'wood');
 group.box(0,.332,.529,w+.928,.696,.646,porcelain,'ceramic');
 if(l===2){group.box(0,.981,.463,w,.643,.691,0x54806a,'green');return;}
 for(let j=0;j<5;j++){
   const X=w*((j+.5)/5-.5);
   bush(group,1,X,1.007,.465,w*.279,1.45+.189*(j%2),1.213,j%2?0x497344:0x507443,.829*j);
 }
 if(!l){
   for(const k of [-1,1])terraceTree(group,1,k*w*.361,.49,.141,2.249+.551*k,seed+141*k);
   group.box(0,.293,.867,w+.794,.049,.062,copper,'brass');
   if(depth>2.44)for(const k of [-1,1]){
     group.box(k*1.73,.346,-.559,2.159,.694,1.288,0x996341,'ribs');
     group.box(k*1.73,.685,-.566,2.177,.157,1.331,foam,'canvas');
   }
 }
}
function services(p,l,plan,storeys,east,seed){
 const base=plan.b,h=storeys*STOREY;
 const q=p.at(0,0,base-.774,PI);
 q.box(.877,h*.5,.076,4.176,h,1.732,indigo,'ribs');
 window(q,.238,h*.5,1.024,1.848,h-.276,.147,0x244f65);
 q.box(-.962,h*.5,1.016,.367,h,.437,foam,'ceramic');
 if(l===2)return;
 for(let i=1;i<storeys;i++){
   const y=i*STOREY;
   q.box(.673,y,1.149,3.372,.297,.543,porcelain,'ceramic');
   if(!l&&i%3===0){
     q.box(-3.568,y+.63,.538,3.117,1.117,.157,indigo,'ribs');
     q.box(-3.568,y+1.25,.321,3.366,.167,.781,fog,'metal');
     condenserBank(q,1,-3.572,y+.681,.094,{n:2,tint:denim});
   }
 }
 if(!l)for(const x of [2.997,3.329])drain(q,0,x,.383,1.06,h-.484,x>3?fog:copper);
 if(!east){
   const west=p.at(plan.l-.834,0,5.184,-PI*.5);
   west.box(0,h*.367,.233,4.423,h*.739,1.281,porcelain,'ceramic');
   if(!l)for(let j=0;j<5;j++)west.box((j-2)*.616,h*.352,1.166,.141,h*.695,.734,j===1?copper:denim,'metal',.263);
 }
}
function wing(b,l,tiers,east,seed){
 let index=0;
 for(const [i,q] of tiers.entries()){
   shell(b,l,q,index,i,east,seed);
   block(b,'estuary.residence',(q.l+q.r)*.5,index*STOREY,(q.b+q.f)*.5,q.r-q.l,q.n*STOREY,q.f-q.b,6,porcelain);
   if(i)plantedStep(b,l,tiers[i-1],q,index*STOREY,seed+i*125);
   index+=q.n;
 }
 const last=tiers.at(-1);
 crown(b,l,last,east,index);
 fins(b,l,tiers[0],east,index);
 services(b,l,tiers[0],index,east,seed);
}
function passage(b,l){
 const width=9.961,h=3.333;
 const p=b.at(1.55,ROOF+STOREY*3,-3.777);
 p.box(0,.022,0,width,.419,4.175,indigo,'metal');
 p.box(0,h,0,width,.351,4.277,porcelain,'ceramic');
 p.box(0,h+.229,0,width,.179,4.308,copper,'brass');
 block(p,'estuary.skywalk',0,-.206,0,width,h+.493,4.277,6,indigo);
 for(const k of [-1,1]){
   const side=p.at(0,0,1.848*k,k>0?0:PI);
   window(side,0,h*.5,0,width,h-.109,.194,0x2f616d);
   if(l<2){
     const n=5;
     for(let j=0;j<n;j++){
       const x=width*(j/n-.5),dy=(j%2===1?1:-1)*1.387;
       brace(side,[x,h*.5+dy,.159],[x+width/n,h*.5-dy,.159],.109,sand,'brass');
     }
     side.box(0,.262,.129,width,.069,.121,amber,'lit');
   }
 }
 if(!l)for(let j=0;j<7;j++)p.box(width*(j/7-.429),-.229,0,.113,.178,4.074,denim,'metal');
}
function pool(p,l){
 round(p,l,0,.288,0,14.744,.573,4.851,porcelain,'ceramic',.142);
 round(p,l,0,.611,0,14.476,.151,4.581,copper,'brass',.142);
 round(p,l,0,.699,0,14.151,.066,4.217,l?0x3cbbc9:0xffffff,l?'glass':poolFinish(),.141);
 if(l===2)return;
 if(!l)for(const k of [-1,1])p.box(0,.691,k*2.229,10.011,.067,.143,0x76909f,'grate');
 for(const s of [-1,1]){
   const x=5.416+s*.259;
   p.put(annulus(1,.842),x,.995,-1.931,.833,.082,.737,fog,'metal',0,0,PI/2);
   p.rod(x,.801,-1.522,.041,.617,fog,'metal');
 }
 if(!l)for(let i=0;i<4;i++){
   const q=p.at(i*2.031-4.333,0,-3.815);
   q.box(0,.321,0,1.13,.199,2.379,0xa37551,'wood');
   q.box(0,.49,.243,1.04,.164,1.834,foam,'canvas');
   q.box(0,.668,-.878,1.04,.129,.81,indigo,'canvas',0,0,.45);
 }
}
function gardenCourse(b,l,seed){
 const p=b.at(0,ROOF,0),rng=seeded(seed);
 const edge=plate(podium,.011);
 for(const [a,z] of [[0,4],[4,3],[3,2],[2,1],[1,0]]){
   const rail=pin(p,edge[a],edge[z]);
   if(a===3){
     const q=rail.p;
     q.box(0,.131,1.471,rail.w+.426,.178,2.667,0xcb9a67,'wood');
     ledge(q.at(0,.217,2.716),l,rail.w-.126,indigo,true);
     for(const s of [-1,1])q.box(s*(rail.w*.5-.056),.747,1.451,.128,1.061,2.584,indigo,'metal');
   }else ledge(rail.p,l,rail.w,copper,true);
 }
 pool(p.at(11.791,0,12.448,PI/4),l);
 terraceClub(p,l,seed);
 const beds=[[-11.21,19.759,13.261,0],[19.895,-9.266,11.677,PI/2],[-13.894,-19.791,8.874,PI],
   [-1.72,-19.12,6.243,PI],[-1.133,17.581,3.992,0],[17.617,-.458,3.586,PI/2]];
 for(const [j,[x,z,w,a]] of beds.entries()){
   const q=p.at(x,0,z,a);
   q.box(0,.432,0,w,.856,1.691,porcelain,'ceramic');
   if(l===2){q.box(0,1.031,0,w-.131,.69,1.422,0x416843,'green');continue;}
   const count=Math.ceil(w/2.851);
   for(let i=0;i<count;i++){
     const X=w*((i+.5)/count-.5);
     bush(q,1,X,1.376,.353,w/count*1.28,1.262+.617*rng(),1.702,i%2?0x457348:0x386549,rng()*TAU);
     if(i%2===0)terraceTree(q,l?2:1,X,.877,-.132,2.891+1.283*rng(),seed+71*i+33*j);
   }
 }
 if(l===2)return;
 const apartments=p.at(-8.711,0,-14.417);
 apartments.box(0,.418,0,16.986,.821,7.36,denim,'ribs');
 apartments.box(0,.914,0,17.323,.171,7.693,fog,'metal');
 for(const k of [-1,1])equipment(apartments,1,k*4.02,.987,-.882,5.552,3.452);
 if(!l){
   for(let i=0;i<4;i++){
     const z=1.004+i*.364;
     apartments.rod(0,1.174,z,.118,14.66,i%2?fog:copper,'metal',0,PI/2);
   }
   const shade=p.at(-8.915,0,17.612);
   for(const s of [-1,1]){
     for(const j of [-1,1])shade.box(s*4.11,1.567,j*1.269,.158,3.134,.158,denim,'metal');
     shade.box(0,3.081,s*1.269,8.342,.154,.141,indigo,'metal');
   }
   for(let j=0;j<17;j++)shade.box((j-8)*.523,3.254,0,.256,.194,3.34,0xa46542,'wood',0,.264);
 }
}
export function residence(b,l,seed){
 gardenCourse(b,l,seed);
 wing(b.at(X1,ROOF,Z1),l,towerA,false,seed+947);
 wing(b.at(X2,ROOF,Z2,PI/2),l,towerB,true,seed+79);
 passage(b,l);
}
