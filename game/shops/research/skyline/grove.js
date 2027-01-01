import {PI,seeded,ivory,pearl,gold,silver,smoke,navy,black,warm,frost,round,window,curtain,brace,lobby,antenna,garden,equipment} from './kit.js';
import {flare} from './forms.js';
const jade=0x2c9888,verdigris=0x226361,blue=0x1c404b,alloy=0xa2bfb9;
const floor=3.78;
// Centre, underside and storeys of each office stack. Open transfer storeys
// are occupied by gardens and a visible truss rather than another glass box.
const stages=[
 [-.77,-.62,9.657,5,37.45,30.08,-1],
 [-4.16,-2.75,32.821,4,30.83,27.832,-1],
 [2.97,-3.82,52.338,5,30.41,24.047,1],
 [-1.36,-1.136,75.69,4,25.68,21.24,-1],
 [2.16,-2.373,95.188,3,20.531,15.873,1]
];
function leafMark(b,x,y,z,k){
 const p=b.at(x,y,z);
 for(const s of [-1,1]){
   const dots=[[0,-.78,0],[s*.847,.017,0],[s*.79,.763,0],[.04,.207,0],[0,-.78,0]];
   for(let i=1;i<dots.length;i++){
     const src=dots[i-1].map(n=>n*k),to=dots[i].map(n=>n*k);
     brace(p,src,to,.063*k,s<0?frost:0x84df97,'lit');
   }
 }
}
function atrium(b,l,seed){
 round(b,l,0,.474,-.66,42.96,.941,34.192,0xaac1c1,'stone',.099);
 round(b,l,0,4.485,-.788,41.717,7.964,32.644,blue,curtain(),.099);
 round(b,l,0,8.994,-.592,44.41,1.312,35.783,ivory,'ceramic',.099);
 round(b,l,0,8.328,-.592,44.612,.215,36.118,jade,'metal',.099);
 // An offset arrival portico and branching, outboard piers.
 b.box(-4.87,6.71,17.533,25.683,.811,6.55,ivory,'ceramic');
 b.box(-4.87,6.273,17.533,25.254,.173,6.236,blue,'ribs');
 b.box(-4.87,6.661,20.84,25.513,.207,.104,frost,'lit');
 lobby(b,l,-4.32,.018,16.363,13.961,7.19,alloy);
 for(const i of [-1,1]){
   const x=-4.766+i*8.746;
   const pivot=[x,.234,19.162];
   for(const sign of [-1,1])brace(b,pivot,[x+sign*2.417,6.447,19.895],.273,pearl,'ceramic');
   b.rod(x,.473,19.162,.52,.941,smoke,'metal');
 }
 for(let j=0;j<7;j++){
   const x=9.23+1.257*j;
   b.box(x,4.632,15.894,.382,7.461,.823,verdigris,'metal',-.267);
   if(!l)b.box(x-.1,4.659,16.346,.057,7.341,.174,pearl,'metal',-.267);
 }
 b.box(13.08,4.394,16.551,5.843,5.733,.451,blue,'ribs');
 leafMark(b,13.08,4.519,16.859,2.334);
 if(l<2){
   for(const s of [-1,1]){
     const side=b.at(s*20.941,0,-.591,s*PI*.5);
     for(let j=-5;j<=5;j++)side.box(j*2.236,4.338,.091,.207,7.944,.621,silver,'metal');
     garden(side,l,0,.033,1.137,18.367,seed+31*s,false);
   }
   garden(b,l,13.063,.099,18.19,8.61,seed+871);
   garden(b,l,-18.553,.067,16.731,4.202,seed+672);
   if(!l)for(let j=-6;j<=6;j++)b.box(-4.87+j*1.876,6.156,17.77,.118,.164,5.682,alloy,'metal');
 }
}
function shafts(b,l){
 // Lift core is continuous through every planted void. Its outer fins
 // run to equipment height and remain legible from the rear skyline.
 b.box(3.271,55.313,-5.661,10.751,109.982,9.137,0x324449,'ribs');
 b.box(3.183,59.002,-11.247,7.59,101.268,3.571,0x1b3039,'metal');
 for(let s=-1;s<=1;s+=2){
   const x=3.298+s*3.294;
   b.box(x,59.216,-13.017,.78,100.967,1.87,ivory,'ceramic');
   b.box(x+s*.056,59.212,-14.002,.194,100.837,.224,verdigris,'metal');
 }
 if(l<2){
   for(let j=0;j<12;j++){
     const y=11.131+j*8.101;
     b.box(3.347,y,-13.124,5.902,.283,.367,silver,'metal');
     if(j%3===1)b.box(3.347,y+.247,-13.182,4.716,.117,.241,frost,'lit');
   }
   b.box(3.31,64.241,-13.461,.106,85.671,.136,jade,'metal');
 }
}
function office(b,l,seed,spec,tint,index){
 const [x,z,y,n,w,d,s]=spec,H=n*floor,top=y+H;
 const p=b.at(x,y,z),stone=index%2===0?ivory:pearl;
 round(p,l,0,H*.5,0,w,H,d,tint,curtain(),.094);
 round(p,l,0,.223,0,w+1.631,.55,d+1.557,stone,'ceramic',.094);
 round(p,l,0,H-.069,0,w+1.712,.632,d+1.744,stone,'ceramic',.094);
 round(p,l,0,H-.478,0,w+1.427,.198,d+1.533,verdigris,'metal',.094,false);
 for(const side of [-1,1]){
   const j=p.at(0,0,d*.5*side,side<0?PI:0);
   // Vertical sun-control blades. Their projection angle changes with
   // orientation, and service elevations retain the same structural rhythm.
   const step=l===0?1.63:l===1?2.732:5.92;
   const count=Math.max(3,Math.ceil((w-5.63)/step));
   for(let i=0;i<=count;i++){
     const px=(w-6.13)*(i/count-.5);
     const accent=i%4===0||i===count;
     const angle=side*(.27+.299*Math.sin(2.331*i+.29*index));
     j.box(px,H*.5,.477,accent?.381:.198,H-.87,accent?1.197:.816,accent?pearl:alloy,'metal',angle);
     if(!l&&accent)j.box(px+.143,H*.5,.921,.073,H-.941,.174,jade,'metal',angle);
   }
   if(l<2)for(let i=1;i<n;i++){
     j.box(0,i*floor,.154,w-4.151,.123,.358,smoke,'metal');
     if(!l)j.box(0,i*floor+.198,.09,w-5.462,.058,.25,silver,'metal');
   }
 }
 const flank=p.at(s*w*.5,0,0,s*PI*.5);
 flank.box(0,H*.5,.407,3.273,H-.45,.941,blue,'ribs');
 flank.box(0,H*.5,.913,.496,H-.76,.173,jade,'metal');
 if(l<2)for(const k of [-1,1]){
   flank.box(k*1.631,H*.5,.732,.337,H-.438,.784,pearl,'ceramic');
   if(!l){
     for(let j=0;j<7;j++)flank.box(k*(2.177+j*.349),H*.5,.389,.091,H-.76,.892,alloy,'metal',k*.438);
   }
 }
 // Cantilevered planted ledge. The upper blocks retract on alternating sides.
 const extra=index===0?1.717:index===1?2.29:2.664;
 const q=p.at(s*.375,H+.318,0);
 const width=w+extra+1.611;
 q.box(0,0,0,width,.373,d+3.132,0x8a9c91,'concrete');
 q.box(0,-.234,d*.5+1.642,width,.434,.223,ivory,'ceramic');
 q.box(0,.22,d*.5+1.698,width,.128,.274,verdigris,'metal');
 if(index===1||index===3)q.box(0,-.364,d*.5+1.777,width-.244,.105,.123,frost,'lit');
 if(l<2){
   for(const k of [-1,1]){
     const t=q.at(0,0,k*d*.5,k<0?PI:0);
     garden(t,l,0,.193,.731,w-1.337,seed+index*117+k,true);
     if(!l){
       t.box(0,1.229,1.451,w-.41,.094,.112,smoke,'metal');
       const count=Math.floor(w/1.717);
       for(let j=0;j<=count;j++)t.box((w-.57)*(j/count-.5),.781,1.451,.051,.923,.081,silver,'metal');
     }
   }
   const side=q.at(s*(width*.5-1.069),0,0,s*PI*.5);
   garden(side,l,0,.192,0,d-2.12,seed+250*index);
 }else{
   q.box(0,.652,d*.5+.796,w-.608,.961,1.376,0x335829,'green');
   q.box(s*(width*.5-.932),.774,0,1.441,1.179,d-.581,0x476643,'green');
 }
 if(index<stages.length-1){
   const next=stages[index+1],upper=next[2]-top;
   const centreX=(next[0]+x)*.5,centreZ=(next[1]+z)*.5;
   const W=Math.min(w,next[4]),D=Math.min(d,next[5]);
   window(b,centreX,top+upper*.5,centreZ,W*.636,upper-.268,D*.636,0x375459);
   for(const side of [-1,1]){
     const knot=[centreX+side*W*.254,top+.463,centreZ+D*.416];
     for(const direction of [-1,1]){
       brace(b,knot,[knot[0]+direction*2.263,next[2]+.11,knot[2]+.387],.271,ivory,'ceramic');
     }
   }
   for(const face of [-1,1]){
     for(let j=-1;j<=1;j++){
       const at=x+j*(w*.31);
       const aim=next[0]+j*(next[4]*.269);
       const p0=[at,top+.287,z+face*d*.321];
       const p1=[aim,next[2]+.138,next[1]+face*next[5]*.341];
       brace(b,p0,p1,.346,pearl,'ceramic');
       if(l<2)brace(b,[at+1.81,top+.173,p0[2]],p1,.113,verdigris,'metal');
     }
   }
 }
}

