import * as T from 'three';
import {PI} from '../../library/kit.js';
import {tag} from './signs.js';
import {steel,dark,pale,light,silver,bronze,blockWall,faceMeta} from './skin.js';
import {planter,link} from './service.js';

function coffee(b,p,c,w){
 const {base,trim,front}=c;
 const x=-w*.5;
 const a=p.at(x,0,0,-PI*.25);
 a.box(0,3.481,.389,1.796,.995,.176,base,'metal');
 tag(a,8,0,3.474,.483,.892,.89,.49);
 for(const h of [2.979,3.971])a.box(0,h,.481,1.814,.041,.076,bronze,'metal');
 for(const s of [-1,1]){
   planter(p,s*w*.403,.818,1.474);
   p.box(s*w*.399,.229,.39,1.892,.417,.18,base,'paint')
 }
 const menu=p.at(-2.311,0,.849,-.123);
 for(const s of [-1,1]){
   menu.box(.332*s,.596,0,.043,1.178,.059,trim,'paint',0,0,.117);
   menu.box(.332*s,.548,-.141,.042,1.07,.057,trim,'paint',0,0,-.132)
 }
 menu.box(0,.731,.014,.689,.855,.092,trim,'paint');
 tag(menu,24,0,.742,.063,.618,.783,.159);menu.solid(0,-.019,.712,.39,1.169,0,'city.board')
}
function workshop(b,p,c,w){
 const {base,trim}=c;
 const a=p.at(-w*.307,0,.121),span=Math.min(5.55,w*.292);
 a.box(0,1.484,.146,span,2.93,.311,base,'metal');
 tag(a,33,0,1.204,.309,span-.314,2.018,.031);
 for(let j=0;j<11;j++){
  a.box(0,.245+j*.193,.321,span-.359,.036,.065,j%2?iron:steel,'metal')
 }
 for(const s of [-1,1]){
  a.box(s*span*.496,1.49,.243,.176,2.972,.271,dark,'metal');
  a.box(s*span*.308,2.472,.337,span*.302,.417,.033,0x89b7c6,'paint');
  for(let j=0;j<3;j++)a.box(s*span*.466,.324+.193*j,.397,.112,.118,.044,0xffb952,'paint',0,-s*.286)
 }
 a.box(0,2.467,.344,span*.274,.418,.04,0x6d98a8,'paint');
 a.box(0,2.821,.31,span+.29,.266,.433,steel,'metal');
 a.box(0,2.654,.483,span-.145,.063,.044,light,'lit');
 a.solid(0,0,span,.671,2.996,0,'city.shutter');
 const t=p.at(w*.419,0,.093);
 t.box(0,1.461,.171,.577,2.9,.267,trim,'ribs');
 for(const s of [-1,1]){
  t.box(s*.241,1.529,.322,.053,2.757,.116,dark,'metal');
  t.box(s*.217,.341,.321,.097,.657,.126,0xd28935,'paint')
 }
 t.box(0,1.388,.318,.344,.531,.13,iron,'metal');
 tag(t,38,0,1.357,.388,.301,.266,.067)
}
const iron=0x455059;
const produceFruit=new T.SphereGeometry(.5,8,4);
function groceries(b,p,c,w){
 const {base,trim}=c;
 const a=p.at(-2.468,0,.619);
 a.box(0,.442,0,1.367,.711,.593,trim,'paint');
 a.box(0,.797,0,1.476,.091,.641,base,'paint');
 for(const s of [-1,1]){
  a.box(.681*s,.831,0,.073,.986,.076,dark,'metal');
  a.box(.686*s,.163,0,.119,.289,.113,dark,'metal')
 }
 for(let j=0;j<3;j++){
  const x=(j-1)*.446;
  a.box(x,.927,.01,.391,.167,.512,pale,'paint');
  for(let k=0;k<4;k++)a.put(produceFruit,x+(k%2-.5)*.211,1.054,.028+(k>>1)*.203-.112,.203,.221,.216,[0xff9836,0x99c352,0xe74428][j],'paint');
  a.box(x+.036,1.176,.099,.089,.02,.043,0x4d9e53,'paint',.472,.171)
 }
 a.box(0,.437,.323,1.204,.457,.042,c.base,'metal');
 tag(a,26,0,.421,.352,.422,.393,.281);
 for(const s of [-1,1])a.box(s*.594,.496,.341,.043,.621,.046,steel,'metal');
 a.box(0,1.307,-.183,1.47,.249,.071,base,'metal');tag(a,2,0,1.309,-.139,1.424,.235,.212);
 a.solid(0,0,1.492,.661,1.368,0,'city.fruit');
 planter(p,w*.376,.719,1.29)
}
function lobby(b,p,c,w){
 const {base,trim}=c;
 for(const s of [-1,1]){
  const x=s*w*.326;
  const t=p.at(x,0,0);
  t.box(0,1.731,.079,.582,3.46,.575,base,'ribs');
  for(const j of [-1,1])t.box(.221*j,1.721,.372,.053,3.212,.083,trim,'metal');
  t.box(0,1.564,.405,.029,2.271,.046,c.lamp,'lit');
  t.box(0,.196,.151,.749,.378,.733,dark,'metal');t.solid(0,.264,.746,.713,3.612,0,'city.pillar');
  planter(p,x-s*1.317,.668,1.151)
 }
}
function outlet(b,p,c,w){
 const {base,trim}=c;
 for(const s of [-1,1]){
  const a=p.at(s*w*.292,0,.493);
  a.box(0,.391,0,1.726,.763,.666,base,'ribs');
  a.box(0,.774,0,1.811,.073,.712,steel,'metal');
  for(let j=0;j<3;j++){
   const u=.539*(j-1);
   a.box(u,1.052,.026,.469,.412,.352,trim,'paint');
   tag(a,j===0?15:j===1?12:39,u,1.066,.213,.427,.357,.387);
   a.box(u,.841,.307,.353,.096,.063,pale,'paint',0,0,-.228)
  }
  a.box(0,.411,.342,1.285,.351,.053,dark,'metal');tag(a,7,0,.404,.377,1.236,.303,.917);
  a.solid(0,0,1.814,.75,1.235,0,'city.promo')
 }
}
function fareGate(b,p,c,w){
 for(let j=-1;j<=1;j++){
   const a=p.at(j*1.222,0,.411);
   a.box(0,.524,0,.306,.989,1.148,steel,'metal');
   a.box(0,1.042,.032,.331,.095,1.166,dark,'metal');
   a.box(0,1.102,.388,.229,.041,.218,c.base,'metal');
   a.box(0,.84,.591,.254,.172,.054,dark,'metal');
   a.box(0,.848,.622,.056,.097,.018,c.lamp,'lit');
   a.box(0,.849,.622,.118,.034,.018,c.lamp,'lit');
   if(j<1)a.box(.361,.546,0,.491,.481,.041,0x208b82,'paint')
 }
 p.solid(0,.412,2.987,1.162,1.104,0,'city.turnstiles');
 for(const s of [-1,1]){
  const a=p.at(s*w*.252,0,.26);
  a.box(0,1.528,0,.979,2.942,.293,silver,'metal');
  tag(a,37,0,1.743,.163,.86,1.237,.814);
  a.box(0,.892,.222,.808,.179,.205,dark,'metal',0,0,.239);
  a.box(0,2.611,.182,.888,.289,.091,c.base,'paint');
  tag(a,5,0,2.619,.234,.824,.226,.617);
  a.solid(0,.089,1.009,.44,2.96,0,'city.ticket')
 }
}
function readingRoom(b,p,c,w){
 const n=Math.max(4,Math.round(w/2.079));
 for(let j=0;j<n;j++)p.box((j-(n-1)*.5)*w/n,2.917,.402,.156,.237,1.512,c.trim,'paint');
 for(const s of [-1,1]){
   const a=p.at(s*w*.379,0,.573);
   a.box(0,.333,0,1.444,.654,.686,c.wall,'paint');
   a.box(0,.67,0,1.524,.077,.691,c.base,'metal');
   for(let i=-1;i<=1;i++){
    a.box(i*.387,.904,0,.305,.429,.212,c.trim,'paint',0,.129*i);
    tag(a,i===1?30:36,i*.387,.904,.116,.283,.389,.127)
   }
   a.solid(0,0,1.508,.698,1.1,0,'city.book')
 }
}
const makers=[coffee,workshop,groceries,lobby,outlet,fareGate,readingRoom];
export function shopfrontItems(b,c){
 makers[c.id](b,b.at(0,0,c.front),c,c.width)
}
