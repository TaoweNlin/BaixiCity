// More display pieces. All meshes go through the same static opaque / print /
// glass / ambient batches as the rest of the store, including the close props.
import {palette} from './pieces.js';
const {silver,nickel,dark,ink,pearl,cream,lit,orange,ice,mint}=palette;
const half=Math.PI*.5;
const acid=0xbee941,violet=0xa470ff,pink=0xff449b,aqua=0x46e3ff;

export function prizeMachine(m,x,z,tint=0x513577){
 const {b,solid,rod,card,pane,halo,ao}=m;
 // Winning chute, control deck and guide rails.
 b(x,.432,z,1.111,.821,.861,0x292042,'satin');
 b(x,.099,z,1.159,.146,.899,ink,'rubber');
 b(x,.496,z+.436,.667,.394,.042,ink,'rubber');
 b(x,.512,z+.459,.544,.289,.035,tint,'satin');
 card('arcade-badge',x,.533,z+.483,.304,.245,.391);
 b(x,.897,z,1.167,.091,.918,tint,'satin');
 b(x,1.478,z-.427,1.079,1.127,.111,0x24193c,'satin');
 card('poster4',x,1.511,z-.359,.639,.941,.21);
 for(const s of [-1,1]){
  b(x+.538*s,1.444,z,.066,1.155,.894,tint,'satin');
  b(x+.538*s,1.512,z+.448,.045,1.174,.043,s<0?pink:aqua,'vinyl',1.342);
  b(x+.299*s,1.923,z,.044,.047,.791,silver,'steel');
  b(x+.513*s,.727,z+.449,.042,.259,.045,ice,'paint',.68);
 }
 b(x,.811,z+.498,.673,.092,.237,ink,'satin');
 solid('tube6',x+.169,.921,z+.491,.033,.147,.031,silver,'steel');
 solid('egg',x+.169,1.001,z+.491,.102,.102,.102,pink,'vinyl',.497);
 solid('tube8',x-.139,.872,z+.499,.104,.063,.104,acid,'vinyl',.387);
 b(x,2.096,z,1.163,.223,.945,tint,'satin');
 card('arcadeMix',x,2.091,z+.476,1.078,.197,.582);
 b(x,1.981,z+.332,1.009,.026,.042,cream,'paint',1.649);
 pane(x,1.477,z+.419,.995,1.003,.17);
 b(x,1.891,z-.093,.803,.052,.106,silver,'steel');
 b(x+.106,1.829,z-.079,.228,.103,.168,nickel,'satin');
 rod([x+.115,1.821,z-.058],[x+.115,1.556,z-.058],.021,ink,'rubber');
 solid('tube8',x+.115,1.531,z-.058,.141,.084,.139,silver,'steel');
 for(const s of [-1,1]){
  rod([x+.115,1.515,z-.058],[x+.115+s*.144,1.399,z-.058],.032,silver);
  rod([x+.115+s*.144,1.399,z-.058],[x+.115+s*.106,1.307,z-.058],.032,silver)
 }
 for(let i=0;i<15;i++){
   const u=x+(i%5-2)*.187,v=z+((i/5|0)-1)*.213,h=.991+.109*Math.cos(i*.325)**2;
   const c=[pink,cream,acid,aqua,violet][(i*3+(i/5|0))%5];
   solid('egg',u,h,v,.209,.199,.196,c,'vinyl',.197);
   solid('bead7',u,h,v,.211,.023,.198,pearl,'satin')
 }
 ao(x,.018,z,1.692,1.266,.812);
 halo(x,.031,z+.393,1.423,.993,aqua,.19)
}

export function turntable(m,x,y,z,tint=acid){
 const {b,rod,solid,card,halo}=m;
 b(x,y+.058,z,.968,.121,.695,ink,'satin');
 b(x,y+.128,z,.921,.027,.672,nickel,'steel');
 solid('tube18',x-.092,y+.168,z,.612,.048,.612,0x15152c,'vinyl');
 for(let j=0;j<3;j++){
   const d=.612-j*.132;
   solid('bead18',x-.092,y+.193,z,d,.006,d,j===0?tint:silver,'steel',.128)
 }
 solid('tube14',x-.092,y+.198,z,.184,.021,.184,tint,'vinyl',.156);
 solid('tube7',x-.092,y+.218,z,.029,.036,.029,silver,'steel');
 solid('tube10',x+.331,y+.174,z-.172,.131,.108,.13,ink,'satin');
 rod([x+.333,y+.237,z-.171],[x+.316,y+.24,z+.048],.023,silver);
 rod([x+.316,y+.24,z+.048],[x+.104,y+.227,z+.177],.022,silver);
 b(x+.117,y+.217,z+.171,.095,.048,.074,0xffa944,'vinyl',.176,.572);
 b(x+.386,y+.158,z+.046,.028,.044,.189,ink,'rubber');
 b(x+.386,y+.184,z+.024,.066,.023,.036,silver,'steel');
 for(let j=0;j<3;j++)b(x+.21+j*.077,y+.171,z+.237,.054,.024,.068,j%2?tint:violet,'vinyl',.649);
 b(x,y+.023,z+.36,.828,.019,.031,0x453342,'rubber');
 card('recordMix',x,y+.072,z+.351,.607,.078,.298);
 halo(x,y+.136,z,.927,.748,tint,.088)
}
export function headphones(m,x,y,z,tint=violet){
 const {b,rod,solid}=m;
 b(x,y+.025,z,.424,.051,.281,ink,'rubber');
 b(x,y+.284,z,.041,.516,.062,silver,'steel');
 b(x,y+.541,z,.19,.051,.125,ink,'rubber');
 for(let j=0;j<8;j++){
  const p=k=>[x+Math.cos(k*Math.PI/8)*.213,y+.344+Math.sin(k*Math.PI/8)*.241,z];
  rod(p(j),p(j+1),.045,tint,'satin',.201,6)
 }
 for(const s of [-1,1]){
  b(x+s*.204,y+.341,z,.047,.219,.083,nickel,'steel');
  solid('tube10',x+s*.194,y+.232,z,.242,.083,.191,dark,'rubber',0,0,0,half);
  solid('tube10',x+s*.239,y+.232,z,.208,.029,.188,tint,'satin',.204,0,0,half);
  solid('tube10',x+s*.153,y+.232,z,.201,.061,.161,0x141420,'rubber',0,0,0,half)
 }
}

