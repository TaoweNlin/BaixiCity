import {PI,TAU,seeded,ivory,pearl,silver,gold,smoke,navy,black,sea,warm,windowGlass,curtain,round,ring,drum,brace,garden,equipment,antenna,compass,lobby} from './kit.js';
import {flare} from './forms.js';
const brass=0xc69455,truffle=0x705340,cream=0xf5e6ca;

function podium(b,l,seed,tint){
 const r=seeded(seed+73);
 round(b,l,0,.47,-1.61,52.27,.94,35.26,0xa8a5a2,'stone');
 round(b,l,0,3.43,-1.61,51.78,5.636,34.841,tint,curtain());
 round(b,l,0,6.481,-1.55,54.164,.732,36.951,ivory,'ceramic');
 round(b,l,0,7.01,-1.51,53.77,.331,36.637,brass,'brass');
 round(b,l,0,9.117,-1.637,49.451,3.962,31.4,0x254858,curtain());
 round(b,l,0,11.201,-1.485,53.553,.49,35.967,cream,'ceramic');
 round(b,l,0,11.541,-1.517,53.146,.234,35.683,smoke,'metal');
 if(l<2){
   round(b,l,0,6.056,-1.55,53.207,.208,36.374,navy,'metal');
   round(b,l,0,6.921,-1.55,54.203,.097,36.989,warm,'lit');
   round(b,l,0,10.792,-1.485,53.27,.33,35.534,navy,'metal');
   for(const k of [-1,1]){
     const p=b.at(0,0,k*16.013-1.61,k<0?PI:0);
     for(let j=-5;j<=5;j++){
       const x=2.14*j;
       p.box(x,9.171,.07,.142,3.871,.693,j%3===0?brass:ivory,'metal');
       if(Math.abs(j)>2)p.box(x,3.58,1.614,.199,5.262,.664,pearl,'metal');
     }
     garden(p,l,0,11.678,.318,16.72,seed+19*k);
     const q=b.at(k*25.962,0,-1.61,k*PI*.5);
     for(let j=-4;j<=4;j++){
       q.box(1.87*j,3.49,.07,.178,5.712,.801,ivory,'ceramic');
       if(!l)q.box(1.87*j,3.461,.481,.064,5.593,.052,brass,'brass');
     }
   }
   for(const k of [-1,1]){
     for(let j=0;j<7;j++){
       const a=(j+.5)*PI/14;
       for(const face of [-1,1]){
         const x=k*(13.117+12.863*Math.sin(a)),z=face*(8.841+8.766*Math.cos(a))-1.61;
         b.rod(x,3.496,z,.146,5.372,j%3===0?gold:ivory,'metal');
       }
     }
     garden(b,l,k*14.714,.051,17.033,7.73,seed+133*k);
     const porch=b.at(k*16.4,0,15.66,k*.211);
     for(let i=0;i<3;i++){
       porch.box((i-1)*1.387,3.42,.191,.063,4.472,.071,r()>.49?warm:gold,'lit');
     }
   }
 }
 lobby(b,l,0,.043,16.359,10.8,6.014,brass);
 round(b,l,.043,5.078,18.331,15.74,.656,6.129,cream,'ceramic',.363);
 round(b,l,.043,4.735,18.331,15.277,.274,5.861,brass,'brass',.363);
 if(l<2){
   for(const side of [-1,1]){
     const start=[side*5.488,.166,19.985];
     for(const p of [4.103,6.587])brace(b,start,[side*p,4.713,19.844],.147,silver);
     b.rod(start[0],.287,start[2],.419,.574,navy,'metal');
     if(!l)for(let j=0;j<3;j++)b.box(side*3.647,4.544,17.56+j*.77,4.378,.077,.114,warm,'lit');
   }
   compass(b,1,0,8.922,14.918,1.45);
 }
}
function guestFloors(b,l,side,tint){
 const west=side<0,span=west?19.625:18.187,depth=west?24.26:22.156;
 const p=b.at(side*(west?13.817:14.223),0,west?-2.75:.248,side*.048);
 const sections=west?[7,5,4]:[6,5,3];
 let y=11.61,total=0;
 for(let band=0;band<3;band++){
   const floors=sections[band],height=3.78*floors;
   const width=span-band*1.246,d=depth-band*1.37;
   const q=p.at(-side*band*.436,0,-.211*band);
   round(q,l,0,y+height*.5,0,width,height,d,tint,curtain(),.355);
   for(let floor=0;floor<floors;floor++,total++){
     const t=y+3.78*floor;
     const balcony=total%4===1||total%4===2;
     if(l===2&&floor!==0)continue;
     const lip=balcony?1.78:1.144;
     round(q,l,0,t+.223,0,width+lip,.43,d+lip,ivory,'ceramic',.355);
     if(l===0||l===1&&floor===0){
       round(q,l,0,t-.119,0,width+lip-.32,.229,d+lip-.32,navy,'metal',.355);
       round(q,l,0,t+.525,0,width+lip-.133,.104,d+lip-.133,gold,'brass',.355,false);
     }
     if(!l&&balcony){
       round(q,l,0,t+.944,0,width+lip-.339,.777,d+lip-.339,0x38607b,'glass',.355,false);
       round(q,l,0,t+1.383,0,width+lip-.298,.117,d+lip-.298,silver,'metal',.355,false);
     }
     if(l<2){
       const back=q.at(0,t,0,side*PI*.5);
       for(let k=-1;k<=1;k++){
         back.box(k*1.741,2.146,width*.5+.041,.101,3.353,.163,smoke,'metal');
       }
     }
   }
   round(q,l,0,y+height-.173,0,width+1.91,.5,d+1.815,cream,'ceramic',.355);
   if(l<2){
     round(q,l,0,y+height+.122,0,width+1.812,.1,d+1.708,warm,'lit',.355,false);
     for(const sign of [-1,1]){
       const edge=q.at(0,0,sign*d*.5,sign<0?PI:0);
       for(const f of [-1,0,1]){
         const x=f*width*.136;
         edge.box(x,y+height*.5,.214,.167,height-.28,.588,brass,'brass');
         if(!l)edge.box(x+.266,y+height*.5,.146,.041,height-.37,.357,pearl,'metal');
       }
       const wrap=q.at(0,0,0,sign*PI*.5);
       for(const j of [-1,1]){
         wrap.box(j*d*.126,y+height*.5,width*.5+.544,.663,height-.23,1.334,ivory,'ceramic');
         if(!l)wrap.box(j*d*.126,y+height*.5,width*.5+1.241,.149,height-.277,.074,brass,'brass');
       }
     }
   }
   y+=height;
 }
 // The continuous windward blade climbs past the staggered balcony bands.
 const peak=west?81.441:70.428;
 const fin=flare('迎风',[[0,-.446,.338],[.174,-.46,.439],[.57,-.356,.496],[.811,-.423,.364],[.967,-.493,.018],[1,-.494,-.253]]);
 const spanY=peak-10.84;
 const arm=p.at(side*(span*.5+.98),10.84,0,-side*PI*.5);
 for(const k of [-1,1]){
   arm.put(fin,k*2.267,0,0,2.571,spanY,1.327,cream,'ceramic');
   if(l<2){
     arm.put(fin,k*2.267-.286,0,-.716,1.776,spanY*.991,.172,brass,'brass');
     arm.box(k*1.618,spanY*.417,-.83,.122,spanY*.826,.112,warm,'lit');
   }
 }
 const top=p.at(-side*1.163,0,-.422);
 round(top,l,0,y+1.532,0,span-3.3,3.041,depth-3.88,0x234258,curtain(),.354);
 round(top,l,0,y+3.297,0,span-1.3,.497,depth-1.78,ivory,'ceramic',.359);
 if(l<2){
   round(top,l,0,y+3.646,0,span-1.42,.171,depth-1.871,brass,'brass',.359,false);
   garden(top,l,0,y+3.751,5.76,9.882,733+(west?13:1));
   equipment(top,l,1.3,y+3.653,-1.7,6.43,4.87);
   equipment(top,l,-3.1,y+3.653,-5.96,3.61,3.45);
 }
 if(west){
   drum(top,l,0,77.869,-.31,11.348,4.881,11.348,0x365c76,curtain());
   ring(top,l,0,80.376,-.31,15.783,.653,15.783,ivory,'ceramic',.61);
   ring(top,l,0,80.804,-.31,15.446,.164,15.446,warm,'lit',.93,false);
   for(let j=0;j<(l===2?6:12);j++){
     const a=TAU*j/(l===2?6:12);
     const x=Math.sin(a),z=Math.cos(a);
     brace(top,[x*4.892,75.387,z*4.892-.31],[x*7.433,80.361,z*7.433-.31],.117,brass,'brass');
   }
   antenna(top,l,-1.74,80.4,-1.55,7.6);
   if(l<2)compass(top,1,0,77.71,5.722,1.683);
 }else{
   ring(top,l,.294,68.351,0,13.678,.532,12.891,brass,'brass',.69);
   ring(top,l,.294,68.708,0,13.773,.227,12.958,warm,'lit',.944,false);
   if(l<2)antenna(top,l,2.133,66.,-3.,6.53);
 }
}
function skywalk(b,l,tint){
 const y=53.662;
 ring(b,l,0,y,0,54.6,1.291,35.175,ivory,'ceramic',.735);
 ring(b,l,0,y-.816,0,54.147,.435,34.667,navy,'metal',.754);
 ring(b,l,0,y+2.59,0,53.816,4.15,34.64,tint,curtain(),.782,false);
 ring(b,l,0,y+4.88,0,55.12,.664,35.683,cream,'ceramic',.745);
 ring(b,l,0,y+5.382,0,54.788,.353,35.41,gold,'brass',.757);
 if(l<2){
   ring(b,l,0,y+.772,0,54.655,.208,35.231,warm,'lit',.742,false);
   ring(b,l,0,y+4.465,0,54.54,.172,35.154,gold,'brass',.751,false);
   const count=l===1?28:58;
   for(let j=0;j<count;j++){
     const a=TAU*j/count,dx=Math.sin(a),dz=Math.cos(a);
     const k=b.at(27.044*dx,0,17.364*dz,a);
     k.box(0,y+2.597,0,.191,3.846,.294,j%3===0?gold:ivory,'metal');
     if(!l){
       brace(b,[20.41*dx,y+5.611,13.182*dz],[27.581*dx,y+5.611,17.831*dz],.057,smoke);
       if(j%2===0)k.box(0,y-.047,.207,.097,.96,.08,smoke,'metal');
     }
   }
 }
 // Four independent suspension fans frame the central negative space.
 for(const side of [-1,1])for(const end of [-1,1]){
   const high=side<0?78.94:68.744;
   const p=[side*13.228,high,end*(side<0?10.094:9.58)-1.28];
   brace(b,[side*14.251,59.1,end*12.556],p,.297,ivory,'ceramic');
   for(const factor of l===2?[.231,.553]:[.094,.244,.453,.621]){
     const x=27.129*factor*side,z=17.721*Math.sqrt(1.-factor*factor)*end;
     brace(b,p,[x,y+5.462,z],l===2?.117:.067,silver);
     if(!l)b.rod(x,y+5.721,z,.181,.426,gold,'brass');
   }
 }
 drum(b,l,3.484,y+2.781,15.504,6.944,4.77,6.941,tint,curtain());
 drum(b,l,3.484,y+5.39,15.504,7.37,.607,7.37,ivory,'ceramic');
 drum(b,l,3.484,y-.219,15.504,7.321,.955,7.321,smoke,'metal');
 if(l<2){
   ring(b,l,3.484,y-.793,15.504,7.245,.214,7.245,warm,'lit',.89);
   compass(b,1,3.484,y+2.436,19.13,1.443);
 }
}
export function halo(b,l,seed){
 const r=seeded(seed+713);
 const tint=r.pick([0x327693,0x317f8e,0x28698a]);
 podium(b,l,seed,tint);
 guestFloors(b,l,-1,tint);
 guestFloors(b,l,1,0x426577);
 skywalk(b,l,0x48869b);
}
