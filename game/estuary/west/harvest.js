import {orchardBench} from './benches.js'
import {drawing,pointInRing} from '../plan.js'
import {Panels,bar,lineRun,samples,pi,tau,signs,pale,white,silver,steel,carbon,
        ink,lemon,honey,cedar,orange,porcelain,foam} from './envelope.js'
import {Garden,site,bench,beacon} from './horticulture.js'
import {badge,board} from './art.js'

const scarlet=0xc52338,peach=0xff6745,roast=0x924931,milk=0xffecbe,fern=0x3a8e4f,
     leaf=0xb7dd38,teal=0x11736b,algae=0x89c648,wood=0xa9583c
const shades=[scarlet,0xe7352c,0xff5633,0xecc441,0xff9956]
const gravel=[0xd3c6ad,0xbcac8d,0xd2c2a5]
const orchard=drawing.spaces.find(s=>s.name==='林檎园')
const trees=orchard?drawing.trees.filter(([x,z,,t])=>t==='pine'&&x>=-553&&x<=-504&&z>=-694&&z<=-647&&pointInRing(x,z,orchard.outline)):[]

function apple(b,lod,x,y,z,r,i){
 b.put('globe',x,y,z,2*r,1.936*r,2*r,shades[i%shades.length],'coat',.196,i,.091)
 if(lod)return
 b.rod(x,y+1.039*r,z,.079*r,.559*r,roast,'wood',0,.267)
 b.put('globe',x+.329*r,y+1.016*r,z,.751*r,.147*r,.427*r,fern,'green',.091,.214,.436)
}

function carton(b,lod,x,y,z,seed=0){
 const f=b.at(x,y,z)
 f.box(0,.149,0,.772,.287,.515,cedar,'wood')
 if(lod===2){
    f.box(0,.314,0,.725,.17,.437,shades[seed%5],'coat')
    return
 }
 for(const s of signs){
    f.box(0,.106,s*.269,.799,.146,.052,honey,'wood')
    f.box(0,.266,s*.269,.798,.113,.052,honey,'wood')
    f.box(s*.381,.213,0,.064,.344,.583,honey,'wood')
    if(!lod){
       f.box(s*.414,.254,0,.022,.065,.216,roast,'wood')
       for(const k of signs)f.box(s*.334,.211,k*.266,.059,.357,.061,wood,'wood')
    }
 }
 for(let j=0;j<4;j++)for(let k=0;k<2;k++){
   const i=seed+2*j+k
   apple(f,lod,(j-1.5)*.164,.343+.027*Math.sin(i*7.11),(k-.5)*.207,.093,i)
 }
 if(!lod)for(let i=0;i<3;i++)apple(f,lod,(i-1)*.164,.444,.013,.086,i+seed)
}

function carrier(b,lod,x,z,yaw){
 const {f,floor}=site(b,x,z,yaw)
 f.solid(.156,0,2.078,1.437,1.263,-.117,'cart')
 f.box(0,.512,0,1.805,.134,1.26,honey,'wood')
 f.box(0,.421,0,1.734,.066,1.138,teal,'metal')
 for(const s of signs){
   const X=.661*s
   f.rod(X,.283,0,.047,1.355,steel,'metal',pi*.5)
   for(const k of signs){
      const Z=.631*k,y=floor(X,Z)+.261
      f.rod(X,y,Z,.287,.136,ink,'rubber',pi*.5)
      if(lod<2){
        f.rod(X,y,Z+k*.064,.214,.025,porcelain,'metal',pi*.5)
        f.rod(X,y,Z+k*.083,.083,.034,scarlet,'metal',pi*.5)
        f.box(X,(.542+y)*.5,Z,.127,.542-y+.066,.079,teal,'metal')
      }
   }
   bar(f,[.779,.385,s*.523],[1.507,.916,s*.523],.037,teal)
   if(!lod)bar(f,[-.742,.564,s*.591],[.731,.564,s*.591],.034,roast,'wood')
 }
 f.rod(1.503,.917,0,.057,1.17,carbon,'rubber',pi*.5)
 for(let k=0;k<4;k++)carton(f,lod,((k%2)-.5)*.863,.571,((k>>1)-.5)*.605,k)
 carton(f,lod,-.412,.999,.211,1)
}