export function bowlToppings(m,x){
 const {b,solid,rod}=m;
 solid('stamp',x-.054,1.269,-1.319,.103,.071,.021,0xfffbde,'ceramic',.166,.394,-half);
 solid('stamp',x-.054,1.272,-1.319,.054,.041,.013,0xffae26,'ceramic',.179,.394,-half);
 b(x+.084,1.294,-1.347,.093,.128,.009,0x254734,'fabric',.173,-.116,-.31,.46);
 for(const s of [-1,1])rod([x-.199,1.296,-1.379+s*.016],[x+.194,1.293,-1.223+s*.016],.013,0xec9a48,'wood',0,5);
 b(x,1.097,-1.348,.419,.026,.428,0x542821,'wood')
}
export function remedy(m,x,y,z,id){
 const {b,card,solid}=m;
 const tint=id%2?0x235f81:0x23866c;
 solid('bead8',x,y+.109,z,.179,.197,.179,id%2?0x617684:0x83c1af,'vinyl');
 solid('cap',x,y+.222,z,.179,.031,.179,0xc4d8db,'vinyl');
 solid('tube8',x,y+.257,z,.118,.043,.118,tint,'satin');
 solid('bead8',x,y+.129,z,.187,.094,.187,pearl,'vinyl');
 card('med'+id,x,y+.113,z+.097,.124,.119,.098)
}
export function healthDrawers(m){
 const {b,card,rod}=m;
 for(const s of [-1,1]){
  const x=2.225*s;
  b(x,.276,-.768,1.763,.507,.652,pearl,'paint');
  b(x,.533,-.731,1.841,.051,.692,nickel,'steel');
  b(x,.286,-.427,1.658,.383,.052,0x225b5b,'satin');
  card('menu7',x,.29,-.391,1.062,.279,.396);
  for(let j=0;j<6;j++)remedy(m,x+(j-2.5)*.247,.561,-.642,(j*2+(s<0?1:3))%15);
  for(const a of [-1,1])b(x+a*.827,.659,-.683,.026,.228,.418,silver,'steel');
  b(x,.639,-.486,1.692,.031,.021,0xa8f6ff,'paint',.447)
 }
}
export function tillDetails(m){
 const {b,card,rod,solid,ao}=m;
 // Stand-up window at the clerk end; sleeves, takeaway lids, receipt printer.
 b(3.386,1.128,-2.035,.27,.139,.342,dark,'satin');
 b(3.383,1.199,-2.039,.213,.019,.295,nickel,'steel');
 b(3.399,1.216,-2.092,.189,.043,.107,ink,'rubber');
 b(3.418,1.271,-2.131,.144,.141,.009,pearl,'paint',.083,0,.191);
 for(let j=0;j<5;j++)b(3.409,1.233+.019*j,-2.119+.0036*j,.092,.005,.005,dark,'rubber');
 b(3.222,1.108,-1.839,.707,.086,.116,nickel,'steel');
 for(let j=0;j<5;j++){
  const u=2.942+j*.133;
  b(u,1.174,-1.838,.119,.135,.059,0x855632,'wood',0,0,-.183);
  card('pack'+(j+4),u,1.169,-1.804,.108,.126,.129,0,-.183)
 }
 for(const s of [-1,1]){
  const x=s*5.668;
  b(x,2.641,-.988,.157,.359,.418,0xaa3327,'satin');
  card('utility4',x-s*.084,2.639,-.98,.376,.176,.399,-s*half);
 }
 // Recessed end-cap lighting and contact shadows at actual fixture bases.
 for(const [x,w] of [[-3.615,2.638],[0,2.038],[3.615,2.638]]){
  for(const s of [-1,1]){
   b(x,1.478,-5.304+s*.165,w-.067,.02,.032,lit,'paint',.719);
   ao(x,.011,-5.311+s*.366,w+.238,.625,.557)
  }
 }
 for(const j of [-2,-1,0,1,2])b(j*2.174,2.236,-7.524,1.913,.023,.057,ice,'paint',1.199)
}
