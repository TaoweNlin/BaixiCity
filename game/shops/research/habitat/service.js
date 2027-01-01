import {PI,TAU,brace,pearl,navy,black,smoke,ivory,bronze,silver,warm} from '../skyline/kit.js';
import {unit,cable,drain} from './life.js';
import {wear} from '../../blocks/weather.js';
import {plaque} from './art.js';

const orange=0xed8d31,milk=0xd8e0de;
function flight(b,l,a,z,m,h,tint,flip=1){
 const n=Math.max(7,Math.round(h/.175)),rise=h/n,run=2*m/n;
 // Each run terminates at one of the two landings. The outside stringer
 // carries the rail stanchions, the inside edge shares a common centre beam.
 const start=-m*flip;
 const along=i=>start+i*run*flip;
 if(!l){
   for(let j=0;j<n;j++){
     const y=a+rise*(j+1),x=along(j+.5);
     b.box(x,y-.058,z,run+.014,.107,.916,0x66757f,'grate');
     if(j===0||j===n-1||j%3===1)b.box(x-run*flip*.469,y-.036,z,.048,.073,.932,orange,'paint');
   }
 }else{
   const angle=Math.atan2(h,2*m)*flip;
   b.box(0,a+h*.5,z,Math.hypot(h,2*m),.136,.927,tint,'metal',0,angle);
 }
 for(const s of [-1,1]){
   const edge=z+.467*s;
   if(!l)brace(b,[start,a-.036,edge],[-start,a+h-.036,edge],.071,tint);
   if(s<0&&l)continue;
   brace(b,[start,a+1.026,edge],[-start,a+h+1.026,edge],.038,l?tint:orange);
   if(l)continue;
   brace(b,[start,a+.582,edge],[-start,a+h+.582,edge],.023,tint);
   for(let j=0;j<=3;j++){
     const x=start*(1.-2*j/3);
     b.box(x,a+h*j/3+.508,edge,.055,1.077,.062,tint,'metal');
   }
 }
}
function landing(b,l,x,y,w,d,c,side){
 const p=b.at(x,y,0);
 p.box(0,-.097,d*.5,w,.175,d,c,'metal');
 if(l>0)return;
 p.box(0,.978,d,w+.079,.08,.094,orange,'paint');
 p.box(side*w*.5,.978,d*.5,.096,.081,d,tintFor(side),'paint');
 if(l)return;
 p.box(0,.53,d,w,.058,.074,c,'metal');
 p.box(side*w*.5,.53,d*.5,.066,.067,d,c,'metal');
 const end=side*(w*.5-.02);
 for(let j=1;j<=3;j++)p.box(end,.513,j*d/3,.069,1.053,.075,c,'metal');
 p.box(-end,.513,d,.058,1.066,.083,c,'metal');
 function tintFor(k){return k===1?orange:0xdacdb2}
}
export function escapeStair(b,l,{heights,span=5.716,colour=smoke}){
 const top=heights.at(-1),reach=2.294,half=span*.5,landingWidth=1.184,m=half-landingWidth;
 const spanZ=.995;
 for(const s of [-1,1])for(const z of [.218,reach-.096]){
   const x=s*(half-.121);
   b.box(x,(top+1.081)*.5,z,.159,top+1.081,.167,colour,'metal');
   if(l===0){
     b.box(x,.191,z,.342,.382,.329,0x918c7e,'concrete');
     b.box(x,.456,z,.222,.194,.238,orange,'metal');
   }
 }
 for(let i=1;i<heights.length;i++){
   const high=heights[i],low=heights[i-1],step=(high-low)*.5;
   landing(b,l,-m-.5*landingWidth,high,landingWidth,reach,colour,-1);
   landing(b,l,m+.5*landingWidth,low+step,landingWidth,reach,colour,1);
   if(l===2){
     b.box(.021,low+step,1.167,span-.37,2*step-.117,2.108,colour,'ribs');continue;
   }
   flight(b,l,low,.691,m,step,colour);
   flight(b,l,low+step,.691+spanZ,m,step,colour,-1);
   b.box(-m-.581,low+1.117,.049,1.053,2.239,.172,colour,'metal');
   if(l)continue;
   b.box(-m-.58,low+2.287,.131,1.111,.139,.191,pearl,'metal');
   b.box(-m-.593,low+1.384,.154,.572,.703,.067,0x486379,'glass');
   b.box(-m-.196,low+1.049,.212,.152,.045,.089,silver,'metal');
   b.box(-m-.562,low+2.404,.244,.563,.114,.205,warm,'lit');
   brace(b,[half-.184,low+step-.766,.208],[half-.184,low+step-.127,1.612],.06,colour);
   brace(b,[.051-half,high-.766,.211],[.051-half,high-.127,1.611],.061,colour);
   b.box(-m-.571,high-.183,1.07,1.314,.177,2.243,colour,'metal');
 }
 b.box(-m-.579,top+.941,.057,1.018,1.982,.164,colour,'metal');
 b.box(-m-.572,top+2.173,1.151,1.829,.146,2.551,colour,'metal',0,0,.056);
 if(l===0){
   for(const side of [-1,1])b.box(-m-.571+.693*side,top+1.073,2.185,.077,2.141,.078,colour,'metal');
   b.box(-m-.588,top+1.997,1.569,1.491,.047,.129,warm,'lit');
   for(const k of [-1,1])b.box(-m-.579,top+1.905+k*.137,.19,.452,.089,.09,k===1?pearl:orange,'paint');
 }
}
export function condenserBank(b,l,x,y,z,{n=2,tint=smoke,variant=0}={}){
 const p=b.at(x,y,z),span=1.61*n+.305;
 p.box(0,-.537,.569,span+.221,.118,1.24,tint,'metal');
 p.box(0,.591,.641,span+.192,.084,1.212,tint,'metal',0,0,.059);
 if(l){p.box(0,0,.582,span,1.04,1.171,tint,'grate');return;}
 for(let j=0;j<n;j++){
   const X=1.61*(j+.5-.5*n);
   unit(p,l,X-.069,.039,.311,(variant+j)%2);
   if(!l){
     wear(p,X+.481,-.629,.018,.947,1.621,1,.45);
     for(let i=0;i<2;i++)p.line([X+.516,.154-i*.064,.49],[X+.668,-.013-i*.064,.016],.033,0xb2b5a7,'metal');
   }
 }
 for(const s of [-1,1]){
   p.box(0,s*.443,1.167,span,.054,.066,tint,'metal');
   p.box(s*span*.5,.014,1.166,.073,1.141,.087,tint,'metal');
   if(!l){
     p.box(s*(span*.5-.049),.012,.569,.07,1.018,1.14,tint,'grate');
     brace(p,[s*span*.419,-.558,1.063],[s*span*.419,-1.197,.041],.041,tint);
   }
 }
 if(l===0){
   const count=3+n*5;
   for(let j=1;j<count;j++)p.box((j/count-.5)*span,0,1.162,.036,.888,.041,tint,'metal');
   p.box(0,-.141,1.154,span,.055,.076,tint,'metal');
 }
}

