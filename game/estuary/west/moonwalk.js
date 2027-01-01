// The moon motif is shared with the hotel roof pool. Here the aperture
// is open to the garden, with a walkable centre and separate feet.
import {Panels,bar,lineRun,samples,ellipse,signs,pi,tau,pale,white,silver,steel,carbon,
        honey,cedar,foam,porcelain,deep} from './envelope.js'
import {Border,bamboo,louvres} from './bank.js'
import {site,beacon,bench} from './horticulture.js'

const fir=0x285454,brass=0xe6a85c,gold=0xffda85,onyx=0x1f3e48,reed=0x93ab61
const stepping=[0xcbbfa5,0xdfd4bd,0xbfbead,0xa9b2ad]
const court=['W244','W245','R005','R003','P196','P197','P265','S131','QS021','QS022','QS023','QS006','QS007']

function aperture(b,lod){
 const {f,floor}=site(b,-424.271,-677.604,.163)
 f.anchor('light',0,4.286,.147,0,{fixture:'canopy',color:0xffdb94,power:13.193,reach:6.62,width:2.71})
 const g=new Panels(f),frame=g.mat('paint'),alloy=g.mat('metal')
 const count=lod===2?18:lod?32:64
 const edge=(u,r,z)=>{
   const a=-.821+u*(pi+1.642),s=Math.sin(a),c=Math.cos(a)
   return [r*c+.159*s,2.06+r*s,z]
 }
 const inner=(u,z)=>edge(u,2.376,z)
 const outer=(u,z)=>edge(u,2.784+.227*Math.sin(u*pi)**.924,z)
 for(let j=0;j<count;j++){
   const a=j/count,c=(j+1)/count
   frame.face(outer(a,.226),outer(c,.226),inner(c,.226),inner(a,.226),pale)
   frame.face(outer(c,-.226),outer(a,-.226),inner(a,-.226),inner(c,-.226),fir)
   alloy.face(outer(a,-.226),outer(c,-.226),outer(c,.226),outer(a,.226),brass)
   alloy.face(inner(a,.226),inner(c,.226),inner(c,-.226),inner(a,-.226),onyx)
   if(lod<2){
      const m=g.mat('lit')
      m.face(inner(a,.176),inner(c,.176),inner(c,.099),inner(a,.099),gold)
   }
 }
 if(lod<2){
   lineRun(f,samples(count,u=>inner(u,.23)),.029,brass,'metal')
   lineRun(f,samples(count,u=>outer(u,.239)),.024,milk,'lit')
   if(!lod)for(let j=0;j<=18;j++){
      const t=(j+.5)/19
      bar(f,inner(t,.229),outer(t,.229),.012,silver)
   }
 }
 for(const u of [0,1]){
    const x=outer(u,0)[0],h=floor(x,0)-.127
    f.solid(x,0,1.067,.769,2.429,h,'column')
    f.solid((u===0?1:-1)*2.479+.119,0,.933,.629,1.535,1.623,'column')
    f.box(x,h+.223,0,1.134,.572,.932,onyx,'stone')
    f.box(x,h+.51,0,1.224,.058,1.023,brass,'metal')
    f.box(x,(h+.59)*.5,0,.411,.674-h,.425,brass,'metal')
 }
 g.close()
}
const milk=0xffecba

function basin(b,lod){
 const {f}=site(b,-459.2,-646.987,-.286)
 f.solid(0,-.226,1.451,1.895,1.318,-.146,'washstand')
 f.rod(0,.244,0,.711,.479,0x7c887d,'stone')
 const g=new Panels(f),n=lod===2?10:lod?15:22
 const loop=r=>ellipse(0,0,r,r*.888,n)
 g.sweep(loop(.573),.349,loop(.796),.688,0x718786,'stone')
 g.sweep(loop(.796),.688,loop(.622),.688,0xabb4a6,'stone')
 g.sweep(loop(.622),.688,loop(.549),.549,onyx,'stone')
 g.cap(loop(.595),.607,0x5cb5bd,'glass')
 f.rod(-.216,.628,-.887,.128,1.427,reed,'wood')
 f.rod(-.216,1.208,-.518,.083,1.174,reed,'wood',pi*.562)
 f.rod(-.216,1.103,.058,.057,.071,onyx,'wood',pi*.562)
 if(lod<2){
    f.rod(-.216,.84,.042,.015,.474,0xbaf6ef,'glass')
    for(let i=0;i<3;i++){
       const r=.077+i*.094
       const circ=k=>ellipse(-.216,.041,k,k,16)
       g.sweep(circ(r),.621,circ(r-.013),.621,foam,'glass')
    }
    for(const y of [.207,.584,.891,1.377])f.rod(-.216,y,-.887,.136,.046,0xb3bf7e,'wood')
    f.rod(-.216,1.237,-.796,.154,.142,roast,'wood')
    for(const x of [.271,.408])f.rod(x,.718,.036,.022,1.344,honey,'wood',pi*.5)
    f.rod(.374,.798,-.139,.113,.171,honey,'wood')
    f.rod(.379,.81,.229,.028,.605,cedar,'wood',pi*.5)
 }
 g.close()
}
const roast=0x8e623a

