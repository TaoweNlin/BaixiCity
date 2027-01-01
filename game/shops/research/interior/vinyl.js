import {PI,TAU,lathe,seeded} from './forge.js';
import {D,coal,ink,paper,white,brass,silver,bone,wood,sole,frame,plant,sofa,toGo,rackLamp,pendant} from './fixtures.js';
const violet=0x8461e4,pink=0xf35b91,lime=0xcdfb5a,night=0x202034,black=0x10121a,cone=0x303448;
const letters=[0x2c635f,0xc1574b,0xcba971,violet,0x194667,pink,0x675180,0xd1b349];

export function record(b,x,y,z,r=.157,vertical=false,label='audio2'){
 const q=b.at(x,y,z,0,vertical?PI*.5:0);
 q.cylinder(0,0,0,r,.008,black,'groove',b.l?13:38);
 q.sticker(label,0,.005,0,r*.773,r*.773,.256,0,-PI*.5);
 if(!b.l){
   q.cylinder(0,.009,0,.006,.017,silver,'chrome',9);
   for(const n of [.52,.883,.977])q.ring(0,.004,0,r*n,.00095,cone,'steel',PI*.5,0,0,0,29);
 }
}
function sleeve(b,id,x,y,z,w=.315,pitch=0,yaw=0,spine=false){
 const p=b.at(x,y,z,yaw,pitch);
 const key='lp'+Math.abs(id)%8;
 p.box(0,0,0,w,w,.017,letters[Math.abs(id)%8],'canvas');
 p.print(key,0,.001,.0097,w*.987,w*.986,.129);
 if(!b.l&&spine){
   p.print(key,0,.001,-.01,w*.987,w*.986,.117,PI);
   p.box(-w*.457,.013,.014,w*.032,w*.83,.004,white,'canvas');
 }
}
export function speaker(b,x,y,z,w=.414,h=.724,c=0x513834){
 const p=b.at(x,y,z);
 const d=w*.896,q=p.at(0,0,d*.5);
 p.soft(0,h*.5,0,w,h,d,.021,c,'oak');
 q.soft(0,h*.5,0,w*.967,h*.965,.042,.013,black,'enamel');
 const drivers=h/w>1.8?[[.264,.366],[.646,.25],[.846,.136]]:[[.348,.394],[.767,.159]];
 for(const [iy,diam] of drivers){
   const r=w*diam,Y=h*iy;
   q.cylinder(0,Y,.023,r,.041,cone,'rubber',14,PI*.5);
   if(b.l)continue;
   q.ring(0,Y,.049,r*.897,r*.064,0x655b5d,'steel',0,0,0,0,17);
   q.ring(0,Y,.049,r*.687,r*.098,0x202737,'rubber',0,0,0,0,16);
   q.shape('ball',0,Y,.048,r*.861,r*.861,r*.323,diam<.184?0xdab580:0x59647a,'enamel');
   for(let k=0;k<4;k++){
     const a=TAU*(k+.5)/4;
     q.cylinder(r*.939*Math.sin(a),Y+r*.939*Math.cos(a),.052,.006,.013,silver,'steel',6,PI*.5);
   }
 }
 if(b.l)return;
 q.box(0,h*.074,.031,w*.28,.021,.019,brass,'brass');
 for(const s of [-1,1])q.box(w*.427*s,h*.487,.03,.016,h*.843,.024,cone,'grille');
 p.shade(0,.002,0,1.51*w,1.462*d,.412,0,-PI*.5,.83);
}
export function headphones(b,x,y,z,color=night,yaw=0){
 const p=b.at(x,y,z,yaw);
 const upper=[[-.103,.014,0],[-.102,.118,0],[-.071,.179,0],[0,.203,0],[.071,.179,0],[.102,.118,0],[.103,.014,0]];
 p.bend(upper,.009,silver,'chrome',0,21,6);
 p.bend(upper.slice(1,-1),.019,color,'leather',0,15,7);
 for(const s of [-1,1]){
   const ear=p.at(.099*s,.022,0,s*PI*.5,.013,s*.114);
   ear.cylinder(0,0,0,.066,.055,color,'leather',14,PI*.5);
   ear.cylinder(0,0,.03,.058,.015,0x404457,'enamel',16,PI*.5);
   if(!b.l){
     ear.ring(0,0,-.029,.046,.019,black,'rubber');
     ear.sticker('vinylStamp',0,0,.041,.076,.076,.34);
     ear.box(0,.07,.014,.032,.049,.026,silver,'steel');
   }
 }
 if(!b.l){
   p.bend([[-.113,-.03,0],[-.155,-.156,.069],[-.119,-.187,.139],[.015,-.188,.183],
     [.161,-.189,.071],[.173,-.193,-.064]],.0035,black,'rubber',0,19,5);
   p.cylinder(.173,-.196,-.064,.018,.014,D,'enamel',9);
 }
}
export function turntable(b,x,y,z,t,animated){
 const p=b.at(x,y,z);
 p.soft(0,.08,0,.621,.103,.481,.017,0x75402b,'oak');
 p.soft(0,.139,0,.607,.027,.471,.012,0x899194,'steel');
 p.cylinder(-.063,.163,0,.19,.033,0xb8b5ac,'steel',36);
 p.cylinder(-.063,.187,0,.188,.016,D,'rubber',31);
 p.cylinder(.207,.194,-.128,.056,.079,0xcacfcb,'chrome',19);
 p.cylinder(.208,.243,-.127,.034,.025,black,'rubber',14);
 if(b.l){
   record(p,-.063,.201,0,.171);return;
 }
 for(const u of [-1,1])for(const s of [-1,1])p.cylinder(u*.244,.021,s*.184,.043,.042,D,'rubber',11);
 for(let j=0;j<13;j++)p.box(.276,.154,.06+j*.011,.017,.009,.004,D,'paint');
 p.soft(.244,.167,.132,.035,.027,.117,.009,black,'rubber');
 p.box(.246,.184,.125,.033,.016,.018,silver,'chrome');
 p.cylinder(-.261,.169,.171,.025,.033,D,'rubber',12);
 p.cylinder(-.261,.193,.171,.022,.018,lime,'lamp',12,0,0,1.042);
 for(let j=0;j<3;j++)p.box(-.198+.046*j,.159,.214,.033,.015,.029,j===0?t.accent:night,'rubber');
 p.box(-.033,.153,.221,.089,.006,.013,black,'enamel');
 const platter=p.at(-.063,.201,0);
 const arm=p.at(.209,.24,-.128);
 function platterMesh(q){
   record(q,0,0,0,.171);
   // An asymmetric label and rotational index marks make playback readable.
   for(let i=0;i<32;i++){
     const a=i*TAU/32;
     const v=q.at(0,0,0,a);
     v.box(0,-.038,.19,.007,.012,.002,i%4===0?t.mark:0xe4dccc,'enamel');
   }
   q.box(-.043,.006,-.012,.008,.002,.023,pink,'lamp',0,0,0,.45);
 }
 function armMesh(q){
   q.bend([[0,0,-.053],[.003,0,.062],[.028,-.001,.162],[-.012,-.018,.213]],.006,silver,'chrome',0,13,8);
   q.cylinder(0,0,-.052,.021,.056,coal,'steel',11,PI*.5);
   q.cylinder(0,0,-.084,.018,.016,silver,'steel',11,PI*.5);
   q.soft(-.023,-.021,.216,.041,.022,.066,.004,D,'enamel',-.316);
   q.box(-.026,-.03,.232,.019,.018,.034,t.accent,'paint');
   q.wire([-.025,-.037,.238],[-.03,-.04,.242],.0014,silver,'chrome',0,4);
 }
 if(animated){animated('record',platter,platterMesh);animated('tonearm',arm,armMesh);}
 else{platterMesh(platter);armMesh(arm);}
 p.shade(0,.002,.016,.821,.75,.518,0,-PI*.5,1);
}
export function listeningDeck(b,t,seed,animated){
 const p=b.at(-5.183,0,-3.842,PI*.5);
 p.box(0,.472,0,3.595,.889,.891,t.base,'grille');
 p.soft(0,.948,0,3.739,.084,1.084,.023,0x844f39,'oak');
 p.box(0,.882,.468,3.579,.059,.073,t.trim,'enamel');
 p.box(0,.844,.477,3.516,.028,.049,t.accent,'lamp',0,0,0,.932);
 frame(p,'audio3',.023,.464,.472,.752,.671,t.accent,.319,true);
 turntable(p,.006,.993,.103,t,animated);
 for(const s of [-1,1]){
   speaker(p,1.361*s,.991,-.119,.481,.821,0x624630);
   p.box(1.138*s,.447,.436,.806,.621,.099,0x1e3642,'grille');
 }
 const back=p.at(0,0,-.491);
 back.box(0,2.064,.037,3.751,2.251,.093,0x272238,'felt');
 for(let j=-1;j<=1;j++)frame(back,j===0?'audio0':'lp'+(j<0?3:5),1.127*j,2.118,.082,.947,.963,j===0?pink:t.trim,.529,true,.028);
 back.box(0,2.703,.071,3.508,.036,.141,lime,'lamp',0,0,0,.983);
 if(b.l)return;
 for(const s of [-1,1]){
   const stand=p.at(s*.697,1.,.089);
   stand.cylinder(0,.016,0,.119,.027,D,'steel',13);
   stand.cylinder(0,.181,0,.017,.351,brass,'brass',10);
   stand.cylinder(0,.372,0,.023,.169,D,'leather',9,PI*.5);
   headphones(stand,0,.197,0,s===1?0x654d85:0xe1d5c7,-s*.413);
 }
 p.soft(.146,1.006,.412,.261,.034,.141,.012,night,'enamel');
 p.print('audio1',.146,1.026,.383,.219,.056,.298,0,-PI*.5);
 for(let j=0;j<3;j++){
   const mixer=p.at(.083+.063*j,1.027,.419);
   mixer.cylinder(0,.016,0,.019,.031,silver,'chrome',10);
   mixer.box(.002,.034,.011,.004,.004,.013,D,'paint',.251*j);
 }
 p.box(.007,2.951,-.283,3.561,.087,.429,coal,'steel');
 p.soft(.006,1.449,-.244,.811,.243,.107,.025,night,'enamel');
 p.shape('sheet',0,1.443,-.183,.713,.196,1,white,'meter',0,0,0,.994);
 for(let k=0;k<19;k++){
   if(k>6&&k<12)continue;
   const X=(k-9)*.17;
   p.box(X,1.317,-.347,.081,.543,.099,k%2?0x55456d:0x443553,'felt');
 }
 for(const sign of [-1,1]){
   p.box(sign*1.745,1.823,-.231,.073,1.471,.053,t.accent,'lamp',0,0,0,1.229);
   p.glow(sign*1.745,1.839,-.199,.618,1.564,t.accent,.098);
 }
 rackLamp(p,.027,2.881,-.137,3.252,t.accent);
 p.bend([[-1.136,1.334,-.271],[-1.114,1.061,-.282],[-.971,1.032,-.297],[-.251,1.006,-.207]],.008,D,'rubber');
 p.bend([[1.22,1.336,-.336],[.964,1.079,-.271],[.821,1.037,-.351],[.101,1.008,-.239]],.007,0x8c3547,'rubber');
}
export function bins(b,x,z,w,d,n,seed){
 const p=b.at(x,0,z),r=seeded(seed);
 p.soft(0,.396,0,w-.082,.742,d-.082,.039,0x765141,'oak');
 p.box(0,.848,-d*.39,w,.536,.131,D,'enamel');
 p.box(0,.851,0,w,.276,d,0x382f48,'enamel');
 const span=(w-.094)/n;
 for(let j=0;j<n;j++){
   const X=span*(j+.5-.5*n),idx=Math.abs(seed+j)%8;
   sleeve(p,idx,X,1.056,-.082,.347,-.136,0,true);
   if(b.l===0){
     for(let k=0;k<5;k++){
       const key=(idx+1+k)%8;
       const y=1.019+.019*r();
       p.box(X,y,.024+.047*k,span-.072,.281,.039,letters[key],'canvas',0,-.161);
     }
     sleeve(p,idx+3,X,.939,.261,.327,-.183,0,true);
     p.box(X,.907,d*.502,span-.044,.127,.043,letters[idx],'paint');
     p.print('pos1',X,.906,d*.534,.176,.086,.13);
     p.box(X,.521,d*.452,span-.084,.343,.026,black,'grille');
     if(j%3===0)p.print('lp'+(idx+2)%8,X,.503,d*.473,.264,.264,.19);
     p.print('lp'+(idx+6)%8,X,.451,-d*.464,.343,.343,.197,PI);
   }
 }
 for(let k=0;k<=n;k++)p.box(-.5*w+.043+k*span,.919,0,.041,.398,d,wood,'oak');
 p.box(0,.764,d*.512,w,.032,.024,lime,'lamp',0,0,0,.597);
 if(b.l===0)p.shade(0,.024,0,w+.687,d+.443,.371,0,-PI*.5,1);
}
function archive(b,t,seed){
 const p=b.at(5.671,0,-3.102,-PI*.5);
 p.box(0,1.424,.116,4.936,2.792,.194,0x302842,'felt');
 p.box(0,.361,.339,4.94,.692,.668,0x573629,'oak');
 const r=seeded(seed);
 for(let j=0;j<4;j++){
   const y=.691+.512*j;
   p.box(0,y,.363,4.918,.081,.603,0x815936,'oak');
   p.box(0,y-.048,.643,4.793,.018,.029,j%2===0?pink:0x61bbec,'lamp',0,0,0,.509);
   for(let k=0;k<(b.l===0?10:6);k++){
     const X=(k+.5-(b.l===0?5:3))*4.677/(b.l===0?10:6);
     const id=Math.floor(8*r());
     sleeve(p,id,X,y+.239,.423,.359,-.187);
     if(!b.l){
       p.box(X,y+.057,.491,.392,.036,.085,t.trim,'steel');
       if(j===2||k%3===0)p.box(X+.151,y+.126,.508,.035,.146,.059,letters[id],'canvas');
     }
   }
 }
 for(const k of [-1,1])p.box(k*2.422,1.674,.416,.112,2.168,.436,coal,'steel');
 p.box(0,2.774,.377,4.907,.112,.677,0x322851,'enamel');
 frame(p,'vinylHead',.043,3.061,.166,1.937,.478,lime,.509,true);
}
function stageWall(b,t,seed){
 const p=b.at(.077,0,-8.573);
 p.box(0,2.143,.074,8.391,2.334,.133,0x2b2540,'felt');
 for(const s of [-1,1]){
   const screen=p.at(2.59*s,0,.161);
   for(let j=0;j<3;j++)for(let k=0;k<2;k++)frame(screen,'lp'+((j*2+k+(s>0?3:0))%8),
      (k-.5)*.814,1.461+j*.708,.017,.681,.681,t.base,.291,true,.021);
   if(!b.l){
     speaker(p,4.164*s,.95,.357,.544,1.221);
     p.box(3.553*s,2.128,.226,.064,2.202,.103,pink,'lamp',0,0,0,1.129);
   }
 }
 p.cylinder(0,2.269,.247,1.069,.184,black,'groove',38,PI*.5);
 p.sticker('vinylStamp',0,2.27,.356,1.27,1.27,.579);
 p.ring(0,2.271,.339,.918,.021,violet,'lamp',0,0,0,.837);
 p.ring(0,2.271,.338,1.124,.039,pink,'lamp',0,0,0,.967);
 if(!b.l){
   p.glow(0,2.266,.391,3.499,3.437,pink,.127);
   for(let j=-1;j<=1;j++)p.box(j*1.312,.987,.458,1.186,.097,.503,t.trim,'enamel');
   const station=b.at(-5.339,0,-7.171,PI*.5);
   speaker(station,0,.028,0,.783,1.816);
   frame(station,'music',-.073,2.353,-.363,.954,1.083,coal,.418,true,.026);
   b.box(-5.219,2.183,-1.108,1.119,.083,.227,pink,'lamp',0,0,0,.736);
 }
}
export function vinyl(b,plan,seed,animated){
 const t=plan.theme;
 if(b.l===2){
   frame(b,'vinylHead',0,2.343,-8.471,4.849,1.21,violet,.714,true);
   return;
 }
 stageWall(b,t,seed);
 archive(b,t,seed);
 listeningDeck(b,t,seed,animated);
 bins(b,3.116,-4.197,2.337,.846,5,seed);
 bins(b,-3.439,-1.117,3.021,.853,7,seed+284);
 sofa(b,3.438,-2.236,2.143,0x6b4986,0,.459);
 b.soft(3.438,.419,-1.194,1.435,.079,.557,.039,wood,'oak');
 for(const s of [-1,1])b.box(3.438+s*.556,.214,-1.194,.084,.408,.408,coal,'steel');
 if(b.l)return;
 toGo(b,3.788,.461,-1.196,t);
 const open=b.at(3.289,.482,-1.266,.274);
 sleeve(open,2,0,0,.017,.331,-PI*.5);
 record(open,-.132,.019,0,.15);
 plant(b,4.735,.022,-2.077,.659,violet,seed);
 const bar=b.at(2.631,1.024,-6.153,-.117);
 for(const s of [-1,1])speaker(bar,s*.724,0,0,.222,.391,0x5b3934);
 turntable(bar,.018,.002,0,t);
 for(let j=0;j<3;j++)sleeve(b,3+j,-1.437+j*.412,1.21,-6.102,.338,-.239);
 frame(b,'audio1',1.349,1.249,-6.417,.312,.343,D,.414,true,.013);
 b.box(1.349,1.069,-6.453,.097,.119,.12,coal,'steel');
 const poster=b.at(-5.677,2.216,-1.072,PI*.5);
 frame(poster,'music',0,0,.112,1.078,1.81,black,.241);
}

