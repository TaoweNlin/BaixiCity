import {PI,seeded,ivory,bronze,gold,pearl,silver,black,navy,smoke,warm,frost,brace,window,curtain,garden,antenna,equipment} from '../skyline/kit.js';
import {cornerLayout,segment,belt,roundPlate} from '../../blocks/arc.js';
import {blockWall,shopGlass,faceMeta} from '../../blocks/skin.js';
import {marketView} from '../../blocks/market.js';
import {shopDepth} from '../../blocks/interior.js';
import {print,plaque,stripTitle,channelLetters,glowTube} from './art.js';
import {doorway,shade,drain,rail,vending,pot,cable} from './life.js';
import {escapeStair,condenserBank,serviceBay,manifold} from './service.js';

const red=0xc43829,orange=0xfa7139,cream=0xffefcb,blue=0x16475d;
function merchandise(b,i,w,side){
 const ink=[0x1f344a,0x52797d,0xc05c43,0xcb983f,0xf1e2c2];
 const rng=seeded(93+i+(side?11:0));
 const key=side?'ice':i===0?'archive':'poster';
 const shelf=(y,w0=w-.268)=>{
   b.box(0,y,-.458,w0,.091,.704,0xb88653,'wood');
   b.box(0,y-.058,-.191,w0-.188,.046,.089,warm,'lit');
 };
 if(side){
   for(const y of [.633,1.26,1.937])shelf(y);
   for(let j=0;j<3;j++){
     const n=j===1?5:8;
     for(let k=0;k<n;k++){
       if((j*3+k+i)%6===3)continue;
       const x=w*((k+.5)/n-.5)*.903,h=.228+.202*rng(),tone=rng.pick(ink);
       const y=.7+j*.641;
       if(i===2){
         b.rod(x,y+h*.5,-.367,.121,h,tone,'paint');
         b.rod(x,y+h+.029,-.367,.062,.069,smoke,'metal');
         b.rod(x,y+h*.522,-.367,.129,.113,cream,'canvas');
       }else{
         b.box(x,y+h*.5,-.329,.27,h,.196,tone,'canvas',.119*rng());
         b.box(x,y+h*.594,-.211,.178,.086,.051,cream,'paint');
       }
     }
   }
   if(i===2)plaque(b,key,w*.201,2.633,-.199,1.132,1.175,1);
   for(const sign of [-1,1]){
     b.rod(sign*w*.306,3.198,-.25,.02,.663,smoke,'metal');
     b.rod(sign*w*.306,2.84,-.25,.127,.16,bronze,'metal');
     b.rod(sign*w*.306,2.746,-.25,.112,.041,warm,'lit');
   }
 }else if(i===0){
   const q=b.at(-.416,1.664,-.361);
   q.rod(0,0,0,.886,.066,black,'metal',PI*.5,0,true);
   q.rod(0,0,.052,.31,.034,red,'paint',PI*.5,0,true);
   q.rod(0,0,.077,.066,.024,ivory,'ceramic',PI*.5);
   b.box(-.418,.981,-.527,1.621,.732,.563,blue,'ribs');
   plaque(b,key,w*.298,1.635,-.172,1.164,1.643,1);
   for(let j=0;j<4;j++)q.box(.621+j*.254,1.014,.083,.113,.524,.063,[red,orange,cream,blue][j],'paint',0,-.364);
 }else if(i===2||i===3){
   const scale=i===2?.943:.714;
   for(const y of [.618,1.332,2.023])shelf(y,w*.893);
   for(let j=0;j<3;j++){
     let x=-w*.436;
     for(let k=0;k<17;k++){
       const H=.282+.291*rng(),W=scale*(.093+.157*rng()),y=.689+.7*j;
       if(x+W>w*.436)break;
       if(k===4&&j===2-i/2){x+=.596;continue;}
       b.box(x+W*.5,y+H*.5,-.348,W,H,.337,rng.pick(ink),'canvas',0,(j+k)%9===0?-.127:0);
       if(k%3!==2){
         b.box(x+W*.5,y+H*.777,-.171,W*.744,.039,.024,ivory,'paint');
         if(k%4===0)b.box(x+W*.5,y+H*.219,-.168,W*.807,.022,.024,orange,'paint');
       }
       x+=W+.019;
     }
   }
   if(i===3)plaque(b,'poster',-.881,1.427,-.06,.971,1.387,1);
 }else{
   plaque(b,'poster',.293,1.88,-.351,1.374,1.982,0);
   for(let j=-1;j<=1;j++){
     b.box(j*.936,1.242,-.331,.436,1.231,.394,j%2?cream:bronze,'ceramic');
     b.rod(j*.936,1.974,-.333,.223,.264,0x58acb2,'glass');
   }
 }
}
function displays(p,l,width,count,side){
 const step=width/count;
 for(let i=0;i<count;i++){
   const x=(i+.5-.5*count)*step,bay=p.at(x,0,0),w=step-.322;
   if(i===1){
     doorway(bay,l,0,.171,-.331,Math.min(3.242,w-.232),3.189,bronze);
     if(!l){
       plaque(bay,'guide',w*.447,2.075,-.013,.581,1.736,l);
       bay.box(0,.079,.28,w+.144,.154,1.33,0x8f938e,'stone');
     }
   }else{
     if(side)marketView(bay,(i*3+1)%6,0,1.997,-.972,w,3.269,.831);
     else if(i%2===0)shopDepth(bay,0,0,1.989,-.958,w,3.338);
     else print(bay,'books',0,1.967,-.936,w,3.203,0xd8d3c4);
     bay.box(0,.271,-.302,w+.061,.454,1.433,blue,'ribs');
     if(!l){
       bay.box(0,.567,-.329,w-.148,.121,.637,0xbd915c,'wood');
       merchandise(bay,i,w,side);
     }
     bay.plane(0,2.068,.132,w+.101,3.181,0xffffff,shopGlass());
     bay.box(0,1.987,.18,.073,3.349,.136,silver,'metal');
     bay.box(0,3.568,.183,w,.124,.131,navy,'metal');
   }
   bay.box(0,4.008,.095,step+.023,.733,.337,i%2===0?blue:red,'paint');
   bay.box(0,3.597,.226,step+.064,.071,.101,warm,'lit');
   if(!l&&i!==1){
     const title=(side?['海港食集','','海风冰室','碳焙所']:['音像部','','海角书屋','文具社','滨海艺廊'])[i];
     channelLetters(bay,title,0,4.036,.344,Math.min(2.967,w*.763),.47,.112,cream);
   }
 }
 for(let j=0;j<=count;j++){
   const x=step*(j-count*.5);
   p.box(x,2.322,.084,.334,4.63,.674,ivory,'ceramic');
   if(!l){
     p.box(x,1.104,.439,.356,2.181,.168,smoke,'ribs');
     p.box(x,3.012,.447,.06,1.493,.089,bronze,'brass');
   }
 }
}
function corner(p,l,q){
 const n=l===0?10:6;
 for(let j=0;j<=n;j++){
   const a=q.at(p,j/n,.152);
   a.box(0,2.321,.077,.099,4.581,.243,j===0||j===n?cream:silver,'metal');
   a.box(0,6.983,.024,.081,3.66,.167,bronze,'brass');
   if(!l&&j%2===0){
     a.box(0,2.377,1.637,.162,4.681,.251,blue,'metal');
     brace(a,[0,3.562,1.64],[0,4.601,.114],.064,silver);
   }
 }
 const centre=q.at(p,.5,.693);
 if(l<2){
   plaque(centre,'cape',0,6.803,.037,3.648,3.622,l,red);
   for(const s of [-1,1]){
     centre.box(s*1.997,6.899,.063,.152,4.071,.293,cream,'metal');
     centre.box(s*1.997,6.899,.213,.069,3.111,.073,warm,glowTube());
   }
   centre.anchor('light',0,3.637,1.117,0,{power:12.63,reach:7.413,color:0xffae72});
 }else print(centre,'cape',0,6.798,.126,3.671,3.642);
}
function projecting(p,l,x){
 const q=p.at(x,0,.444);
 for(const k of [-1,1]){
   q.box(0,10.77+k*3.427,.703,.218,.314,2.29,smoke,'metal');
   if(!l)brace(q,[.0,11.41+k*3.427,.012],[0,10.77+k*3.427,1.787],.083,silver);
 }
 q.box(0,10.785,1.693,.564,8.746,1.723,red,'paint');
 for(const side of [-1,1]){
   const face=q.at(.301*side,0,1.693,side*PI*.5);
   if(l===0)channelLetters(face,'海角百货',0,10.586,.109,1.136,6.791,.154,cream,{vertical:true});
   else print(face,'cape',0,10.79,.119,1.478,1.572);
   for(const k of [-1,1])face.box(k*.836,10.84,.059,.077,8.766,.134,cream,'metal');
 }
 q.box(0,10.766,2.587,.377,8.302,.049,0xffb777,glowTube());
}
export function arcade(b,l,seed){
 const q=cornerLayout({w:32,d:26,side:1,inset:3.283,radius:5.211});
 const p=b.at(0,0,13);
 const front=q.face(p,false),side=q.face(p,true);

 roundPlate(p,q,.134,.267,.369,smoke,'stone',l,.111);
 roundPlate(p,q,2.382,4.287,-1.272,blue,'ribs',l);
 segment(p,q,2.227,3.866,-.123,0x338794,curtain(),l);
 // Use standard rectilinear room spacing along the two straight runs.
 // Only the circular quarter is parameterised by perimeter.
 for(const [y,h,r,c] of [[7.096,3.933,-.136,0x437587],[11.244,3.773,-.628,0x37667c]]){
   const R=q.r+r,F=q.cz+R;
   window(p,q.frontX,y,(F+q.back)*.5,q.straight,h,F-q.back,c);
   window(p,q.cx+.5*R,y,q.sideZ,R,h,q.flank,c);
   segment(p,q,y,h,r,c,curtain(),l,true);
 }
 // Deep arcade soffits, stepped returns and a continuous corner fascia.
 for(const [y,h,reach,c] of [[4.709,.472,2.393,ivory],[5.133,.462,2.201,red],[8.977,.508,1.341,cream],
 [9.392,.32,1.242,blue],[13.283,.521,.823,ivory],[13.699,.366,.559,smoke]]){
   roundPlate(p,q,y,h,reach,c,c===red?'paint':'ceramic',l,.221);
   if(l===0)belt(p,q,y+h*.5+.052,.092,reach+.043,c===red?warm:bronze,c===red?'lit':'brass',l);
 }
 if(l<2){
   displays(front,l,q.straight,5,false);displays(side,l,q.flank,4,true);
   for(const [lane,width,n] of [[front,q.straight,7],[side,q.flank,6]]){
     for(let j=0;j<=n;j++){
       const X=(j/n-.5)*width;
       lane.box(X,7.062,.114,.224,3.367,.51,cream,'ceramic');
       lane.box(X,11.287,-.446,.119,3.478,.541,silver,'metal');
       if(!l){
         brace(lane,[X,4.114,.137],[X,4.682,2.12],.051,silver);
         lane.box(X,4.469,1.221,.086,.173,2.23,smoke,'metal');
       }
     }
     lane.box(0,8.599,.054,width,.119,.357,bronze,'metal');
     lane.box(0,4.412,1.793,width,.054,.117,warm,'lit');
     lane.anchor('light',-.721,3.722,1.173,0,{power:8.353,reach:6.71,color:0xffc994});
   }
   const wedge=q.at(p,.5,-.178);
   // Like a small radio dial, the rim, minute ticks and needle project out
   // from the corner instead of repeating the five front display bays.
   wedge.rod(0,2.369,.079,1.41,.139,blue,'metal',PI*.5,0,true);
   wedge.rod(0,2.369,.173,1.341,.068,cream,'paint',PI*.5,0,true);
   wedge.rod(0,2.369,.219,1.246,.043,0x194050,'metal',PI*.5,0,true);
   if(!l)for(let k=0;k<12;k++){
     const angle=k*PI/6;
     wedge.box(Math.sin(angle)*1.029,2.369+Math.cos(angle)*1.029,.263,.061,k%3===0?.342:.152,.063,k%3?warm:ivory,'lit',0,-angle);
   }
   wedge.box(.325,2.556,.339,.108,.886,.099,ivory,'paint',0,-1.071);
   wedge.box(-.314,2.069,.298,.089,1.083,.109,orange,'paint',0,-.783);
   wedge.rod(0,2.369,.421,.102,.117,gold,'brass',PI*.5);
   if(!l){
     vending(front,-q.straight*.5+1.163,1.169,l);
     pot(side,0,-5.516,.012,1.144,1.256,0x4a4b52);
     shade(side,l,3.778,3.638,.314,4.783,1.73,0xb7432b);
   }
   projecting(front,l,-6.897);
 }else{
   window(front,0,2.307,-.174,q.straight,4.318,.415,0x31748b);
   window(side,0,2.307,-.174,q.flank,4.318,.415,0x2a6a84);
 }
 corner(p,l,q);
 const office=b.at(-2.887,0,-2.509);
 office.box(0,18.771,0,18.322,9.97,15.956,faceMeta(4,3,seed),blockWall());
 office.box(0,23.997,0,19.241,.577,16.932,cream,'ceramic');
 office.box(0,24.459,0,18.89,.371,16.58,red,'paint');
 office.box(0,24.727,0,18.97,.176,16.631,smoke,'metal');
 b.box(8.742,17.27,-4.046,4.787,7.312,11.339,blue,'ribs');
 b.box(8.671,21.087,-4.021,5.381,.424,11.772,pearl,'metal');
 for(let k=-1;k<=1;k++)b.box(9.422,17.572,-4.018+k*3.162,3.922,6.421,.391,orange,'ceramic');
 if(l>0){
   const board=office.at(-.181,0,8.68);
   board.box(0,23.023,.334,15.033,1.686,.442,blue,'metal');
   stripTitle(board,'cape',0,23.052,.589,9.982,1.555);
 }
 if(l===2){
   projecting(front,l,-6.897);
   const panel=office.at(0,0,8.164);
   for(const [x,slot] of [[-3.57,'poster'],[.47,'archive'],[4.492,'ice']])
     print(panel,slot,x,18.653,.35,3.491,5.382);
   b.box(-13.61,7.279,-6.018,1.866,14.41,6.648,0x34465e,'ribs');
   b.box(-10.931,15.028,-8.812,2.929,2.343,2.41,smoke,'metal');
 }
 antenna(office,l,-5.261,24.841,-4.827,2.159);
 if(l<2){
   const skyline=office.at(0,0,8.164);
   for(let i=0;i<4;i++)skyline.box(-8.04+i*.501,19.062,.241,.197,9.136,.681,red,'metal',.267);
   for(const [x,z,slot] of [[-3.57,.267,'poster'],[.47,.192,'archive'],[4.492,.264,'ice']]){
     plaque(skyline,slot,x,18.653,z,3.491,5.382,l);
     skyline.box(x,21.611,.64,3.822,.192,1.021,smoke,'metal');
     skyline.box(x,21.477,.944,3.286,.076,.129,warm,'lit');
   }
   garden(b,l,-4.834,13.94,8.898,13.119,seed);
   garden(b,l,8.739,13.935,5.084,5.287,seed+97,false);
   rail(b,l,-2.23,13.921,10.187,18.36,smoke);
   equipment(office,l,3.718,24.637,-3.832,5.053,3.742);

   const rear=b.at(0,0,-11.854,PI);
   for(const x of [-10.732,4.062])drain(rear,l,x,.297,.245,13.598);
   rear.box(5.387,9.381,.076,6.82,8.349,.255,faceMeta(3,2,seed,2),blockWall());
   rear.box(5.361,8.993,.226,7.112,.193,.413,cream,'ceramic');
   const left=b.at(-12.717,0,-6.013,-PI*.5);
   left.box(0,9.484,.017,6.547,8.824,.171,faceMeta(6,2,seed,2),blockWall());
   left.box(7.84,6.984,.049,4.556,3.786,.127,faceMeta(3,1,seed,2),blockWall());
   condenserBank(rear,l,4.649,6.535,-.137,{n:3,tint:smoke});
   condenserBank(rear,l,5.419,10.738,-.137,{n:2,tint:smoke});
   manifold(rear,l,{x:8.022,h:13.38,run:3.996});
   serviceBay(rear.at(-5.174,0,0),l,{w:5.734,h:3.671,tint:0x394d58});
   const west=left;
   escapeStair(west,l,{heights:[.164,4.818,9.239,13.976],span:6.827,colour:0x384a57});
   b.box(-11.236,15.031,-8.793,3.169,2.32,2.443,0x465461,'ribs');
   b.box(-11.243,16.219,-8.793,3.452,.169,2.658,ivory,'metal');
   const service=west.at(7.36,0,0);
   condenserBank(service,l,.529,7.572,0,{n:2,tint:0x776854});
   manifold(service,l,{x:2.881,h:9.677,run:1.676,sign:-1});
   if(!l){
     cable(rear,l,[-9.563,4.196,.077],[-.083,4.156,.306],.418);
     for(let j=0;j<2;j++){
       const shelf=service.at(j*1.522-1.048,0,0);
       shelf.box(0,.682,.598,1.299,1.294,1.052,j?0x536762:0x2e5455,'metal');
       shelf.box(0,1.338,.59,1.42,.127,1.18,0x344945,'metal',0,0,.157);
       shelf.box(0,1.534,.531,.667,.061,.081,smoke,'metal');
       shelf.box(0,.717,1.132,.501,.411,.043,ivory,'paint');
     }
   }
   doorway(rear,l,6.528,.18,.126,2.647,3.244,smoke);
   const parapet=office.at(-.389,0,-8.57,PI);
   parapet.box(-6.693,18.831,.011,3.263,9.775,.821,0x3d5561,'ribs');
   for(let j=0;j<3;j++)parapet.box(-7.38+j*.614,18.864,.461,.214,9.832,.386,bronze,'metal');
   if(!l){
     const billboard=office.at(-.181,0,8.68);
     billboard.box(0,23.023,.334,15.033,1.686,.442,blue,'metal');
     channelLetters(billboard,'海角百货',0,23.071,.611,8.94,1.213,.167,cream);
     for(const s of [-1,1])for(let i=0;i<3;i++)billboard.box(s*(5.48+i*.617),23.043,.607,.16,1.142,.099,orange,'lit',0,-.313);
   }
 }
}
