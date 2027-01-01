// The relief sailor is a local harbour mascot: a river otter on watch,
// carrying a life ring and the orange signal flag of the customs quay.
import {PI,turn,Pad,seq,mix,steel,ink,mist,blue,sea,azure,light,frost,sun,coral} from './skin.js'
import {orb,displayBase} from './promenade.js'
import {tube} from './harbour-water.js'

const fur=0x955033,shade=0x64372b,cream=0xffe0a6,cheek=0xf9c38b
const tar=0x271d26,cap=0xfff7e5,rope=0xeac678,orange=0xff602d,nut=0xbf7144

function uniform(b,pad,lod){
 for(const s of [-1,1]){
    orb(pad,lod,[s*.42,1.012,.239],[.412,.237,.601],shade,'coat',-.062*s)
    if(!lod)for(let j=-1;j<=1;j++){
       orb(pad,lod,[s*.42+j*.173,1.091,.766-Math.abs(j)*.07],[.078,.067,.081],nut)
    }
 }
 if(lod<2){
    orb(pad,lod,[.142,1.203,-.631],[.281,.323,.779],fur)
    orb(pad,lod,[.175,1.043,-1.254],[.226,.177,.366],shade)
 }
 orb(pad,lod,[0,1.981,-.027],[.894,1.104,.759],blue,'coat',0,true)
 orb(pad,lod,[0,1.89,.411],[.611,.818,.369],cream)
 for(const s of [-1,1]){
    orb(pad,lod,[s*.597,2.073,.424],[.343,.787,.319],orange,'coat',s*.111)
    if(lod<2){
       const v=b.at(s*.582,2.115,.714,s*.397)
       v.box(0,.241,0,.364,.131,.064,frost,'coat',0,s*.082)
       v.box(.029*s,-.254,.014,.386,.343,.09,0xe44322,'paint',0,s*.119)
       v.box(.029*s,-.151,.063,.402,.108,.098,orange,'paint',0,s*.119)
       v.box(.014*s,-.203,.128,.069,.113,.034,ink,'rubber')
       b.line([s*.623,2.682,.399],[0,2.152,.811],.106,sea,'paint',true)
       b.line([s*.619,2.698,.499],[0,2.187,.904],.026,cap,'paint',true)
       b.line([s*.68,2.645,-.388],[0,2.214,-.764],.127,sea,'coat',true)
       b.line([s*.653,2.651,-.504],[0,2.221,-.887],.037,cap,'paint',true)
       b.line([0,2.138,.813],[s*(s>0?.205:.148),1.89-(s>0?.124:0),.837],.075,sea,'paint',true)
    }
 }
 b.rod(0,2.633,0,.714,.236,sea,'coat',0,0,lod===0)
 orb(pad,lod,[0,2.136,.849],[.137,.154,.124],sun)
 if(!lod){
    for(const h of [1.331,1.456]){
       const line=seq(17,t=>[.704*Math.sin(t*PI-PI/2),h,-.609*Math.sin(t*PI)-.08])
       tube(pad,line,.021,cap,'paint',5)
    }
 }
}
function face(b,pad,lod){
 orb(pad,lod,[0,3.587,.093],[1.161,1.023,.993],fur,'coat',0,true)
 for(const s of [-1,1]){
    orb(pad,lod,[s*1.011,3.996,-.017],[.293,.312,.207],shade)
    if(lod<2)orb(pad,lod,[s*1.061,4.004,.126],[.163,.189,.093],0xe9936d)
    orb(pad,lod,[s*.428,3.449,.842],[.572,.513,.282],cheek,'coat',-.16*s)
    orb(pad,lod,[s*.451,3.685,1.081],[.123,.184,.082],tar,'coat',-.126*s)
    if(lod!==2){
       orb(pad,lod,[s*.451-.035,3.746,1.154],[.039,.048,.026],frost,'lit')
       orb(pad,lod,[s*.711,3.454,1.083],[.143,.061,.03],0xeb8064,'coat',s*.123)
       const brow=seq(lod?4:9,t=>[s*(.339+.251*t),3.914+.04*Math.sin(PI*t)-.034*t,1.033-.061*t])
       tube(pad,brow,.026,shade,'coat',6,[0,0,1])
    }
 }
 orb(pad,lod,[0,3.183,.969],[.512,.306,.239],cream)
 orb(pad,lod,[0,3.202,1.179],[.199,.119,.069],tar)
 if(!lod)orb(pad,lod,[0,3.168,1.235],[.111,.042,.021],0xed8979)
 for(const s of [-1,1]){
    orb(pad,lod,[s*.171,3.318,1.102],[.263,.167,.17],0xffe8bd,'coat',s*.061)
    if(lod)continue
    for(let i=0;i<3;i++){
       const x=.217+(i%2)*.088,y=3.327-i*.04
       orb(pad,lod,[s*x,y,1.269-(i===1?.03:.017)],[.014,.014,.013],shade)
       const line=seq(7,t=>[s*(.374+t*.736),3.359+(1-i)*(.053+t*.078)-.06*t*t,1.198-.21*t-.157*t*t])
       tube(pad,line,.011,0xf2d2a7,'paint',5,[0,0,1])
    }
 }
 orb(pad,lod,[0,3.474,1.208],[.179,.109,.111],tar)
 if(!lod)orb(pad,lod,[-.044,3.51,1.309],[.041,.017,.013],0xdbbd9a)
}
function capBadge(b,pad,lod){
 const n=[36,21,11][lod]
 const side=(w,d,y)=>seq(n,t=>{
    const x=w*Math.sin(turn*t)-.117
    return [x,y+.114*x,.088+d*Math.cos(turn*t)]
 })
 const rings=[side(.802,.739,4.244),side(.829,.762,4.463),side(1.018,.889,4.649),side(.979,.867,4.817),side(.681,.594,4.971)]
 pad.grid([rings[0],rings[1]],blue,'coat',{wrap:true})
 pad.grid(rings.slice(1),cap,'coat',{wrap:true})
 const last=rings.at(-1).slice(0,-1).map(([x,y,z])=>[x,z])
 pad.cap(last,x=>4.971+.114*x,cap)
 orb(pad,lod,[-.117,4.303,.81],[.853,.084,.442],blue,'coat',.108)
 b.rod(-.135,4.66,1.006,.194,.121,gold,'metal',PI/2,0,!lod)
 if(lod===2)return
 const v=b.at(-.135,4.644,1.081)
 v.box(0,0,0,.041,.239,.035,blue,'paint')
 v.box(0,.037,0,.176,.037,.036,blue,'paint')
 v.rod(0,.125,0,.047,.037,blue,'paint',PI/2)
 v.rod(0,.127,.028,.019,.024,cap,'paint',PI/2)
 for(const s of [-1,1])v.line([0,-.107,.005],[s*.106,-.053,.005],.019,blue,'metal',true)
 const braid=side(.838,.779,4.401)
 tube(pad,braid,.018,gold,'metal',6)
 if(!lod){
    const lip=seq(17,t=>{
       const a=PI*(t-.5),x=.861*Math.sin(a)-.114
       return [x,4.302+.104*x,.815+.435*Math.cos(a)]
    })
    tube(pad,lip,.023,gold,'metal',6)
 }
}
const gold=0xffbf38
function floatRing(b,pad,lod){
 // The otter's left paw hooks through the top of the life ring.
 orb(pad,lod,[-.969,2.267,.045],[.346,.677,.343],blue,'coat',-.921)
 orb(pad,lod,[-1.317,2.034,.438],[.297,.313,.477],fur)
 const C=[-1.39,1.592,.649]
 const point=(a,r)=>[C[0]+r*Math.cos(a),C[1]+r*Math.sin(a),C[2]+.114*Math.cos(a)]
 const n=lod===2?3:lod?6:13
 for(let i=0;i<4;i++)for(const pale of [false,true]){
    const a=(i*.5+(pale?.227:.114))*PI,z=(i*.5+(pale?.614:.227))*PI
    const line=seq(pale?n:3,t=>point(mix(a,z,t),.534))
    tube(pad,line,.125,pale?orange:cap,'rubber',lod===2?4:lod?6:9,[0,0,1])
 }
 if(lod<=1)for(let j=0;j<3;j++)orb(pad,lod,[-1.512+.147*j,2.126,.809],[.079,.141,.071],fur,'coat',.042*j)
 if(!lod){
    const strap=seq(47,t=>point(t*turn,.718+.028*Math.cos(4*turn*t)))
    tube(pad,strap,.016,rope,'rubber',5,[0,0,1])
    for(let i=0;i<4;i++)b.line(point((i*.5+.176)*PI,.63),point((i*.5+.176)*PI,.731),.031,rope,'rubber')
 }
}
function pennant(b,pad,lod){
 orb(pad,lod,[1.036,2.578,.053],[.329,.655,.339],blue,'coat',-.75)
 orb(pad,lod,[1.373,3.059,.109],[.281,.596,.294],fur,'coat',-.489)
 orb(pad,lod,[1.598,3.483,.159],[.29,.278,.265],fur)
 const base=[1.537,2.858,.329],tip=[1.818,5.583,.329]
 b.line(base,tip,.057,steel,'metal')
 orb(pad,lod,tip,[.101,.117,.101],sun,'metal')
 if(!lod)for(let j=0;j<3;j++)orb(pad,lod,[1.566+j*.024,3.344+.113*j,.382],[.142,.079,.083],nut)
 const rail=(v)=>seq(lod===2?4:lod?8:18,t=>{
    const y=4.489+.946*v+.147*t*(.41+v)+.084*Math.sin(turn*t)
    const x=base[0]+(y-base[1])*.103+1.186*t
    return [x,y,.332+.17*Math.sin(turn*t+.103*v)+.051*Math.sin(2*turn*t+.447)]
 })
 for(const [a,c,tint]of [[0,.102,cap],[.102,.511,coral],[.511,.624,cap],[.624,1,orange]]){
    const A=rail(a),B=rail(c)
    pad.strip(A,B,tint,'paint')
    pad.strip(A.map(([x,y,z])=>[x,y,z-.011]),B.map(([x,y,z])=>[x,y,z-.011]),tint,'paint',true)
 }
}
export function reliefSailor(root,item,lod){
 const b=root.at(item.x,0,item.z,PI-.214)
 displayBase(b,lod,3.366,'watch',sea)
 b.solid(0,0,2.443,1.643,4.589,.423,'quay.watch')
 b.solid(-1.452,.681,1.283,.466,1.491,.897,'quay.ring')
 b.solid(1.301,.101,.655,.523,1.588,2.081,'quay.salute')
 b.rod(0,.632,0,1.807,.311,slate,'paint',0,0,!lod)
 b.rod(0,.784,0,1.786,.094,sun,'metal',0,0,!lod)
 if(!lod){
    for(let j=0;j<18;j++){
       const a=turn*j/18
       b.box(1.81*Math.sin(a),.651,1.81*Math.cos(a),.247,.073,.045,j%2?cap:light,'lit',a)
    }
 }
 const pad=new Pad()
 uniform(b,pad,lod)
 face(b,pad,lod)
 capBadge(b,pad,lod)
 floatRing(b,pad,lod)
 pennant(b,pad,lod)
 pad.commit(b)
}
const slate=0x10436a
