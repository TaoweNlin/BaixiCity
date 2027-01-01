import {PI,TAU,cream,green,red,pale,silver,frame,bronze,brass,dark,ice} from './geometry.js';
import {seeded} from '../../../library/kit.js';

function clockCase(p,width,c){
 const n=3;
 for(let k=0;k<n;k++){
   const x=width*((k+.5)/n-.5)*.883,y0=1.192+Math.sin(k*1.49)*.164;
   const q=p.at(x,0,.567);
   q.box(0,(y0+.247)*.5,0,width/n*.761,y0-.247,.512,k===1?c.edge:c.trim,'ribs');
   q.box(0,y0,0,width/n*.806,.091,.562,pale,'quartz');
   q.box(0,y0-.114,.259,width/n*.642,.034,.021,cream,'lit');
   q.box(0,y0+.328,0,.091,.577,.093,bronze,'brass');
   q.box(0,y0+.71,.037,.261,.897,.188,k===1?dark:c.main,'rubber');
   const y=y0+.718;
   q.disc(0,y,.114,.283,.103,k===1?silver:brass,'brass',16);
   q.disc(0,y,.183,.243,.041,k===1?pale:dark,'glass',16);
   for(let j=0;j<12;j++){
     const a=TAU*j/12;
     q.face(.199*Math.sin(a),y+.199*Math.cos(a),.209,.022,.025,k===1?c.main:cream,'lit');
   }
   q.box(.064,y+.054,.213,.029,.207,.023,k===1?dark:brass,'brass',0,-.839);
   q.box(-.051,y+.086,.229,.019,.221,.019,c.accent,'paint',0,.553);
   q.disc(0,y,.245,.025,.02,brass,'metal',6);
   q.box(.287,y,.112,.042,.077,.081,brass,'metal');
   q.box(.199,y0+.108,.151,.231,.147,.043,c.main,'paint',0,0,-.191);
   q.art('atelier/pack0',.199,y0+.108,.179,.206,.12,pale,0,-.191);
 }
}
function eyewear(p,w,c){
 const frames=[[-.5,.279],[-.374,.486],[.386,.449],[.5,.319],[.427,-.273],[.217,-.48],[-.211,-.433],[-.447,-.261]];
 for(let j=0;j<3;j++){
   const y=.974+j*.762;
   p.box(0,y-.163,.447,w-.421,.063,.494,c.trim,'wood');
   p.box(0,y-.217,.624,w-.721,.037,.044,cream,'lit');
   for(let i=0;i<4;i++){
     if(i===2&&j===1)continue;
     const x=(i-1.5)*w*.219,col=[brass,0xa65f36,silver,0x60232a][(i+j)%4];
     const q=p.at(x,y,.617,(i-1.5)*.062);
     q.box(0,-.082,-.083,.267,.077,.179,c.edge,'quartz');
     q.box(0,-.022,-.078,.027,.136,.038,c.edge,'metal');
     for(const k of [-1,1]){
       const X=.143*k;
       q.solidShape('spectacle',frames,X,.026,.019,.259,.172,.027,col,'brass');
       q.solidShape('spectacle',frames,X,.021,.033,.217,.136,.021,j===1?0x3c6074:0x172334,'glass');
       q.box(X-.029,.053,.049,.117,.013,.006,0x76929a,'paint',0,.187);
       q.box(.256*k,.051,-.115,.022,.022,.239,col,'metal',k*.071);
     }
     q.box(0,.036,.014,.061,.024,.034,col,'brass');
   }
 }
 for(const k of [-1,1])p.box(k*w*.422,1.823,.336,.086,2.582,.189,c.edge,'brass');
}
function feature(p,w,c){
 const kind=p.kind;
 p.box(0,.717,.401,w-.367,.729,.593,c.trim,'ribs');
 p.box(0,1.151,.432,w-.266,.104,.671,c.wall,'quartz');
 p.box(0,1.034,.726,w-.52,.062,.038,c.lamp,'lit');
 if(kind==='atelier'){
   for(let k=-1;k<=1;k++){
     const x=w*k*.263,y=1.266+(1-Math.abs(k))*.262;
     p.box(x,y,.553,w*.192,(y-1.132)*1.417,.419,[c.plinth,c.main,c.edge][k+1],'textile');
     p.box(x,y+.337,.546,.083,.321,.071,brass,'brass');
     const centre=y+.611;
     p.ring(x,centre,.591,.282,.047,.794,brass,'brass',14);
     p.box(x,centre-.253,.614,.169,.099,.107,k?silver:c.edge,'metal');
     p.rod(x,2.928,.491,.013,1.048,c.edge,'metal');
     p.rod(x,2.401,.491,.116,.114,c.edge,'brass');
     p.rod(x,2.327,.493,.099,.044,cream,'lit');
   }
 }else if(kind==='grocer'){
   const colors=[0xa73d29,0xd58b31,0x596c32,0x498451];
   for(let j=0;j<2;j++){
     const y=1.282+j*.659;
     p.box(0,y-.051,.471,w-.423,.076,.52,c.edge,'metal');
     for(let i=0;i<7;i++){
       if(i===1&&j===1)continue;
       const x=(i-3)*w*.124,h=.316+.119*Math.sin(i*1.751);
       p.rod(x,y+h*.5,.477,.136,h,colors[(i+j)%4],'glass',0,0,7);
       p.rod(x,y+h+.066,.476,.079,.129,brass,'metal',0,0,7);
       p.art('grocer/pack'+((i+j)%4),x,y+h*.561,.621,.159,.127);
     }
   }
   p.art('grocer/menu',.134,2.867,.283,1.078,.631);
 }else{
   for(const k of [-1,1]){
     const q=p.at(k*w*.223,1.761,.579,-.273*k);
     q.box(0,-.097,-.163,.061,.911,.084,c.edge,'brass');
     q.box(0,-.527,-.111,.618,.071,.477,c.plinth,'metal');
     for(let n=0;n<9;n++){
       const a=PI*n/9,t=PI*(n+1)/9;
       q.beam([.512*Math.cos(a),.623*Math.sin(a)+.31,0],[.512*Math.cos(t),.623*Math.sin(t)+.31,0],.047,k<0?cream:c.accent,'metal');
     }
     for(const s of [-1,1]){
       q.box(.521*s,.211,0,.079,.413,.147,c.edge,'metal');
       q.rod(.431*s,.04,0,.244,.173,c.main,'metal',0,PI*.5,11);
       q.rod(.288*s,.04,0,.249,.133,dark,'rubber',0,PI*.5,11);
       q.rod(.544*s,.04,0,.144,.061,k<0?cream:c.accent,'paint',0,PI*.5,11);
     }
   }
 }
}
function fruitCounter(p,w,c,id){
 const random=seeded(531+id*17);
 for(let i=0;i<3;i++){
   const x=w*(i-1)*.298,tint=[0xed8620,0xc94037,0xa6bc47,0x5c9b53][(i+id)%4],width=w*.282;
   const h=.801+.108*i;
   p.box(x,(h+.334)*.5,.487,width,h-.334,.694,c.trim,'wood');
   p.box(x,h+.046,.473,width+.074,.141,.611,0xab673a,'wood',0,0,.171);
   for(const k of [-1,1])p.box(x+k*(width*.5-.037),h+.174,.472,.081,.311,.681,0xe8ab68,'wood',0,0,.261);
   for(let k=0;k<2;k++)p.box(x,h+.099*k,.801,width-.072,.079,.041,0xd59552,'wood');
   for(let k=0;k<12;k++){
     const col=k%4,row=k>>2;
     const X=x+(col-1.5)*width*.206+random()*.032,Z=.732-row*.164;
     p.fruit(X,h+.178+row*.082+random()*.051,Z,width*.199,.216,.211,tint,.23*random());
     if(k===1||k===7)p.fruit(X+.059,h+.278+row*.084,Z,.178,.068,.123,green,.32);
   }
   p.box(x,h+.036,.821,.392,.196,.029,cream,'matte');
   p.art('grocer/pack'+((i+id)%4),x,h+.035,.841,.38,.174);
   p.rod(x,2.997,.573,.023,1.071,c.dark,'metal');
   p.rod(x,2.433,.572,.128,.213,c.main,'paint');
   p.rod(x,2.277,.573,.234,.109,c.accent,'brass');
   p.rod(x,2.209,.572,.181,.062,cream,'lit');
 }
}
function dairy(p,w,c){
 p.box(0,.556,.527,w-.249,.462,.692,c.main,'ceramic');
 for(const k of [-1,1])p.box(k*(w*.5-.176),1.78,.518,.118,2.84,.592,cream,'paint');
 for(let i=0;i<3;i++){
   const y=.847+i*.657;
   p.box(0,y,.577,w-.249,.087,.537,silver,'metal');
   p.box(0,y-.06,.793,w-.306,.041,.052,cream,'lit');
   for(let j=0;j<8;j++){
     if(j===2&&i===1||j===7&&i===2)continue;
     const X=w*((j+.5)/8-.5)*.814;
     if(i!==2){
       p.box(X,y+.222,.534,.286,.364,.241,[pale,c.accent,0xeb8239,0xc8352d][(j+i)%4],'matte');
       p.box(X,y+.431,.534,.286,.049,.137,cream,'paint');
       p.art('grocer/pack'+((Math.floor(j*.5)+i)%4),X,y+.206,.658,.268,.211);
     }else{
       p.rod(X,y+.199,.537,.119,.307,j%2?c.main:0xe6ac55,'paint');
       p.rod(X,y+.386,.537,.079,.088,cream,'metal');
     }
   }
 }
}
function audio(p,w,c){
 const n=Math.min(w*.217,.871);
 for(const k of [-1,1]){
   const x=w*k*.298,y=.491;
   p.box(x,y+.094,.534,n+.164,.188,.612,c.edge,'ribs');
   p.box(x,y+.961,.5,n,1.567,.602,0x643f36,'wood');
   p.box(x,y+.983,.803,n-.047,1.507,.042,dark,'grate');
   for(const [dy,r] of [[.548,.286],[1.178,.228],[1.561,.093]]){
     p.disc(x,y+dy,.831,r,.037,frame,'metal',14);
     p.disc(x,y+dy,.863,r*.83,.032,0x121725,'rubber',14);
     p.disc(x,y+dy,.889,r*.398,.027,c.accent,'paint',12);
   }
 }
 p.box(0,.839,.511,w*.307,.929,.619,c.main,'ribs');
 p.box(0,1.367,.561,w*.326,.161,.613,bronze,'wood');
 p.rod(-.14,1.488,.549,.271,.06,dark,'rubber',0,0,16);
 p.rod(-.14,1.526,.549,.076,.03,c.accent,'paint');
 p.rod(.354,1.541,.612,.093,.144,silver,'metal');
 p.box(.202,1.584,.625,.357,.035,.042,silver,'metal',-.47);
 p.art('lounge/menu',0,1.021,.823,.675,.413);
 for(let i=0;i<7;i++)p.face((i-3)*.069,.656,.824,.037,.081+.062*Math.sin(.753*i),i%2?ice:c.accent,'lit');
}
function records(p,w,c,id){
 const colors=[0xe8ae5a,0xb83651,0x2eb3a6,0x798fd8];
 for(let j=0;j<2;j++){
   const y=.972+j*1.102;
   p.box(0,y,.581,w-.374,.116,.437,bronze,'wood');
   p.face(0,y-.074,.788,w-.537,.039,j===0?ice:cream,'lit');
   for(let i=0;i<3;i++){
     const x=w*(i-1)*.291;
     if((i+j)%2===0){
       p.box(x,y+.536,.43,.854,.916,.057,c.accent,'paint');
       p.art('lounge/pack'+((i+j*2)%4),x,y+.531,.471,.82,.86);continue;
     }
     p.box(x,y+.56,.43,.944,.947,.062,colors[(i+j+id)%4],'matte');
     p.disc(x,y+.56,.487,.427,.043,dark,'rubber',18);
     p.disc(x,y+.56,.526,.117,.041,colors[(i+j+1)%4],'paint',12);
     p.disc(x,y+.56,.561,.027,.031,pale,'metal');
   }
 }
}
function exhibit(p,w,c,slot){
 const kind=p.kind,key=kind+'/';
 const first=slot===0;
 if(kind==='atelier')first?clockCase(p,w,c):eyewear(p,w,c);
 if(kind==='grocer')first?fruitCounter(p,w,c,slot):dairy(p,w,c);
 if(kind==='lounge')first?audio(p,w,c):records(p,w,c,slot);
}
export function shopWindow(p,w,c,slot){
 const l=p.lod,key=p.kind+'/',depth=.143;
 p.art(key+(slot%2?'right':'left'),0,1.985,l===2?.671:depth,w-.087,3.364,l===2?0xb2b8cb:0xe3d4c7);
 if(l===2)return;
 p.glass(0,1.988,.934,w-.185,3.392);
 p.box(0,.268,.592,w,.489,.898,c.plinth,'stone');
 p.box(0,.494,.544,w+.036,.082,.942,c.edge,'metal');
 for(const k of [-1,1])p.box(k*(w*.5-.08),1.979,.508,.164,3.653,.87,c.edge,'ribs');
 if(l===0){
   p.box(0,3.569,.547,w-.081,.146,.851,c.main,'paint');
   p.box(0,3.452,.699,w-.282,.056,.187,c.lamp,'lit');
 }else p.face(0,3.456,.75,w-.282,.083,c.lamp,'lit');
 if(l===0){
   if(slot<2)exhibit(p,w,c,slot);
   else if(slot===3)feature(p,w,c);
   else{
     const ad='poster',W=Math.min(w*.561,1.886),H=2.312;
     p.box(0,1.922,.446,W+.119,H+.124,.167,c.edge,'brass');
     p.art(key+ad,0,1.922,.539,W,H);
     for(const s of [-1,1]){
       p.rod(s*.367,3.162,.453,.018,.659,c.edge,'metal');
       p.box(s*w*.351,2.357,.336,.049,2.367,.043,c.lamp,'lit');
     }
   }
   p.box(w*.193,2.033,.963,.062,3.242,.128,c.edge,'metal');
   p.box(0,.417,1.041,w-.261,.037,.034,c.edge,'brass');
   p.box(0,.086,1.039,w-.288,.081,.054,c.dark,'rubber');
   for(const j of [-1,1]){
     const x=j*(w*.5-.32);
     p.box(x,.548,.93,.124,.271,.131,c.edge,'metal');
     p.disc(x,.588,1.009,.029,.034,frame,'metal',6);
   }
   p.box(0,3.147,.966,w-.063,.073,.146,c.edge,'metal');
   if(slot===0){
     p.box(-w*.339,.801,.949,.43,.266,.05,c.edge,'metal');
     p.art(key+'menu',-w*.339,.806,.979,.397,.233);
   }
 }
}