// Drain drops turn at the bottom and run laterally to the manifold, with
// a flanged red valve, stopcocks and insulated return lines.
export function manifold(b,l,{x=0,z=0,h=11,run=4.81,sign=1}={}){
 if(l===2)return;
 const p=b.at(x,0,z);
 drain(p,l,0,.339,.243,h-.369,0x9aacb3);
 for(let j=0;j<2;j++){
   const X=sign*(.284+j*.186),y=1.263+j*.278,tint=j===1?0xc98656:0x818887;
   p.rod(X,(h+y)*.5,.248,.071,h-y,tint,'metal');
   p.rod(X+sign*run*.5,y,.248,.071,run,tint,'metal',0,PI*.5);
   if(l)continue;
   p.put('ball',X,y,.248,.139,.139,.141,tint,'metal');
   for(let k=0;k<Math.floor(run/1.771);k++){
     const centre=X+sign*(.589+k*1.712);
     p.rod(centre,y,.248,.098,.079,smoke,'metal',0,PI*.5);
   }
 }
 if(l)return;
 for(let j=0;j<Math.floor(h/2.8);j++)p.box(.241*sign,2.237+2.694*j,.123,.636,.096,.211,smoke,'metal');
 const roll=sign*(run+.532);
 p.box(roll,1.416,.23,.721,.907,.331,0xb2b7aa,'paint');
 p.box(roll,1.522,.404,.484,.276,.037,0x294358,'glass');
 p.box(roll,1.167,.434,.516,.168,.047,navy,'ribs');
 const x0=sign*(run-.401);
 p.rod(x0,1.262,.323,.127,.269,0xb74c2f,'metal',PI*.5);
 p.put('ring',x0,1.262,.476,.412,.414,.414,0xce4926,'paint');
 for(let j=0;j<3;j++)p.box(x0,1.262,.476,.367,.038,.047,0xb63729,'metal',0,PI*j/3);
}
export function serviceBay(b,l,{w=5.981,h=3.674,tint=smoke}={}){
 b.box(0,.5*h,.079,w+.413,h,.207,0x27313a,'metal');
 b.box(0,h*.5,.211,w-.102,h-.121,.135,tint,'ribs');
 b.box(0,h-.047,.397,w+.257,.334,.661,0x1f2e34,'metal');
 if(l===2)return;
 for(const s of [-1,1]){
   b.box(s*w*.501,h*.5,.242,.239,h,.464,0x69717b,'metal');
   b.box(s*w*.51,.639,.655,.137,1.267,.148,orange,'metal');
   b.box(s*w*.51,1.325,.651,.14,.087,.15,silver,'metal');
   for(let i=0;i<3;i++)b.box(s*w*.51,.236+i*.349,.749,.137,.143,.054,navy,'paint',0,-.333);
 }
 if(l)return;
 for(let i=1;i<22;i++)b.box(0,i*(h-.309)/22,.293,w-.212,.027,.047,0x53636b,'metal');
 b.box(0,h-.256,.497,w-.333,.091,.141,warm,'lit');
 b.box(0,.105,.343,w-.137,.142,.166,black,'rubber');
 plaque(b,'safety',.151*w,1.739,.313,.708,.798,l);
 for(const k of [-1,1])b.box(-.652+k*.656,1.887,.31,1.046,.537,.069,0x1c303d,'glass');
}

