import {PI,brace,terraceTree,garden,seeded} from '../skyline/kit.js';
import {shopGlass} from '../../blocks/skin.js';
import {cookUnderstory} from '../../../pipeline/understory.js';
import {leafSurface} from '../../../pipeline/sprigs.js';
import {finish} from '../../../pipeline/finish.js';
import {wedge} from '../waterfront/geometry.js';
import {DECK,MALL,deckPlan,guardSegments,flights,paths,seats} from './site.js';
import {slab,pin,block,pier,porticoLight,ink,indigo,denim,foam,fog,sand,amber,copper,porcelain} from './forms.js';
import {mark} from './prints.js';

const steps=36,rise=DECK/steps;
function flight(b,l,f){
 const p=b.at(f.x,0,f.z,f.angle),w=f.w,stone=finish('granite');
 const slope=(f.run-f.rest)*.5,run=slope/(steps*.5);
 const surfaces=[[0,0,slope,DECK*.5],[slope,DECK*.5,slope+f.rest,DECK*.5],[slope+f.rest,DECK*.5,f.run,DECK]];
 if(l<2){
   for(let j=0;j<steps;j++){
     const y=(j+.5)*rise,d=(j+.5)*run+(j>=steps*.5?f.rest:0);
     p.box(0,y*.5,-d,w-.144,y,run+.0007,0xffffff,stone);
     if(!l){
       p.box(0,y-.043,-d+run*.5,w-.392,.079,.034,denim,'metal');
       p.box(0,y-.015,-d+run*.5+.013,w-.388,.025,.055,fog,'metal');
       if(j%3===2)for(const side of [-1,1])p.box(side*(w*.5-.548),y-.056,-d+run*.5+.023,.511,.022,.025,amber,'lit');
     }
   }
   p.box(0,DECK*.25,-f.run*.5,w-.142,DECK*.5,f.rest+.001,0xffffff,stone);
   if(!l){
     for(const k of [-1,1])p.box(0,DECK*.5+.007,-f.run*.5+k*.423,w-.538,.014,.296,0xf8c887,finish('alert'));
     p.box(0,.016,.293,w-.424,.03,.405,0xffcd88,finish('alert'));
     p.box(0,DECK+.009,-f.run-.364,w-.491,.018,.413,0xffd696,finish('alert'));
   }
 }
 for(const [a,lo,c,hi] of surfaces){
   const angle=Math.atan2(hi-lo,c-a),len=Math.hypot(hi-lo,c-a),z=-(a+c)*.5,y=(lo+hi)*.5;
   if(l===2)p.plane(0,y,z,w-.087,len,porcelain,stone,0,angle-PI/2);
   for(const side of [-1,1]){
     const x=side*(w*.5-.102);
     p.put(wedge(side,lo+.091,hi+.091,c-a),x+.09*side,0,z,1,1,1,indigo,'ceramic');
     const strip=(dh,width,dy,col,mat,out=0)=>p.box(x+out*side,y+dh,z,width,dy,len+.013,col,mat,0,0,angle);
     strip(.128,.209,.246,denim,'ceramic');
     strip(1.042,.101,.087,sand,'brass');
     if(l===2)strip(.612,.091,.764,indigo,'ribs');
     else {
       const n=Math.max(1,Math.round((c-a)/(l?2.331:1.371)));
       for(let j=0;j<=n;j++){
         if(j===n&&c<f.run)continue;
         const Z=a+(c-a)*j/n,Y=lo+(hi-lo)*j/n;
         p.box(x,Y+.566,-Z,.091,.991,.096,ink,'metal');
         if(!l)p.box(x,Y+.299,-Z,.135,.124,.16,sand,'brass');
       }
       strip(.348,.049,.055,ink,'metal');
       strip(.861,.061,.054,ink,'metal');
       if(!l){
         strip(1.003,.038,.029,amber,'lit',-.042);
         strip(.619,.036,.036,copper,'metal');
         strip(.123,.053,.026,amber,'lit',-.102);
       }
     }
     const count=Math.max(1,Math.ceil((c-a)/2.462));
     for(let j=0;j<count;j++){
       const mid=(j+.5)/count;
       block(p,'estuary.flightWall',x,0,-a-(c-a)*mid,.232,lo+(hi-lo)*(j+1)/count+1.05,(c-a)/count+.004,5,ink);
     }
   }
   for(let j=0,n=Math.max(1,Math.ceil((c-a)/2.562));j<n;j++){
     const mid=(j+.5)/n;
     block(p,'estuary.flight',0,0,-a-(c-a)*mid,w-.102,lo+(hi-lo)*mid,(c-a)/n,6,porcelain);
   }
 }
 // Carved end piers and the enamel wayfinding badge at each stair foot.
 for(const side of [-1,1]){
   const X=side*(w*.5-.135);
   p.box(X,.691,.073,.391,1.382,.539,indigo,'ribs');
   p.box(X,1.402,.075,.432,.085,.593,sand,'brass');
   if(!l){
     p.box(X,.327,.083,.408,.061,.549,copper,'metal');
     p.box(X,.918,.352,.243,.609,.026,amber,'lit');
     mark(p,'arrow',X,.883,.372,.239,.437);
   }
 }
 const endY=DECK-.709;
 p.box(0,endY*.5,-f.run-.037,w-.131,endY,.091,ink,'metal');
 block(p,'estuary.flightBack',0,0,-f.run-.046,w-.067,endY,.108,7,ink);
}
function guard(b,l,a,z){
 const {p,w}=pin(b,a,z,DECK);
 block(p,'estuary.guard',0,0,0,w+.019,1.199,.177,5,ink);
 p.box(0,1.133,0,w+.015,.088,.128,sand,'brass');
 p.box(0,.128,0,w+.005,.232,.191,indigo,'metal');
 if(l===2){
   p.box(0,.633,0,w,.82,.086,denim,'glass');return;
 }
 const n=Math.max(2,Math.ceil(w/(l?3.56:1.717)));
 for(let j=0;j<=n;j++){
   const x=w*(j/n-.5);
   p.box(x,.657,0,.069,.964,.098,ink,'metal');
   if(!l&&j%2===0){
     p.box(x,.292,0,.132,.156,.172,fog,'metal');
     p.box(x,1.071,0,.114,.09,.152,copper,'metal');
   }
 }
 for(const side of [-1,1])p.plane(0,.645,side*.012,w-.06,.926,0xffffff,shopGlass(),side>0?0:PI);
 if(!l)p.box(0,1.075,.004,w-.012,.03,.047,amber,'lit');
}
function seat(b,l,where){
 const [x,y,z,yaw]=where,p=b.at(x,y,z,yaw),wood=0xaf7445;
 block(p,'bench',0,0,0,2.23,.95,.684,5,wood);
 p.anchor('bench',0,0,.033,0,{action:'sit',title:y?'在花园坐下':'在檐下休息',seatHeight:.462});
 if(l===2)return;
 const n=l?1:5;
 for(let j=0;j<n;j++)p.box(0,.42,.04+.578*((j+.5)/n-.5),2.22,.084,l?.567:.104,wood,'wood');
 for(const k of [-1,1]){
   p.box(k*.888,.187,.042,.127,.369,.441,indigo,'metal');
   p.box(k*.888,.619,-.292,.074,.657,.1,indigo,'metal',0,0,-.161);
   if(!l){
     p.box(k*.89,.064,.025,.282,.127,.537,denim,'metal');
     p.box(k*.941,.634,.032,.071,.053,.571,sand,'brass');
     p.box(k*.941,.475,.221,.054,.29,.053,indigo,'metal');
   }
 }
 p.box(0,.711,-.258,2.216,.169,.094,wood,'wood',0,0,-.142);
 p.box(0,.894,-.286,2.211,.157,.094,wood,'wood',0,0,-.142);
 if(!l)p.box(0,.342,.243,1.651,.038,.055,amber,'lit');
}
const beds=[
 [-9.52,0,19.921,3.61,0],[20.329,0,-7.803,3.62,PI/2],
 [-8.127,DECK,21.184,6.294,0],[20.887,DECK,-6.721,6.348,PI/2],
 [15.342,DECK,14.601,6.45,PI/4],[-19.451,DECK,-2.451,4.802,-PI/2],
 [-16.711,DECK,23.883,2.499,0],[23.612,DECK,-15.729,2.736,PI/2],
 [4.189,DECK,23.671,5.386,0],[23.132,DECK,4.117,4.963,PI/2],
 [-10.27,DECK,-21.831,8.786,PI],[1.751,DECK,-21.954,5.454,PI]
];
export function planting(b,l,x,y,z,w,yaw,seed,group){
 const p=b.at(x,y,z,yaw),random=seeded(seed);
 block(p,'planter',0,0,0,w,1.022,1.381,5,0x479157);
 if(l===2){p.box(0,.58,0,w,1.088,1.291,0x506b4b,'green');return;}
 if(l===1){garden(p,1,0,.007,0,w,seed,group>1);return;}
 p.box(0,.26,0,w,.518,1.343,0xeee7d8,finish('fairface'));
 p.box(0,.526,0,w-.092,.027,1.309,0x493730,'stone');
 for(const side of [-1,1]){
   p.box(0,.504,.621*side,w+.066,.123,.144,0xcbac86,'stone');
   p.box(side*(w*.5-.034),.508,0,.16,.123,1.233,0xcbac86,'stone');
   p.box(0,.086,.671*side,w-.095,.158,.038,denim,'metal');
 }
 const n=Math.max(2,Math.floor(w/1.131)),leaf=leafSurface();
 for(let j=0;j<n;j++){
   const dx=w*((j+.5)/n-.5),bloom=(j+group)%5===1;
   p.put(cookUnderstory(bloom?'hydrangea':'hedge',group%2,bloom&&group<6?1:2),dx,.513,random()*.261-.136,
    w/n*1.228,.982+random()*.497,1.231,0xffffff,leaf,0,random()*6.11);
   if(j%2===1)p.put(cookUnderstory('sedge',0,2),dx-.331,.526,.412,1.33,1.632,1.352,0xffffff,leaf,0,1.263*dx);
 }
 if(group>1)terraceTree(p,0,(group%2?.21:-.22)*w,.479,0,2.78+random()*.637,seed+11);
 if(group>7&&w>4.9)terraceTree(p,1,.274*w,.499,.136,2.886,seed+852);
}

