import {unit} from '../../estuary/east/goods.js'
import {P,PI,soft,bolts,fan,grille,stripe,lampshade} from './finish.js'
import {plate} from './plates.js'

// The broad face points back toward the entry of each shipping lane.
function barrier(b,w,zone){
 const n=Math.max(1,Math.round(w/2.18)),step=w/n
 for(let j=0;j<n;j++){
   const q=b.at((j+.5-n/2)*step),l=step-.029
   soft(q,0,.151,0,l,.287,1.036,0xaab8bc,'concrete',.064)
   soft(q,0,.54,0,l-.037,.826,.8,0xd3dedf,'concrete',.083)
   soft(q,0,.948,0,l-.036,.215,.805,P.amber,'paint',.056)
   for(const side of [-1,1]){
     const p=q.at(0,0,0,side>0?0:PI)
     p.box(0,.696,.407,l-.124,.25,.019,P.navy,'paint')
     p.box(0,.417,.427,l-.121,.302,.108,0xafb9c1,'concrete',0,0,-.255)
     p.box(0,.248,.496,l-.125,.074,.02,P.grey,'metal')
     for(const s of [-1,1]){
        p.box(s*l*.27,.121,.509,.263,.131,.017,P.slate,'rubber')
        p.box(s*(l*.5-.164),.685,.437,.067,.204,.038,P.trim,'metal')
        for(let z=0;z<2;z++)p.box(s*(l*.5-.164),.622+z*.115,.463,.042,.042,.014,P.navy,'metal',0,PI/4)
     }
     stripe(p,0,.691,.425,l*.56,.15,P.amber,P.iron)
     p.box(0,.899,.412,l-.211,.028,.009,P.white,'lit')
     const stamp=side===1?['apron','hall','dock'][zone]:'berth'
     if(j===0)plate(p,stamp,-l*.265,.423,.492,l*.234,.188,0,-.255)
     for(const f of [-1,1])p.box(f*(l*.5-.16),.895,.428,.119,.067,.021,zone===1?P.signal:P.mint,'lit')
     // Recessed forklift slots with steel linings and a genuine shadow lip.
     for(const f of [-1,1]){
        p.box(f*l*.27,.119,.524,.226,.094,.016,P.navy,'rubber')
        p.box(f*l*.27,.166,.538,.232,.028,.032,P.slate,'metal')
     }
   }
   for(const side of [-1,1])q.box(l*.39*side,1.055,0,.134,.014,.446,P.slate,'metal')
 }
}
function steelBundle(b,w){
 b.box(0,.109,0,w,.218,1.037,P.iron,'paint')
 b.box(0,.283,0,w-.024,.19,.989,P.slate,'metal')
 b.box(0,.658,0,w-.06,.71,.772,P.iron,'ribs')
 for(const side of [-1,1]){
   const p=b.at(0,0,0,side>0?0:PI)
   for(let j=0;j<3;j++){
     const y=.432+j*.225
     p.rod(0,y,.389,.107,w-.037,j===1?P.slate:P.grey,'metal',0,PI/2)
     for(const s of [-1,1])p.rod(s*(w*.5-.014),y,.389,.071,.016,P.black,'rubber',0,PI/2)
   }
   p.box(0,.157,.526,w-.24,.079,.016,P.amber,'paint')
   p.box(0,.221,.527,w*.172,.15,.015,P.iron,'coat')
   for(const s of [-1,1])p.box(s*w*.21,.108,.519,w*.091,.113,.022,P.black,'rubber')
 }
 for(const a of [-.38,-.19,0,.19,.38])b.rod(0,.963,a,.094,w-.047,a===0?P.trim:P.grey,'metal',0,PI/2)
 for(const s of [-1,1])for(const t of [.211,.424]){
   const x=w*s*t
   b.box(x,.685,0,.083,.69,1.014,P.blue,'canvas')
   b.box(x,1.036,0,.088,.052,.997,P.sky,'canvas')
   for(const u of [-1,1])b.box(x,.685,u*.512,.134,.151,.023,P.trim,'metal')
 }
 plate(b,'tag',0,.677,.511,.63,.31)
}
function hauler(b,w){
 soft(b,0,.302,0,w,.348,1.029,P.amber,'paint',.067)
 soft(b,0,.736,0,w-.2,.635,.92,P.iron,'paint',.044)
 for(const side of [-1,1]){
   const q=b.at(0,0,0,side>0?0:PI)
   q.box(0,.452,.525,w-.48,.045,.023,P.light,'lit')
   q.box(0,.234,.525,w*.24,.131,.021,P.black,'rubber')
   for(const s of [-1,1]){
     q.rod(s*w*.383,.189,.47,.168,.089,P.black,'rubber',PI/2,0,true)
     q.rod(s*w*.383,.189,.529,.087,.027,P.grey,'metal',PI/2)
     q.box(s*(w/2-.221),.744,.476,.126,.527,.066,P.slate,'metal')
     grille(q,s*w*.252,.692,.476,w*.229,.318)
     q.box(s*(w*.5-.339),.928,.485,.121,.04,.038,P.mint,'neon')
   }
   plate(q,'berth',0,.74,.472,.925,.472)
 }
 b.box(0,1.046,0,w-.316,.029,.379,P.black,'rubber')
 const n=Math.floor((w-.27)/.165)
 for(let j=1;j<n;j++)b.rod(w*((j/n-.5)*.91),1.022,0,.04,.601,P.grey,'metal',PI/2)
}
function switchroom(b,w,d,h){
 b.box(0,.127,0,w,.254,d,0x8595a2,'concrete')
 soft(b,0,h*.5+.024,0,w-.116,h-.243,d-.096,0x255476,'paint',.078)
 b.box(0,h-.114,0,w,.189,d,P.iron,'paint')
 b.box(0,h-.027,0,w-.131,.053,d-.085,P.trim,'paint')
 for(const side of [-1,1]){
  const p=b.at(0,0,0,side>0?0:PI)
  const z=d*.5-.035
  soft(p,-w*.116,h*.505,z,w*.698,h-.557,.068,P.trim,'paint',.021)
  fan(p,-w*.211,h*.51,z+.031,Math.min(h-.754,w*.409))
  grille(p,w*.094,h*.491,z+.042,w*.143,h-.941)
  stripe(p,w*.338,.512,z+.029,w*.177,.144)
  plate(p,side===1?'one':'isolate',w*.345,h*.662,z+.047,w*.204,w*.102,0)
  lampshade(p,w*.306,h-.293,z,w*.276,P.mint)
  for(const n of [-1,1]){
    p.box(n*(w*.5-.094),h*.512,z,.092,h-.392,.124,P.iron,'metal')
    p.box(n*(w*.5-.094),.476,z+.073,.071,.347,.029,P.amber,'paint')
  }
  const a=b.at(0,0,0,side*PI/2),e=w*.5
  grille(a,0,h*.61,e-.047,d-.372,.683)
  a.box(0,.58,e-.033,d-.38,.126,.073,P.trim,'paint')
  a.rod(0,h-.193,e+.004,.043,d-.319,P.amber,'metal',0,PI/2)
  bolts(a,0,.442,e-.017,d-.39,.412)
 }
}
function consolePanel(b){
 soft(b,0,.3,0,2.18,.6,1.543,P.iron,'paint',.075)
 b.box(0,1.184,0,1.992,1.92,1.274,P.navy,'ribs')
 soft(b,0,1.364,.529,2.035,1.56,.317,P.black,'metal')
 plate(b,'scan',0,1.486,.697,1.73,.857)
 b.box(0,1.998,.306,2.19,.292,.83,P.teal,'coat')
 plate(b,'terminal',0,2,.737,1.1,.247)
 b.box(0,.876,.676,1.926,.136,.251,P.grey,'metal',0,0,.136)
 b.box(0,.655,.696,.977,.36,.141,P.slate,'rubber')
 for(let j=0;j<8;j++)b.box(-.354+j*.101,.672,.781,.064,.057,.012,j===7?P.mint:P.grey,'lit')
 for(const s of [-1,1]){
   const x=s*.95
   b.box(x,1.276,.697,.04,1.001,.03,P.mint,'neon')
   b.box(x,1.354,-.42,.168,1.58,.29,P.grey,'metal')
   b.box(x,.37,.791,.104,.352,.058,P.amber,'coat')
 }
 b.rod(.89,2.139,-.182,.072,.179,P.signal,'lit',0,0,true)
 grille(b.at(0,0,0,PI),0,1.312,.62,1.381,.96)
}
function recorder(b){
 soft(b,0,.097,0,1.858,.187,1.344,P.slate,'metal')
 soft(b,0,.54,0,1.625,.797,1.064,P.navy,'paint',.062)
 stripe(b,0,.255,.566,1.257,.111)
 soft(b,0,1.155,.034,1.26,.511,.814,0xf7a727,'paint',.073)
 b.box(0,1.217,.049,1.278,.05,.825,P.black,'rubber')
 for(const x of [-.425,.425]){
  b.box(x,1.141,.042,.122,.531,.866,P.iron,'metal')
  b.box(x,1.206,.483,.165,.184,.042,P.trim,'metal')
  b.box(x,1.206,.51,.089,.098,.017,P.mint,'lit')
 }
 plate(b,'radio',0,1.094,.457,.601,.156)
 b.box(0,.852,.545,1.377,.057,.027,P.mint,'neon')
 plate(b,'tag',0,.611,.555,.68,.294)
}
// The two seized upper units still have their ISO end fittings. The
// occupiers replaced the carrier's livery and ran a lock bar through them.
function seized(b,w,d){
 b.box(0,1.281,0,w-.092,2.391,d-.187,P.navy,'ribs')
 for(const side of [-1,1]){
   const q=b.at(0,0,0,side>0?0:PI)
   q.box(0,1.277,d*.5-.118,w-.24,1.885,.119,P.ink,'ribs')
   for(let j=-8;j<=8;j++)q.box((w-.779)*j/16,1.281,d*.5-.064,.072,2.268,.094,P.iron,'metal')
   for(const n of [-1,1]){
      q.box(0,1.283+n*1.198,d*.5-.079,w-.116,.17,.164,P.iron,'paint')
      q.box(n*(w*.5-.111),1.281,d*.5-.08,.168,2.549,.161,P.slate,'metal')
      for(const y of [.094,2.481])q.box(n*(w*.5-.102),y,d*.5-.098,.19,.159,.201,P.grey,'metal')
      q.box(n*(w*.5-.549),1.253,d*.5+.021,.447,1.993,.026,P.navy,'metal')
      for(let j=0;j<5;j++)q.box(n*(w*.5-.549),.603+j*.328,d*.5+.039,.346,.121,.034,j===2?P.light:P.red,'paint',0,-.356)
   }
   q.box(0,1.285,d*.5+.021,3.819,1.718,.06,P.navy,'metal')
   plate(q,'rule',0,1.285,d*.5+.059,3.643,1.613)
   q.box(0,.414,d*.5+.043,3.593,.053,.051,P.red,'paint')
   const f=b.at(0,0,0,side*PI/2),edge=w*.5-.045
   for(const n of [-1,1]){
     f.box(n*d*.239,1.284,edge,d*.458,2.274,.061,P.navy,'paint')
     f.rod(n*d*.229,1.271,edge+.051,.031,2.283,P.trim,'metal')
     for(const y of [.471,1.347,2.031])f.box(n*d*.229,y,edge+.077,.144,.079,.083,P.slate,'metal')
   }
   f.box(0,1.114,edge+.119,d-.262,.176,.065,P.iron,'metal')
   f.box(0,1.115,edge+.162,.213,.321,.083,P.red,'paint')
   f.box(0,1.153,edge+.215,.139,.044,.022,P.signal,'lit')
 }
 b.box(0,2.512,0,w-.125,.104,d-.119,P.slate,'metal')
}
export function coverAsset(build,o){
 const broad=o.d>o.w
 const b=build.at(o.s,0,o.r,broad?-PI/2:0)
 const w=Math.max(o.w,o.d),d=Math.min(o.w,o.d)
 switch(o.style){
  case 'bumper':barrier(b,w,o.zone);break
  case 'hauler':hauler(b,w);break
  case 'rolls':steelBundle(b,w);break
  case 'machine':switchroom(b,w,d,o.h);break
  case 'console':consolePanel(b);break
  case 'recorder':recorder(b);break
  case 'container':{
    unit(b,0,w,d,o.paint,o.reefer,1)
    if(o.stack)seized(b.at(0,2.566,0),w,d)
    for(const f of [-1,1]){
      const q=b.at(0,0,0,f<0?PI:0)
      plate(q,o.reefer?'cold':o.zone===1&&!o.stack?'rule':'tag',w*.251,.824,d*.5+.035,1.1,.536)
    }
    break
  }
 }
}