function display(b,lod,x,z,a){
 const {f,floor}=site(b,x,z,a)
 f.solid(0,0,2.918,1.217,1.224,-.093,'stand')
 f.box(0,.703,0,2.923,.113,1.235,honey,'wood')
 f.box(0,.616,.537,2.903,.167,.089,scarlet,'paint')
 f.box(0,.832,-.304,2.807,.178,.577,cedar,'wood')
 for(const s of signs){
   const X=1.322*s
   for(const k of signs){
     const Z=.477*k,y=floor(X,Z)-.069
     f.box(X,(.707+y)*.5,Z,.11,.707-y,.111,wood,'wood')
   }
   f.box(X,1.562,-.479,.084,1.915,.075,cedar,'wood')
   bar(f,[X,1.968,-.462],[X,2.419,.612],.036,roast,'wood')
   f.box(X,.348,0,.117,.079,1.148,roast,'wood')
 }
 f.anchor('light',0,2.433,.252,0,{fixture:'canopy',color:0xffdb99,power:6.8,width:2.341,reach:4.32})
 const g=new Panels(f),sun=g.mat('canvas')
 for(let j=0;j<7;j++){
   const at=(u,v,h=0)=>{
      const t=(j+u)/7,X=(t-.5)*3.116
      return [X,2.453+.384*Math.sin(pi*v*.83)+.042*Math.sin(u*pi)+h,.829-1.512*v]
   }
   const colour=j%2?milk:scarlet
   sun.grid(lod?1:3,lod?3:8,at,colour)
   if(lod<2)sun.grid(1,5,(u,v)=>at(u,v,-.029),colour,true)
   f.box((j-3)*3.116/7,2.372,.828,3.116/7,.171,.042,colour,'canvas')
 }
 for(let i=0;i<3;i++)for(const k of [0,1])carton(f,lod,(i-1)*.907,.752+k*.167,k?-.304:.289,i+k)
 if(lod<2){
   badge(f,'apple',0,2.439,.881,1.939,.476,milk)
   f.box(0,.507,.584,1.866,.247,.068,milk,'paint')
   if(!lod)for(let j=0;j<3;j++){
      f.box((j-1)*.457,.513,.627,.303,.164,.023,j%2?fern:peach,'paint')
      f.box((j-1)*.457,.513,.648,.176,.031,.018,pale,'paint')
   }
 }
 g.close()
}

