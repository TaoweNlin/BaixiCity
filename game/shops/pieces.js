import {shopKinds,shopKeys} from './signs.js';
import {kit} from './batch.js';
export const palette={silver:0x8e9fb0,nickel:0x566473,dark:0x233038,ink:0x111b24,cream:0xffebbf,pearl:0xe8e4ce,ice:0x9deaff,orange:0xff7018,lit:0xffd58e,green:0x11745c,mint:0x4fffce};
const {silver,nickel,ink,dark,cream,pearl,lit,ice,orange,green,mint}=palette;
const hi=Math.PI*.5;
export function storefront(m,kind){
 const {b,cyl,rod,card,pane,ao,halo,solid}=m,p=shopKinds[kind];
 const hot=parseInt(p.accent.slice(1),16),cool=parseInt(p.trim.slice(1),16),frame=p.frame;
 const full=kind==='mart',w=12,d=9,roofY=full?3.72:3.31,back=full?-8.897:-3.45;
 b(0,-.061,-4.5,12,.128,d,full?0xdddaca:0x796957,full?'tile':'stone');
 b(0,2.25,back,11.96,4.5,.182,p.skin,'stone');
 b(0,4.38,-4.5,w,.24,d,frame,'stone');b(0,roofY+.089,back*.5,11.78,.17,-back,full?pearl:frame,'paint');
 for(const s of [-1,1]){
   b(s*5.91,2.25,-4.5,.18,4.5,d,frame,'stone');
   b(s*5.753,2.25,-.37,.485,4.5,.738,frame,'satin');
   b(s*5.73,1.52,-.045,.366,2.846,.107,p.skin,'satin');
   for(const t of [-1,1])b(s*5.73+t*.153,1.52,.013,.014,2.826,.013,silver,'steel');
   b(s*5.729,.216,-.027,.448,.415,.223,nickel,'satin');
   b(s*5.732,1.552,.028,.046,2.151,.036,cool,'paint',1.4);
   ao(s*5.64,.009,-1,.78,4.1,.47)
 }
 b(0,3.736,-.426,11.54,1.517,1,frame,'satin');
 for(let j=-5;j<=5;j++)b(j*1.059,4.43,.066,1.046,.094,.17,silver,'steel');
 // Recessed glass modules and permanent wall piers.
 for(const s of [-1,1]){
   b(s*3.33,.128,-.13,4.61,.251,.26,frame,'satin');
   b(s*3.33,.247,-.014,4.59,.044,.095,silver,'steel');
   for(const x of [1.082,3.355,5.549]){
    b(s*x,1.542,-.168,.132,2.98,.292,frame,'satin');b(s*x,1.526,-.016,.037,2.98,.028,silver,'steel')
   }
   for(const [x,wide] of [[2.214,2.15],[4.45,2.074]])pane(s*x,1.612,-.152,wide,2.681,.11,0,kind==='noodle'?0xdf855b:0x7396ba);
   b(s*3.32,2.827,-.145,4.45,.081,.21,silver,'steel');
   b(s*3.31,.908,-.095,4.4,.044,.009,hot,'paint',.56)
 }
 b(0,2.984,-.075,11.61,.135,.23,nickel,'steel');
 b(0,2.886,-.168,2.084,.174,.224,frame,'paint');
 if(kind==='mart'){
   b(0,2.748,-.179,2.17,.117,.248,green,'paint');
   card('word3',0,2.75,-.047,1.151,.117,.541);
   b(0,.012,-.159,2.04,.021,.284,silver,'steel');
   b(0,.013,-.91,2.2,.019,1.042,0x364341,'rubber');
   for(let j=-8;j<=8;j++)b(j*.12,.025,-.91,.028,.003,.94,nickel,'rubber')
 }
}
export function marquee(m,kind){
 const {b,card,halo,cyl,rod}=m,p=shopKinds[kind];
 const hot=parseInt(p.accent.slice(1),16),cool=parseInt(p.trim.slice(1),16);
 const warm=kind==='mart'||kind==='noodle';
 b(0,3.791,.159,11.69,1.269,.294,p.frame,'satin');
 for(const s of [-1,1]){
  b(0,3.791+s*.596,.329,11.75,.056,.11,silver,'steel');
  b(0,3.789+s*.529,.347,11.642,.057,.054,s===1?hot:cool,'vinyl',2.6);
 }
 const bw=kind==='mart'?8.33:8.7;
 card('title'+shopKeys.indexOf(kind),-.659,3.773,.357,bw*.717,.99,kind==='mart'?.32:.68);
 for(const x of [-5.252,5.327]){
  b(x,3.78,.312,.602,.969,.082,p.frame,'satin');
  for(let i=-2;i<=2;i++)b(x,3.762+i*.135,.357,.361,.027,.04,hot,'vinyl',1.08)
 }
 card(kind==='cafe'||kind==='sneaker'?kind+'-badge':kind+'-hours',4.247,3.775,.389,1.412,.913,.68);
 halo(-.5,3.84,.422,9.44,1.813,warm?lit:cool,kind==='mart'?.032:.065,false,1);
 // Cantilevered soffit with tie rods and recessed lamps.
 const awning=kind==='mart'?green:p.frame;
 b(0,3.075,.583,11.687,.212,1.502,awning,'satin');
 b(0,2.99,.659,11.63,.076,1.302,ink,'satin');
 b(0,3.113,1.321,11.637,.064,.057,hot,'vinyl',2.53);
 b(0,2.981,1.322,11.69,.018,.047,cool,'vinyl',1.65);
 for(let j=-4;j<=4;j++){
  b(j*1.216,2.953,.749,1.15,.044,.126,nickel,'steel');
  b(j*1.216,2.926,.749,1.107,.019,.097,warm?cream:ice,'ceramic',2.93);
  if(j%2===0)rod([j*1.216,3.42,.287],[j*1.216,3.18,1.22],.037,silver);
 }
 for(const s of [-1,1]){
  const x=s*5.479;
  b(x,3.787,.814,.102,.99,.99,ink,'satin');
  for(const direction of [-1,1])card(kind+'-badge',x+direction*.055,3.787,.814,.967,.967,1.33,direction*hi);
  b(x,3.781,1.304,.063,.953,.042,hot,'paint',1.78)
 }
}
export function slidingLeaf(shared,side){
 const m=kit(shared),{b,card,pane}=m;
 for(const sx of [-1,1]){
   b(sx*.471,1.335,0,.053,2.646,.071,dark,'satin');
   b(sx*.477,1.335,.034,.016,2.634,.018,silver,'steel')
 }
 for(const sy of [.091,2.61])b(0,sy,0,.974,.121,.069,nickel,'steel');
 pane(0,1.349,-.007,.907,2.433,.133);
 b(0,1.064,.017,.932,.192,.012,green,'paint',.21);
 b(0,1.189,.014,.937,.025,.017,orange,'paint',.64);
 card('word2',0,1.077,.027,.86,.117,.5);
 card('mart-badge',0,1.457,.015,.214,.214,.44);
 b(-side*.344,1.129,.057,.029,.61,.09,silver,'steel');
 return m.bake('橘子便利店 · 自动门 '+side,false)
}
export function casework(m,x,z,width,height,depth,col=dark){
 const {b,ao}=m;
 b(x,height*.5,z,width,height,depth,col,'satin');b(x,height+.014,z,width+.05,.036,depth+.033,pearl,'ceramic');
 b(x,.09,z+depth*.5,width,.158,.046,ink,'rubber');ao(x,.015,z,width+.49,depth+.47)
}

