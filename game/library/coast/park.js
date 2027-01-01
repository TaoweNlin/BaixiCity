import {PI,TAU,drawOnce,decalText} from '../kit.js'
import {corner,brass,steel,cream,teak,bronze,halves,half,rev,bulb,panel,curve,die,light,rails} from '../quarters/craft.js'
import {finish} from '../../pipeline/finish.js'
import {wheelSite} from './route.js'

const jade=0x207d79,lagoon=0x145965,navy=0x14384a,tangerine=0xe47b46
const front=0xffdf9d,bone=0xffe6b6,cherry=0xbc4124,honey=0xffab41
const roof=rev([[0,-.09],[2.491,-.091],[2.524,.016],[2.461,.127],[2.016,.33],[1.563,.662],[1.164,1.032],[.874,1.492],[.656,1.667],[.498,1.779],[.408,1.93],[0,1.93]],28)
const hood=rev([[0,0],[.693,0],[.715,.115],[.622,.156],[.34,.301],[.105,.614],[0,.686]],18)
const seam=curve('海风 / 穹顶肋',[[2.478,.099,0],[2.018,.349,0],[1.536,.68,0],[1.168,1.053,0],[.887,1.51,0],[.688,1.685,0],[.448,1.815,0]],.027,13,6)
function barrel(key,w,rise,shell,n){
 const edge=(i,k=0)=>{
    const t=(i/n-.5)*PI
    return [Math.sin(t)*(w*.5-k),Math.cos(t)*(rise-k)]
 }
 const points=Array.from({length:n+1},(_,i)=>edge(i))
 for(let i=n;i>=0;i--)points.push(edge(i,shell))
 return panel('海风 / '+key,points)
}
const crown=barrel('窗拱',1.991,.936,.128,15)
const skylight=barrel('券顶',6.376,1.013,.142,20)
const vault=barrel('入口',6.819,1.727,.207,24)
const trim=barrel('铜缘',6.826,1.738,.047,24)
const roundel=rev([[0,0],[.987,0],[1.04,.087],[1.04,.136],[.985,.202],[.922,.211],[.919,.146],[0,.146]],32)
function tideClock(t){
 t.put(roundel,0,0,0,1,1,1,brass,'brass',half)
 t.rod(0,0,.166,.927,.039,front,'lit',half,0,true)
 for(let k=0;k<12;k++){
    const turn=k*PI/6
    t.box(.782*Math.sin(turn),.782*Math.cos(turn),.202,k%3?.041:.073,k%3?.142:.23,.03,navy,'coat',0,-turn)
 }
 t.line([0,0,.22],[.364,.251,.22],.046,lagoon,'metal',true)
 t.line([0,0,.233],[-.551,.381,.233],.039,navy,'coat',true)
 t.rod(0,0,.268,.094,.079,tangerine,'brass',half)
}
function lantern(t,side,lod){
 const paint=side<0?jade:0x258789
 t.rod(0,.192,0,2.179,.41,lagoon,'coat',0,0,true)
 t.rod(0,.701,0,1.921,.899,0x75b1af,'glass',0,0,true)
 for(let j=0;j<12;j++){
    const q=t.at(0,0,0,j*PI/6)
    q.box(0,.717,1.907,.162,1.093,.164,cream,'paint')
    if(lod<2){
       q.box(0,.902,1.992,.053,.694,.037,brass,'brass')
       q.box(0,.548,1.996,.083,.509,.051,0xffba79,'lit')
    }
 }
 t.rod(0,1.118,0,2.156,.213,cream,'paint',0,0,true)
 t.rod(0,1.243,0,2.504,.104,brass,'brass',0,0,true)
 t.put(roof,0,1.267,0,1,1.063,1,paint,'coat')
 if(lod<2)for(let j=0;j<14;j++)t.put(seam,0,1.283,0,1,1.063,1,brass,'metal',0,j*TAU/14)
 t.rod(0,3.517,0,.414,.602,bone,'lit',0,0,true)
 t.put(hood,0,3.763,0,1,.914,1,lagoon,'metal')
 t.rod(0,4.67,0,.045,1.394,bronze,'metal')
 t.put('ball',0,4.335,0,.291,.301,.291,brass,'brass')
 t.put('ball',0,5.381,0,.137,.143,.137,cream,'paint')
 if(lod===2)return
 for(let j=0;j<9;j++){
    const height=.65-j*.054
    t.box(.142+j*.207,4.921+.117*Math.sin(j*.83),.147*Math.sin(j*.68),.274,height,.049,j<2?bone:cherry,'canvas',-.4*Math.cos(j*.68),.344*Math.cos(.83*j))
 }
}
function archway(t,door,lod){
 t.box(0,1.743,.027,2.13,2.828,.162,navy,'coat')
 t.box(0,1.424,.121,1.808,1.934,.106,0x6a9ca1,'glass')
 t.rod(0,2.384,.117,.925,.077,0x4b777f,'glass',half,0,true)
 t.put(crown,0,2.386,.263,1,1,.204,cream,'paint')
 t.box(0,2.356,.224,1.833,.112,.173,tangerine,'paint')
 for(const s of halves)t.box(.933*s,1.361,.245,.126,2.093,.22,cream,'paint')
 t.box(0,1.428,.198,.066,1.836,.091,jade,'coat')
 if(lod<2){
    t.box(0,1.967,.215,1.767,.038,.081,brass,'brass')
    for(let a=-2;a<=2;a++){
       const ang=a*.591
       t.line([0,2.401,.204],[.874*Math.sin(ang),2.395+Math.cos(ang)*.846,.204],.024,brass,'metal')
    }
    if(door)for(const s of halves)t.box(.128*s,1.213,.247,.044,.428,.062,honey,'brass')
    if(!door){
       t.box(0,.467,.358,2.113,.141,.495,teak,'wood')
       t.box(0,.557,.471,1.9,.034,.089,brass,'brass')
    }
 }
}
function hall(b,s,lod){
 const p=b.at(s*14.623,0,0)
 p.box(0,.391,0,6.289,.821,16.122,0xd2bd9a,finish('fairface'))
 p.box(0,2.381,0,5.862,3.257,15.512,lagoon,'ribs')
 p.box(0,4.011,0,6.353,.432,16.313,cream,'paint')
 p.box(0,4.261,0,6.521,.131,16.41,tangerine,'metal')
 p.put(skylight,0,4.328,0,1,1,16.294,jade,'coat')
 for(const k of halves){
   const t=p.at(0,.601,k*7.759,k>0?0:PI)
   t.box(0,3.397,.417,6.389,.148,.983,lagoon,'coat')
   t.put(skylight,0,3.718,.347,1,1,.173,brass,'brass')
   t.box(0,4.155,-.026,4.911,.933,.17,jade,'coat')
   t.box(0,4.027,.064,5.719,.63,.213,jade,'coat')
   t.box(0,3.814,.123,5.965,.24,.198,lagoon,'coat')
   const out=p.at(k*2.94,.613,0,k*half)
   if(lod<2){
      archway(t,true,lod)
      for(const r of halves){
        t.box(2.597*r,1.729,.166,.481,3.616,.557,cream,'paint')
        t.box(2.597*r,.311,.166,.603,.615,.628,navy,'stone')
        t.box(1.754*r,1.735,.137,.667,2.394,.048,navy,'ribs')
        for(let i=0;i<3;i++)t.box(1.754*r+.164*(i-1),1.679,.181,.041,1.861,.059,brass,'brass')
        t.put('ball',1.748*r,2.854,.316,.397,.397,.397,0xffd6a4,bulb)
      }
      for(let j=0;j<6;j++)archway(out.at((j-2.5)*2.536,0,0),false,lod)
      for(let j=0;j<=6;j++){
          const x=(j-3)*2.542
          out.box(x,1.724,.194,.257,3.491,.427,cream,'paint')
          out.box(x,.306,.194,.432,.692,.482,navy,'stone')
      }
   }else for(let j=0;j<7;j++)out.box((j-3)*2.465,1.723,.071,.236,3.472,.277,bone,'paint')
   for(let j=0;j<4;j++){
      t.box(0,.016-.169*j,.474+.31*j,3.28,.172,.337,0xe8d1b3,'stone')
   }
   if(lod<2)t.box(0,3.354,.787,5.902,.048,.089,0xffd488,'lit')
 }
 if(lod<2)for(let j=0;j<9;j++)p.put(skylight,0,4.369,(j-4)*1.972,1,1,.107,lagoon,'metal')
 lantern(p.at(0,4.866,s>0?-4.55:4.55),s,lod)
}