function gate(b,lod){
 // A lightweight bent frame over W242. The inner opening is 4.33 m on
 // the 2.5 m path and the lowest part of the sign is above 3.4 m.
 const {f,floor}=site(b,-520.703,-641.84,.071307)
 f.anchor('light',0,3.443,0,0,{fixture:'canopy',color:0xffc682,power:8.9,width:2.927,reach:5.631})
 const g=new Panels(f),woodwork=g.mat('wood'),metal=g.mat('paint')
 const n=lod===2?8:lod?16:32
 const at=(t,depth,r=0)=>{
    const a=pi*t
    return [-(2.289+r)*Math.cos(a),3.011+(1.086+r)*Math.sin(a),depth]
 }
 for(const s of signs){
   const X=s*2.289,H=floor(X,0)-.117
   f.solid(X,0,.247,.453,3.108-H,H,'post')
   f.box(X,(3.112+H)*.5,0,.217,3.112-H,.449,honey,'wood')
   f.box(X,.361+H,0,.293,.721,.501,scarlet,'paint')
   f.box(X,.779+H,0,.307,.078,.533,milk,'paint')
   f.box(X,2.893,0,.262,.181,.497,scarlet,'paint')
   if(!lod){
      for(let j=0;j<3;j++)f.box(X,1.496+j*.214,.229,.101,.095,.031,scarlet,'paint',0,.79)
      f.box(X,.062+H,0,.393,.223,.622,porcelain,'stone')
   }
 }
 for(let i=0;i<n;i++){
   const a=i/n,c=(i+1)/n
   metal.face(at(a,.321,-.102),at(c,.321,-.102),at(c,.321,.115),at(a,.321,.115),scarlet)
   metal.face(at(c,-.321,-.102),at(a,-.321,-.102),at(a,-.321,.115),at(c,-.321,.115),scarlet)
   metal.face(at(a,.321,.115),at(c,.321,.115),at(c,-.321,.115),at(a,-.321,.115),peach)
   woodwork.face(at(a,-.321,-.102),at(c,-.321,-.102),at(c,.321,-.102),at(a,.321,-.102),honey)
 }
 if(lod<2){
   lineRun(f,samples(n,t=>at(t,.328,.055)),.027,milk,'lit')
   for(const t of [.134,.223,.779,.869]){
      const [x,y,z]=at(t,.149,-.188)
      apple(f,lod,x,y-.132,z,.155,1)
   }
 }
 for(const s of signs){
   const a=f.at(0,0,0,s>0?0:pi)
   if(lod<2)badge(a,'apple',0,3.803,.387,2.637,.617,milk)
   else a.box(0,3.803,.341,2.674,.7,.171,scarlet,'paint')
 }
 g.close()
}

function earthworks(g){
 for(let j=0;j<trees.length;j++){
    const [x,z]=trees[j]
    g.stoneMat(x,z,1.473+.255*Math.sin(j),1.287,.141*j,0xb09766,.028)
    if(g.lod===2)continue
    for(let k=0;k<3;k++){
       const a=2.399964*k+.716*j
       g.grass(x+.918*Math.cos(a),z+.791*Math.sin(a),.154,.224,5)
    }
    if(j%5===1)g.bed(x-.371,z-.432,.644,.514,.209,.392,j%2?'ivory':'reed')
 }
 // Perimeter bands are deliberately interrupted at picking aisles.
 for(const [x,z,r,w,a,h,t]of [
   [-515.196,-643.547,2.419,1.069,.091,.676,'laurel'],
   [-513.245,-643.912,1.316,.894,.223,.723,'crimson'],
   [-512.091,-643.154,1.281,.676,.058,.611,'ivory'],
   [-518.028,-642.672,.841,.661,.107,.844,'gold'],
   [-517.376,-641.849,1.111,.823,.011,.603,'laurel'],
   [-523.418,-641.684,.879,.653,.41,.721,'ivory'],
   [-524.753,-642.073,1.118,.787,.019,.835,'crimson'],
   [-526.402,-642.736,1.314,.692,-.219,.715,'reed'],
   [-517.867,-640.917,.843,.711,.015,.541,'crimson'],
   [-510.026,-640.259,1.436,.717,-.234,.602,'gold']
 ])g.bed(x,z,r,w,a,h,t)
 g.row([[-505.625,-651.172],[-504.139,-656.26],[-504.172,-663.129]],1.941,1.563,.711,['laurel','ivory','laurel','reed','crimson'],734)
 g.row([[-551.06,-658.267],[-541.663,-653.71],[-536.117,-651.353]],2.169,1.534,.612,['reed','woodruff','crimson','reed','ivory'],336)
 g.row([[-550.427,-688.699],[-540.139,-688.174]],2.164,1.484,.638,['woodruff','gold','laurel'],284)
 g.row([[-524.381,-687.535],[-512.413,-687.192]],1.948,1.631,.446,['laurel','woodruff','ivory'],245)
}

