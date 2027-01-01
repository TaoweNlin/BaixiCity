// Battery-driven quayside carrier and a compact recovery forklift. The
// carrier's two heads are identical so it can leave without a turning bay.
import {PI,Pad,rounded,azure,blue,coral,frost,pane,ink,light,mist,sea,steel,sun} from './skin.js'
import {unit} from './goods.js'
import {sign} from './livery.js'

const tread=0x19253a,red=0xef6634,honey=0xffbb1b,brass=0xf49016
export function wheel(p,lod,r,w,tint){
 p.rod(0,0,0,r,w,tread,'rubber',PI/2,0,!lod)
 p.rod(0,0,w*.45,r*.651,w*.19,mist,'metal',PI/2,0,!lod)
 if(lod)return
 p.rod(0,0,w*.52,r*.49,w*.091,blue,'metal',PI/2,0,true)
 p.rod(0,0,w*.589,r*.221,w*.211,tint,'metal',PI/2,0,true)
 p.rod(0,0,w*.697,r*.158,w*.054,steel,'metal',PI/2)
 for(let j=0;j<6;j++){
    const t=j*PI/3
    p.rod(Math.cos(t)*r*.336,Math.sin(t)*r*.336,w*.608,r*.052,r*.097,frost,'metal',PI/2)
 }
}
function carrierHead(p,lod){
 p.box(0,.677,.083,2.72,.72,.581,frost,'paint')
 p.box(0,.365,.311,2.726,.208,.276,ink,'rubber')
 p.box(0,.819,.395,2.532,.237,.139,blue,'metal')
 p.box(0,.815,.477,1.614,.108,.044,light,'lit')
 if(lod===2)return
 p.box(0,.677,.478,1.377,.112,.05,steel,'grate')
 p.box(0,1.436,.103,.812,.217,.566,ink,'metal')
 p.box(0,1.556,.101,.728,.087,.5,sea,'glass')
 p.box(0,1.62,.102,.672,.072,.48,mist,'metal')
 for(const s of [-1,1]){
   p.box(s*.988,.816,.474,.273,.148,.042,sun,'lit')
   p.rod(s*1.162,1.463,.072,.092,.328,blue,'metal')
   p.rod(s*1.162,1.688,.072,.099,.145,coral,'neon')
   if(!lod){
      p.box(s*1.322,.643,.285,.132,.53,.376,brass,'paint')
      p.rod(s*.231,1.45,.399,.091,.051,azure,'glass',PI/2,0,true)
      p.rod(s*.487,.427,.47,.068,.078,red,'paint',PI/2)
      p.rod(s*1.167,.581,.39,.061,.104,steel,'metal',PI/2)
   }
 }
}
// Centre y=1.531 is the top surface of the four twist-lock pads.
export function carrier(b,lod){
 const p=b.at(741,0,72.5)
 p.solid(0,0,14.361,2.778,1.566,0,'yard.mover')
 p.solid(0,0,12.171,2.437,2.566,1.527,'yard.load')
 if(lod===2){
    p.box(0,.869,0,14.298,.886,2.735,frost,'paint')
    p.box(0,1.389,0,13.937,.276,2.843,sea,'paint')
    for(const s of [-1,1])p.box(4.31*s,.353,0,2.721,.686,2.659,tread,'rubber')
    unit(p.at(0,1.531,0),lod,12.192,2.432,0xef5e32,false,7)
    return
 }
 p.box(0,.871,0,13.12,.841,1.961,steel,'metal')
 p.box(0,.528,0,5.073,.464,2.651,blue,'metal')
 p.box(0,1.173,0,13.895,.245,2.831,frost,'paint')
 p.box(0,1.344,0,13.894,.122,2.849,sea,'paint')
 p.box(0,1.43,0,12.85,.081,2.67,ink,'grate')
 unit(p.at(0,1.531,0),lod,12.192,2.432,0xef5e32,false,7)
 for(const s of [-1,1]){
    carrierHead(p.at(6.706*s,0,0,PI*.5*s),lod)
    const q=p.at(0,0,0,s>0?0:PI)
    q.box(0,.796,1.311,5.221,.479,.221,steel,'ribs')
    q.box(-.493,.821,1.423,2.791,.276,.051,frost,'paint')
    if(lod<2){
       q.box(-.527,.831,1.461,1.735,.152,.038,blue,'metal')
       q.box(1.732,.788,1.447,.843,.261,.079,blue,'metal')
       q.box(1.732,.802,1.499,.632,.119,.041,light,'lit')
       q.box(.0,1.184,1.417,5.687,.126,.044,blue,'metal')
       for(let i=-7;i<=7;i++)q.box(i*.348,1.184,1.451,.201,.127,.034,sun,'paint',0,-.481)
    }
    for(const k of [-1,1]){
      q.box(k*5.982,1.492,1.107,.321,.078,.225,amber,'metal')
      for(const d of [3.551,5.291]){
         const x=k*d
         wheel(q.at(x,.511,1.14),lod,.509,.455,sea)
         if(!lod){
           q.box(x,.991,1.092,1.263,.125,.627,steel,'metal')
           for(const j of [-1,1])q.box(x+.623*j,.899,1.164,.167,.48,.423,blue,'metal',0,.391*j)
         }
      }
    }
    if(!lod){
       for(let i=-1;i<=1;i++)q.box(-1.926+i*.112,.821,1.462,.041,.173,.04,coral,'lit',0,-.356)
       q.box(-.773,.831,1.494,.478,.067,.041,light,'lit')
       for(let i=0;i<5;i++)q.box(-.203+i*.109,.829,1.496,.068,.07,.038,light,'lit')
       for(const k of [-1,1])q.rod(k*2.227,.758,1.46,.081,.139,sun,'metal',PI/2)
    }
 }
}

