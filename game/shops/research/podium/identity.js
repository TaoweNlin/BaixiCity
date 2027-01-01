import {PI,TAU,brass,bronze,cream,dark,green,pale,silver,ice,red} from './geometry.js';
const fruitLeaf=[[-.49,-.177],[-.382,.169],[-.08,.418],[.461,.367],[.317,.012],[.061,-.284],[-.357,-.366]];
const pointer=[[-.429,-.431],[.476,0],[-.427,.423],[-.213,0]];
function blade(b,x,c,position=6.567){
 const p=b.at(x,position,1.78),l=b.lod,w=1.573,h=4.811;
 if(l===2){
   p.box(0,0,0,.377,h,w,c.main,'paint');
 }else{
   p.box(0,0,0,.397,h,w,c.dark,'paint');
   for(const k of [-1,1]){
     const Y=k*(h*.5-.226);
     p.box(0,Y,-.682,.24,.197,1.517,c.edge,'metal');
     p.box(0,k*h*.5,0,.484,.121,w+.163,c.edge,'brass');
     p.box(0,0,w*.478*k,.472,h,.088,c.edge,'brass');
     if(!l){
       p.beam([0,Y-k*.582,-.873],[0,Y,.409],.061,c.edge,'brass');
       p.box(0,Y,-1.022,.626,.38,.567,c.trim,'metal');
       p.box(0,0,.809,.123,h-.196,.061,c.lamp,'lit');
     }
   }
 }
 b.canopy(x,position-h*.5,1.774,.463,h+.052,1.69);
 for(const k of [-1,1])p.art(p.kind+'/blade',.213*k,0,0,w-.11,h-.139,0xffffff,k*PI*.5);
}
function fascia(b,x,y,w,c){
 const key=b.kind+'/';
 if(b.lod===2){
   b.art(key+'sign',x,y,.989,w,.952);return;
 }
 b.box(x,y,.91,w+.524,1.126,.242,c.trim,'metal');
 b.art(key+'sign',x,y,1.036,w,1.012);
 for(const k of [-1,1]){
   b.box(x,y+.547*k,1.019,w+.539,.056,.134,c.edge,'brass');
   b.box(x+k*(w*.5+.127),y,1.012,.069,1.094,.141,c.edge,'metal');
 }
}
function clock(p,c){
 const l=p.lod,r=1.773;
 if(l>0){p.badge('atelier/logo',0,0,1.158,1.742);return;}
 p.disc(0,0,.97,r,.203,c.edge,'brass',24);
 p.disc(0,0,1.06,r*.926,.136,c.dark,'paint',l?14:28);
 p.disc(0,0,1.147,r*.816,.065,pale,'quartz',l?14:28);
 p.badge('lamp',0,0,1.182,r*.803,0xddc8a8);
 const count=l?12:48;
 for(let i=0;i<count;i++){
   const a=i*TAU/count,major=l||i%4===0;
   if(!major)p.face(1.309*Math.sin(a),1.31*Math.cos(a),1.187,.037,.047,c.trim,'metal');
   else if(l)p.face(1.231*Math.sin(a),1.231*Math.cos(a),1.192,.094,.237,c.dark,'metal');
   else{
     p.box(1.243*Math.sin(a),1.243*Math.cos(a),1.214,.084,.281,.065,c.main,'paint',0,-a);
     p.face(1.537*Math.sin(a),1.537*Math.cos(a),1.136,.071,.071,c.lamp,'lit');
   }
 }
 for(const [a,d,w,m] of [[-1.07,.837,.109,c.trim],[.866,1.049,.071,c.dark],[2.773,1.176,.038,red]]){
   p.box(.5*d*Math.sin(a),.5*d*Math.cos(a),1.279+.024*a,w,d,.063,m,'metal',0,-a);
 }
 p.disc(0,0,1.382,.119,.117,c.edge,'brass');
 if(!l){
   p.art('atelier/pack0',0,-.644,1.189,.756,.231);
   for(const s of [-1,1]){
     p.box(s*1.86,0,.891,.311,3.837,.289,c.edge,'brass');
     p.box(s*1.862,0,1.052,.093,3.647,.047,c.lamp,'lit');
   }
 }
}
function boutique(b,c,left,right,door){
 const l=b.lod;
 fascia(b,door,4.352,10.774,c);
 b.feature(-9.936,6.942,q=>clock(q,c));
 blade(b,9.883,c);
 const W=12.037;
 b.box(door,3.709,1.751,W,.241,1.637,c.trim,'metal');
 b.box(door,3.812,2.573,W+.278,.204,.149,c.edge,'brass');
 b.canopy(door,3.51,1.761,W+.184,.411,1.684);
 if(l===2)return;
 b.box(door,3.544,1.72,W-.247,.107,1.438,bronze,'wood');
 b.box(door,3.594,2.532,W,.084,.103,c.lamp,'lit');
 for(const k of [-1,1]){
   const X=door+k*(W*.5-.319);
   b.beam([X,3.812,2.493],[X,4.937,.821],.037,c.edge,'brass');
   if(!l){
     b.box(X,3.507,1.663,.136,.146,1.603,c.edge,'metal');
     b.box(X,3.488,2.334,.217,.128,.316,c.lamp,'lit');
   }
 }
 for(const [X,w] of [[-10.774,4.753],[7.126,4.603]]){
   b.face(X,4.302,.938,w,.082,c.edge,'brass');
   for(const k of [-1,1])b.box(X+k*w*.431,4.321,.964,.133,.534,.104,c.edge,'brass',0,.287);
   b.box(X,4.748,.918,w+.232,.062,.146,c.edge,'brass');
 }
 const n=l?5:15;
 for(let k=0;k<n;k++){
   const x=3.491+k*4.682/n;
   b.box(x,6.934,.864,.124,4.162,.384,c.edge,'brass',.184);
 }
 if(!l){
   for(let i=0;i<12;i++){
     const x=door+(i-5.5)*.941;
     b.box(x,3.446,1.761,.071,.111,1.557,c.trim,'metal');
     if(i%2)b.rod(x,3.381,2.237,.107,.044,c.lamp,'lit');
   }
   for(let r=0;r<2;r++){
     const q=b.at(-4.278+r*4.328,6.334,0);
     q.art('atelier/pack'+(2-r),0,-.368,.706,1.141,.979,0xe0d7d1);
     q.box(0,-1.157,.833,3.723,.227,.453,c.wall,'stone');
   }
 }
}
function citrus(p,c){
 const l=p.lod;
 if(l>0){
   p.badge('grocer/logo',0,0,1.134,1.583);
   p.solidShape('fruit.leaf',fruitLeaf,.641,1.41,1.157,1.766,1.02,.043,0x396728,'lit',.128);
   return;
 }
 p.disc(0,0,.971,1.622,.251,pale,'paint',l?14:24);
 p.disc(0,0,1.084,1.384,.133,c.accent,'paint',l?12:24);
 p.badge('lamp',0,0,1.154,1.381,0xf49321);
 for(let j=0;j<9;j++){
   const a=j*TAU/9+.176;
   p.box(.696*Math.cos(a),.696*Math.sin(a),1.174,1.376,.067,.057,cream,'lit',0,a);
 }
 p.disc(0,0,1.209,.211,.109,pale,'ceramic');p.badge('lamp',0,0,1.273,.207,0xffd78a);
 p.solidShape('fruit.leaf',fruitLeaf,.641,1.41,1.224,1.766,1.02,.186,green,'paint',.128);
 if(!l)p.beam([.07,1.162,1.341],[1.123,1.719,1.339],.044,0xd1e26f,'paint');
}
function garden(b,x,w,c){
 b.box(x,5.129,.784,w,.598,.467,c.main,'ceramic');
 b.box(x,5.416,.796,w+.097,.132,.522,c.wall,'stone');
 if(b.lod===2)return;
 const count=b.lod?3:10;
 for(let j=0;j<count;j++){
   const X=x+w*((j+.5)/count-.5),h=.493+.342*Math.sin(j*2.618)*.461;
   b.fruit(X,5.479+h*.388,.825,w/count*1.378,h,.437,j%3===0?0x709b39:green,j*.291);
   if(!b.lod&&j%2===0)b.fruit(X-.118,5.894,.819,w/count*.94,.593,.386,j%4?0x215c39:0x9ac151,-j*.117);
 }
}
function market(b,c,left,right,door){
 const l=b.lod;
 fascia(b,door+.197,4.394,9.184,c);
 blade(b,-9.537,c,6.233);
 b.feature(8.918,6.789,q=>citrus(q,c));
 for(const [start,end] of [[left+.104,-.498],[-.238,4.022],[4.309,right-.143]]){
   const width=end-start,span=l===2?7:l?9:13;
   for(let k=0;k<span;k++){
     const x=start+width*(k+.5)/span,col=k%2?c.wall:c.main;
     if(l>0){
       b.face(x,3.511,1.703,width/span+.003,1.594,col,'textile',0,.332-PI*.5);
       if(l===1)b.face(x,3.475,1.697,width/span+.003,1.594,col,'textile',0,.332+PI*.5);
       b.face(x,3.171,2.451,width/span+.003,.23,col,'textile');
     }else{
       b.box(x,3.511,1.703,width/span+.003,.093,1.594,col,'textile',0,0,.332);
       b.box(x,3.171,2.451,width/span+.003,.23,.068,col,'textile');
     }
   }
   b.canopy((start+end)*.5,3.014,1.688,width,.818,1.617);
   if(l===2)continue;
   for(const x of [start+.166,end-.166]){
     b.beam([x,3.051,.942],[x,3.209,2.368],.037,c.edge,'metal');
     b.beam([x,3.673,.933],[x,3.202,2.376],.049,c.dark,'metal');
     if(!l)b.disc(x,3.763,1.061,.079,.068,c.accent,'brass',8);
   }
   b.box((start+end)*.5,3.112,2.377,width-.173,.067,.061,c.lamp,'lit');
 }
 garden(b,-5.947,5.491,c);garden(b,3.209,4.336,c);
 if(l===2)return;
 for(const x of [-6.921,9.628]){
   b.face(x,4.329,.937,4.718,.117,c.edge,'brass');
   for(let k=-1;k<=1;k++)b.art('grocer/pack'+(k+1),x+k*.819,4.31,.956,.677,.591);
 }
 for(const k of [-1,1]){
   const X=door+.116+3.66*k;
   b.box(X,6.803,.845,.449,3.811,.387,c.main,'ceramic');
   b.box(X,6.981,1.048,.139,3.206,.043,c.edge,'brass');
 }
 if(!l){
   for(let j=0;j<7;j++){
     const x=-3.716+j*1.338;
     b.rod(x,7.927,.803,.034,1.257,c.dark,'metal');
     b.rod(x,7.328,.803,.227,.278,c.accent,'paint');
     b.rod(x,7.172,.803,.194,.082,c.lamp,'lit');
   }
 }
}
function record(p,c){
 const l=p.lod;
 if(l>0){p.badge('lounge/logo',0,0,1.159,1.961);return;}
 p.disc(0,0,.934,1.991,.225,c.accent,'paint',l?14:28);
 p.disc(0,0,1.051,1.857,.123,c.dark,'rubber',l?14:28);
 p.disc(0,0,1.126,.678,.141,c.lamp,'lit',l?12:20);
 if(!l){
   p.ring(0,0,1.134,1.723,.034,.977,c.edge,'metal',32);
   p.ring(0,0,1.135,1.461,.027,.974,0x983d3a,'lit',32);
   p.disc(0,0,1.213,.164,.039,c.trim,'metal');
 }
 if(l<2){
   p.beam([1.552,1.323,1.19],[1.246,.107,1.284],.059,pale);
   p.beam([1.246,.107,1.284],[.682,-.794,1.312],.058,pale);
   p.disc(1.566,1.387,1.25,.164,.211,c.edge,'metal',10);
   p.box(.672,-.793,1.361,.292,.159,.146,c.accent,'paint',0,.928);
 }
}
function discShop(b,c,left,right,door){
 const l=b.lod;
 fascia(b,door+.711,4.384,10.06,c);
 blade(b,9.386,c);
 b.feature(5.661,6.934,q=>record(q,c));
 const w=14.203,x=door+.386;
 b.box(x,3.634,1.744,w,.226,1.476,c.main,'metal');
 b.box(x,3.697,2.518,w+.162,.299,.138,c.accent,'paint');
 b.canopy(x,3.389,1.734,w,.419,1.694);
 if(l===2){
   for(let j=0;j<15;j++)b.face(-11.171+12.933*(j+.5)/15,6.868,.791,.132,1.146+1.792*Math.pow(Math.sin(.787*j+.251),2),j%6?c.lamp:c.accent,'lit');
   return;
 }
 b.box(x,3.537,2.569,w+.243,.056,.067,c.lamp,'lit');
 for(let k=0;k<4;k++)b.art('lounge/pack'+k,4.826+k*.823,4.381,.94,.663,.682);
 b.art('lounge/menu',-10.901,4.378,.939,1.329,.893);
 const n=l?11:29;
 for(let j=0;j<n;j++){
   const X=-11.171+12.933*(j+.5)/n,Y=1.233+1.799*Math.pow(Math.sin(.477*j+.634*Math.cos(.713*j)),2);
   b.box(X,6.868,.838,.112,Y,.143,j%6===0?c.accent:c.lamp,'lit');
   if(!l)b.box(X+.104,6.868,.787,.119,Y+.216,.136,c.trim,'metal');
 }
 if(!l)for(let j=0;j<11;j++)b.box(x+(j-5)*1.308,3.448,1.614,.079,.081,1.116,j%3?c.lamp:c.accent,'lit');
}
function hanger(b,c){
 const market=b.kind==='grocer',radio=b.kind==='lounge';
 const x=market?11.319:radio?-12.188:-11.934,y=market?4.454:3.773;
 const post=b.at(x,y,1.973,PI*.5);
 const r=market?.543:.508;
 b.canopy(x,y-.599,1.761,.243,1.294,1.473);
 if(b.lod===2)return;
 b.box(x,y+.672,1.631,.097,.134,1.724,c.edge,'metal');
 b.box(x,y+.729,1.031,.287,.722,.101,c.trim,'metal');
 if(!b.lod){
   b.beam([x,y+1.129,1.077],[x,y+.723,2.253],.029,c.edge,'metal');
   for(const k of [-1,1])b.rod(x,y+.549,1.974+.231*k,.026,.292,c.edge,'brass',0,0,6);
 }
 post.disc(0,0,0,r+.069,.181,c.trim,'metal',b.lod?8:18);
 for(const k of [-1,1]){
   const p=post.at(0,0,.097*k,k===1?0:PI);
   p.badge(b.kind+'/logo',0,0,.017,r);
   if(!b.lod)p.ring(0,0,.023,r+.044,.05,.943,c.edge,'brass',16);
 }
}
export function signature(b,c,start,end,portal){
 hanger(b,c);
 if(b.kind==='atelier')boutique(b,c,start,end,portal);
 if(b.kind==='grocer')market(b,c,start,end,portal);
 if(b.kind==='lounge')discShop(b,c,start,end,portal);
 if(!b.lod){
   b.light(portal,3.068,1.87,4.467,5.314,b.kind==='lounge'?0xb6ccff:0xffbe79);
   b.light(b.kind==='grocer'?-3.151:b.kind==='atelier'?-6.287:1.677,2.172,1.137,1.534,3.212,b.kind==='lounge'?0x86b9fe:0xffdcc1,'canopy',0);
 }
}
