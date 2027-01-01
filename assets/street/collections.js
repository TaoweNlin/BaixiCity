import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {lathe} from './fittings.js'
import {PI,TAU,seeded} from './kit.js'
import {label} from './print.js'
import {postcard} from './almanac.js'
import {printPanel} from './program.js'
import {arrangement,flowers,juice,plush,pastries} from './wares.js'
const green=0x23443f,night=0x152333,iron=0x30333c,ash=0x914c36,red=0xc63b36,brass=0xeab567,cream=0xffe5be,lamp=0xffd981
const cap=new RoundedBoxGeometry(1,1,1,1,.117)
const cuff=new T.TorusGeometry(1,.07,5,32),circle=new T.TorusGeometry(1,.025,5,48)
const shade=lathe([[.22,0],[.24,.018],[.149,.251],[.143,.278]],20)
const gowns=lathe([[.204,0],[.207,.022],[.125,.302],[.134,.436],[.174,.577],[.199,.619],[.086,.677],[.055,.76],[.026,.788]],16)
const skirt=lathe([[.267,.025],[.277,.063],[.176,.344],[.129,.453]],20)
const veil=new T.CylinderGeometry(.076,.092,1,10)
const selection=[0xff6632,0x308c8c,0xffb859,0xe16063,0x202b40,0xcfeadf,0xb65933]
function frame(b,i,x,y,z,w,h){
 b.box(x,y,z,w+.078,h+.086,.094,brass,'brass')
 b.box(x,y,z+.049,w+.042,h+.046,.035,iron,'paint')
 printPanel(b,i,x,y,z+.071,w,h)
}
function fixtures(b,w,accent){
 b.box(0,.511,-.46,w-.076,.15,.815,ash,'wood')
 b.box(0,.553,-.062,w-.07,.025,.054,brass,'brass')
 b.box(0,2.602,-.656,w-.143,.082,.191,accent,'lit')
}
function arcade(b,p,{w,series},lod,crane){
 const light=series%2?0x65e7ff:0xff7398
 const {base,accent}=p.brand
 const n=crane?1:Math.min(3,Math.max(1,Math.floor(w/.873))),W=Math.min(1.718,(w-.165)/n)
 for(let j=0;j<n;j++){
    const q=b.at((j-(n-1)*.5)*W,.432,-.511)
    const width=W-.06,glow=j===1?accent:light
    q.put(cap,0,.339,0,width,.673,.687,base,'coat')
    q.box(0,.079,0,width,.134,.737,night,'rubber')
    q.box(0,.746,.164,width,.139,.464,j%2?red:0x159db6,'coat',0,0,.108)
    q.box(0,.682,.402,width,.029,.029,glow,'lit')
    q.put(cap,0,1.902,-.016,width+.049,.295,.662,base,'coat')
    q.box(0,1.907,.317,width*.883,.172,.036,night,'paint')
    q.box(0,1.775,.295,width,.039,.04,glow,'lit')
    if(crane)label(q,p,'band',0,1.919,.347,width*.896,.155)
    else for(let j=-3;j<=3;j++)q.box(j*.084,1.913,.342,.04,.107,.024,glow,'lit',0,-.368)
    for(const s of [-1,1]){
       q.box((width*.5-.041)*s,1.167,crane?.214:0,.087,1.281,crane?.061:.496,base,'metal')
       q.box((width*.5-.034)*s,1.167,crane?.254:.266,.033,1.266,.031,glow,'lit')
    }
    q.box(0,1.199,-.322,width,1.223,.077,iron,'metal')
    if(crane){
       q.box(0,.944,-.121,width,.042,.606,cream,'canvas')
       if(!lod)for(let i=-1;i<=1;i++)plush(q.at(i*width*.284,.945,-.041,i*.157),selection[(series+5+i)%7],.775)
       q.rod(.194,1.646,.039,.018,.328,brass,'brass')
       q.rod(.194,1.491,.039,.083,.121,cream,'metal')
       for(const s of [-1,1])q.line([.188,1.436,.031],[.188+.099*s,1.35,.058],.018,iron,'metal')
       q.box(0,.347,.353,width*.662,.268,.041,night,'rubber')
    }else{
       const pane=q.at(0,0,-.024)
       pane.put(cap,0,1.315,0,width-.116,.753,.358,night,'rubber')
       printPanel(pane,4+((series+j)%2),0,1.322,.182,width-.167,.52)
       q.box(0,.422,.351,.18,.236,.042,iron,'metal')
       q.box(0,.461,.382,.112,.019,.014,glow,'lit')
    }
    if(!lod){
       q.rod(-.181,.851,.218,.016,.143,cream,'metal')
       q.put('ball',-.181,.927,.218,.079,.083,.079,red,'coat')
       for(let i=0;i<3;i++)q.rod(.024+i*.083,.829,.215,.033,.044,i===1?glow:brass,'coat')
    }
 }
}
function luggage(q,x,y,z,w,h,tint,lod){
 q.put(cap,x,y+h/2,z,w,h,.345,tint,'canvas')
 for(const s of [-1,1]){
   q.box(x+s*w*.295,y+h*.512,z,w*.062,h+.021,.364,ash,'wood')
   q.box(x+s*w*.297,y+h*.594,z+.183,w*.082,.077,.021,brass,'brass')
   if(!lod)q.box(x+s*.107,y+h+.052,z,.026,.085,.031,brass,'brass')
 }
 if(!lod){
    q.box(x,y+h+.089,z,.227,.035,.054,night,'coat')
    q.box(x+.163,y+h-.155,z+.193,.085,.152,.02,cream,'paper',0,-.142)
 }
}
function trolley(q,p,{w,series},lod){
 const width=Math.min(1.37,w-.441)
 for(const s of [-1,1]){
   const x=s*(width*.5-.071)
   for(const z of [-.744,-.256]){
      q.rod(x,.533,z,.093,.071,night,'rubber',PI*.5)
      q.rod(x,.533,z,.054,.079,brass,'brass',PI*.5)
      q.rod(x,1.312,z,.023,1.366,brass,'brass')
      q.line([x,1.982,z],[s*.27,2.369,z],.026,brass,'brass')
      q.line([s*.27,2.369,z],[0,2.369,-.505],.026,brass,'brass')
      q.put('ball',x,1.967,z,.086,.086,.086,brass,'brass')
   }
   q.rod(s*.26,2.369,-.5,.026,.485,brass,'brass',PI/2)
 }
 q.put('ball',0,2.458,-.5,.139,.144,.139,brass,'brass')
 q.box(0,.651,-.501,width,.073,.673,brass,'brass')
 q.box(0,.692,-.501,width-.026,.031,.661,0x872330,'canvas')
 luggage(q,-.026,.72,-.53,width*.707,.378,0x6e3327,lod)
 luggage(q,.067,1.122,-.51,width*.556,.318,0x137570,lod)
 if(!lod)luggage(q,-.069,1.453,-.513,.54,.251,selection[series%7],lod)
}
function lounge(q,p,{w,series},lod){
 const width=Math.min(1.293,w-.563)
 frame(q,7,0,2.048,-.83,width,.646)
 const red=series%2?0x813e36:0x285d56
 q.put(cap,0,.922,-.726,width,.777,.209,red,'canvas')
 q.put(cap,0,.657,-.453,width,.375,.573,red,'canvas')
 for(let s of [-1,1])q.put(cap,s*(width*.5-.043),.889,-.459,.177,.259,.685,ash,'wood')
 if(w>2.33)for(let s of [-1,1]){
    const x=s*(w*.5-.339)
    q.rod(x,1.074,-.427,.022,1.284,brass,'brass')
    q.rod(x,.479,-.427,.181,.061,brass,'brass')
    q.put(shade,x,1.625,-.427,.847,.914,.847,0xffbd73,'lit')
    q.put('ball',x,1.614,-.427,.189,.127,.151,lamp,'lit')
 }
 if(!lod)q.put(cap,.255,1.045,-.551,.405,.374,.155,brass,'canvas',.21,.098,-.352)
}
function theatre(q,p,{show,w,series},lod){
 const t=show==='boxoffice',burgundy=series%2?0x6f1430:0x882a2f
 q.box(0,1.654,-.83,w-.12,2.399,.206,burgundy,'canvas')
 const width=Math.min(1.123,w*.53)
 for(const s of [-1,1]){
    const h=t?.805:1.135
    const a=s*((w-.382)*.5)
    const m=lod?2:5
    for(let i=0;i<m;i++){
       const x=a-s*(w-.18-width)/2*(i/m)
       q.put(veil,x,1.627,-.39+.04*(i%2),lod?1.8:1.047,2.366,.96,i%2?0xa53337:burgundy,'canvas',0,0,s*.056*i/m)
    }
    q.rod(s*(w*.5-.2),h+.429,-.244,.123,.089,brass,'brass')
 }
 if(t){
   q.box(0,.714,-.415,w-.093,.531,.636,p.brand.structure,'wood')
   q.box(0,.973,-.411,w-.083,.079,.752,brass,'brass')
   q.box(0,1.096,-.321,.855,.162,.341,night,'paint')
   for(const s of [-1,1])q.box(s*.322,1.213,-.269,.231,.144,.168,cream,'paper')
   frame(q,6,0,1.918,-.513,width,width*.548)
 }else frame(q,series%4,0,1.564,-.601,width,1.575)
 q.box(0,2.672,-.208,w-.169,.288,.397,burgundy,'canvas')
 q.box(0,2.532,-.138,w-.173,.039,.321,brass,'brass')
 if(!lod)for(let j=-4;j<=4;j++)q.put('ball',j*w*.093,2.624,-.007,.059,.059,.041,0xffcd84,'lit')
}
function runway(q,p,{w,series},lod){
 const u=series%2?0x304260:p.brand.base,v=series%3?0xffb760:cream
 for(const s of [-1,1]){
    const b=q.at(s*Math.min(w*.199,.481),.46,-.516,s*.232)
    b.rod(0,.095,0,.321,.143,brass,'brass',0,0,true)
    b.rod(0,.182,0,.298,.038,cream,'coat')
    b.rod(0,.621,0,.024,.882,iron,'metal')
    b.put(gowns,0,1.013,0,1.016,1.089,.761,s===1?u:v,'canvas')
    b.put(skirt,0,.738,0,1,.993,.741,s===1?v:u,'canvas')
    b.rod(0,1.185,0,.144,.053,iron,'coat')
    b.rod(0,1.87,0,.058,.096,brass,'brass')
    b.put('ball',0,1.937,0,.127,.116,.127,brass,'brass')
    for(let i of [-1,1]){
       b.put(cap,i*.188,1.512,0,.131,.32,.196,s===1?u:v,'canvas',0,0,i*.346)
       b.box(i*.062,1.672,.104,.082,.201,.025,cream,'canvas',0,-i*.519)
    }
    if(!lod)for(let j=0;j<4;j++)b.rod(0,1.287+j*.087,.113,.014,.03,brass,'brass',PI/2)
 }
}
function merchandise(q,p,item,lod){
 const {show,w,series:k}=item,r=seeded(k+869)
 fixtures(q,w,p.brand.accent)
 const isCase=show==='bags',isToys=show==='stage',studio=show==='studio'
 const n=3
 if(isCase){
    for(let j=0;j<n;j++){
       const u=q.at((j-1)*w*.292,.592,-.487,(j-1)*-.228)
       const h=j===1?.697:.29
       u.rod(0,h*.5,0,.259,h,p.brand.structure,'wood')
       u.rod(0,h,0,.268,.041,brass,'brass')
       luggage(u,0,h+.042,0,.516,.419,selection[k%4+j],lod)
    }
    label(q,p,'band',0,2.262,-.729,w*.786,w*.137)
 }else if(isToys){
    for(let s of [-1,1]){
       q.rod(s*.717,.788,-.477,.228,.409,selection[k%5],'paint')
       plush(q.at(s*.727,1.007,-.434),s===1?0xffaca8:0xffc95a,1.133)
    }
    plush(q.at(0,.613,-.475),0x85a8cd,2.074)
    for(let i=-2;i<=2;i++){
       q.line([i*.339,2.87,-.42],[i*.339,2.302-.114*(i%3),-.42],.008,brass,'metal')
       q.rod(i*.339,2.3-.114*(i%3),-.412,.117,.135,selection[(k+i)%7],'paint',PI/2)
    }
 }else if(studio){
    q.box(0,1.646,-.629,.94,1.319,.089,ash,'wood')
    postcard(q,k,0,1.646,-.575,.861,1.244)
    q.box(0,.983,-.557,1.055,.056,.281,ash,'wood')
    for(let s of [-1,1]){
       const b=q.at(s*(w*.5-.329),.611,-.494)
       b.rod(0,.158,0,.176,.31,p.brand.accent,'coat')
       b.rod(0,.302,0,.191,.03,brass,'brass')
       for(let j=0;j<(lod?4:10);j++){
          const x=r()*.362-.181,h=.611+r()*.425,z=.112*r()-.056
          b.line([0,.197,0],[x,h,z],.019,ash,'wood')
          b.rod(x,h,z,.024,.109,brass,'brass')
          b.put('frond',x,h+.084,z,.061,.139,.066,r.pick(selection),'canvas')
       }
    }
    if(!lod)for(let j=-2;j<=2;j++){
       q.rod(j*.203,.691,-.367,.087,.176,r.pick(selection),'paint')
       q.rod(j*.203,.786,-.367,.091,.029,cream,'metal')
    }
 }else if(show==='greenhouse'){
    for(let j=-1;j<=1;j++){
       const x=j*w*.304,h=.278+r()*.571
       q.box(x,.598+h*.5,-.501,.446,h,.551,ash,'wood')
       q.box(x,.61+h,-.506,.492,.026,.575,brass,'brass')
       flowers(q.at(x,.632+h,-.451),k+j,lod,j===0?1.76:1.464)
    }
    if(!lod)for(let j=-5;j<=5;j++){
       const x=j*w*.084
       q.line([x,2.806,-.705],[x,2.211,-.708],.012,green,'green')
       for(let i=0;i<6;i++)q.put('frond',x+(i%2?-.049:.061),2.806-i*.101,-.672,.151,.173,.079,i%2?0x549749:0x29634a,'green',.16,0,i%2?-.573:.621)
    }
 }else if(show==='locker'){
    const n=3,u=(w-.222)/n
    for(let i=0;i<n;i++)for(let j=0;j<4;j++){
       const x=(i-1)*u,y=.842+.471*j
       q.box(x,y,-.501,u-.021,.451,.549,(j+i)%4===2?0xb3cfd7:p.brand.base,'paint')
       const terminal=i===1&&j===2
       q.box(x,y,-.213,u*.766,terminal?.28:.09,.039,terminal?0x80edff:cream,terminal?'lit':'metal')
       if(!lod)q.box(x+u*.279,y+.038,-.174,.026,.053,.019,terminal?0x112944:0xffbc31,'paint')
    }
 }
}
function transport(q,p,{w,series},lod){
 fixtures(q,w,p.brand.accent)
 frame(q,0,0,1.842,-.8,.843,1.268)
 for(let j=0;j<2;j++){
    const tint=j?0xe9972e:p.brand.accent,u=w*.735
    const b=q.at(0,.658+.462*j,-.449)
    b.box(0,-.048,0,u+.093,.039,.458,iron,'metal')
    b.put(cap,0,.184,0,u,.342,.317,tint,'coat')
    b.box(0,.207,.162,u-.028,.178,.012,night,'coat')
    b.box(0,.088,.164,u,.046,.022,cream,'coat')
    b.put(cap,0,.349,0,u-.174,.058,.319,cream,'coat')
    for(let i=-3;i<=3;i++)b.box(i*u/7.666,.205,.179,u*.109,.145,.017,0xa8ebe6,'glass')
    for(const s of [-1,1]){
       b.rod(s*u*.347,0,.141,.062,.079,night,'rubber',PI/2)
       b.rod(s*u*.347,0,.184,.038,.025,cream,'metal',PI/2)
       if(!lod)b.box(s*u*.489,.132,.123,.039,.041,.062,0xffbb65,'lit')
    }
 }
}
function recordDeck(q,p,{w,series},lod){
 fixtures(q,w,p.brand.accent)
 const x=w*.31
 for(let s of [-1,1]){
    const b=q.at(s*x,.616,-.461)
    b.box(0,.464,0,.439,.944,.452,ash,'wood')
    for(let y of [.273,.713]){
       const r=y<.4?.177:.129
       b.rod(0,y,.231,r,.043,iron,'rubber',PI*.5,0,true)
       b.rod(0,y,.26,r*.471,.031,brass,'brass',PI*.5,0,true)
    }
 }
 const a=q.at(0,1.884,-.622)
 a.rod(0,0,0,.482,.074,iron,'coat',PI/2,0,true)
 a.rod(0,0,.038,.191,.061,red,'coat',PI/2,0,true)
 for(let i=0;i<5;i++)a.put(circle,0,0,.044,.233+.059*i,.233+.059*i,.469,i===4?brass:0x455067,'metal')
 q.box(0,.726,-.424,.762,.229,.491,ash,'wood')
 q.rod(0,.861,-.42,.217,.051,night,'rubber')
 q.rod(0,.89,-.42,.073,.031,p.brand.accent,'lit')
 q.line([.279,.955,-.565],[.137,.903,-.373],.021,brass,'metal')
}
function prints(q,p,{w,series},lod){
 for(let j=0;j<2;j++){
    const z=-.741+j*.287,y=1.884-j*.884,n=w<2.321?2:3
    q.line([-w*.474,y+.471,z],[w*.474,y+.443,z],.009,brass,'brass')
    for(let i=0;i<n;i++){
       const b=q.at((i-(n-1)/2)*(w-.318)/n,y+.078,z)
       b.box(0,0,0,.548,.752,.056,cream,'paper')
       postcard(b,series*3+j*n+i,0,.028,.031,.478,.676)
       b.box(0,.36,.039,.036,.093,.029,brass,'brass')
    }
 }
 q.box(0,2.601,-.718,w-.219,.133,.191,p.brand.structure,'wood')
}
function serve(q,p,{w,series},lod){
 const {trade,base,accent,structure}=p.brand
 const r=seeded(series+12),t=trade==='ice'
 const width=Math.min(w-.18,1.918)
 q.box(0,.667,-.36,w-.063,.636,.926,base,'paint')
 q.box(0,.955,-.291,w+.039,.128,1.146,ash,'wood')
 q.box(0,1.001,.272,w+.057,.031,.044,brass,'brass')
 q.box(0,.793,.106,w-.137,.041,.071,accent,'paint')
 q.box(0,1.531,-.856,w-.134,.911,.158,structure,'wood')
 for(let j=0;j<2;j++){
    const Y=1.119+.388*j
    q.box(0,Y,-.671,w-.199,.041,.363,ash,'wood')
    if(!lod)for(let i=0;i<6;i++)juice(q.at((i-2.5)*width*.154,Y+.021,-.679),selection[(series+j+i)%7],.911)
 }
 q.box(0,2.144,-.707,width,.392,.146,base,'paint')
 label(q,p,'band',0,2.147,-.631,width-.027,.321)
 for(let s of [-1,1]){
    const x=s*w*.292
    q.rod(x,2.608,-.306,.012,.528,brass,'metal')
    q.put(shade,x,2.33,-.308,.589,.544,.589,t?base:accent,'coat')
    q.put('ball',x,2.334,-.312,.182,.139,.182,lamp,'lit')
 }
 const pos=q.at(-w*.302,1.036,-.122,.211)
 pos.put(cap,0,.226,0,.352,.43,.422,iron,'metal')
 pos.box(0,.346,.223,.247,.071,.032,0x86f6ef,'lit')
 pos.box(0,.159,.224,.234,.127,.037,night,'rubber')
 for(let j=0;j<3;j++)pos.rod(0,.469+j*.035,.039,.091,.034,cream,'ceramic')
 const menu=q.at(w*.321,1.024,-.072,-.15)
 menu.box(0,.341,0,.43,.68,.075,ash,'wood')
 label(menu,p,'card',0,.337,.043,.401,.637)
 const n=w>2?3:2
 for(let j=0;j<n;j++){
    const a=q.at((j-(n-1)*.5)*.26,1.023,.068)
    if(trade==='soda')juice(a,j?0xff7316:0x2ea4bd,1.246)
    else pastries(a,trade,series+j,r,lod)
 }
}
function pastryCase(q,p,{w,series,show},lod){
 fixtures(q,w,lamp)
 const r=seeded(1573+series),loaf=show==='bread'
 const n=loaf?4:3
 const steel=p.brand.structure
 for(let j=0;j<2;j++){
    const y=.685+j*.522
    q.box(0,y,-.457,w-.13,.097,.572,steel,'wood')
    q.box(0,y+.026,-.155,w-.109,.025,.065,brass,'brass')
    for(let i=0;i<n;i++){
       const a=q.at(((i+.5)/n-.5)*(w-.209),y+.057,-.461)
       a.rod(0,.024,0,.219,.048,cream,'ceramic')
       pastries(a,p.brand.trade,i*3+j+series,r,lod)
       if(!lod)a.box(0,.049,.235,.123,.083,.026,cream,'paper',0,0,-.31)
    }
 }
 const top=q.at(0,2.116,-.471)
 top.rod(0,0,0,.447,.106,p.brand.base,'paint',PI*.5,0,true)
 label(top,p,'button',0,0,.059,.796,.796)
 for(let s of [-1,1]){
    const a=q.at(s*w*.323,1.696,-.488)
    a.box(0,.012,0,.414,.048,.448,ash,'wood')
    if(loaf){
       for(let j=-1;j<=1;j++){
         a.put('ball',j*.1,.376,0,.186,.806,.173,j===0?0xe8aa62:0xc97231,'canvas',.16,0,-j*.233)
         if(!lod)for(let i=1;i<=4;i++)a.box(.122*j,i*.123+.121,.092,.072,.022,.041,cream,'canvas',0,.291)
       }
       a.rod(0,.151,0,.216,.319,0xb76836,'wood')
       a.rod(0,.306,0,.229,.021,cream,'canvas')
    }else{
       const cone=q.at(s*w*.326,1.735,-.39)
       cone.put('ball',0,.36,0,.297,.471,.33,s===1?0xffca67:0xf59c8e,'canvas')
       cone.rod(0,.169,0,.178,.294,p.brand.base,'ceramic')
       cone.rod(0,.276,0,.181,.048,cream,'ceramic')
       cone.line([0,.318,.029],[.184,.766,.053],.023,cream,'paper')
       for(let j=-1;j<=1;j++)cone.put('ball',j*.104,j===0?.574:.48,.027,.188,.154,.19,j===0?0xe33536:cream,'canvas')
    }
 }
}
const builders={
  cabinets:arcade,crane:(q,p,i,l)=>arcade(q,p,i,l,true),runway,tram:transport,
  bellCart:trolley,lounge,prints,stage:merchandise,bags:merchandise,locker:merchandise,
  studio:merchandise,greenhouse:merchandise,recordDeck,
  boxoffice:theatre,curtain:theatre,bread:pastryCase,sundae:pastryCase,serve,
  posters(q,p,{w,series:k}){
    const n=w>2.392?2:1,W=n===1?1.051:.913
    for(let i=0;i<n;i++){
      const x=(i-(n-1)*.5)*1.105
      if(p.brand.trade==='hotel'){
         q.box(x,1.531,-.503,W+.071,W*1.5+.068,.128,brass,'brass')
         postcard(q,k+i,x,1.531,-.433,W,W*1.5)
      }else frame(q,(k+i)%4,x,1.531,-.42,W,W*1.5)
    }
    q.box(0,.724,-.489,w-.173,.079,.769,p.brand.structure,'wood')
    q.box(0,2.406,-.474,w-.165,.071,.414,lamp,'lit')
  }
}
export const displays=Object.freeze(['stock',...Object.keys(builders)])
export function dressWindow(b,p,item,lod){
 if(item.show==='stock')return arrangement(b,p,item.w,item.series,lod)
 if(!Object.hasOwn(builders,item.show))throw Error('未登记橱窗 '+p.name+' / '+item.show)
 return builders[item.show](b,p,item,lod)
}