const amber=0xffaf14
function liftSeat(p){
 p.box(0,1.077,-.402,.622,.198,.63,ink,'rubber')
 p.box(0,1.38,-.727,.673,.711,.177,blue,'rubber',0,0,-.154)
 p.box(0,1.846,-.797,.411,.238,.152,steel,'rubber',0,0,-.127)
 for(const s of [-1,1]){
   p.box(s*.411,1.356,-.354,.099,.09,.568,ink,'rubber')
   p.rod(s*.401,1.232,-.587,.039,.251,steel,'metal')
 }
 p.line([.03,.787,.494],[0,1.553,.323],.067,steel,'metal')
 p.put('ring',0,1.551,.321,.526,.526,1.41,ink,'rubber',1.167)
 p.line([-.223,1.553,.319],[.226,1.553,.319],.023,mist,'metal')
 p.box(-.434,1.311,.512,.314,.271,.139,blue,'metal',0,0,-.287)
 p.box(-.434,1.313,.44,.271,.23,.044,light,'lit',0,0,-.287)
}
function liftMast(p,lod){
 // Nested mast, lift cylinders, chain sheaves and actual tines entering the pallet.
 for(const s of [-1,1]){
   p.box(s*.626,1.787,1.637,.231,3.33,.265,steel,'metal')
   p.box(s*.429,1.738,1.735,.162,3.189,.247,blue,'metal')
   p.box(s*.412,.604,2.029,.187,1.065,.129,ink,'metal')
   p.box(s*.412,.132,3.228,.176,.092,2.446,steel,'metal')
   if(lod===2)continue
   p.box(s*.628,1.801,1.779,.169,3.17,.041,mist,'metal')
   p.rod(s*.229,1.14,1.594,.102,1.74,blue,'metal')
   p.rod(s*.229,2.604,1.594,.057,1.346,mist,'metal')
   p.line([s*.767,.671,.811],[s*.666,1.789,1.505],.079,steel,'metal')
   p.line([s*.716,1.216,1.181],[s*.666,1.789,1.505],.052,mist,'metal')
   if(!lod){
     p.rod(s*.284,3.137,1.692,.183,.122,ink,'metal',0,PI/2,true)
     p.line([s*.284,3.132,1.876],[s*.284,.72,1.876],.027,tread,'rubber')
     p.line([s*.284,3.132,1.506],[s*.284,.539,1.506],.027,tread,'rubber')
     p.box(s*.415,.088,4.431,.173,.082,.172,mist,'metal',0,0,.209)
     for(let j=0;j<4;j++)p.box(s*.626,2.548+j*.176,1.817,.169,.072,.033,honey,'paint',0,-.356)
   }
 }
 p.box(0,.688,1.917,1.814,.218,.152,steel,'metal')
 p.box(0,.327,1.905,1.649,.156,.146,blue,'metal')
 p.box(0,3.403,1.636,1.489,.174,.248,brass,'paint')
 if(!lod){
   for(const s of [-1,1]){
     p.box(s*.804,1.112,1.936,.083,.976,.134,steel,'metal')
     p.box(s*.805,1.192,1.997,.057,.735,.059,sun,'paint')
   }
   for(let j=0;j<3;j++)p.box(0,1.019+j*.279,1.924,1.634,.073,.099,steel,'metal')
 }
}
export function forklift(b,lod){
 const p=b.at(718.3,0,60.1)
 p.solid(0,-.324,2.188,3.823,2.857,0,'yard.lift')
 p.solid(0,1.726,1.59,.491,3.492,0,'yard.mast')
 p.solid(0,2.483,1.042,1.127,.202,0,'yard.forks')
 p.box(0,.613,0,1.465,.692,2.984,blue,'metal')
 p.box(0,.726,-.179,1.941,.354,1.345,brass,'paint')
 if(lod<2){
   const skin=new Pad(),loop=rounded(0,-1.523,1.973,1.53,.432,lod?2:5)
   skin.slab(loop,.791,.763,honey)
   skin.ledge(loop,1.425,.063,.024,blue)
   skin.slab(rounded(0,-1.509,1.712,1.29,.339,3),1.547,.064,mist,'metal')
   skin.slab(rounded(0,-.091,1.938,2.167,.317,3),2.778,.153,honey)
   skin.commit(p)
 }else{
   p.box(0,1.168,-1.484,1.932,.789,1.571,honey,'paint')
   p.box(0,2.842,-.091,1.915,.153,2.144,honey,'paint')
 }
 p.box(0,1.053,-2.201,1.437,.412,.242,blue,'metal')
 p.box(0,1.212,-2.335,.992,.103,.054,coral,'lit')
 p.box(0,1.021,-.854,1.516,.293,.428,steel,'metal')
 p.box(0,2.919,-.096,1.362,.083,1.794,ink,'grate')
 p.box(0,2.376,.881,1.402,.096,.095,blue,'metal')
 for(const s of [-1,1]){
   p.line([s*.772,1.089,-1.012],[s*.839,2.791,-.982],.075,blue,'paint',true)
   p.line([s*.809,.802,1.271],[s*.817,2.795,.818],.071,blue,'paint',true)
   p.box(s*.818,1.153,1.084,.584,.181,1.121,honey,'paint')
   p.box(s*.883,.643,-.09,.419,.131,.858,steel,'grate')
   p.box(s*.948,.481,-.095,.327,.104,.887,blue,'grate')
   for(const [z,r] of [[-1.437,.437],[1.027,.538]]){
      if(lod===2)p.box(s*.91,r,z,.397,r*2,r*1.93,tread,'rubber')
      else wheel(p.at(s*.896,r,z,s*PI*.5),lod,r,.387,honey)
   }
   if(lod===2)continue
   sign(p,'freight',s*.996,1.171,-1.524,.728,.334,s*PI*.5)
   p.box(s*.776,2.687,.936,.264,.143,.217,steel,'metal')
   p.box(s*.774,2.691,1.055,.217,.105,.053,frost,'lit')
   if(!lod){
      p.line([s*.821,2.391,.911],[s*1.082,2.315,.891],.027,steel,'metal')
      p.box(s*1.104,2.287,.898,.175,.252,.094,blue,'paint',s*.221)
      p.box(s*1.115,2.289,.845,.141,.211,.03,pane,'glass',s*.221)
      for(let i=0;i<3;i++)p.box(s*.967,.769,-.367+i*.121,.05,.211,.052,ink,'paint',0,0,-.371)
      for(let i=0;i<4;i++)p.box(s*.178,1.596,-1.826+i*.197,.884,.067,.063,blue,'grate')
   }
 }
 if(!lod)liftSeat(p)
 if(lod===1)p.box(0,1.454,-.684,.667,.947,.144,ink,'rubber',0,0,-.149)
 liftMast(p,lod)
 p.rod(.626,3.038,-.721,.132,.221,blue,'metal')
 p.rod(.626,3.226,-.721,.103,.196,sun,'neon')
}