function peak(b,l){
 // The split aerodynamic crown, a service bridge, and the inclined solar
 // canopy break the roofline without hiding the visible mechanical plant.
 const crown=flare('云庭',[[0,-.5,.5],[.386,-.5,.464],[.842,-.487,.041],[1,-.447,-.334]]);
 b.put(crown,7.51,99.43,-2.71,5.57,18.57,2.393,ivory,'ceramic');
 b.put(crown,4.882,99.43,-2.71,1.331,18.426,2.591,jade,'metal');
 b.put(crown,-3.638,100.9,-2.81,4.881,13.994,2.041,alloy,'metal',0,PI);
 b.box(2.61,110.347,-6.68,11.474,.414,7.74,smoke,'metal');
 b.box(2.493,111.787,-6.729,10.237,2.679,6.74,0x18364b,'ribs');
 b.box(2.331,113.267,-6.678,10.738,.39,7.11,silver,'metal');
 b.box(1.14,112.667,2.723,22.074,.528,7.013,0x2d4857,'glass',0,.221);
 b.box(1.14,112.589,6.257,22.29,.549,.236,ivory,'ceramic',0,.221);
 b.box(1.04,112.278,6.299,22.177,.096,.271,frost,'lit',0,.221);
 if(l<2){
   for(let j=-5;j<=5;j++){
     const x=1.14+j*2.023;
     b.box(x,112.969+j*.454,2.733,.092,.182,7.217,silver,'metal');
   }
   for(const s of [-1,1]){
     brace(b,[3.,107.041,1.768],[1.14+s*8.26,112.084+s*1.76,4.426],.306,alloy,'metal');
   }
   equipment(b,l,-3.95,107.221,-6.237,5.021,4.51);
   antenna(b,l,6.328,113.391,-8.17,4.41);
 }
}
function lattice(b,l){
 // The outboard load paths remain continuous across the open transfer floors.
 // Exposed V-trusses are visible even at the oblique end of a street.
 const legs=[
   [[18.73,.293,14.513],[18.27,9.7,15.892],[17.679,28.844,16.381],[12.651,48.327,13.142],
    [17.09,71.736,10.017],[11.733,91.412,11.439],[11.877,107.166,6.897],[9.582,114.623,5.851]],
   [[20.79,.233,5.881],[20.749,9.721,5.694],[19.442,28.74,4.851],[13.458,48.4,4.313],
    [19.513,71.713,3.71],[13.117,91.318,4.081],[13.092,107.311,1.033],[9.721,113.725,.311]]
 ];
 for(let j=0;j<2;j++){
   const line=legs[j];
   for(let i=1;i<line.length;i++){
     const a=line[i-1],q=line[i];
     brace(b,a,q,.496,pearl,'ceramic');
     if(l<2){
       brace(b,[a[0]+.446,a[1],a[2]+.334],[q[0]+.446,q[1],q[2]+.334],.129,j===0?jade:blue,'metal');
       b.box(q[0],q[1],q[2],1.446,.566,1.483,verdigris,'metal');
     }
   }
 }
 for(let i=1;i<legs[0].length-1;i++){
   const a=legs[0][i],q=legs[1][i],tip=legs[(i+1)%2][i+1];
   brace(b,a,q,.277,ivory,'ceramic');
   brace(b,legs[i%2][i],tip,.276,alloy,'metal');
   if(!l){
     const other=legs[i%2][i+1];
     brace(b,legs[(i+1)%2][i],other,.098,jade,'metal');
   }
 }
 for(let i=0;i<2;i++){
   const root=legs[i][0];
   b.box(root[0],.556,root[2],1.462,1.112,1.51,smoke,'metal');
 }
}
export function grove(b,l,seed){
 const rnd=seeded(seed+533);
 const tint=rnd.pick([0x32748b,0x266d6b,0x45808c]);
 atrium(b,l,seed);
 shafts(b,l);
 for(let j=0;j<stages.length;j++)office(b,l,seed,stages[j],tint,j);
 peak(b,l);
 lattice(b,l);
}