// The two skewed outside footings extend past the central boarding apron.
// Tie their bearing plates down to the pier, following the wheel's yaw.
export function wheelFootings(b,lod){
 const t=b.at(0,0,0,wheelSite.yaw)
 for(const x of halves)for(const z of halves){
    const p=t.at(x*9.91,0,z*4.87)
    p.box(0,.758,0,3.431,1.582,4.126,0xd4c19c,finish('fairface'))
    p.box(0,.144,0,3.706,.326,4.407,navy,'stone')
    p.box(0,1.589,0,3.57,.162,4.206,lagoon,'metal')
    p.box(0,2.849,0,3.254,.172,3.847,cream,'paint')
    p.box(0,2.973,0,3.283,.099,3.912,jade,'coat')
    p.box(0,3.031,0,2.906,.107,3.628,steel,'metal')
    if(lod===2)continue
    for(const side of halves){
       p.box(0,2.411,1.901*side,2.412,.492,.057,jade,'metal')
       p.box(0,2.422,1.936*side,1.969,.131,.035,brass,'brass')
       for(const a of halves){
         p.rod(1.229*side,3.103,1.577*a,.106,.096,brass,'metal')
         p.box(1.611*side,2.217,1.693*a,.103,1.186,.114,cream,'metal')
       }
    }
 }
}
function stair(t,lod){
 for(let i=0;i<10;i++){
    const y=.1729*(i+1)
    t.box(0,y*.5-.01,3.428-i*.355,4.785,y+.02,.372,0xc6b49e,'stone')
    if(lod<2)t.box(0,y-.014,3.611-i*.355,4.811,.039,.052,cream,'paint')
 }
 for(const s of halves){
    const x=s*2.408
    t.line([x,.034,3.689],[x,1.694,-.034],.109,lagoon,'coat',true)
    t.line([x,.973,3.697],[x,2.73,-.019],.068,teak,'wood')
    if(lod<2){
       t.line([x,.596,3.697],[x,2.324,-.019],.034,cream,'paint')
       for(let i=0;i<6;i++){
         const y=i*.35
         t.rod(x,y+.502,3.621-i*.726,.037,.993,cream,'metal')
       }
    }
 }
}
// A framed enamel relief hides the back of the bearing shoe. The two
// flanking flights, rather than the pilaster, lead up to the platform.
function tideRelief(t,lod){
 t.box(0,1.308,-.162,6.093,2.803,.529,lagoon,'ribs')
 if(lod===2)return
 t.box(0,1.583,.192,5.663,1.946,.241,brass,'brass')
 t.box(0,1.584,.319,5.474,1.795,.098,0x1e5a78,'coat')
 t.rod(1.066,1.744,.396,.579,.039,tangerine,'paint',half,0,true)
 const sail=panel('海风 / 帆',[[0,0],[.078,.966],[.498,.133],[.487,.063]],1)
 t.put(sail,-.717,1.339,.482,.982,.958,.041,bone,'paint')
 t.put(sail,-.773,1.343,.491,1.379,.826,.037,cream,'paint',0,PI)
 t.put(panel('海风 / 舟',[[-.87,0],[.83,.063],[.639,-.124],[-.683,-.111]]),-.791,1.307,.537,1,1,.056,honey,'brass')
 for(let i=0;i<3;i++){
    const path=Array.from({length:28},(_,j)=>[-2.684+j*.199,-.071*Math.sin(j*.656+i*.991),0])
    t.put(curve('海风 / 浪'+i,path,.026,38,5),0,1.353-i*.203,.448,1,1,1,i===1?brass:0x8bd8cc,'coat')
 }
 for(const [x,y,w] of [[-1.927,1.82,.614],[.112,2.086,.522],[2.044,1.858,.747]]){
    for(const s of halves)t.line([x,y,.51],[x+w*.5*s,y+w*.231,.49],.031,cream,'paint')
 }
 t.box(0,.504,.239,5.962,.196,.478,teak,'wood')
 t.box(0,.647,.254,5.973,.107,.489,bone,'stone')
 for(const s of halves)t.box(2.843*s,1.604,.199,.107,2.087,.252,jade,'metal')
}
function gateway(t,lod,coast){
 tideRelief(t,lod)
 // Side access, a clock and a shallow arch between the two flights.
 for(const s of halves){
   const x=3.186*s
   t.box(x,1.629,0,.434,3.268,.852,cream,'paint')
   t.box(x,.631,0,.611,1.285,1.014,lagoon,'coat')
   t.box(x,3.276,0,.789,.374,1.16,brass,'brass')
   t.rod(x,3.625,0,.325,.319,navy,'coat')
   t.put('ball',x,3.921,0,.482,.501,.482,front,bulb)
   t.box(4.553*s,3.112,0,2.754,.142,.824,jade,'metal')
   t.box(5.862*s,1.53,0,.194,3.094,.196,cream,'metal')
   if(lod<2){
      t.box(x,2.157,.448,.209,1.663,.067,jade,'metal')
      t.box(x,2.147,.495,.055,1.526,.041,front,bulb)
      t.box(x,1.273,0,.701,.136,1.084,brass,'brass')
      for(let j=0;j<5;j++)t.put('ball',(3.809+j*.388)*s,2.994,0,.112,.142,.112,front,bulb)
   }
 }
 t.put(vault,0,3.315,0,1,1,.83,lagoon,'coat')
 t.put(trim,0,3.329,.436,1,1,.141,brass,'brass')
 t.put(corner,0,3.437,.222,5.97,1.151,.634,navy,'coat')
 t.box(0,2.866,.359,5.895,.083,.526,tangerine,'metal')
 if(lod===2)return
 if(coast&&!lod)die(t,'海风公园',0,3.427,.601,4.267,.791,0xffeab4,.126)
 else if(!coast&&!lod)die(t,'白汐湾',0,3.451,.597,3.141,.743,0xffeab4,.126)
 else t.plane(0,3.44,.571,coast?4.327:3.169,.9,0xffffff,
    drawOnce('海风 / 远字'+coast,480,96,(g,w,h)=>{
       g.fillStyle='#14384a';g.fillRect(0,0,w,h)
       decalText(g,coast?'海 风 公 园':'白 汐 湾',240,48,84,'#ffe7b8',434,900)
    },{bright:.834}))
 for(const s of halves)for(let j=-1;j<=1;j++)
    t.box(2.553*s,3.426+j*.139,.557,j===0?.497:.296,.053,.081,honey,bulb)
 const q=t.at(0,4.754,.53)
 q.xf.scale({x:.775,y:.775,z:.775})
 tideClock(q)
 for(let j=0;j<=9;j++){
    const a=(j-4.5)*PI/13.5
    t.line([.781*Math.sin(a),4.753+.781*Math.cos(a),.531],
      [1.184*Math.sin(a),4.753+1.184*Math.cos(a),.531],.031,brass,'brass')
 }
}
export function parkPier(b,lod){
 // Water is below the timber deck. No new wall or collider is added to
 // the playable promenade, which ends on the landward side of the railing.
 b.box(0,.811,0,24.164,1.692,14.31,0xd0be9b,finish('fairface'))
 b.box(0,1.644,0,24.356,.161,14.49,teak,'wood')
 wheelFootings(b,lod)
 for(const s of halves){
    hall(b,s,lod)
    const f=b.at(0,0,s*7.155,s>0?0:PI)
    f.box(0,.231,.016,23.796,.354,.204,lagoon,'ribs')
    f.box(0,1.502,.022,23.869,.113,.216,jade,'metal')
    for(const k of halves){
       stair(f.at(k*6.624,0,0),lod)
       if(lod<2)rails(f,k*10.394,1.742,.003,2.446,.987,cream,teak,lod)
       f.box(k*3.138,.89,.028,.39,1.796,.347,cream,'paint')
       if(lod<2)for(let i=0;i<3;i++)f.box(k*(1.985+i*.338),.89,.061,.119,1.191,.175,brass,'brass')
    }
    if(lod<2)rails(f,0,1.729,.054,7.741,.969,cream,teak,lod)
    gateway(b.at(0,0,s*13.881,s>0?0:PI),lod,s<0)
    light(b,0,3.418,s*14.627,0xffca76,17,5.884,6.699,'sign',s>0?0:PI,1.088)
    light(b,s*14.668,3.391,-8.483,0xffd6a8,17,3.424,5.259)
    if(lod<2){
       for(const k of halves){
          const yaw=k>0?0:PI
          rails(b.at(0,0,k*15.418,yaw),s*14.338,.04,0,9.234,1.011,cream,teak,lod)
       }
       for(const z of [-9.967,0,9.967])rails(b.at(s*19.117,0,z,s*half),0,0,0,10.012,1.028,cream,teak,lod)
    }
 }
 for(const s of halves){
    const q=b.at(s*7.51,.027,-16.922)
    for(const k of halves){
       const side=q.at(k*2.652,0,.31,half)
       rails(side,0,.0,.0,4.337,1.04,jade,teak,lod)
       side.box(0,.103,0,4.505,.149,.192,cream,'paint')
       if(lod<2)for(const x of [-1.92,1.92]){
          side.rod(x,.526,0,.119,1.103,lagoon,'coat')
          side.rod(x,1.061,0,.157,.113,brass,'brass')
          side.put('ball',x,1.233,0,.247,.266,.247,front,bulb)
       }
    }
    if(lod<2)for(let j=-4;j<=5;j++)q.box(0,.016,j*.278,5.261,.046,.262,j%2?0xaf7344:0x8f5734,'wood')
 }
 if(!lod)for(let j=-10;j<=10;j++){
    b.box(j*1.069,1.733,0,.038,.023,13.782,0x815437,'wood')
 }
}