export function carton(m,x,y,z,w,h,key,tint=pearl){
 m.b(x,y+h*.5,z,w,h,w*.94,tint,'paint');
 m.card(key,x,y+h*.51,z+w*.477,w*.96,h*.91,.057)
}
export function drink(m,x,y,z,diameter,h,key,tint,can=false){
 const {solid,card}=m;
 if(can){
  solid('tube7',x,y+h*.5,z,diameter,h,diameter,tint,'vinyl');
  solid('bead7',x,y+h*.95,z,diameter*1.027,h*.082,diameter*1.027,silver,'steel');
 }else{
  solid('bead7',x,y+h*.374,z,diameter,h*.749,diameter,tint,'vinyl');
  solid('cap',x,y+h*.826,z,diameter,h*.159,diameter,tint,'vinyl');
  solid('tube7',x,y+h*.952,z,diameter*.641,h*.107,diameter*.641,pearl,'paint')
 }
 card(key,x,y+h*.399,z+diameter*.504,diameter*.88,h*(can?.731:.48),.12)
}
export function stocked(m,x,y,z,w,rows,rng,bottles=true,step=.334,style=0){
 const {b,solid,card}=m,n=Math.floor(w/.181);
 const colors=[0x72acc1,0xb43231,0x396339,0xe88229,0xffce7d,0x6e5793,0xffadb6,0x4c5151];
 for(let r=0;r<rows;r++){
  const h=y+r*step;
  b(x,h,z,w,.027,.389,pearl,'satin');b(x,h,z+.197,w,.049,.035,0x42505d,'satin');
  for(let j=0;j<n;j++){
    const u=x+((j+.5)/n-.5)*(w-.04),v=z+.027+.027*rng();
    const id=(r*5+Math.floor(j/(r%2?3:4))+Math.floor(Math.abs(x)*7)+style*3)%16;
    const base=colors[id%8],H=step*(.596+(id%3)*.047+.036*rng()),D=.131+rng()*.012,h0=h+.013;
    const gap=(j>0&&j<n-1&&rng()<.065);
    if(j%3===1)card('price'+id,u,h,z+.217,.138,.044,.016);
    if(bottles&&r!==2&&!gap){
      drink(m,u,h0,v,D,H,'pack'+id,base,r===3||r===1);
    }else if(r===2&&style>=5||style===9){
      carton(m,u,h0,v,D,H*.6,'pack'+id,base);
      if(j%4!==0)carton(m,u,h0+H*.6,v,D,H*.54,'pack'+id,base)
    }else if(!gap){
      const snack=!bottles&&style<5;
      const width=snack?.156:D;
      if(snack&&r%2){
        b(u,h0+H*.461,v-.02,width,H*.91,.11,base,'fabric',0,0,-.12);
        b(u,h0+H*.879,v-.029,width+.008,.017,.091,0xebc896,'satin');
        card('snack'+id,u,h0+H*.467,v+.036,width*.97,H*.887,.04,0,-.12)
      }else carton(m,u,h0,v,width,H,(snack?'snack':'pack')+id,base)
    }
  }
 }
}

