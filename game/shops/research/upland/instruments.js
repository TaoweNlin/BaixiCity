import * as T from 'three';
import {opticalFinish} from './dome.js';
import {scopeTitle} from './charts.js';
import {PI,TAU,brace,ring,round,block,porticoLight,annulus,seeded,terraceTree,finish,glowTube,display,chart,spot,
 DECK,scopes,benches,beds,milk,chalk,cloud,alloy,grey,steel,blue,ink,deep,marine,cyan,brass,honey,warm,orange,rust} from './kit.js';
import {cookUnderstory} from '../../../pipeline/understory.js';
import {leafSurface} from '../../../pipeline/sprigs.js';
import {bush} from '../skyline/green.js';

function telescope(b,l,k,pose){
 const [x,z,yaw,target]=pose,p=b.at(x,DECK,z,yaw);
 block(p,'upland.scope',0,0,0,.586,1.949,.575,5,marine);
 p.anchor('telescope',0,0,-1.013,0,{title:'观景镜 · '+target,target,scopeHeight:1.565,pitch:.116,fov:28});
 if(l===2){
   p.box(0,.776,0,.196,1.563,.202,marine,'metal');
   p.box(0,1.632,.015,.436,.31,.744,chalk,'metal',0,0,-.116);return;
 }
 if(!l)scopeTitle(p,target);
 const elev=.116,axis=PI*.5-elev,c=Math.cos(elev),s=Math.sin(elev);
 const part=(t,r,h,tint,m='metal',off=0,above=0)=>{
   const y=1.576+t*s+above*c,z=t*c-above*s+.083;
   p.rod(off,y,z,r,h,tint,m,axis,0,!l&&r>.102);
 };
 p.rod(0,.064,0,.354,.127,ink,'metal',0,0,!l);
 p.rod(0,.143,0,.286,.097,steel,'metal');
 p.rod(0,.612,0,.119,.963,marine,'ribs');
 p.rod(0,.947,0,.169,.096,brass,'brass');
 p.rod(0,1.134,0,.146,.34,chalk,'metal');
 p.rod(0,1.222,0,.206,.146,blue,'metal');
 p.box(0,1.314,.042,.68,.133,.239,marine,'metal');
 for(const k of [-1,1]){
   p.box(k*.314,1.427,.067,.083,.415,.181,marine,'metal',0,0,.095);
   p.rod(k*.317,1.575,.077,.143,.149,alloy,'metal',0,PI/2);
   p.rod(k*.411,1.575,.077,.107,.049,ink,'rubber',0,PI/2);
   part(.021,.132,.672,milk,'paint',k*.125);
   part(.263,.142,.13,marine,'metal',k*.125);
   part(.348,.154,.079,ink,'rubber',k*.125);
   part(.389,.127,.026,brass,'brass',k*.125);
   part(.403,.109,.019,l?0x286594:0xffffff,l?'glass':opticalFinish(),k*.125);
   part(-.334,.088,.13,ink,'rubber',k*.097,.007);
   if(!l){
     part(-.391,.091,.063,steel,'metal',k*.097,.007);
     part(-.438,.092,.051,deep,'rubber',k*.097,.007);
     part(-.464,.067,.019,0xffffff,opticalFinish(),k*.097,.007);
     part(-.272,.117,.052,brass,'brass',k*.125);
     part(.187,.136,.051,marine,'ribs',k*.125);
     p.rod(k*.436,1.572,.078,.076,.048,brass,'brass',0,PI/2);
     p.rod(k*.472,1.573,.076,.039,.036,deep,'rubber',0,PI/2);
     p.box(k*.209,1.379,.035,.22,.097,.136,grey,'metal');
     p.box(k*.286,1.053,.013,.059,.444,.074,marine,'metal');
     p.rod(k*.126,.128,.246,.031,.051,brass,'brass');
     p.rod(k*.126,.128,-.246,.031,.051,brass,'brass');
   }
 }
 p.box(0,1.563,-.119,.536,.226,.213,blue,'metal',0,0,-elev);
 if(!l){
   p.box(0,.784,-.141,.328,.382,.178,steel,'metal');
   for(const y of [.344,.858,1.089])p.rod(0,y,0,.134,.036,brass,'brass');
   p.put(annulus(1,.87),0,.643,.001,.354,.076,.348,alloy,'metal');
   p.rod(0,1.126,.007,.069,.616,marine,'metal',0,PI/2);
   for(let j=0;j<4;j++)part(-.019+j*.053,.063,.034,grey,'metal',0,.126);
   p.box(0,.807,-.237,.271,.266,.037,ink,'paint');
   p.box(0,.72,-.266,.112,.024,.026,brass,'brass');
   p.box(.124,.796,-.268,.013,.036,.021,cyan,'lit');
   for(let j=0;j<6;j++){
     const a=j*TAU/6;
     p.rod(.177*Math.sin(a),1.295,.177*Math.cos(a),.021,.033,brass,'brass');
   }
   p.rod(0,1.679,-.061,.053,.156,brass,'brass',axis);
   part(-.221,.053,.078,steel,'metal',0,.104);
   p.box(0,.016,-1.036,.799,.02,.311,ink,'rubber');
   for(let i=0;i<4;i++)p.box((i-1.5)*.164,.029,-1.044,.08,.011,.193,grey,'metal');
 }
}
function seat(b,l,spot){
 const [x,y,z,yaw]=spot,p=b.at(x,y,z,yaw);
 block(p,'bench',0,0,0,2.161,.911,.683,5,rust);
 p.anchor('bench',0,0,.027,0,{seatHeight:.464,action:'sit',title:y?'在观星台坐下':'在坡脚休息'});
 if(l===2)return;
 for(const sign of [-1,1]){
   p.box(.832*sign,.221,.006,.139,.442,.574,marine,'metal');
   p.box(.835*sign,.626,-.303,.073,.561,.077,marine,'metal',0,0,-.141);
   if(!l){
     p.box(.834*sign,.074,.009,.336,.108,.646,steel,'metal');
     p.box(.937*sign,.512,-.013,.059,.342,.053,brass,'brass');
     p.box(.937*sign,.671,-.046,.073,.067,.518,marine,'metal');
   }
 }
 const n=l?1:4;
 for(let i=0;i<n;i++)p.box(0,.423,.026+((i+.5)/n-.5)*.568,2.149,.082,.532/n,0xae7046,'wood');
 p.box(0,.737,-.297,2.143,.26,.081,0xaf7448,'wood',0,0,-.138);
 p.box(0,.904,-.315,2.143,.059,.083,rust,'wood',0,0,-.138);
 if(!l)p.box(0,.34,.233,1.512,.049,.051,warm,'lit');
}
function orrery(b,l){
 const p=b.at(11.736,DECK,9.347,.149);
 block(p,'upland.orrery',0,0,0,3.047,4.372,3.047,5,brass);
 p.rod(0,.161,0,1.586,.322,steel,'stone',0,0,!l);
 p.rod(0,.411,0,1.381,.212,milk,'ceramic',0,0,!l);
 p.rod(0,.682,0,1.032,.406,ink,'ribs',0,0,!l);
 p.rod(0,.916,0,1.094,.128,brass,'brass',0,0,!l);
 p.rod(0,1.318,0,.183,.942,blue,'metal');
 if(!l){
   display(p,1,'optics',0,.674,1.049,.591,.322);
   for(let i=0;i<16;i++){
     const a=i*TAU/16;
     p.rod(1.472*Math.sin(a),.324,1.472*Math.cos(a),.051,.046,honey,'lit');
   }
 }
 const q=p.at(0,2.662,0);
 q.put('ball',0,0,0,1.017,1.017,1.017,honey,glowTube());
 q.put(annulus(l,.893),0,0,0,3.334,.216,3.334,brass,'brass',PI*.5,.173,.079);
 q.put(annulus(l,.926),0,0,0,2.909,.149,2.909,milk,'ceramic',.621,-.429,.158);
 q.put(annulus(l,.958),0,0,0,2.451,.127,2.451,marine,'metal',.757,0,.572);
 if(l<2){
   brace(q,[-.647,-1.571,0],[.658,1.571,0],.046,marine);
   q.put(annulus(1,.951),0,0,0,1.904,.064,1.904,cyan,'lit',.199,.168,-.423);
   for(const [u,v,t,rx,ry,rz,ang,c,size] of [
      [3.334,3.334,.893,PI*.5,.173,.079,-.889,marine,.352],
      [2.909,2.909,.926,.621,-.429,.158,3.901,orange,.341],
      [2.451,2.451,.958,.757,0,.572,1.187,alloy,.297]]){
     const mid=(1+t)*.25;
     const pos=new T.Vector3(Math.sin(ang)*u*mid,0,Math.cos(ang)*v*mid);
     pos.applyEuler(new T.Euler(rx,ry,rz,'YXZ'));
     q.put('ball',pos.x,pos.y,pos.z,size,size,size,c,'paint');
   }
   for(const s of [-1,1])q.rod(.651*s,1.549*s,0,.128,.287,steel,'metal',0,-.392);
   if(!l)for(let i=0;i<24;i++){
     const a=i*TAU/24;
     q.box(1.567*Math.sin(a),1.567*Math.cos(a),.158,.036,i%3?.085:.132,.049,deep,'metal',0,-a);
   }
   spot(q,0,.291,.239,5.831,5.847,0xffb46b);
 }
}
function guide(b,l,x,z,yaw,key){
 const p=b.at(x,DECK,z,yaw);
 block(p,'upland.chart',0,0,0,1.561,1.238,.642,5,blue);
 if(l===2)return;
 for(const k of [-1,1]){
   p.box(k*.639,.487,.019,.101,.983,.151,marine,'metal');
   p.box(k*.639,.061,0,.252,.116,.537,grey,'metal');
 }
 p.box(0,1.013,0,1.69,.871,.122,steel,'metal',0,0,-.58);
 chart(p,key,0,1.053,.062,1.531,.789,0,-.58);
 p.box(0,1.299,-.179,1.633,.066,.076,brass,'brass');
}
function bed(b,l,pose,index,seed){
 const [x,y,z,w,yaw]=pose,p=b.at(x,y,z,yaw),random=seeded(seed+index*67);
 block(p,'planter',0,0,0,w,1.177,1.224,5,0x597a4c);
 p.box(0,.235,0,w,.469,1.207,0xebdfcb,finish('fairface'));
 if(l===2){
   p.box(0,.773,0,w-.069,.694,1.142,0x4f7346,'green');return;
 }
 for(const k of [-1,1]){
   p.box(0,.47,.558*k,w+.081,.096,.14,grey,'stone');
   p.box(k*(w*.5-.027),.47,0,.14,.096,1.013,grey,'stone');
 }
 const n=Math.max(2,Math.ceil(w/(l?2.437:1.376)));
 for(let j=0;j<n;j++){
   const X=w*((j+.5)/n-.5);
   if(!l){
     const type=(j+index)%4===1?'hydrangea':'hedge';
     p.put(cookUnderstory(type,(j+index)%2,type==='hedge'?2:1),X,.452,(random()-.5)*.244,w/n*1.213,1.068+.427*random(),1.151,0xffffff,leafSurface(),0,random()*TAU);
   }else bush(p,1,X,.957,0,w/n*1.533,1.36,1.432,0x547c49,random()*TAU);
 }
 if([1,4,5,7].includes(index))terraceTree(p,1,-w*.239,.461,0,2.376+.681*random(),seed+index*11);
}
export function instruments(b,l,seed){
 for(const [i,s] of scopes.entries())telescope(b,l,i,s);
 for(const s of benches)seat(b,l,s);
 for(const [i,a] of beds.entries())bed(b,l,a,i,seed);
 orrery(b,l);
 guide(b,l,-19.772,8.037,.299,'stars');
 guide(b,l,15.874,6.308,-.274,'visit');
 if(l===2)return;
 const q=b.at(1.423,DECK,5.593);
 ring(q,1,0,.021,0,3.133,.035,3.133,brass,'brass',.961);
 ring(q,1,0,.021,0,2.819,.037,2.819,ink,'metal',.913);
 q.box(0,.022,0,1.912,.033,1.912,blue,'metal');
 chart(q,'dial',0,.041,0,1.876,1.876,0,-PI*.5,0xc4bbac);
 if(!l)for(let j=0;j<24;j++){
   const a=j*TAU/24;
   q.box(1.451*Math.sin(a),.029,1.451*Math.cos(a),.036,.038,j%3?.123:.235,steel,'metal',a);
 }
}