// Front and side soffits use separate boards so the lens reveals real
// thickness at the glass line, even below the diagonal bridge.
function coffers(p,l,width,depth,y){
 p.box(0,y-.063,0,width,.116,depth,0x995534,'wood');
 if(l===2)return;
 for(const sign of [-1,1])p.box(0,y-.151,sign*(depth*.5-.122),width,.072,.103,amber,'lit');
 const n=Math.max(4,Math.round(width/(l?2.651:.849)));
 for(let i=0;i<n;i++){
   const x=width*((i+.5)/n-.5);
   p.box(x,y-.149,0,.091,.113,depth-.042,ink,'metal');
   if(!l&&i%4===3){
     p.rod(x,y-.203,.37,.244,.076,denim,'metal');
     p.rod(x,y-.247,.37,.191,.033,amber,'lit');
   }
 }
}
function deck(b,l){
 b.box(0,.0051,0,51.94,.0101,53.918,0xffffff,finish('granite'));
 slab(b,deckPlan,DECK-.366,.589,porcelain);
 slab(b,deckPlan,DECK-.034,.068,0xe9d7b9,'ceramic');
 for(const [j,[x,z]] of deckPlan.entries()){
   const a=deckPlan[(j+1)%deckPlan.length];
   const {p,w}=pin(b,a,[x,z]);
   p.box(0,DECK-.431,.093,w+.027,.314,.213,indigo,'metal');
   if(l<2){
     p.box(0,DECK-.271,.122,w+.031,.057,.207,sand,'brass');
     p.box(0,DECK-.571,.163,w,.036,.107,amber,'lit');
     if(!l)for(let i=1,n=Math.ceil(w/2.347);i<n;i++)
       p.box((i/n-.5)*w,DECK-.433,.201,.027,.303,.012,ink,'metal');
   }
 }
 const guard=(x1,x2,z1,z2)=>block(b,'estuary.deck',(x1+x2)*.5,DECK-.713,(z1+z2)*.5,x2-x1,.713,z2-z1,6,foam);
 guard(-24.72,9.3,-24.24,9.84);guard(-18.88,9.3,9.84,25.52);
 guard(9.3,25.22,-18.72,10.33);guard(9.3,10.03,10.33,25.52);
 const {p,w}=pin(b,[10.03,25.52],[25.22,10.33]);
 block(p,'estuary.deck',0,DECK-.713,-w*.25,w,.713,w*.5,6,foam);
}
function columns(b,l,y,points){
 const height=y?MALL-DECK-.632:DECK-.671;
 for(const [x,z,yaw] of points){
   const p=b.at(x,y,z,yaw);
   pier(p,l,0,0,0,height,!!y);
   if(l<2)for(const sign of [-1,1]){
     brace(p,[0,height-1.628,0],[sign*1.247,height-.111,0],.143,porcelain,'ceramic');
     if(!l)brace(p,[0,height-1.448,.16],[sign*1.196,height-.092,.16],.037,sand,'brass');
   }
 }
}
function groundMarks(b,l){
 if(l===2)return;
 // Bronze tidal lines are inlaid in the paving instead of floating
 // above it as an alpha decal. Two courses meet at the 45-degree mitre.
 for(const [left,right] of [[[-18.661,24.12],[9.821,24.12]],[[9.821,24.12],[24.083,9.858]],
                             [[24.083,9.858],[24.083,-18.224]]]){
   const {p,w}=pin(b,left,right);
   p.box(0,.014,0,w,.006,.379,0x6e7379,'stone');
   p.box(0,.019,0,w,.004,.051,sand,'brass');
   if(!l)for(let i=1,n=Math.round(w/1.784);i<n;i++)
     p.box((i/n-.5)*w,.022,.001,.037,.006,.36,porcelain,'ceramic');
 }
 const axis=b.at(15.686,0,15.686,PI/4);
 if(!l)for(const k of [-1,1])for(let i=0;i<4;i++)
   axis.box(k*(2.76+i*.076),.015,-.767,.019,.01,6.342,0xc69a63,'brass');
 axis.box(0,.015,-1.183,4.172,.009,1.196,ink,'rubber');
 mark(axis,'mat',0,.024,-1.183,3.717,.91,0,-PI/2);
}
export function terrace(b,l,seed){
 deck(b,l);
 for(const f of flights)flight(b,l,f);
 for(const [a,c] of guardSegments)guard(b,l,a,c);
 for(const [name,x,y,z,yaw,title] of paths)b.anchor(name,x,y,z,yaw,{title});
 for(const spot of seats)seat(b,l,spot);
 for(const [i,a] of beds.entries())planting(b,l,...a,seed+i*19,i);
 columns(b,l,0,[[-15.211,22.968,0],[-3.121,22.968,0],[7.036,22.968,0],
   [10.674,21.811,PI/4],[21.811,10.674,PI/4],[22.724,6.211,PI/2],
   [22.724,-2.887,PI/2],[22.724,-14.564,PI/2],[-21.523,4.751,0],
   [-21.523,-8.592,0],[-21.523,-21.136,0],[-9.388,-21.136,0],[5.331,-21.136,0]]);
 columns(b,l,DECK,[[-13.262,19.441,0],[-2.741,19.441,0],[6.723,19.441,0],
   [8.971,18.462,PI/4],[18.462,8.971,PI/4],[19.241,6.436,PI/2],[19.241,-1.937,PI/2],
   [19.241,-12.634,PI/2],[-18.884,-9.762,0],[-18.884,-19.146,0],[-8.091,-19.146,0],[5.017,-19.146,0]]);
 if(l<2){
   coffers(b.at(-5.45,0,22.048),l,26.82,5.314,5.641);
   coffers(b.at(22.011,0,-5.573,PI*.5),l,26.36,5.231,5.641);
   coffers(b.at(15.176,0,15.176,PI*.25),l,19.436,6.327,5.629);
   for(const [x,z] of [[-11.842,21.861],[1.572,21.861],[11.052,18.18],[18.18,11.052],[21.66,-1.283],[21.66,-12.43],
      [-21.241,-14.542],[3.436,-21.064]])porticoLight(b,x,5.348,z,13.82,8.978);
   for(const [x,z] of [[-11.87,20.441],[2.459,19.449],[11.742,15.231],[18.646,1.953],[19.249,-9.887],[-18.21,-4.234]])
      porticoLight(b,x,11.303,z,14.25,8.783,0xffc186);
 }
 groundMarks(b,l);
}