export function spaCourt(b,lod){
 const g=new Border(b,lod,court)
 g.stoneMat(-425.124,-677.817,6.717,4.429,.114,0xcebf9c,.034)
 g.stoneMat(-419.171,-672.191,3.798,2.44,-.212,0xbca989,.029)
 aperture(b,lod)
 louvres(b,lod,-421.274,-684.748,.087,8.416,1.643,fir)
 louvres(b,lod,-431.231,-679.805,1.409,6.408,1.507,fir)
 bench(b,lod,-420.014,-680.991,-.593,2.782,true,fir)
 bench(b,lod,-427.499,-671.517,2.637,2.471,false,fir)
 g.steps([[-423.97,-681.351],[-424.271,-677.604],[-423.212,-673.384],[-419.921,-671.947],[-415.772,-671.556],[-410.157,-669.437]],.89,.476,stepping,661)
 g.steps([[-422.442,-673.118],[-421.328,-670.034],[-422.601,-666.015]],.838,.44,stepping,5511)
 g.row([[-430.376,-688.414],[-422.997,-688.806],[-415.478,-688.083]],2.103,1.866,.952,['laurel','reed','woodruff','ivory','woodruff'],344)
 g.row([[-446.811,-670.634],[-439.61,-671.695],[-433.152,-673.184]],1.86,1.496,.857,['woodruff','ivory','laurel','mallow'],812)
 g.row([[-429.268,-677.114],[-430.719,-670.536],[-434.912,-667.192]],1.938,1.451,.747,['laurel','reed','ivory'],141)
 g.row([[-421.718,-675.669],[-417.74,-674.421],[-413.749,-675.329]],1.766,1.177,.739,['woodruff','mallow','laurel'],190)
 g.row([[-438.073,-689.361],[-448.634,-689.963],[-462.988,-688.751]],2.392,1.99,.774,['woodruff','reed','laurel'],681)
 for(const [x,z,H,k]of [
   [-429.641,-683.267,5.425,11],[-426.852,-683.177,4.932,26],[-417.754,-683.204,5.573,31],
   [-416.012,-678.139,4.585,52],[-432.946,-670.048,4.289,63],[-439.21,-672.346,4.266,71],
   [-405.246,-667.546,4.661,82],[-475.587,-675.651,5.928,95],[-476.13,-682.197,4.831,102]
 ])bamboo(g,x,z,H,k)
 for(const [x,z,w,d,h,a]of [
   [-428.79,-676.215,1.329,.776,.861,-.132],[-427.784,-675.644,.787,.62,.382,.169],
   [-420.139,-676.004,1.061,.748,1.138,-.64],[-419.018,-676.836,.949,.613,.715,-.192],
   [-438.271,-670.882,1.18,.807,.619,.682],[-418.724,-667.282,1.471,.887,.776,.314]
 ])g.stone(x,z,w,d,h,a)
 for(const [x,z]of [[-426.71,-675.908],[-422.251,-675.789],[-419.807,-670.426],[-440.618,-666.125],[-414.471,-670.233]])beacon(b,lod,x,z,.82,fir)
 g.close()
}

export function cedarCourt(b,lod){
 const g=new Border(b,lod,court)
 g.border('P196',2.324,1.837,1.524,.826,['woodruff','laurel','reed','woodruff','mallow','woodruff','ivory'],735)
 g.border('P197',1.798,1.39,1.128,.688,['laurel','ivory','reed','gold','woodruff'],738)
 // The taller clumps cover the exposed downslope portion of the stone
 // retaining wall. No garden geometry changes the height of either pool.
 for(const [x,z,H,k]of [
   [-447.662,-635.372,3.711,321],[-439.718,-634.142,3.824,327],
   [-436.726,-634.294,3.013,342],[-427.989,-634.827,3.731,354],
   [-417.569,-638.611,3.336,369],[-468.819,-635.563,3.627,372],
   [-455.253,-646.651,3.268,396],[-461.374,-656.653,4.176,403]
 ])bamboo(g,x,z,H,k)
 g.stoneMat(-459.095,-646.204,3.541,2.051,.077,0xc8b79c,.032)
 basin(b,lod)
 g.steps([[-465.851,-657.239],[-465.971,-655.848]],.674,.384,stepping,773)
 g.steps([[-463.128,-649.208],[-462.118,-647.225],[-460.739,-645.581],[-458.111,-645.596],[-456.261,-644.807]],.798,.409,stepping,778)
 g.steps([[-468.391,-648.725],[-468.206,-646.551],[-469.413,-642.368],[-471.822,-640.611]],.825,.418,stepping,787)
 bench(b,lod,-466.461,-644.77,1.441,2.618,false,fir)
 g.row([[-471.966,-654.94],[-472.144,-650.687],[-471.417,-645.713]],1.769,1.338,.774,['laurel','ivory','crimson','woodruff'],715)
 g.row([[-458.031,-657.074],[-457.038,-653.898],[-458.189,-650.017]],1.342,1.091,.645,['woodruff','reed','mallow'],617)
 g.row([[-478.834,-684.112],[-478.597,-672.114],[-477.861,-663.826]],2.493,1.931,.961,['laurel','reed','woodruff','ivory'],173)
 g.row([[-471.647,-626.661],[-465.181,-625.421],[-458.299,-626.736]],1.64,1.528,.828,['woodruff','mallow','reed'],577)
 for(const [x,z,w,d,h,a]of [
    [-460.789,-646.943,.739,.492,.491,-.346],[-457.989,-647.337,.891,.617,.714,.228],
    [-457.863,-648.111,.578,.493,.38,-.411],[-470.761,-644.828,1.083,.591,.824,-.387],
    [-471.975,-648.07,.717,.527,.712,.331],[-461.773,-642.973,.614,.536,.418,.411],
    [-466.711,-639.377,.648,.521,.598,.129],[-426.331,-635.32,1.262,.769,.869,-.414]
 ])g.stone(x,z,w,d,h,a)
 for(const [x,z]of [[-469.331,-646.264],[-461.106,-644.626],[-457.041,-645.417],[-468.552,-656.328],[-464.058,-656.642],[-442.191,-633.436],[-418.269,-635.536]])beacon(b,lod,x,z,.809,fir)
 g.close()
}
