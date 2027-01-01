import {Build} from '../../library/kit.js'
import {Panels,bar,signs,pi,white,pale,porcelain,steel,carbon,ink,deep,foam,aqua,blue,
   turquoise,orange,rose,pink,lemon,honey,cedar} from './envelope.js'
import {badge} from './art.js'
import {rigging} from './rigging.js'
import {portPalm,rosette} from './harbor-garden.js'
import {breakfast,dailyMenu} from './breakfast.js'
import {benches,seatTop} from './benches.js'

const tables=[[-504.56,69.87,-.562],[-415.42,68.03,.773]]
const palms=[
 [[-504.64,65.81,3.11,1.34],[-464.08,69.62,4.05,1.33]],
 [[-451.56,69.28,3.74,1.411],[-417.34,64.01,3.326,1.31]]
]
const stands=[
 [[-501.71,65.16,.184,0],[-480.53,64.49,-.306,1]],
 [[-449.56,65.21,.335,2],[-419.37,69.67,-.188,3]]
]

function jardiniere(b,tint,seed,lod){
 b.solid(0,0,.751,.711,.874,0,'planter')
 b.box(0,.302,0,.752,.645,.698,porcelain,'ceramic')
 b.box(0,.584,0,.788,.156,.742,tint,'paint')
 if(lod===2){
   b.put('globe',0,.771,0,.716,.578,.676,0x56ac49,'green')
   return
 }
 b.box(0,.069,0,.691,.132,.679,carbon,'metal')
 b.box(0,.666,0,.735,.033,.706,0x634534,'wood')
 const g=new Panels(b),plants=g.mat('green')
 rosette(plants,.17,.657,-.076,.436,seed,lod,true)
 rosette(plants,-.166,.657,.064,.342,seed+1,lod,true)
 if(!lod){
   rosette(plants,-.026,.665,.253,.228,seed+5,lod)
   for(let i=0;i<3;i++)b.box(0,.171+i*.079,0,.764,.027,.711,white,'ceramic')
 }
 g.close()
}

function loggia(b,index,lod){
 const [x,z,a,guest]=benches[index],f=b.at(x,0,z,a)
 const tint=[deep,blue,aqua,turquoise,rose,orange,rose,orange][index]
 f.solid(0,0,2.137,.612,.947,0,'bench')
 if(!guest)f.anchor('bench',0,.009,.027,0,{seatHeight:seatTop,title:'坐下看海棠市集',action:'sit'})
 const s=index%2?1:-1
 jardiniere(f.at(s*1.49,0,-.054),tint,index+1,lod)
 if(lod===2){
   f.box(0,.396,0,2.131,.151,.575,honey,'wood')
   f.box(0,.456,-.221,2.104,.861,.124,tint,'paint')
   return
 }
 for(const k of signs){
   f.box(k*.857,.213,0,.124,.426,.526,steel,'metal')
   f.box(k*.857,.072,0,.227,.111,.546,carbon,'metal')
   f.box(k*1.032,.556,0,.064,.337,.577,tint,'paint')
   bar(f,[k*.857,.362,-.202],[k*.857,.934,-.326],.05,tint,'metal')
   if(!lod){
     f.box(k*1.031,.732,0,.085,.037,.586,white,'ceramic')
     f.rod(k*.874,.128,.207,.023,.049,white,'metal',pi*.5)
   }
 }
 const n=lod?1:6
 for(let j=0;j<n;j++){
    f.box(0,seatTop-.038,(j+.5-n*.5)*.556/n,2.038,.076,.544/n,j%3?honey:0xd89c57,'wood')
 }
 if(lod)f.box(0,.755,-.264,2.077,.306,.097,tint,'paint',0,0,-.195)
 else{
    for(let i=0;i<3;i++)f.box(0,.627+i*.113,-.219-i*.022,2.071,.104,.063,i===2?tint:honey,'wood',0,0,-.191)
    for(const k of signs)for(const y of [.631,.857])f.rod(.856*k,y,-.187-(y-.631)*.19,.014,.012,steel,'metal',pi*.5)
    f.box(0,.345,0,2.044,.12,.412,ink,'metal')
 }
}

