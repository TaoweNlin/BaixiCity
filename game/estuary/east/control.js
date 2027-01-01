// Quay access. The reader masts, crash protection and open barriers sit
// outside the running lane. Only the scan head spans the carriageway.
import {PI,Pad,arc,rounded,seq,offset,edge,blue,steel,mist,ink,frost,sea,light,azure,sun,coral} from './skin.js'
import {Mark,amber,chalk,edgeBlue,wash,joint} from './marking.js'
import {freightTag} from './freight-labels.js'
import {sign} from './livery.js'
import {portEntry} from './freight-paint.js'

const wet=0x205276,white=0xe6f0f7,shale=0x283d57,rails=0xa5bece
function crown(p,lod,entry){
 const trim=entry?azure:sea
 for(const s of [-1,1]){
    const x=s*5.44,q=p.at(x,0,0)
    q.solid(0,0,1.132,3.312,5.902,0,'port.reader')
    q.box(0,.206,0,1.118,.406,3.314,mist,'concrete')
    q.box(0,2.964,0,.724,5.44,1.578,wet,'metal')
    q.box(s*.377,3.174,0,.132,5.09,1.303,trim,'paint')
    q.box(0,1.191,.983,.68,1.701,.554,white,'paint')
    q.box(-s*.069,1.441,1.293,.427,.482,.14,ink,'rubber')
    q.box(-s*.073,1.446,1.371,.316,.304,.031,light,'lit')
    q.line([0,3.78,-.641],[-s*1.01,5.666,-1.996],.117,mist,'metal',true)
    q.line([0,3.78,.641],[-s*1.01,5.666,1.996],.117,mist,'metal',true)
    if(lod===2)continue
    q.box(0,3.302,.871,.542,1.648,.346,ink,'metal')
    for(let k=0;k<3;k++){
       const y=2.787+k*.488
       q.rod(0,y,1.041,.199,.135,k===0?0x46ffd7:k===1?0x7b5e38:0x6d4148,k===0?'lit':'glass',PI/2,0,!lod)
       q.box(0,y+.214,1.068,.453,.055,.361,steel,'metal',0,0,.208)
    }
    for(const x of [-.33,.33]){
       q.rod(x,.841,1.372,.102,.891,sun,'paint')
       q.rod(x,.851,1.372,.112,.244,ink,'paint')
       if(!lod)q.rod(x,1.302,1.372,.106,.096,mist,'metal')
    }
    q.box(-s*.392,3.081,-.688,.154,3.776,.141,light,'lit')
    q.box(0,4.701,.781,.796,.748,.184,blue,'metal')
    freightTag(q,s>0?2:1,0,4.697,.892,.646,.641)
    if(!lod){
       for(const t of [-1,1]){
          q.box(-s*.373,2.176,t*.546,.096,.789,.183,shale,'metal')
          q.box(-s*.417,2.297,t*.551,.035,.283,.114,coral,'glass')
       }
       q.box(0,.742,-1.081,.621,1.23,.497,blue,'metal')
       for(let j=0;j<4;j++)q.box(0,.527+j*.166,-1.35,.501,.065,.043,mist,'metal')
    }
 }
 p.solid(0,0,11.622,4.364,1.57,5.37,'port.reader.rail')
 p.box(0,5.992,0,11.721,.663,4.341,blue,'metal')
 p.box(0,6.303,0,12.084,.178,4.571,white,'paint')
 p.box(0,6.49,0,11.746,.237,4.263,trim,'paint')
 p.box(0,6.617,0,11.426,.106,4.133,steel,'grate')
 for(const s of [-1,1]){
    const q=p.at(0,0,0,s>0?0:PI)
    q.box(0,6.289,2.214,6.044,1.479,.308,wet,'metal')
    freightTag(q,s>0?entry?'entry':'exit':'gate',0,6.292,2.381,5.887,1.375)
    for(const a of [-1,1]){
       q.box(a*4.343,5.953,2.181,2.201,.263,.096,light,'lit')
       if(lod===2)continue
       q.box(a*2.748,5.556,1.741,.328,.281,.644,steel,'metal')
       q.rod(a*2.754,5.531,2.109,.118,.225,ink,'rubber',PI/2)
       q.rod(a*2.753,5.529,2.231,.089,.053,0x249dbf,'glass',PI/2)
       q.box(a*4.292,5.596,.755,2.017,.089,.551,frost,'lit')
    }
 }
 if(lod===2)return
 for(let j=-3;j<=3;j++)p.box(j*1.541,6.754,0,1.453,.142,3.852,0x245287,'glass',0,0,-.045)
 if(!lod){
    for(let j=-4;j<=4;j++)p.box(j*1.267,5.588,0,.072,.153,2.791,steel,'metal')
    for(const s of [-1,1]){
       p.rod(5.61*s,6.907,1.922,.071,.846,ink,'metal')
       p.rod(5.608*s,7.377,1.921,.127,.234,coral,'neon')
    }
 }
}
function booth(b,lod,x,z,yaw,theme){
 const p=b.at(x,0,z,yaw),pad=new Pad()
 const ring=rounded(0,0,5.393,3.812,.674,lod===2?1:lod?2:5)
 p.solid(0,0,5.32,3.742,3.564,0,'security.booth')
 pad.slab(ring,0,1.118,white,'paint')
 pad.ledge(ring,.119,.227,.121,shale,'metal')
 pad.slab(ring,1.115,1.686,0x27688a,'glass',true,true)
 pad.ledge(ring,1.094,.141,.097,theme,'metal')
 pad.slab(offset(ring,.333),2.747,.279,theme,'paint')
 pad.slab(offset(ring,.384),3.039,.113,white,'paint')
 pad.commit(p)
 p.box(0,3.198,0,4.742,.113,2.747,steel,'grate')
 p.box(0,3.343,0,3.76,.242,1.976,0x27557a,'glass',0,0,-.109)
 p.box(-1.688,1.368,1.93,1.238,2.658,.173,blue,'metal')
 p.box(-1.685,1.617,2.021,1.061,1.782,.052,0x246184,'glass')
 p.box(.713,.824,1.948,2.592,.593,.096,blue,'paint')
 freightTag(p,'control',.711,.828,2.027,2.483,.57)
 if(lod===2)return
 for(const s of [-1,1]){
    for(const t of [-1,1]){
       p.box(s*1.936,1.968,t*1.918,.103,1.648,.121,white,'metal')
       p.box(s*2.695,1.963,t*1.06,.136,1.655,.133,white,'metal')
    }
    p.box(s*2.667,2.313,0,.193,.063,2.571,mist,'metal')
    p.box(s*2.883,2.701,0,.146,.077,2.783,light,'lit')
    p.box(1.046*s,2.693,2.014,1.471,.097,.272,frost,'lit')
    p.box(.881*s,2.402,-1.909,.123,.764,.169,white,'metal')
 }
 p.box(.116,1.882,1.903,.089,1.817,.151,mist,'metal')
 p.box(.486,2.397,1.907,3.028,.096,.144,white,'metal')
 p.box(-1.299,1.134,2.096,.075,.467,.096,mist,'metal')
 if(!lod){
    p.rod(2.119,3.723,-.837,.037,1.361,shale,'metal')
    p.rod(2.12,4.413,-.836,.079,.17,coral,'neon')
    p.box(.261,1.384,2.089,2.004,.097,.476,shellWhite,'stone')
    p.box(.482,1.611,2.051,.404,.409,.263,blue,'paint')
    p.box(.481,1.69,2.19,.302,.114,.044,light,'lit')
    p.box(-1.699,.064,2.156,1.353,.106,.431,mist,'stone')
 }
}
const shellWhite=0xf6eee6

