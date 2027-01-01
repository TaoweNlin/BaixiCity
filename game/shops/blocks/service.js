import * as T from 'three';
import {PI,seeded,drawOnce} from '../../library/kit.js';
import {steel,dark,pale,light,silver,bronze,grid,blockWall,faceMeta} from './skin.js';
import {enclosure,condenserFace} from './outsideUnit.js';
import {wear,appliance,skirt} from './weather.js';
import {tag} from './signs.js';
import {floorPitch,lintel,reveal} from './body.js';
const half=PI*.5;
const tube=new T.CylinderGeometry(.5,.5,1,6,1,true);
const dir=new T.Vector3(),up=new T.Vector3(0,1,0),rot=new T.Quaternion();
const iron=0x4d5961,black=0x19252c;
export function link(p,a,b,r,col=iron){
 dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
 const h=dir.length();if(h<.001)return;
 rot.setFromUnitVectors(up,dir.normalize());
 p.put(tube,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,r*2,h+Math.min(1.209*r,h*.31),r*2,col,'metal',rot)
}
function path(p,r,color,...pts){
 for(let i=1;i<pts.length;i++)link(p,pts[i-1],pts[i],r,color)
}
export function fusePanel(p,x,y,z,size=1){
 const m=p.at(x,y,z),w=size;
 wear(m,-.022,-.04,.006,.854*w,.912*w,0,.394);
 m.box(0,0,.078,.549*w,.677*w,.159,iron,appliance());
 enclosure(m,0,.008,.162,.531*w,.659*w,.061,steel);
 m.box(0,.007,.19,.489*w,.617*w,.013,0x7a8790,appliance());
 for(let k=0;k<3;k++)m.box(-.043*w,(.146+k*.044)*w,.211,.234*w,.017*w,.023,dark,'metal');
 tag(m,38,-.036*w,-.077*w,.201,.291*w,.266*w,.077);
 m.box(.176*w,0,.211,.027*w,.152*w,.034,black,'metal');
 for(const s of [-1,1])m.box(-.261*w,.217*s*w,.166,.019,.076,.032,silver,'metal')
}
export function electrical(p,x){
 const e=p.at(x,0,0);
 fusePanel(e,.143,1.626,.013,1.168);fusePanel(e,-.611,2.456,.027,.793);
 e.box(.877,1.391,.09,.423,.712,.174,steel,appliance());
 wear(e,.811,1.296,.005,.722,.983,0,.448);
 wear(e,.524,.778,.007,.739,1.358,1,.449);
 wear(e,.021,2.737,.012,.478,2.917,0,.309);
 e.box(.877,1.481,.193,.317,.277,.042,dark,'metal');
 for(let j=0;j<4;j++)e.box(.799+j*.052,1.47,.218,.028,.062,.007,j===3?0xf78639:0x97c3aa,'lit');
 path(e,.036,iron,[.882,1.048,.137],[.881,.594,.122],[.808,.441,.111],[.531,.436,.107],[.46,.567,.108],[.46,1.331,.106]);
 path(e,.024,steel,[-.617,2.222,.119],[-.617,1.785,.116],[-.498,1.633,.11],[-.164,1.654,.109]);
 for(let j=0;j<3;j++){
   const u=-.014+j*.069,h=3.451+.071*j;
   path(e,.014,black,[u,2.004,.121],[u,h-.132,.115],[u+.059,h-.039,.111],[u+.169,h,.111],[1.468,h,.117],[1.616,h+.116,.108],[1.616,4.293,.108]);
   if(j!==2){
    const x=.103+j*.069;
    path(e,.019,iron,[x,1.252,.104],[x,.731,.137],[x-.077,.563,.152],[x-.203,.534,.157],[x-.291,.603,.15],[x-.317,.711,.146],[x-.317,1.212,.141])
   }
 }
 for(let i=0;i<4;i++)e.box(.062,2.134+i*.382,.119,.242,.053,.061,silver,'metal');
 e.box(.069,1.219,.114,.281,.076,.091,bronze,'metal')
}
export function cooler(p,x,y,z,large=false,full=true){
 const a=p.at(x,y,z),w=large?1.385:1.019,h=large?.832:.642;
 if(full)enclosure(a,0,0,.209,w,h,.417,0xd1d5cd);
 else a.box(0,0,.209,w,h,.417,0xc4cccc,'metal');
 if(full){
   wear(p,x-.043,y-.077,.047,w*1.621,h*1.931,0,.483);
   wear(p,x+w*.209,y-h*1.184,.049,w*.773,1.754,1,.457)
 }
 if(full&&y<6)condenserFace(a,-w*.155,h*.884);
 else tag(a,32,-w*.15,.001,.422,h*.891,h*.896,.032);
 a.box(w*.214,0,.427,.023,h*.817,.036,iron,'metal');
 if(!full)return;
 tag(a,33,w*.349,-.043,.423,w*.192,h*.49,.051);
 a.box(w*.353,h*.277,.422,w*.191,.066,.037,0x259598,appliance());
 for(const side of [-1,1])tag(a,33,side*(w*.5+.003),.027,.214,.316,h*.641,.093,side*half);
 a.box(-w*.455,.001,.431,.016,h*.713,.023,steel,appliance());
 a.box(w*.478,.001,.431,.016,h*.716,.023,steel,appliance());
 for(const s of [-1,1]){
  a.box(0,h*.488*s,.214,w+.027,.043,.479,silver,'metal');
  a.box(s*w*.336,-h*.566,.212,.073,.061,.536,steel,'metal');
  link(a,[s*w*.336,-h*.806,.018],[s*w*.336,-h*.551,.313],.019,iron)
 }
 path(a,.021,dark,[w*.459,-.083,.109],[w*.626,-.102,.134],[w*.671,-.208,.121],[w*.654,-.526,.111],[w*.532,-.633,.007])
}
export function shutters(p,x,y,z,w,h,c){
 const a=p.at(x,y,z);
 wear(p,x-.052,y-.017,z-.015,w+.743,h+.738,0,.483);
 a.box(0,0,.039,w+.134,h+.143,.076,0x412f27,'metal');
 a.put(reveal(),0,0,.056,w,h,.141,c.trim,'paint');
 a.box(0,.006,.086,w-.041,h-.036,.046,0x152933,'metal');
 const n=Math.max(6,Math.floor(h/.106));
 for(let j=0;j<n;j++)a.box(0,-h*.449+(j+.5)*h*.901/n,.124,w-.063,h*.716/n,.092,j%3===1?0x5f5950:0x675d51,'metal',0,0,-.259);
 for(let j=0;j<3;j++)a.box(0,h*(j-1)*.286,.196,w+.084,.045,.057,black,'metal');
 a.box(0,-h*.53,.145,w+.214,.104,.318,c.trim,'metal')
}
function flower(){
 const m=drawOnce('blocks/windowbox',256,256,(g,w,h)=>{
   const r=seeded(691);
   for(let j=0;j<9;j++){
    const x=22+j*26,y=32+107*r();
    g.beginPath();g.strokeStyle='#536e49';g.lineWidth=4;g.moveTo(129,257);g.lineTo(x,y);g.stroke();
    for(let i=0;i<14;i++){
      const q=i*2.36,t=r();
      g.fillStyle=r.pick(['#789e48','#44743c','#82a355','#305c38','#a5b751']);
      g.beginPath();g.ellipse(x*t+129*(1-t)+21*Math.cos(q),y*t+249*(1-t)+21*Math.sin(q),16,7,q,0,PI*2);g.fill()
    }
    if(j%3!==1){
     for(let k=0;k<5;k++){const q=k*PI*.4;g.fillStyle=j%2?'#ffc7c4':'#f8908c';g.beginPath();g.ellipse(x+9*Math.cos(q),y+9*Math.sin(q),9,7,q,0,PI*2);g.fill()}
     g.fillStyle='#ffe8a5';g.beginPath();g.arc(x,y,4,0,PI*2);g.fill()
    }
   }
 },{unlit:false});
 m.alphaTest=.352;m.side=T.DoubleSide;m.shadowSide=T.DoubleSide;
 return m
}
export function planter(p,x,z,w){
 const a=p.at(x,0,z);
 a.box(0,.196,0,w,.366,.416,0x914f32,'paint');
 a.box(0,.378,0,w+.072,.083,.47,0xb06442,'paint');
 a.box(0,.421,0,w-.033,.038,.355,0x4f3929,'paint');
 const n=Math.round(w/.44);
 for(let j=0;j<n;j++)for(const s of [-1,1]){
   a.put('plane',w*((j+.5)/n-.5),.604+j%3*.033,s*.021,.619,.603,1,0xffffff,flower(),-.281,s*.726,.218*s)
 }
 wear(a,0,.012,0,w+.49,.827,0,.579,true);
 a.solid(0,0,w+.062,.491,.477,0,'planter')
}
let stairs;
function stairFlight(){
 if(stairs)return stairs;
 const p=[],idx=[];
 for(let j=0;j<13;j++){
  const x=j/13-.5,y=j/13,u=x+1/13,h=y+1/13,i=p.length/3;
  p.push(x,y,-.5,x,y,.5,x,h,-.5,x,h,.5,u,h,-.5,u,h,.5);
  idx.push(i,i+2,i+1,i+2,i+3,i+1,i+2,i+3,i+4,i+3,i+5,i+4)
 }
 const g=stairs=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(idx);g.computeVertexNormals();return g
}
function fireEscape(p,c){
 const {levels,trim,base,lod}=c;
 const n=Math.min(6,levels-1-(c.id===0&&levels>4?1:0));
 for(let k=0;k<n;k++){
   const y=4.577+k*floorPitch,s=k%2?1:-1;
   if(lod===1&&k%2===1)continue;
   p.box(2.231*s,y,.819,1.179,.125,1.361,iron,'metal');
   if(k!==n-1)p.line([s*1.751,y,1.433],[-s*1.751,y+floorPitch,1.433],.055,iron,'metal',true);
   if(lod!==0)continue;
   p.box(2.228*s,y+.55,1.429,1.159,1.013,.052,base,'ribs');
   p.box(2.227*s,y+1.121,1.43,1.273,.049,.079,steel,'metal');
   p.box(2.207*s,y+1.026,.061,.943,2.031,.181,0x544c3d,'metal');
   tag(p,35,2.224*s,y+1.396,.157,.431,.212,.257);
   p.line([s*2.242,y-.831,.049],[s*2.242,y,1.352],.042,steel,'metal',true);
   if(k===n-1)continue;
   p.put(stairFlight(),0,y,1.02,3.484,floorPitch,.827,steel,'metal',0,-s>0?0:PI);
   for(const g of [.537,1.047]){
    p.line([s*1.751,y+g,1.437],[-s*1.751,y+floorPitch+g,1.437],.024,steel,'metal',true)
   }
   for(let j=0;j<4;j++){
    const v=(j+.5)/4;
    p.box((.5-v)*s*3.502,y+.53+v*floorPitch,1.436,.037,1.087,.041,steel,'metal')
   }
 }
 if(lod===0){
  for(const s of [-1,1])p.box(-2.207+s*.256,2.811,1.346,.043,4.421,.046,iron,'metal');
  for(let k=0;k<13;k++)p.box(-2.207,.736+.297*k,1.346,.551,.037,.039,silver,'metal')
 }
}
export function service(b,c){
 const {id,width:w,d,mid,depth:D,back,H,levels,lod,base,wall,trim}=c;
 const wallRear=b.at(0,0,-d+.413,PI),rear=b.at(0,0,back,PI);
 const utility=wallRear.at(w*.311,0,0);
 const shafts=id===0&&levels>4?levels-2:id===5?Math.min(2,levels-1):id===6?Math.max(1,Math.floor((levels-1)*.45)):levels-1;
 const pipeTop=4.5+shafts*floorPitch-.132;
 const covered=c.serviceMount==='exit';
 if(!covered){
 wallRear.box(0,1.746,.116,3.743,3.478,.209,iron,'metal');
 tag(wallRear,33,0,1.587,.224,3.336,2.958,.046);
 tag(wallRear,35,0,3.244,.224,.831,.266,.321);
 }
 if(lod===0){
  wallRear.box(0,.17,.064,w,.335,.125,0xf1eee9,skirt());
  wear(wallRear,0,.431,.022,w,.832,2,.387);
  wear(wallRear,0,3.983,.026,w,.913,3,.351);
  if(c.serviceMount!=='utility')electrical(utility);
  shutters(wallRear,-.313*w,1.716,.011,1.631,1.367,c);
  if(!covered){
  wallRear.box(0,3.621,.169,4.199,.168,.389,base,'metal');
  for(let j=0;j<9;j++)wallRear.box(0,.263+j*.321,.24,3.32,.043,.061,0x9ca3a1,'metal');
  }
  if(!c.serviceMount)for(let j=0;j<3;j++)wallRear.box(0,4.107+j*.073,.117,w,.029,.029,black,'metal')
 }
 if(id!==5&&id!==6)fireEscape(rear,c);
 for(const s of [-1,1]){
  const side=b.at(s*(w*.5+.019),0,mid,s*half);
  const m=side.at(-s*D*.301,0,0),t=side.at(s*D*.301,0,0);
  const x=s*w*(id===6?.294:.434);
  rear.box(x,pipeTop*.5,.148,.104,pipeTop,.112,iron,'metal');
  side.box(-s*D*.424,pipeTop*.5,.221,.131,pipeTop,.13,steel,'metal');
  if(lod===0){
   m.box(0,1.669,.144,3.23,3.296,.143,faceMeta(id,1,c.seed,2),blockWall());
   m.box(0,.148,.219,3.246,.273,.113,0xb6a994,skirt());
   wear(side,0,3.891,.052,D,.81,3,.334);
   wear(side,0,.416,.061,D,.798,2,.341);
   electrical(m.at(-.26,0,.226));
   t.box(.089,1.642,.041,2.601,3.261,.119,faceMeta(id,1,c.seed,2),blockWall());
   shutters(t,.1,1.73,.131,1.517,1.41,c);
   planter(t,.141,.521,1.376);
   if(id!==0)tag(side,34,-s*D*.062,1.342,.24,.697,.687,.16);
   if(id!==0)side.box(-s*D*.062,1.34,.169,.779,.771,.126,0xa04136,'metal');
   for(let j=0;j<7;j++){
    const a=(j/7-.5)*D*.906;
    link(side,[a,4.016-.196*Math.sin(j*.894),.166],[a+D*.906/7,4.016-.196*Math.sin((j+1)*.894),.166],.019,dark)
   }
  }
  if(!lod&&id!==6){
    side.box(-s*D*.277,4.5+(pipeTop-4.5)*.5,.026,1.764,pipeTop-4.501,.032,faceMeta(id,1,c.seed,2),blockWall());
    side.box(-s*D*.277+.781,4.49+(pipeTop-4.5)*.5,.095,.052,pipeTop-4.51,.049,iron,appliance())
  }
  for(let k=0;k<shafts;k++){
    const y=5.365+k*floorPitch;
    if(lod===0){
      rear.box(x,y,.071,.175,.061,.328,silver,'metal');
      side.box(-s*D*.424,y,.131,.187,.086,.346,iron,'metal')
    }
    if(k%(lod===0?(levels>7?3:2):4)===0){
      // Mount within the opaque sill course, clear of the glazed centre.
      // The first slab has a deeper cornice so give its brackets more reach.
      const sill=4.5+k*floorPitch+(k===0?.412:id===2?.258:.193);
      const lip=k===0?.239:.159;
      if(id!==6||s===1)cooler(side,-s*D*.277,sill,lip,id===2,lod===0&&k<5);
      if(lod===0&&id!==6)cooler(rear,x*.737,sill,.113,false,k===4)
    }
  }
 }
}
export function roof(b,c){
 const {width:w,H,mid,depth:d,base,trim,id,lod}=c;
 const x=id===3||id===5?-.17*w:id===6?-.194*w:id===2?.279*w:.106*w,z=mid+(id===2?1.9:id===6?-.428:id===3?-.307:-.739);
 const top=id===3?1.774:id===6?2.236:id===2?.279:id===5?.48:.378;
 const p=b.at(x,H+top,z);
 if(id===1)return;
 p.box(0,.682,0,w*.288,1.333,2.489,steel,'ribs');
 if(lod===2)return;
 p.box(0,1.373,0,w*.303,.127,2.654,base,'metal');
 tag(p,33,0,.711,1.266,w*.199,.882,.093);
 if(lod!==0)return;
 for(const s of [-1,1]){
  const a=s*w*.102;
  p.box(a,1.615,0,.918,.476,.916,silver,'metal');
  tag(p,32,a,1.869,0,.779,.773,.078,0,-half);
  p.box(a,.223,-1.613,.269,.386,1.058,steel,'metal')
 }
 p.box(0,.431,-2.113,w*.219,.421,.397,steel,'metal');
 for(const y of [.611,1.166])p.box(0,y,-2.36,w*.301,.046,.044,steel,'metal');
 for(let i=-2;i<=2;i++)p.box(i*w*.071,.566,-2.367,.042,1.133,.047,iron,'metal')
}