// Light and direction plates stand beside the boarding aisle. Nothing spans
// the middle eight metres; the camera can follow the ferry approach freely.
function fingerpost(b,lod,j){
 const f=b.at(j?-453.11:-463.98,0,j?60.34:59.67,j?.328:-.349)
 f.solid(0,0,.355,.349,3.73,0,'lamp')
 f.box(0,1.875,0,.169,3.75,.169,deep,'metal')
 f.anchor('light',0,3.682,.164,0,{fixture:'street',color:0xffdc9b,power:7.6,reach:5.1})
 if(lod===2)return
 f.rod(0,.121,0,.267,.244,steel,'metal')
 f.box(0,3.667,0,.391,.333,.362,0xffe2a9,'lit')
 f.box(0,3.853,0,.481,.058,.436,white,'metal')
 for(const s of signs){
   const t=f.at(0,0,0,s>0?0:pi)
   badge(t,'pier',0,2.933,.193,1.698,.41,white)
   badge(t,j?'table':'mart',0,2.239,.192,1.649,.408,white)
 }
}

function citrusCase(f,lod,col,seed){
 f.solid(0,0,.968,.662,.821,0,'stand')
 f.box(0,.326,0,.958,.677,.655,col,'paint')
 if(lod===2)return
 for(let j=0;j<2;j++){
   f.box(0,.341+j*.323,0,1.013,.054,.696,white,'metal')
   for(const s of signs){
      f.box(0,.268+j*.323,s*.326,.346,.068,.027,ink,'rubber')
      if(lod)continue
      for(let k=0;k<7;k++)f.box((k-3)*.119,.128+j*.323,s*.336,.043,.126,.028,white,'metal')
   }
 }
 f.box(0,.735,0,.895,.13,.56,lemon,'paint')
 if(lod)return
 for(let i=0;i<5;i++)for(let j=0;j<3;j++){
   const p=f.at((i-2)*.171,.823+.027*Math.sin(i*4.47+j*.73),(j-1)*.164,i*.552-j*.34)
   p.put('globe',0,0,0,.172,.163,.172,((i+j+seed)%3)?orange:lemon,'coat')
   p.box(.017,.078,0,.063,.014,.031,0x219657,'green',0,.24,.25)
 }
}

export function terrace(b,lod,j){
 rigging(b,lod,j)
 for(let i=j*4;i<j*4+4;i++)loggia(b,i,lod)
 let seed=4+j
 for(const [x,z,h,r]of palms[j]){
    const f=b.at(x,0,z)
    f.solid(0,0,r*.947,r*.947,h,0,'planter')
    portPalm(f,lod,seed++,h,j?orange:aqua,r)
 }
 for(const [x,z,a,k]of stands[j])dailyMenu(b.at(x,0,z,a),lod,k,j?orange:blue)
 const [x,z,a]=tables[j]
 breakfast(b.at(x,0,z,a),lod,j)
 fingerpost(b,lod,j)
 if(j){
   citrusCase(b.at(-419.66,0,67.96,.131),lod,rose,3)
   citrusCase(b.at(-425.68,0,64.55,-.277),lod,deep,2)
 }else{
   citrusCase(b.at(-482.61,0,64.79,-.14),lod,aqua,1)
   citrusCase(b.at(-477.66,0,67.92,.071),lod,orange,0)
 }
}

export function contact(town){
 for(const [j,x]of [-484.1,-433.5].entries()){
   const make=lod=>{
     const b=new Build()
     terrace(b,lod,j)
     return b.finish({name:'白帆 · 海棠市集 '+(j?'东':'西')+'廊 / '+lod})
   }
   town.store(town.cells.add({id:'baifan.festoon.'+j,x,y:2.8,z:65.62,radius:24.51,reach:436,high:68,mid:159,base:2,make}))
 }
}