export function orchardCourt(b,lod){
 const g=new Garden(b,lod)
 earthworks(g)
 gate(b,lod)
 display(b,lod,-515.746,-645.741,-.773)
 carrier(b,lod,-530.67,-656.019,.666)
 bench(b,lod,...orchardBench,2.785,true,scarlet)
 bench(b,lod,-510.174,-646.774,-.063,2.174,false,scarlet)
 g.stoneMat(-513.736,-646.351,4.693,2.964,-.059,0xd9cbb6,.039)
 g.stoneMat(-526.272,-645.466,2.315,1.289,-.273,0xcdbb9f,.037)
 g.steps([[-518.31,-647.663],[-515.749,-648.415],[-511.559,-648.022]],.782,.421,gravel,218)
 g.steps([[-533.098,-659.096],[-530.511,-660.477],[-525.873,-659.546],[-522.609,-659.846]],.853,.467,gravel,61)
 beacon(b,lod,-524.217,-645.142,.849,scarlet)
 beacon(b,lod,-512.132,-646.225,.762,scarlet)
 for(const [x,z] of [[-531.847,-667.315],[-537.257,-671.337],[-527.823,-683.681],[-505.374,-677.836]])beacon(b,lod,x,z,.892,teal)
 g.close()
}

function teaTrays(b,lod,x,z,a){
 const {f,floor}=site(b,x,z,a)
 f.solid(0,0,1.483,.846,1.022,-.216,'table')
 f.box(0,.69,0,1.529,.079,.873,honey,'wood')
 f.box(0,.626,0,1.487,.082,.799,teal,'metal')
 for(const s of signs){
    const X=.527*s,t=floor(X,0)-.127
    f.box(X,(.653+t)*.5,0,.107,.653-t,.511,teal,'metal')
 }
 if(lod)return
 f.box(0,.744,0,.833,.045,.537,wood,'wood')
 f.rod(0,.863,0,.134,.237,teal,'ceramic')
 f.rod(0,.985,0,.119,.028,pale,'ceramic')
 f.rod(0,1.023,0,.037,.053,teal,'ceramic')
 bar(f,[.053,.842,0],[.212,.942,.041],.043,teal,'ceramic')
 for(const s of signs){
    f.rod(s*.267,.811,.128*s,.078,.091,pale,'ceramic')
    f.rod(s*.267,.859,.128*s,.061,.016,algae,'paint')
 }
}

export function morningCourt(b,lod){
 const g=new Garden(b,lod)
 g.stoneMat(-702.032,-610.744,4.132,3.321,-.06,0xd9c7a7,.039)
 g.steps([[-707.923,-606.924],[-705.845,-607.45],[-703.723,-608.92]],.787,.422,gravel,11224)
 g.row([[-705.732,-605.329],[-701.072,-605.11],[-698.047,-607.23]],1.627,1.311,.684,['reed','ivory','woodruff'],873)
 g.row([[-717.414,-613.922],[-719.062,-608.764],[-718.989,-605.675]],1.564,1.252,.703,['woodruff','gold','laurel'],491)
 g.bed(-701.873,-613.672,2.167,.971,.137,.591,'laurel')
 g.bed(-699.783,-613.354,1.199,.748,-.221,.721,'ivory')
 g.stone(-698.998,-612.143,.711,.527,.699,-.178)
 g.stone(-699.387,-611.615,.562,.429,.361,.182)
 bench(b,lod,-702.053,-611.918,.211,2.654,true,teal)
 bench(b,lod,-702.11,-609.651,pi+.211,2.248,false,teal)
 teaTrays(b,lod,-702.111,-610.778,.192)
 bench(b,lod,-714.794,-605.616,2.885,2.773,false,teal)
 for(const [x,z]of [[-708.045,-605.574],[-712.462,-605.564],[-705.501,-609.718],[-699.927,-609.187]])beacon(b,lod,x,z,.762,teal)
 g.close()
}
