import {PI,brace,window,round,block,porticoLight,annulus,arch,shopGlass,finish,channelLetters,glowTube,display,chart,
 DECK,milk,chalk,cloud,alloy,grey,steel,blue,ink,deep,marine,cyan,brass,honey,warm,orange,rust} from './kit.js';
import {patch} from '../waterfront/geometry.js';
import {slab,volume,sides} from '../estuary/forms.js';
import {pot} from '../habitat/life.js';

const hall={l:6.612,r:16.797,b:-12.46,f:4.819,cut:18.874};
function roofPoint(u,v,delta=0){
 const x=5.412+13.219*u+v*(.576*u-.393);
 const z=-13.803+20.417*v-1.194*Math.pow(u,4)*v;
 const h=7.74+.442*u+1.867*u*u+.417*v+.574*v*v-.376*Math.sin(PI*(v+.326*u));
 return [x,h+delta,z];
}
function mainRoof(q,l){
 const n=[16,9,5][l];
 const sheet=(label,rows,cols,fn,direction,c,m)=>{
   const g=patch('仰星厅 / '+label,rows,cols,fn,direction);
   q.put(g,0,0,0,1,1,1,c,m);
 };
 sheet('弧面铝板',n,n,(u,v)=>roofPoint(u,v),[0,1,0],milk,'paint');
 sheet('吊顶',n,n,(u,v)=>roofPoint(u,v,-.492),[0,-1,0],0x836046,'wood');
 for(const k of [0,1]){
   sheet('端头'+k,1,n,(u,v)=>roofPoint(u,k,-.494*v),[0,0,k?1:-1],chalk,'ceramic');
   sheet('外缘'+k,1,n,(u,v)=>roofPoint(k,u,-.494*v),[k?1:-1,0,0],chalk,'ceramic');
   if(l<2){
     sheet('前压边'+k,1,n,(u,v)=>roofPoint(u,k?1.001:-.001,-.299-v*.093),[0,0,k?1:-1],brass,'brass');
     sheet('侧压边'+k,1,n,(u,v)=>roofPoint(k?1.001:-.001,u,-.302-v*.091),[k?1:-1,0,0],brass,'brass');
   }
 }
 const count=l?5:9;
 for(let j=0;j<=count;j++){
   const u=j/count;
   if(!l){
     sheet('卷边'+j,n,1,(k,v)=>roofPoint(u+(k-.5)*.006,v,.036),[0,1,0],grey,'metal');
     const a=roofPoint(u,1,-.51),c=roofPoint(u,.839,-.517);
     brace(q,a,c,.063,blue);brace(q,roofPoint(u,1,-.561),roofPoint(u,.981,-.563),.033,warm,'lit');
   }
 }
 // Deep south transom and the open east ribs carry the roof clear of the
 // exhibition windows. Upper supports begin above head clearance.
 const detail=l===2?3:5;
 for(let j=0;j<=detail;j++){
   const v=.079+j*.841/detail;
   const p=roofPoint(.972,v,-.418),a=[16.516,5.43,p[2]-.443];
   brace(q,a,p,.197,chalk,'ceramic');
   if(!l)brace(q,[16.609,5.177,p[2]-.163],[p[0]+.068,p[1]-.183,p[2]+.238],.043,brass,'brass');
 }
 for(const u of [.149,.42,.671,.917]){
   const edge=roofPoint(u,.967,-.468);
   brace(q,[edge[0]-.524,5.271,3.992],edge,.149,alloy);
 }
 if(l===2)return;
 const curve=l?5:12;
 for(let i=0;i<curve;i++){
   const a=roofPoint(i/curve,.994,-.526),z=roofPoint((i+1)/curve,.994,-.526);
   brace(q,a,z,.036,warm,glowTube());
 }
 if(!l){
   for(let j=0;j<3;j++)for(let k=0;k<4;k++){
     const u=.27+j*.188,v=.183+k*.146;
     sheet('集热玻璃'+j+'.'+k,3,3,(a,t)=>roofPoint(u+a*.169,v+t*.13,.076),[0,1,0],0x253a5a,'glass');
   }
 }
}
function gallery(p,l,w,edge,west=false){
 if(edge&&west)return;
 const n=Math.max(2,Math.round(w/2.383));
 window(p,0,2.571,-.151,w,4.537,.251,0x326070);
 window(p,0,5.961,-.194,w,2.334,.238,0x244766);
 p.box(0,.361,-.099,w,.716,.354,grey,'stone');
 p.box(0,4.22,.113,w,.851,.577,milk,'ceramic');
 p.box(0,4.727,.172,w,.238,.603,ink,'ribs');
 p.box(0,7.217,.013,w,.487,.613,marine,'metal');
 if(l===2)return;
 for(let j=0;j<=n;j++){
   const x=w*(j/n-.5);
   p.box(x,3.753,.049,.167,7.11,.292,alloy,'metal');
   if(!l){
     p.box(x,3.766,.21,.076,6.668,.086,brass,'brass');
     p.box(x,2.878,.193,.291,.12,.139,steel,'metal');
   }
   if(!edge&&j>0&&j<n){
     p.box(x,4.084,.457,.213,6.921,.977,j%2?chalk:cloud,'ceramic',.266);
     if(!l)p.box(x+.123,5.857,.902,.044,2.591,.071,cyan,'lit');
   }
 }
 p.box(0,3.726,.199,w,.088,.283,warm,'lit');
 if(!l)for(let i=0;i<2;i++)p.box(0,1.114+i*1.911,.036,w,.079,.153,ink,'metal');
}
function foyer(p,l,w){
 p.box(0,.287,-.418,w+.116,.571,1.023,grey,'stone');
 p.box(0,4.19,-.146,w+.139,1.37,.658,marine,'ribs');
 p.box(0,4.243,.243,w+.167,1.112,.332,ink,'metal');
 chart(p,'wing',0,4.228,.42,w-.373,1.032);
 window(p,0,6.016,-.147,w+.124,2.774,.252,0x345e72);
 if(l===2){
   window(p,0,1.913,-.163,w,3.451,.212,0x294d6d);return;
 }
 p.plane(0,1.932,.039,w,3.449,0xffffff,shopGlass());
 p.box(0,2.073,-1.761,w+.263,3.867,.298,blue,'ribs');
 display(p,l,'moon',-1.892,2.131,-1.131,1.463,2.293);
 display(p,l,'saturn',1.937,2.131,-1.131,1.463,2.293);
 p.box(0,.823,-.76,1.571,.721,1.068,ink,'ribs');
 p.box(0,1.259,-.741,1.697,.132,1.1,brass,'brass');
 p.put('ball',0,1.928,-.812,.991,.991,.991,marine,'paint');
 p.put(annulus(1,.841),0,1.929,-.807,1.613,.06,1.62,honey,'brass',.352,.016,.426);
 p.box(0,3.577,.651,w+.421,.237,1.547,chalk,'ceramic');
 p.box(0,3.467,1.306,w+.38,.066,.196,warm,'lit');
 for(let j=0;j<=4;j++){
   const x=(j/4-.5)*w;
   p.box(x,3.57,.069,.158,7.085,.427,blue,'metal');
   if(!l)brace(p,[x,3.428,1.402],[x,3.096,.103],.05,brass,'brass');
 }
 p.anchor('light',0,2.671,-.23,0,{color:0xffc77f,power:3.881,reach:3.401});
}
function theatre(b,l){
 const q=b.at(0,DECK,0),f=sides(q,hall);
 slab(q,hall,3.648,7.171,ink,'ribs',-1.96);
 slab(q,hall,7.193,.326,blue,'ribs');
 slab(q,hall,4.637,.131,brass,'brass',.437);
 slab(q,hall,3.991,.219,chalk,'ceramic',.508);
 volume(q,hall,'upland.hall',0,7.566,7,chalk);
 foyer(f.front.p,l,f.front.w);
 for(const key of ['side','edge','west','rear'])gallery(f[key].p,l,f[key].w,key==='edge');
 mainRoof(q,l);
 if(l===2)return;
 const p=f.rear.p;
 p.box(0,3.612,.327,4.116,7.163,.672,ink,'ribs');
 p.box(0,1.733,.657,2.799,3.443,.242,marine,'metal');
 for(const k of [-1,1]){
   p.box(k*1.356,1.718,.809,.142,3.446,.213,alloy,'metal');
   p.box(.112*k,1.512,.819,.062,.752,.152,honey,'brass');
 }
 display(p,l,'optics',.017,4.611,.859,2.377,1.446);
}
function walkway(b,l){
 const p=b.at(1.751,DECK,-1.879),w=10.661,d=7.102;
 block(p,'upland.link',0,0,0,w,6.142,d,7,marine);
 p.box(0,.173,0,w,.351,d+.2,steel,'stone');
 p.box(0,4.337,0,w+.299,.487,d+.489,marine,'metal');
 window(p,0,2.226,-d*.5,w,4.21,.214,0x2d6371);
 const top=patch('浅坂 / 连廊顶',l===2?7:16,1,(u,v)=>[(u-.5)*(w+.322),4.532+1.832*Math.sin(v*PI),3.721*Math.cos(v*PI)],
   (u,v)=>[0,Math.sin(v*PI),Math.cos(v*PI)]);
 p.put(top,0,0,0,1,1,1,0x407087,'glass');
 for(const k of [-1,1]){
   p.box(0,4.674,k*3.746,w+.404,.273,.139,alloy,'metal');
   p.box(0,4.551,k*3.828,w+.455,.071,.051,honey,'lit');
 }
 const count=l===2?2:5;
 for(let j=0;j<=count;j++){
   const x=(j/count-.5)*w;
   p.put(arch(l,.927),x,5.506,0,7.568,1.91,.127,chalk,'ceramic',0,PI/2);
   p.box(x,2.292,-3.594,.166,4.427,.206,brass,'brass');
 }
 const main=p.at(-.322,0,d*.5),span=8.121;
 main.box(0,4.147,2.129,span+.114,1.241,.421,ink,'ribs');
 main.box(0,4.794,2.129,span+.193,.114,.469,brass,'brass');
 main.box(0,3.521,.974,span+.341,.213,2.616,cloud,'ceramic');
 main.box(0,3.441,2.229,span+.424,.146,.319,marine,'metal');
 main.box(0,3.351,2.286,span+.463,.054,.162,warm,'lit');
 if(l===2){
   window(main,0,1.731,-.092,w,3.407,.164,0x2e5967);
   chart(main,'title',0,4.138,2.356,7.781,1.091);return;
 }
 if(!l){
   channelLetters(main,'浅坂天文台',0,4.137,2.475,6.216,.894,.183,milk);
   for(const k of [-1,1])main.rod(k*3.656,4.144,2.396,.128,.122,honey,'lit',PI/2);
 }else chart(main,'title',0,4.139,2.356,7.613,1.082);
 for(const k of [-1,1]){
   main.box(k*3.966,1.817,.037,.236,3.48,.42,marine,'metal');
   main.box(k*4.964,1.813,-.059,.579,3.565,.219,marine,'ribs');
   main.box(k*3.971,1.832,.28,.087,3.18,.061,brass,'brass');
   main.plane(k*3.118,1.895,.058,3.146,3.172,0xffffff,shopGlass());
   main.plane(k*.803,1.741,.169,1.596,3.298,0xffffff,shopGlass());
   main.box(k*1.643,1.778,.164,.138,3.446,.213,brass,'brass');
   main.box(k*.046,1.788,.213,.078,3.399,.071,brass,'brass');
   main.box(k*.812,.364,.224,1.573,.128,.108,alloy,'metal');
   main.rod(k*.193,1.529,.343,.034,1.254,brass,'brass');
   main.box(k*3.926,3.329,1.129,.151,.214,2.246,marine,'metal');
   brace(main,[k*3.896,3.614,2.247],[k*3.896,4.719,.429],.041,grey);
 }
 main.box(0,.024,.777,4.341,.048,1.77,grey,'stone');
 main.box(0,.013,1.913,4.639,.026,.617,chalk,'stone');
 main.box(0,2.178,-4.591,w,4.21,.218,ink,'ribs');
 display(main,l,'stars',0,2.246,-4.197,3.386,3.388);
 for(let k=0;k<4;k++){
   main.box(0,3.887,-.729-k*.849,7.647,.134,.236,brass,'brass');
   if(!l)main.box(0,3.781,-.722-k*.85,6.763,.074,.091,warm,'lit');
 }
 main.box(.119,.804,-2.377,4.696,1.117,.978,marine,'ribs');
 main.box(.119,1.432,-2.362,4.847,.169,1.037,chalk,'stone');
 chart(main,'title',0,.862,-1.873,3.78,.714);
 for(const k of [-1,1]){
   main.box(k*1.477,1.751,-2.386,.266,.456,.148,blue,'metal');
   main.box(k*1.475,1.986,-2.376,.793,.472,.117,deep,'metal',0,0,.179);
   main.box(k*1.475,1.986,-2.307,.696,.398,.061,steel,'metal',0,0,.179);
   pot(main,l,k*3.344,.356,-1.357,1.136,milk);
   display(main,l,k<0?'moon':'saturn',k*3.362,2.141,-3.522,1.52,2.557);
 }
 porticoLight(main,0,3.139,1.772,5.428,5.224);
 main.anchor('light',0,2.521,-1.428,0,{power:4.521,reach:4.261,color:0xffc27e});
}
export function hallAndLink(b,l){
 theatre(b,l);walkway(b,l);
 b.anchor('observatoryEntry',1.429,DECK,4.129,PI,{title:'浅坂天文台 · 观测厅'});
}

