import * as T from 'three'
import {Build,atPoint,PI,TAU,seeded,foot,drawOnce,decalText} from '../library/kit.js'
import {assets} from '../pipeline/assets.js'
import {bounds} from './atlas.js'
import {wharves} from '../library/tour-line.js'
import {finish} from '../pipeline/finish.js'
import {glowTube,channelLetters} from '../library/letters.js'
import {bench,bin,bollard,streetlight} from '../library/street.js'
import {plantBed} from '../pipeline/understory.js'
import {arbor} from '../library/arbor.js'
import {treeGrill} from '../library/detail.js'
import {palm} from '../library/grove.js'
const steel=0x476575,foam=0xf3f2d8,orange=0xf7942c,dark=0x1f3441,teak=0xab6d44
const colors=[0xe65d2a,0x346575,0xf3b146,0xad4940]
function chain(b,deck,x,z,w,wharf){
 const p=b.at(x,0,z),base=deck.at(x,0,z)
 const length=Math.ceil(w/(wharf?4.941:3.618))
 base.box(0,-.912,-.491,w,1.772,1.052,0xedebe2,finish('fairface'))
 base.box(0,-.122,-.206,w,.243,.702,0xf2f1e5,finish('curb'))
 base.solid(0,-.169,w+.018,.374,3.43,-.94,'seawall')
 for(let k=0;k<=length;k++){
   const q=p.at(w*(k/length-.5),0,-.268)
   q.rod(0,.536,0,.052,1.165,wharf?orange:steel,'metal',0,0,true)
   q.rod(0,.081,0,.094,.202,dark,'metal')
   if(wharf)q.rod(0,.821,0,.054,.167,dark,'rubber')
   if(k===length)continue
   if(k%2===0)q.box(0,-.578,.283,.416,.927,.206,0x263644,'rubber')
   if(wharf){
     let a=[0,.881,0]
     for(let i=1;i<=7;i++){
       const t=i/7,b=[w*t/length,.881-.216*Math.sin(PI*t),0]
       q.line(a,b,.027,steel,'coat');a=b
     }
     q.box(w/length*.5,-.011,-.46,w/length,.052,.276,k%2?orange:dark,'paint')
   }else{
     for(const y of [.38,.782,1.086]){
       q.line([0,y,0],[w/length,y,0],y>1?.037:.025,steel,'metal')
     }
   }
 }
}
function seawall(town,x0,x1,port){
 const count=Math.ceil((x1-x0)/124),w=(x1-x0)/count
 for(let i=0;i<count;i++){
   const x=x0+(i+.5)*w,seed=1453+31*i
   const wharf=port&&x<754.7,deck=new Build()
   town.batch('沿海步道 · '+seed,x,80,w*.52+1.8,b=>{
     chain(b,deck,x,84,w,wharf)
     const q=deck.at(x,0,79.853)
     q.box(0,-.115,0,w,.23,7.961,0xffffff,finish(wharf?'fairface':port?'granite':'sandstone'))
     for(const s of [-1,1]){
       const t=b.at(x+.334*w*s,0,79.966,s*.063)
       if(!wharf){
        streetlight(t.at(-1.521,0,.744,PI),{height:5.425})
        bench(t);bin(t.at(1.574,0,.446))
        assets.draw(t.at(2.143,0,3.342,PI),'coast.belt',{seed})
       }
     }
     q.box(0,-.057,-4.231,w,.121,.467,0xb7a38e,'stone')
     q.box(0,-.061,-4.686,w,.12,.253,0xe9d0a2,'ribs')
   },275)
   town.fixed(x,80,w*.52+1.8,deck.finish({name:'海堤基座 · '+Math.round(x)}),Infinity)
 }
}
function fender(q,w,n){
 for(let i=0;i<=n;i++){
   const p=q.at(w*(i/n-.5),0,0)
   p.rod(0,.103,0,.286,.166,dark,'metal',0,0,true)
   p.rod(0,.242,0,.188,.317,steel,'metal',0,0,true)
   p.rod(0,.448,0,.211,.153,orange,'coat',0,0,true)
   p.rod(0,.496,0,.117,.777,orange,'paint',PI*.5,0,true)
   p.solid(0,0,.514,.722,.499,0,'bollard')
   foot(p,0,0,1.293,1.377)
 }
}
function shipyard(town,kind,x,z,yaw=0,seed=1,y=0){
 const key='port.'+kind
 const {w,d,h}=assets.get(key),a=yaw*PI/180
 const build=lod=>{
   const b=new Build(),t=b.at(x,y,z,a)
   // Keep the steel truss, spreader and the loaded ship at long range.
   // Empty cranes and solid red rectangles read as office blocks at night.
   const marine=kind==='gantry'||kind==='crane'||kind==='freighter'
   assets.draw(t,key,{seed,lod:marine?Math.min(lod,1):lod})
   if(!['gantry','crane','freighter','pipe'].includes(kind)){
     t.box(0,-.092,0,w+1.133,.19,d+1.157,0xf2ede8,finish('fairface'))
     for(const m of [-1,1])t.box(m*(w*.5+.293),.011,0,.131,.012,d+.367,orange,'paint')
   }
   if(kind==='gantry'||kind==='crane'){
    for(const s of [-1,1]){
      t.anchor('light',s*6.441,11.473,1.896,s*.167,{power:141.012,reach:22.49,color:0xffdc9e,fixture:'arterial'})
    }
   }
   return b.finish({name:'白浪港 · '+kind+'/'+lod})
 }
 const id=key+x+z
 const layer=town.cells.add({id,x,z,y:y+h*.5,radius:Math.hypot(w,d,h)*.53,reach:h>28||kind==='freighter'?597:367,high:57,mid:175,base:2,make:build,skyline:true})
 town.store(layer)
 if(kind==='freighter')town.map.push({shape:'rect',kind:'quay',x,z,w:w-.69,d:d-9.5,yaw:a})
 else if(kind!=='pipe')town.blocks.push({asset:key,x,z,y,w:kind==='gantry'?21:w,d:kind==='gantry'?21:d,h,yaw:a,seed})
}
function containerPort(town){
 const plots=[
  ['freighter',695.129,99.253,90,26,-.86],
  ['gantry',676.51,76.261,0,14],['gantry',716.455,76.261,0,11],
  ['crane',754.3,78.167,5.5,3],['crane',927.61,70,11,2],
  ['warehouse',672.683,25.36,-2,3],['yard',705.526,26.126,-2,12],['yard',878.451,60.317,9.83,3],
  ['warehouse',874.85,30.639,178.775,11],['yard',768.014,29.741,-1.8,3],
  ['yard',667.541,-64.89,0,9],
  ['yard',700.639,-65.227,1,11],['yard',759.161,-24.008,3,27],['warehouse',767.785,-68.838,3,37],
  ['tank',675.345,-136.827,2,31],['pipe',736.807,-145.052,2.42,42],['tank',769.311,-139.76,91,33],
  ['yard',824.913,-139.11,4,34],['warehouse',867.771,-143.113,7,2],
  ['tank',667.61,-221.83,0,23],['yard',707,-220,88,25],['warehouse',765.341,-226.446,-93.652,37],
  ['yard',863.673,-214.831,-1,44],['warehouse',820.743,-212.513,3,5]
 ]
 for(const entry of plots)shipyard(town,...entry)
 for(const [x,z,yaw,seed,w,d,h] of [[849.264,-36.589,-8,47,41.5,31.1,17],[682.173,-286.068,0,51,30.578,20.6,15],[834.151,-285.719,-12,37,34.56,19.692,16]]){
    if(z< -260)continue
    town.parcel('habitat.depot',x,z,yaw,{w,d,h,seed})
 }
 town.parcel('habitat.arcade',864.443,-76.037,181,{w:31.72,d:27.691,h:26.44,seed:7})
 town.parcel('habitat.residence',823.369,-72.646,177,{w:23.49,d:24.473,h:45.342,seed:8})
 town.batch('岸桥 · 装卸月台',705,67,64,b=>{
   const panel=b.at(702.828,0,65.263)
   panel.box(0,-.121,0,79.281,.213,29.084,0xe0e0de,finish('fairface'))
   for(const z of [55.16,76.36]){
     b.box(690.115,.014,z,75.342,.039,.116,steel,'metal')
     for(let x=656;x<727;x+=1.54)b.box(x,.013,z,.174,.038,.503,0x536477,'metal')
   }
   fender(b.at(697.71,0,81.282),72.1,8)
   for(let i=0;i<11;i++)b.box(653.827+i*7.482,.007,71.553,.144,.005,9.45,0xe4d59a,'paint')
   for(const x of [664.41,695.757,728.931]){
      b.box(x,.016,63.665,1.113,.011,7.61,0x2f424a,'grate')
      for(let i=0;i<17;i++)b.box(x,.024,60.082+.436*i,.925,.009,.057,orange,'paint')
   }
 },237)
}
function palms(b,x,z,w,seed,fronds=false){
 const q=b.at(x,.0,z)
 q.box(0,.178,0,w,.36,1.616,0xd4cabb,'concrete')
 q.box(0,.36,0,w+.091,.12,1.731,0x437267,'ceramic')
 q.solid(0,0,w+.125,1.774,.59,0,'plant')
 plantBed(q.at(0,.396,0),{length:w-.036,depth:1.587,kind:seed%3===0?'flower':'wild',size:.876,mulch:true,lod:1,seed})
 if(fronds)palm(q.at(0,.418,0),{height:6.88,seed})
}
function plaza(town){
 town.batch('白浪广场 · 迎宾步道',825,62,54,b=>{
    b.box(821.586,-.091,65.592,96.128,.152,20.411,0xffffff,finish('granite'))
    b.box(824.995,-.078,69.969,9.789,.153,19.72,0xffffff,finish('bricks'))
    for(const s of [-1,1]){
     const p=b.at(825,0,72.24,s<0?PI:0)
     p.box(5.126,.004,0,.135,.017,14,0xe5b784,'brass')
    }
    for(const [x,z,w,se,cover] of [[793.396,68.958,6.388,23,true],[802.84,71.82,9.187,63,true],[813.932,71.24,8.983,89,true],
        [833.146,68.832,4.709,71,true],[841.269,69.162,6.266,15,true],[854.474,72.963,7.44,63,false]]){
      palms(b,x,z,w,se,cover)
    }
    for(const [x,z,yaw,k] of [[795.946,55.418,0,3],[809.65,66.876,0,1],[839.113,73.624,PI,2],[845.91,74.1,PI,3]]){
     if(x<801)continue
     bench(b.at(x,0,z,yaw),{shade:k})
     if(k===2)bin(b.at(x+1.522,0,z))
    }
    for(const [x,z,kind,se] of [[786.822,71.717,'palm',31],[841.449,75.51,'cherry',173],[806.173,68.149,'elm',167],[816.202,64.881,'cherry',2],[849.471,67.191,'palm',211],[832,76.56,'palm',153]]){
     if(kind==='palm')palm(b.at(x,0,z),{seed:se,height:7.15})
     else arbor(b.at(x,0,z),{kind,seed:se,size:.884})
    }
    for(const [name,x,z,a] of [
     ['street.taxi',801.619,62.726,.022],['street.cycles',848.877,72.977,-.374],
     ['street.guard',777.089,56.423,.864],['street.kiosk',836.872,63.426,-.653],
     ['market.citrus',812.761,67.191,.235],['street.works',780.226,48.136,1.327]
    ])assets.draw(b.at(x,0,z,a),name,{seed:Math.floor(x)})
    for(const s of [-1,1]){
      for(let i=0;i<5;i++)bollard(b.at(825+s*(3.119+i*1.756),0,78.296))
      streetlight(b.at(825+6.151*s,0,77.377,PI),{height:5.861})
      assets.draw(b.at(825+5.807*s,0,83.219,PI),'coast.belt')
    }
    channelLetters(b.at(805.198,0,72.371,.153),'白汐港',0,1.397,0,7.728,1.701,.433,0xffffe2)
    b.box(805.134,.429,72.482,8.423,.71,1.169,0x315a61,'ribs',.153)
    b.solid(805.134,72.482,8.421,1.173,2.201,0,'port.letters',.153)
 },265)
 town.batch('白帆渡口 · 海棠市集',-458,60.471,57,b=>{
    b.box(-458.5,-.117,62.374,79.963,.23,32.633,0xffffff,finish('sandstone'))
    b.box(-433.216,-.117,67.395,17.46,.256,13.124,0xffffff,finish('quay'))
    for(const [id,x,z,a] of [
     ['street.cafe',-431.413,71.78,PI*.988],['street.cycles',-494.288,60.274,-1.45],['market.citrus',-443.191,64.38,3.285],
     ['market.books',-438.741,63.953,3.106],['street.kiosk',-428.039,64.171,-.274],
     ['street.taxi',-450.947,43.477,-3.118],
     ['street.bus',-470.171,43.766,-3.086],['coast.patio',-476.771,70.016,.584],['coast.patio',-480.353,72.634,-.098]
    ])assets.draw(b.at(x,.015,z,a),id,{seed:Math.abs(Math.floor(x))})
    for(const [x,z,w,se] of [[-465,69.5,7.823,61],[-451.51,65.61,6.58,15],[-468,75.218,9.17,18],[-440.744,74.433,8.16,11],[-487.831,68.711,8.16,71]]){
       palms(b,x,z,w,se,se%2===1)
    }
    for(const [x,z] of [[-478.421,67.794],[-434,64.531],[-446.352,67.731],[-450.194,74.656],[-472.928,64.611],[-486.76,65.238]]){
       treeGrill(b.at(x,0,z))
       arbor(b.at(x,0,z),{seed:Math.abs(x*8)|0,size:.89,kind:x< -460?'elm':'cherry'})
    }
    for(const [x,z] of [[-469.211,67.738],[-442.159,65.715],[-445.466,74.18],[-462.312,77.111]])streetlight(b.at(x,0,z),{height:5.419})
    for(const x of [-477.379,-465.14,-448.414,-432.711])bin(b.at(x,0,71.069))
 },218)
}
// Each quay is connected to the same zero datum. The only opening in its
// collision is the true raised gangway at the corresponding station.
export function completeQuays(town){
 const cut=1.771
 for(const [left,middle,right,flag] of [[bounds.west,wharves[0].x,-213.68,false],[661.996,wharves[1].x,bounds.east,true]]){
   seawall(town,left,middle-cut,flag)
   seawall(town,middle+cut,right,flag)
 }
 containerPort(town)
 plaza(town)
}
