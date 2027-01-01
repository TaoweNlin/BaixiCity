import {C,pi,qpi,tau,seeded} from './frame.js';
import {bolts,louvre,spine,trim,tube,luminaire} from '../servicewall/kit.js';
export {bolts,louvre,spine,trim,tube,luminaire};
export function frame(f,x,y,z,w,h,t,d,c,m='metal'){
 for(const k of [-1,1]){
   f.box(x+k*(w-t)*.5,y,z,t,h,d,c,m);
   f.box(x,y+k*(h-t)*.5,z,w-2*t,t,d,c,m);
 }
}
export function windowBay(f,x,y,w,h,c=C.edge,mullions=2,sun=false,lit=false){
 const lod=f.lod;
 f.face(x,y,.028,w,h,lit?0xeeb278:0x325369,lit?'bulb':'glass');
 if(lod===2)return;
 const bottom=y-h*.5;
 f.box(x,bottom-.029,.108,w+.231,.126,.216,C.stone,'stone');
 frame(f,x,y,.089,w+.081,h+.07,.073,.112,c);
 f.box(x,y+h*.217,.105,w,.05,.065,c);
 for(let j=1;j<mullions;j++)f.box(x+w*(j/mullions-.5),y,.108,.053,h,.062,c);
 if(sun)f.box(x,y+h*.5+.138,.199,w+.362,.108,.389,c,'metal',0,0,.119);
 if(lod)return;
 if(lit){
   for(let i=0;i<5;i++)f.box(x,y+h*(.412-i*.18),.047,w,.031,.029,C.wood,'wood');
 }else{
   for(let k=0;k<mullions;k++)f.face(x+w*((k+.41)/mullions-.5),y,.038,w*.733/mullions,h*.944,0x4e6c7c,'ribs');
 }
 f.glass(x,y,.065,w,h);
 f.box(x,bottom+.04,.154,w+.125,.031,.084,C.silver,'metal');
 if(sun)for(const k of [-1,1])f.beam([x+k*w*.43,y+h*.5-.174,.029],[x+k*w*.43,y+h*.5+.1,.332],.022,c);
}
export function backDoor(f,x,c,wood=false){
 f.box(x,1.211,.091,1.671,2.414,.159,C.dark,'rubber');
 f.box(x,1.187,.172,1.483,2.284,.066,c,wood?'wood':'paint');
 if(f.lod===2)return;
 f.box(x,2.487,.209,1.997,.107,.408,C.iron,'metal',0,0,.097);
 f.box(x+.487,1.039,.251,.223,.051,.091,C.silver,'metal');
 f.box(x,.158,.223,1.43,.193,.044,C.iron,'metal');
 f.box(x,1.719,.224,.874,.56,.042,C.coal,'metal');
 f.face(x,1.719,.248,.776,.459,C.glass,'grate');
 f.art('site',x,1.069,.213,.387,.287);
 if(!f.lod){
   for(const y of [.394,1.658,2.079])f.rod(x-.738,y,.219,.047,.158,C.silver,'metal');
   f.box(x+.493,1.03,.223,.09,.312,.047,C.edge,'metal');
   f.disc(x+.493,1.08,.281,.036,.064,C.brass,'brass',8);
   f.box(x,.039,.178,1.724,.071,.343,C.stone,'stone');
   luminaire(f,x,2.761,.28,.539);
 }
}
export function condenser(f,x,y,c=C.silk){
 const lod=f.lod,v=f.at(x,y,0);
 v.box(0,0,.255,1.357,.814,.346,c,'paint');
 v.box(0,-.487,.255,1.538,.097,.491,C.iron,'grate');
 if(lod===2)return;
 v.disc(-.173,.017,.436,.338,.03,C.dark,'grate',lod?10:18);
 v.disc(-.173,.017,.468,.087,.047,C.edge,'metal',10);
 v.face(.453,.016,.431,.264,.341,C.iron,'ribs');
 if(lod)return;
 for(let j=0;j<5;j++){
   const a=j*tau/5;
   v.box(-.173+Math.cos(a)*.147,.017+Math.sin(a)*.147,.459,.212,.084,.018,C.iron,'metal',0,a+.3);
   v.box(-.173+Math.cos(a)*.17,.017+Math.sin(a)*.17,.484,.337,.012,.011,C.salt,'metal',0,a);
 }
 for(let j=0;j<3;j++)v.ring(-.173,.017,.484,.194+j*.068,.018,j===2?.934:.961,C.silver,'metal');
 for(const side of [-1,1]){
   v.box(.483*side,-.427,.248,.132,.073,.334,C.coal,'rubber');
   v.beam([.527*side,-.764,.031],[.527*side,-.49,.377],.033,C.edge,'metal');
 }
 v.art('site',.467,.283,.434,.231,.132);
 v.box(.267,0,.432,.018,.809,.022,C.edge,'metal');
}
export function junction(f,x,c=C.silver){
 if(f.lod===2)return;
 f.box(x,1.358,.129,.641,.915,.224,c,'metal');
 f.box(x,1.363,.255,.527,.769,.071,C.edge,'paint');
 f.art('site',x,1.437,.293,.351,.25);
 f.box(x-.211,1.314,.307,.031,.185,.048,C.iron,'metal');
 f.box(x,1.851,.15,.761,.05,.272,C.iron,'metal');
 if(!f.lod){
   for(let k=0;k<4;k++)f.box(x,1.101+k*.036,.298,.275,.014,.016,C.iron,'metal');
   bolts(f,x,1.363,.296,.469,.72,.012,C.silver);
   for(const s of [-1,1])tube(f,[[x+.171*s,.943,.15],[x+.171*s,.629,.115],[x+.19*s,.629,.107],[x+.19*s,.039,.107]],.028,C.iron);
 }
}
export function service(f,{x=0,y=0,w=11,c=C.iron,wood=false,side=1}={}){
 const b=f.at(x,y,0);
 const k=side;
 backDoor(b,-k*w*.23,c,wood);
 if(b.lod===2)return;
 windowBay(b,k*w*.135,1.943,w*.237,1.055,c,3,true);
 louvre(b,k*w*.36,1.357,.226,w*.153,1.84,C.edge,true,.153);
 junction(b,-k*w*.091);
 spine(b,k*w*.464,.082,3.227,.129,.067,c,3);
 tube(b,[[-k*w*.091,1.813,.148],[-k*w*.091,2.84,.11],[k*w*.384,2.84,.097],[k*w*.384,3.21,.11]],.032,C.iron);
 if(!b.lod){
   b.box(-k*w*.39,.601,.143,.893,.772,.277,C.salt,'grate');
   b.box(-k*w*.39,1.021,.168,.984,.066,.315,C.iron,'metal');
   b.box(-k*w*.39,.36,.169,.993,.055,.313,C.iron,'metal');
   for(const k of [-1,1])b.box(k*w*.46,.227,.101,.191,.453,.177,C.iron,'metal');
 }
}
export function roofUnit(f,x,y,z,w=1.7,d=1.328,h=.68,c=C.silver){
 f.box(x,y+h*.5,z,w,h,d,c,'metal');
 if(f.lod===2)return;
 f.box(x,y+.066,z,w+.218,.136,d+.182,C.iron,'metal');
 f.box(x,y+h-.026,z,w+.094,.081,d+.117,C.edge,'metal');
 for(const s of [-1,1])f.face(x,y+h*.529,z+s*(d*.5+.01),w*.841,h*.477,C.oil,'ribs',s<0?pi:0);
 if(f.lod)return;
 for(const k of [-1,1]){
   f.rod(x+k*w*.232,y+h+.046,z,w*.198,.089,C.oil,'grate',0,0,12);
   f.rod(x+k*w*.232,y+h+.109,z,w*.057,.047,C.edge,'metal');
   for(let j=0;j<3;j++)f.box(x+k*w*.232,y+h+.119,z,w*.367,.021,.019,C.salt,'metal',j*pi/3);
 }
}
export function sill(f,x,y,z,w,c){
 f.box(x,y,z,w,.124,.287,c,'metal');
 if(!f.lod)f.box(x,y+.068,z+.023,w+.031,.038,.336,C.silver,'metal');
}
export function display(f,x,y,z,w,h,slot,trimcol=C.brass,lean=0){
 const p=f.at(x,y,z,0,lean);
 p.box(0,0,0,w+.097,h+.093,.062,trimcol,'metal');
 p.box(0,0,.034,w+.028,h+.032,.027,C.coal,'rubber');
 p.art(slot,0,0,.052,w,h);
}
export function insetDoor(f,x,z,w,c,handle=C.brass,base=.077,h=2.573){
 const y=base+h*.5;
 f.box(x,base*.5,z+.04,w+.146,base,.296,C.salt,'stone');
 frame(f,x,y,z,w,h,.102,.17,c);
 f.box(x,y,z+.008,.123,h,.156,c,'metal');
 if(f.lod!==2){
   f.glass(x,y,z-.013,w-.12,h-.12);
   for(const k of [-1,1]){
     const u=x+k*w*.241;
     f.box(u,base+.189,z+.021,w*.463,.314,.067,c,'paint');
     f.box(u,base+1.042,z+.029,w*.463,.066,.093,c,'metal');
     f.rod(x+k*.184,base+1.087,z+.166,.025,.487,handle,'metal');
     if(!f.lod){
       for(const v of [.89,1.286])f.box(x+k*.184,base+v,z+.117,.053,.043,.129,handle,'metal');
       f.face(u,base+1.343,z+.007,w*.347,.025,C.cream);
       f.face(u,base+1.415,z+.008,w*.347,.014,C.cream);
     }
   }
 }else f.face(x,y,z-.021,w,h,C.glass,'glass');
}
export function board(f,x,z,key,color=C.wood){
 const p=f.at(x,0,z,-.161);
 p.box(0,.69,0,.694,1.141,.081,color,'wood',0,0,.078);
 const mark=p.at(0,.704,.064,0,0,.078);
 mark.art(key,0,0,0,.594,.993);
 for(const s of [-1,1]){
   p.beam([s*.293,.014,.078],[s*.293,1.337,-.067],.037,color,'wood');
   p.beam([s*.293,.012,-.371],[s*.293,1.337,-.052],.031,color,'wood');
 }
 p.box(0,1.321,-.041,.751,.076,.087,color,'wood');
}
export function bulb(f,x,y,z,r=.124,tint=C.light){
 f.rod(x,y+r*1.029,z,r*.569,r*.661,C.brass,'brass');
 f.ball(x,y,z,2*r,2*r,2*r,tint,'bulb',0,0,0,8);
}
export function pendant(f,x,y,z,stem=.337,c=C.oil){
 if(f.lod===2)return;
 f.rod(x,y+stem*.5,z,.019,stem,C.dark,'metal',0,0,5);
 f.cone(x,y,z,.118,.189,2.174,c,'paint',10);
 f.rod(x,y-.093,z,.217,.041,C.cream,'bulb',0,0,10);
}