function panels(b,lod,x,z,X,Z,count,gate=false){
 const {l,yaw}=edge([x,z],[X,Z])
 const q=b.at((x+X)*.5,0,(z+Z)*.5,yaw),pitch=l/count
 q.solid(0,0,l,.196,1.756,0,'port.fence')
 q.box(0,.124,0,l,.233,.266,steel,'concrete')
 q.box(0,1.695,0,l,.123,.139,blue,'metal')
 q.box(0,.881,0,l,1.318,.091,gate?wet:rails,'metal')
 q.box(0,1.43,0,l,.203,.112,sea,'paint')
 if(lod===2)return
 for(let i=0;i<=count;i++){
    const a=pitch*(i-count*.5)
    q.box(a,.937,0,.141,1.738,.222,shale,'metal')
    q.box(a,1.797,0,.186,.111,.241,white,'paint')
    if(i===count)continue
    if(i%4===1){
       for(const s of [-1,1])sign(q,'freight',a+pitch*.5,.812,s*.079,1.261,.598,s>0?0:PI)
    }else if(!lod){
       for(let j=1;j<5;j++)q.box(a+j*pitch/5,.786,0,.063,.996,.099,mist,'metal')
    }
 }
}
export function southCheck(b,item,lod){
 const p=b.at(754,0,25.6)
 crown(p,lod,false)
 portEntry(b,lod)
 const m=new Mark(lod)
 m.block(0,5.845,7.628,.247,chalk,.027)
 for(const s of [-1,1]){
    m.block(s*5.434,0,1.635,5.149,wash,.016)
    m.corners(s*5.434,0,1.714,5.277,.396,.152,amber)
 }
 m.commit(p)
}
export function northCheck(b,item,lod){
 crown(b.at(1050,0,-678.21,PI),lod,true)
 booth(b,lod,1059.62,-682.914,-PI/2,azure)
 panels(b,lod,1032.154,-691.457,1044.613,-691.457,4,true)
 panels(b,lod,1055.521,-691.457,1071.841,-691.457,5,true)
 const m=new Mark(lod)
 m.block(1050,-685.364,7.362,.262,chalk,.028)
 m.corners(1059.631,-682.893,5.318,7.096,.879,.14,amber)
 if(lod<2){
   m.bar(1044.441,-678.214,5.57,1.484,.257,amber,.026,PI*.5)
   m.bar(1055.516,-678.214,5.57,1.484,.257,amber,.026,PI*.5)
 }
 m.commit(b)
}
export function customsGate(b,item,lod){
 booth(b,lod,966.344,-551.324,-PI/2,sea)
 panels(b,lod,971.487,-573.126,971.487,-557.213,5)
 panels(b,lod,951.329,-532.713,951.329,-515.219,6)
 panels(b,lod,951.329,-515.219,984.467,-515.219,9,true)
 const q=b.at(961.887,0,-561.394,-PI/2)
 q.solid(0,0,2.64,.338,2.726,0,'yard.sign')
 q.box(0,.231,0,2.632,.463,.374,steel,'concrete')
 q.box(0,1.542,0,2.336,2.204,.179,blue,'metal')
 freightTag(q,'entry',0,2.031,.116,2.268,.527)
 freightTag(q,'scan',0,1.321,.118,2.261,.546)
 q.box(0,.614,.082,2.362,.129,.119,light,'lit')
}
export function northFence(b,item,lod){
 panels(b,lod,926.51,-691.25,926.51,-657.441,10)
 panels(b,lod,926.51,-691.25,931.827,-691.25,2)
 panels(b,lod,926.51,-633.829,926.51,-608.961,8)
 const p=b.at(926.5,0,-654.25,-PI/2)
 p.solid(0,0,4.113,.341,2.61,0,'yard.sign')
 p.box(0,1.786,0,4.115,1.439,.286,wet,'paint')
 for(const s of [-1,1]){
    p.box(1.784*s,.659,0,.241,1.317,.189,mist,'metal')
    if(s>0)p.box(0,2.541,0,4.251,.117,.419,frost,'metal')
    freightTag(p,'cross',0,1.822,s*.161,3.93,.979,s>0?0:PI)
 }
}
