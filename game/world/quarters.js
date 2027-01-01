import {Build,PI,atPoint,foot} from '../library/kit.js'
import {quarterKit} from '../library/quarters/index.js'
import {print,strip} from '../library/quarters/printshop.js'
import {light,tub,brass,steel,cream,coal,half,potLight,sidewalkCard,spoke} from '../library/quarters/craft.js'
import {iced,crate} from '../library/quarters/tackle.js'
import {arbor} from '../library/arbor.js'
import {plantBed} from '../pipeline/understory.js'
import {vessel} from '../library/quarters/atelier.js'
import {finish} from '../pipeline/finish.js'
import {garland,patioTable} from '../library/veranda.js'
const kit=new Map(quarterKit.map(p=>[p.id.slice(8),p]))
export function artisanQuarters(town){fishMarket(town);galleryWalk(town);workshop(town)}
export function quarterLife(add){lifeAtMarket(add);lifeAtGallery(add);lifeAtDocks(add)}
function streetCell(town,name,x,z,radius,draw,{y=5,high=32,mid=105,reach=337,paving=false}={}){
 const id='街坊 · '+name
 const make=lod=>{
  const b=new Build()
  draw(b,lod)
  const model=b.finish({name:id+' / '+lod})
  if(paving)for(const mesh of model.root.children)mesh.castShadow=false
  return model
 }
 town.store(town.cells.add({id,x,z,y,radius,high,mid,reach,make,base:2,skyline:!paving}))
}
function facade(town,rows){
 for(const [id,x,z,w,d,seed,yaw=0,h] of rows){
   const model=kit.get(id)
   const p=atPoint(x,0,z,yaw,{x:0,z:-.5*d})
   town.blocks.push({...p,asset:model.id,w,d,h:h??model.h,seed,entry:{x,z}})
 }
 return (b,lod)=>{
  for(const [id,x,z,w,d,seed,yaw=0] of rows)kit.get(id).draw(b.at(x,0,z,yaw),{w,d,seed,lod})
 }
}
function prop(b,id,x,z,yaw,lod,opts={}){
 const model=kit.get(id)
 model.draw(b.at(x,0,z,yaw),{...model.defaults,...opts,lod})
}
function crossingLine(b,a,c,seed,lod,flags=true){
 const dx=c[0]-a[0],dz=c[2]-a[2],width=Math.hypot(dx,dz)
 if(!flags){
   for(const f of [.26,.74])light(b,a[0]+f*dx,a[1]*(1-f)+c[1]*f-1,a[2]+f*dz,0xffc784,6.4,1.521,5.049)
 }
 if(lod===2)return
 const p=b.at((a[0]+c[0])*.5,0,(a[2]+c[2])*.5,Math.atan2(-dz,dx))
 const pre=p.points.length
 garland(p,{width,start:a[1],end:c[1],seed,flags,lod,sag:Math.min(1.144,width*.078)})
 p.points.length=pre
}
function fishMarket(town){
 const west=facade(town,[
   ['coast.coral',-487.12,56.05,9.92,8.86,26],
   ['coast.shoal',-477.36,57.403,9.19,10.36,42],
   ['coast.inn',-467.04,56.647,11.145,9.76,33]
 ])
 const east=facade(town,[
   ['coast.surf',-450.10,56.55,10.50,9.433,28],
   ['coast.bean',-439.61,57.43,10.19,10.33,35],
   ['coast.citrus',-428.68,55.93,11.33,8.863,39]
 ])
 town.extras.push({x:-458.5,z:60.53,w:81.16,d:32.45,yaw:0})
 streetCell(town,'白帆西街',-477.39,55.118,20.52,(b,lod)=>{
   west(b,lod)
   prop(b,'coast.catch',-479.388,64.388,PI-.027,lod,{seed:37,w:3.88})
   prop(b,'coast.ice',-466.38,64.42,PI+.031,lod,{seed:29,w:3.361})
   prop(b,'coast.fruit',-489.93,63.83,PI+.113,lod,{seed:41,w:3.18})
   for(const [i,x] of [-484.64,-472.43,-462.738].entries()){
     b.solid(x,64.324,.217,.217,5,0,'lamp')
     if(lod===2)continue
     const p=b.at(x,0,64.324)
     p.rod(0,2.706,0,.064,5.412,coal,'metal')
     p.rod(0,.246,0,.147,.492,coal,'metal')
     p.rod(0,5.371,0,.102,.126,brass,'metal')
     p.put('ball',0,5.57,0,.321,.329,.321,0xffd6a1,'lit')
   }
   for(const [x,z,c] of [[-491.69,57.391,1.019],[-482.87,57.128,1.263],[-473.382,58.317,.967],[-469.725,57.923,.977],[-462.047,57.633,1.276],[-463.79,65.146,.896]])tub(b,x,z,c,46,lod)
   for(const [x,z,key,a] of [[-484.557,57.601,'coral',.312],[-472.31,58.769,'shoal',-.396],[-463.16,57.76,'inn',-.157],[-476.641,63.831,'shoal',3.477]])sidewalkCard(b,x,z,a,.756,lod===2?null:print(key,'poster'),lod)
   const crates=[[-481.004,58.339,3],[-480.21,58.727,1],[-479.429,58.458,2],[-481.028,58.943,1],[-481.906,64.147,2]]
   for(const [x,z,count] of crates){
    const t=b.at(x,0,z,.133)
    t.solid(0,0,.732,.516,count*.236+.239,0,'supply.crate')
    if(lod===2)continue
    for(let j=0;j<count-1;j++)crate(t.at(0,.244*j,0),{w:.721,d:.494,h:.239,lod})
    iced(t.at(0,.244*(count-1),0),{lod,seed:count,label:count>1,sort:count===3?0:count===2?1:4})
    if(!lod)foot(t,0,0,1.522,1.121)
   }
   for(const [i,x] of [-484.64,-472.43,-462.738].entries())crossingLine(b,[x-5.639,5.474,56.56],[x,5.279,64.324],i+31,lod)
   for(const [j,a] of [[-484.64,-472.43],[-472.43,-462.738]])crossingLine(b,[j,5.038,64.324],[a,5.038,64.324],71,lod,false)
   crossingLine(b,[-481.69,5.006,57.897],[-472.43,4.685,64.324],118,lod,false)
 })
 streetCell(town,'海棠钟门',-457.87,59.514,10.92,(b,lod)=>{
   prop(b,'coast.gate',-458.5,57.376,0,lod)
   crossingLine(b,[-465.189,6.299,57.21],[-453.05,5.468,57.183],53,lod,false)
   for(const s of [-1,1]){
    const q=b.at(-458.5+2.321*s,0,57.356)
    tub(q,0,0,.821,24+s,lod,0x2b7469)
    if(lod===2)continue
    q.box(0,.021,10.676,.069,.021,12.279,0xc89455,'brass')
    q.box(0,.021,-4.338,.069,.021,8.224,0xc89455,'brass')
   }
   if(lod<2){
    for(const w of [3.403,3.876,4.061])b.put(spoke,-458.5,.026,61.246,w,w,.317,0xd5a35f,'brass',half)
    for(let i=0;i<8;i++){
     const q=b.at(-458.5,0,61.246,i*PI/4)
     q.box(0,.03,.973,.077,.012,i%2?.599:1.157,0xc68f47,'brass')
     q.box(0,.03,1.227,.161,.012,.156,0x276071,'coat',PI*.25)
    }
   }
 },{high:39})
 streetCell(town,'白帆东街',-439.352,55.667,21.19,(b,lod)=>{
   east(b,lod)
   prop(b,'coast.boards',-447.741,57.456,.106,lod,{count:5,seed:63})
   for(const [x,z,c] of [[-454.346,57.503,.951],[-445.453,57.584,.782],[-437.572,58.113,1.044],[-435.204,58.245,.984],[-433.81,56.819,.976],[-423.82,56.593,1.147]])tub(b,x,z,c,32,lod)
   for(const [x,z,key,a] of [[-451.21,57.969,'surf',.231],[-441.682,58.658,'bean',.388],[-432.308,57.274,'citrus',.162]])sidewalkCard(b,x,z,a,.763,lod===2?null:print(key,'poster'),lod)
   for(const [x,z,h] of [[-448.12,64.113,5.348],[-436.201,64.263,5.519],[-425.459,63.888,5.239]])potLight(b,x,z,h,coal,lod)
   for(const [x,z,count] of [[-427.545,57.113,1],[-426.79,56.872,2],[-426.024,57.094,3],[-426.023,57.647,1]]){
    const p=b.at(x,0,z,.109)
    p.solid(0,0,.734,.542,count*.264+.164,0,'supply.crate')
    if(lod===2)continue
    for(let j=0;j<count-1;j++)crate(p.at(0,j*.246,0),{w:.721,d:.494,lod})
    iced(p.at(0,.246*(count-1),0),{fruit:true,lod})
   }
   for(const [x,z,u,e] of [[-453.173,56.881,-448.12,64.113],[-441.342,57.724,-436.201,64.263],[-431.181,56.032,-425.459,63.888]])crossingLine(b,[x,5.977,z],[u,5.061,e],37,lod)
   for(const [x,z,u,e] of [[-448.12,64.113,-436.201,64.263],[-436.201,64.263,-425.459,63.888]])crossingLine(b,[x,4.894,z],[u,4.894,e],29,lod,false)
 })
 streetCell(town,'海棠街铺地',-458.41,61.283,41.267,(b,lod)=>{
  if(lod===2)return
  b.box(-458.492,-.068,61.284,77.25,.148,4.694,0xffeee1,finish('bricks'))
  for(const s of [-1,1]){
   const x=-458.5+s*20.382
   for(const j of [-1,1]){
    b.box(x,.01,61.284+j*2.315,36.565,.016,.17,0x415c63,'stone')
    b.box(x,.012,61.284+j*2.197,36.565,.011,.034,brass,'brass')
    if(!lod)for(let k=0;k<24;k++)b.box(x+(k-11.5)*1.521,.021,61.284+j*2.308,.541,.011,.147,0x2e4856,'grate')
   }
  }
 },{high:9,mid:57,reach:125,paving:true})
}
function wait(add,x,z,a,mode,seed,role='passenger'){
 const n=add([[x,z,0,a]],role,'day',seed)
 n.idle=mode;n.local=true
 if(mode==='sip'){n.prop='cup';n.holdCup=true}
}
function loopRoute(add,points,seed,style='stroll',role='commuter'){
 const p=add(points,role,style,seed,seed%points.length)
 p.path='artisan'
}
function attendant(add,x,z,yaw,seed,vendor,y=0){
 const n=add([[x,z,y,yaw]],'clerk','day',seed,0,true)
 Object.assign(n,{idle:'wipe',vendor,fixed:true})
}
function lifeAtMarket(add){
 for(const [x,z,a,seed,key] of [[-479.388,64.388,PI-.027,74,'fish'],[-466.38,64.42,PI+.031,58,'ice'],[-489.93,63.83,PI+.113,67,'orange']]){
   const q=atPoint(x,0,z,a,{x:-.206,z:-.546})
   attendant(add,q.x,q.z,a,seed,key)
 }
 attendant(add,-477.889,56.184,-.17,131,'catch',.176)
 attendant(add,-464.89,54.831,.021,92,'hotel',.176)
 attendant(add,-438.118,56.188,.069,102,'barista',.176)
 attendant(add,-486.923,54.829,-.028,143,'kitchen',.176)
 for(const [x,z,a,f,seed] of [
  [-479.511,59.504,3.094,'idle',83],[-482.517,58.717,2.371,'phone',56],[-466.653,62.897,.074,'sip',117],
  [-450.713,59.111,2.689,'wait',145],[-439.215,58.986,-2.749,'sip',182],[-442.88,63.27,.078,'idle',186],
  [-462.654,61.988,1.592,'talk',207],[-461.444,62.052,-1.623,'talk',76],[-477.67,63.131,-.511,'wait',206]
 ])wait(add,x,z,a,f,seed)
 loopRoute(add,[[-490.22,61.61],[-483,61.573],[-475.6,61.673],[-470.8,61.531],[-468.3,60.735],[-472.879,60.66],[-482.423,60.593],[-489.45,60.737]],169)
 loopRoute(add,[[-469.841,60.243],[-463.07,60.377],[-456.292,60.471],[-449.372,60.317],[-449.717,61.41],[-455.276,61.568],[-464.18,61.24],[-469.41,61.139]],91,'carry','passenger')
 loopRoute(add,[[-452.411,61.991],[-443.296,61.701],[-436.841,61.678],[-426.171,61.516],[-426.17,60.179],[-437.28,60.36],[-445.512,60.137],[-452.604,60.414]],151,'day')
 loopRoute(add,[[-458.886,48.123],[-458.936,56.144],[-458.729,65.688],[-458.849,77.912],[-457.963,78.213],[-457.836,66.331],[-457.936,56.63],[-457.829,48.989]],234,'carry','passenger')
}
function directory(b,x,z,yaw,key,lod){
 const p=b.at(x,0,z,yaw)
 const legend=key==='deck'?'东屿船坞    D-04':key==='diner'?'工人餐厅    06—22':'炉光美术馆    02'
 p.solid(0,0,1.548,.562,2.923,0,'quarter.directory')
 p.box(0,.091,0,1.718,.203,.688,0xe1c5a1,'stone')
 p.box(0,1.614,0,1.52,2.864,.236,0x392e27,'metal')
 light(p,0,2.581,.292,0xffcf8e,5.307,1.199,4.27,'showcase')
 if(lod===2)return
 for(const s of [-1,1]){
  const q=p.at(0,0,0,s<0?PI:0)
  q.box(0,2.947,.157,1.412,.052,.131,brass,'brass')
  q.box(0,2.906,.204,1.308,.028,.067,0xffdb98,'lit')
  q.plane(0,1.863,.123,1.288,1.885,0xffffff,print(key,'poster',s===1?0:1))
  q.plane(0,.708,.135,1.24,.212,0xffffff,strip(legend,0x392e27))
  q.box(0,.428,.142,1.259,.026,.052,brass,'brass')
 }
 if(!lod)foot(p,0,0,2.68,1.971)
}
function artGarden(b,x,z,w,seed,lod,species='golden',angle=0){
 const t=b.at(x,0,z,angle)
 t.solid(0,0,w,1.731,.611,0,'plant')
 t.box(0,.167,0,w,.362,1.731,0xd9c1ac,'stone')
 t.box(0,.374,0,w+.109,.078,1.833,0xe2cfb4,'stucco')
 if(lod<2){
   t.box(0,.311,0,w+.067,.036,1.765,brass,'brass')
   plantBed(t.at(0,.422,0),{kind:'flower',length:w-.281,depth:1.486,size:.836,seed,lod,mulch:true})
   for(const s of [-1,1])t.box(s*w*.319,.196,.876,.299,.094,.047,0x526159,'grate')
 }
 const dx=w*.178*(seed%2?1:-1)
 t.solid(dx,0,.327,.327,2.617,.315,'tree')
 if(lod<2)arbor(t.at(dx,.417,0),{kind:species,seed,lod,size:.897,collision:false,pit:false})
}
function artBench(b,lod){
 b.solid(0,0,2,.56,.94,0,'bench')
 b.anchor('bench',0,.019,.031,0,{seatHeight:.461,title:'坐下看展',action:'sit'})
 if(lod===2)return
 for(const s of [-1,1]){
  b.box(.771*s,.219,0,.218,.428,.542,0xd7be99,'stone')
  b.box(.771*s,.038,0,.231,.066,.563,0x394434,'metal')
  b.box(.771*s,.608,-.222,.064,.597,.068,coal,'metal',0,0,-.117)
 }
 for(let k=0;k<5;k++)b.box(0,.443,(k-2)*.113,2.167,.056,.102,0xb97544,'wood')
 for(let j=0;j<3;j++)b.box(0,.625+j*.111,-.222-j*.011,2.169,.099,.062,0xb97544,'wood',0,0,-.117)
 if(!lod)foot(b,0,0,2.989,1.18)
}
const patio=[[262.593,-414.724,.174,4],[266.026,-414.762,-.384,7],[268.425,-412.741,.38,19]]
function chairSeat(seed,j){
 const heading=PI*.5+j*PI*2/3+.117*Math.sin(seed+j),r=.853+.039*Math.sin(4.57*j+seed)
 return {x:r*Math.sin(heading),z:r*Math.cos(heading),yaw:heading+PI+.176*Math.sin(j*22+seed)}
}
function workBanner(b,x,z,yaw,key,lod){
 const q=b.at(x,0,z,yaw),dark=0x405855
 q.solid(0,0,.317,.314,4.381,0,'lamp')
 q.rod(0,.191,0,.166,.367,dark,'metal')
 q.rod(0,2.309,0,.062,4.607,dark,'metal')
 q.put('ball',0,4.646,0,.173,.182,.171,brass,'brass')
 light(q,0,3.684,0,0xffca96,16.764,1.131,8.12,'point')
 if(lod===2)return
 for(const y of [2.481,4.346])q.rod(.465,y,0,.021,1.079,brass,'brass',0,half)
 q.box(.546,3.416,0,.872,1.831,.025,dark,'canvas')
 for(const side of [-1,1]){
  q.plane(.546,3.46,.021*side,.804,1.266,0xffffff,print(key),side<0?PI:0)
  q.plane(.546,2.673,.021*side,.776,.15,0xffffff,strip('炉光美术馆',dark),side<0?PI:0)
 }
 q.rod(-.319,4.408,0,.032,.641,dark,'metal',0,half)
 q.rod(-.591,4.327,0,.178,.168,brass,'metal')
 q.put('ball',-.591,4.197,0,.301,.307,.304,0xffd999,'lit')
 if(!lod)foot(q,0,0,.941,1.241)
}
function galleryWalk(town){
 const sheds=facade(town,[
  ['art.kiln',238.531,-419.944,15.889,13.21,3,0,8.965],
  ['art.print',252.785,-420.861,11.96,11.94,17]
 ])
 const tea=facade(town,[
  ['art.tea',266.312,-420.13,14.34,12.271,29],
  ['art.gallery',271.81,-408.277,15.804,8.735,14,-half]
 ])
 streetCell(town,'炉光工坊',244.77,-423.864,19.239,(b,lod)=>{
   sheds(b,lod)
   for(const [x,z,s,seed] of [[230.924,-418.992,.992,15],[240.875,-418.88,1.18,49],[247.14,-419.61,.943,47],[257.861,-419.836,1.264,98]])tub(b,x,z,s,seed,lod,seed%2?0xb57454:0xdbccaf)
   prop(b,'art.ceramic',233.862,-418.371,.047,lod,{w:2.961,seed:7})
   prop(b,'art.prints',256.528,-418.631,-.137,lod,{w:2.29})
   sidewalkCard(b,236.493,-418.681,.243,.769,lod<2?print('shard'):null,lod)
   sidewalkCard(b,251.011,-419.356,-.209,.863,lod<2?print('press'):null,lod)
   for(const [j,x] of [242.646,243.774,244.983].entries()){
    const t=b.at(x,0,-418.366+j*.046)
    t.solid(0,0,1.044,.947,1.591,0,'quarter.pottery')
    t.box(0,.311,0,.973,.616,.934,0xfff9ee,finish('sandstone'))
    if(lod===2)continue
    t.box(0,.618,0,.981,.048,.946,0x60432d,'wood')
    t.box(0,.052,0,.966,.096,.929,0x4e4439,'metal')
    t.box(0,.569,0,.965,.019,.941,brass,'brass')
    t.rod(0,.651,0,.379,.013,0x594735,'coat',0,0,true)
    for(const s of [-1,1])t.rod(s*.324,.223,.501,.014,.036,brass,'metal',half)
    t.box(0,.222,.471,.737,.173,.038,0x946f43,'metal')
    t.plane(0,.223,.495,.637,.131,cream,strip('陶 屿   /   0'+(j+1),0x735437))
    vessel(t.at(0,.658,0),{id:j,seed:j+1,size:1.156,lod})
    if(!lod)foot(t,0,0,1.954,1.872)
   }
   directory(b,229.913,-416.55,-.516,'shard',lod)
 })
 streetCell(town,'炉光拱廊',268.505,-416.277,21.139,(b,lod)=>{
   tea(b,lod)
   for(const [x,z,s,seed] of [[270.926,-416.317,.91,41],[270.769,-405.72,1.112,94],[260.188,-418.772,1.00,117],[260.971,-418.749,.786,121]])tub(b,x,z,s,seed,lod,0x77563a)
   sidewalkCard(b,261.885,-418.801,.216,.711,lod<2?print('glass'):null,lod)
   sidewalkCard(b,270.239,-409.96,-1.839,.724,lod<2?print('arc'):null,lod)
   prop(b,'art.prints',270.477,-403.711,-half,lod)
   for(const [x,z,a,seed] of patio){
     const q=b.at(x,.012,z,a)
     if(lod===2){
       q.solid(0,0,.825,.825,.811,0,'cafe.table')
       for(let j=0;j<3;j++){
        const chair=chairSeat(seed,j)
        q.solid(chair.x,chair.z,.49,.493,.916,0,'seat',chair.yaw)
       }
     }else patioTable(q,{seed,lod,shade:false})
   }
   artGarden(b,258.862,-414.327,3.875,90,lod,'cherry',-.299)
   directory(b,270.541,-400.806,-1.961,'arc',lod)
 })
 streetCell(town,'潮痕水庭',248.491,-406.915,26.88,(b,lod)=>{
  prop(b,'art.ribbon',248.671,-407.791,-1.558,lod,{radius:3.226,height:6.881,seed:3})
  artGarden(b,236.612,-407.002,5.46,16,lod,'golden',.123)
  artGarden(b,256.933,-402.716,6.389,29,lod,'cherry',-.176)
  artGarden(b,266.267,-403.061,5.121,74,lod,'elm',.119)
  for(const [x,z,a,seed] of [[237.633,-408.619,3.283,3],[257.377,-404.48,3.103,5],[265.686,-404.512,3.152,6]]){
    artBench(b.at(x,0,z,a),lod)
  }
  for(const [x,z] of [[232.436,-407.768],[239.76,-408.199],[253.327,-403.224],[263.042,-403.881],[258.731,-416.433]])potLight(b,x,z,3.426,0x655136,lod)
  directory(b,253.299,-408.946,-1.013,'bronze',lod)
  directory(b,231.704,-402.828,-1.915,'press',lod)
  workBanner(b,229.493,-408.908,-1.363,'arc',lod)
  workBanner(b,253.256,-415.889,-1.811,'press',lod)
  workBanner(b,267.55,-405.434,-1.227,'shard',lod)
  if(lod===2)return
  const t=b.at(248.671,0,-407.791)
  for(let i=0;i<36;i++){
    const q=t.at(0,0,0,i*2*PI/36)
    q.box(0,.016,3.787,.312,.008,.029,0xe9c484,'brass')
    if(i%3===0)q.box(0,.019,3.991,.064,.013,.467,0x7e5932,'brass')
  }
  for(const r of [3.513,4.333])t.put(spoke,0,.014,0,r*2,r*2,.217,0xb68149,'brass',half)
 })
 streetCell(town,'炉光滨河步道',255.48,-416.234,33.63,(b,lod)=>{
  b.box(255.48,-.096,-416.503,51.653,.19,34.595,0xfffaee,finish('granite'))
  if(lod===2)return
  b.box(250.977,-.036,-416.222,41.638,.081,6.705,0xfaf3ec,finish('sandstone'))
  b.box(252.852,-.033,-407.04,37.135,.077,9.781,0xf3e5d3,finish('bricks'))
  for(const z of [-412.085,-412.266,-402.082]){
   b.box(251.182,.009,z,40.239,.011,.057,0xb68542,'brass')
  }
  for(let i=0;i<15;i++){
   const x=232.469+i*2.619
   b.box(x,.012,-417.153,.029,.007,6.927,0x9e8c78,'stone')
   b.box(x,.014,-412.325,.184,.009,.187,0x765b42,'brass',PI*.25)
   if(!lod)b.box(x,.019,-412.694,.328,.011,.081,0x4c5149,'grate')
  }
 },{high:12,mid:66,reach:211,paving:true})
}
function lifeAtGallery(add){
 for(const [x,z,a,m,seed,role] of [[234.614,-417.27,3.096,'idle',152],[236.013,-416.336,-2.729,'phone',45,'commuter'],
   [244.832,-416.987,-2.917,'idle',78],[253.787,-418.47,-2.976,'wait',124,'commuter'],
   [255.756,-417.529,2.743,'idle',93,'commuter'],[261.978,-417.263,-2.825,'sip',155],
   [242.173,-408.194,.714,'talk',167],[243.027,-407.365,-2.103,'talk',173],
   [245.136,-406.849,1.716,'phone',65,'commuter'],[252.653,-405.878,-2.132,'wait',141],
   [269.272,-403.452,1.542,'idle',122],[268.971,-409.29,1.189,'phone',83,'commuter'],
   [263.442,-411.283,2.814,'sip',178],[240.994,-402.527,-.679,'idle',178,'commuter']])wait(add,x,z,a,m,seed,role)
 for(const [i,k,who,type] of [[0,0,37,'commuter'],[0,1,89,'passenger'],[1,2,42,'commuter'],[2,0,138,'passenger']]){
  const [x,z,angle,seed]=patio[i],q=atPoint(x,0,z,angle,chairSeat(seed,k))
  const guest=add([[q.x,q.z,.012,q.yaw]],type,'day',who,0,true)
  Object.assign(guest,{seatHeight:.462,idle:'sit',fixed:true,prop:'cup'})
 }
 attendant(add,233.961,-419.098,.129,104,'ceramics')
 attendant(add,256.387,-419.381,-.113,123,'print')
 attendant(add,266.751,-421.626,.078,142,'tea',.186)
 loopRoute(add,[[228.208,-413.692],[237.632,-414.167],[244.475,-414.124],[255.432,-414.9],[255.407,-413.248],[244.812,-413.032],[235.276,-413.093],[228.314,-412.761]],145)
 loopRoute(add,[[231.644,-410.162],[240.977,-410.587],[245.686,-412.12],[252.238,-412.035],[256.339,-410.442],[265.733,-409.592],[265.558,-410.565],[256.178,-411.627],[252.134,-412.717],[243.066,-412.752],[237.837,-411.484],[231.72,-411.098]],171,'stroll','passenger')
 loopRoute(add,[[225.049,-400.389],[236.614,-401.011],[248.808,-400.636],[262.851,-400.243],[267.871,-400.363],[267.524,-399.431],[253.566,-399.617],[239.66,-399.811],[225.129,-399.716]],197,'jog')
}
const stools=[655.34,656.971,658.49,660.129]
function barStool(b,lod){
 b.solid(0,0,.467,.467,.611,0,'seat')
 b.rod(0,.568,0,.236,.079,0xad402a,'coat',0,0,true)
 if(lod===2)return
 b.rod(0,.069,0,.209,.094,0x254356,'metal',0,0,true)
 b.rod(0,.293,0,.043,.511,steel,'metal')
 b.rod(0,.518,0,.179,.044,0x254356,'metal')
 b.put(spoke,0,.232,0,.399,.399,.751,steel,'metal',half)
 if(!lod){
   for(let j=0;j<3;j++)b.box(0,.232,0,.377,.018,.014,steel,'metal',j*PI/3)
   foot(b,0,0,.869,.811)
 }
}
function dockApron(b,lod){
 const yellow=0xe6aa3c
 b.box(683.735,-.078,-25.891,61.792,.151,35.854,0xd4d7d8,finish('fairface'))
 if(lod===2)return
 b.box(681.037,-.024,-18.886,22.679,.062,10.591,0xbfc6c6,finish('fairface'))
 b.box(659.44,-.037,-11.283,12.812,.091,5.601,0xe8e1d6,finish('bricks'))
 b.box(706.857,-.041,-12.205,13.739,.102,7.718,0xf3e2c9,finish('granite'))
 for(const s of [-1,1]){
  b.box(681.037+s*11.323,.011,-19.061,.119,.016,10.968,yellow,'paint')
  b.box(681.037,.017,-18.853+s*5.334,22.663,.014,.139,yellow,'paint')
  b.box(681.037+s*13.053,.015,-16.598,.248,.014,13.627,0x283941,'grate')
  if(!lod){
   for(let j=0;j<22;j++)b.box(681.037+s*13.053,.021,-22.879+j*.602,.243,.011,.033,steel,'metal')
  }
  for(const x of [665.728,699.11]){
   b.box(x,.014,-12.037+s*1.412,3.995,.017,.105,cream,'paint')
   for(let i=0;i<6;i++)b.box(x+(i-2.5)*.655,.01,-12.041,.262,.017,2.283,0xddd8cf,'paint')
  }
 }
 b.box(678.746,.014,-9.514,21.645,.016,.087,yellow,'paint')
 for(let x=669.362;x<690.24;x+=1.872)b.box(x,.015,-9.822,.916,.013,.066,yellow,'paint')
 if(!lod){
   b.plane(680.476,.021,-15.339,4.119,.436,0xffd183,strip('检 修 船 台    /    04',0x3c5361,0xffd183),0,-half)
   for(const s of [-1,1])for(let j=0;j<7;j++)b.box(681.037+s*(7.327+j*.313),.024,-15.284,.173,.008,1.058,yellow,'paint',.44)
   for(const z of [-9.73,-13.5])for(let i=0;i<4;i++){
      const q=b.at(670.512+i*5.618,0,z)
      q.box(0,.012,.176,.381,.017,.165,0x354449,'grate')
      q.box(0,.023,.173,.359,.012,.056,yellow,'paint')
   }
 }
}
function dockPipe(b,lod){
 const blue=0x294a58
 for(const [x,z,h] of [[707.957,-38.114,6.519],[700.319,-38.114,6.519],[704.01,-38.114,6.519]]){
  const p=b.at(x,0,z)
  p.solid(0,0,.61,2.779,h,0,'shipyard.pipe')
  for(const s of [-1,1]){
   p.box(0,h*.5,1.113*s,.229,h,.226,blue,'metal')
   p.box(0,.477,1.113*s,.438,.916,.468,0xdd9b25,'paint')
   if(lod<2){
    p.box(0,.561,1.113*s,.451,.201,.477,blue,'rubber')
    p.line([0,h-1.017,1.113*s],[0,h-.189,.178*s],.064,blue,'metal',true)
   }
  }
  p.box(0,h,0,.417,.309,2.712,blue,'metal')
 }
 for(let i=0;i<3;i++){
  const c=[0xa9512b,0x97a9a6,0xd9994d][i],z=-38.844+.714*i
  b.rod(702.646,6.924,z,.249,12.743,c,'metal',0,half,true)
  b.rod(709.077+i*.519,6.927,(z-34.617)*.5,.223,-34.526-z,c,'metal',half,0,true)
  b.rod(709.069+i*.519,6.924,z,.241,1.194,c,'metal',0,half)
  b.put('ball',709.077+i*.519,6.926,z,.494,.494,.494,c,'metal')
  if(lod<2)for(let j=0;j<6;j++)b.rod(697.649+1.863*j,6.921,z,.289,.074,blue,'metal',0,half,true)
 }
}
function workshop(town){
 const main=facade(town,[['dock.hall',681.036,-23.913,31.615,18.421,16]])
 const west=facade(town,[
  ['dock.diner',659.071,-14.533,11.337,10.146,31],
  ['dock.watch',654.298,-32.546,12.344,8.981,9,-half]
 ])
 const east=facade(town,[['dock.parts',705.841,-17.134,15.058,17.655,35]])
 streetCell(town,'东屿修船所',681.036,-32.416,21.038,(b,lod)=>{
  main(b,lod)
  for(const [x,z,q,key] of [[667.172,-22.128,.129,'deck'],[694.874,-22.416,-.193,'yard']]){
   sidewalkCard(b,x,z,q,.889,lod===2?null:print(key),lod,0xbd8132)
  }
  prop(b,'dock.cart',674.439,-21.531,-.338,lod)
  prop(b,'dock.spool',693.761,-20.96,.28,lod,{size:1.613,seed:1})
 },{high:39,mid:121,reach:416})
 streetCell(town,'四号船台',681.037,-18.844,14.362,(b,lod)=>{
  prop(b,'dock.lift',681.037,-18.844,0,lod)
  prop(b,'dock.launch',681.124,-18.752,-.131,lod)
  prop(b,'dock.chain',681.115,-14.612,0,lod,{w:16.213})
  prop(b,'dock.chain',671.164,-18.881,half,lod,{w:3.627})
  prop(b,'dock.chain',690.924,-18.881,half,lod,{w:3.627})
  prop(b,'dock.cart',674.174,-16.051,.284,lod)
  prop(b,'dock.spool',688.84,-16.108,-.131,lod,{size:1.213,seed:6})
  for(const s of [-1,1]){
   const p=b.at(681.037+s*8.973,0,-15.872)
   p.solid(0,0,.934,.629,1.726,0,'shipyard.control')
   p.box(0,.849,0,.89,1.651,.542,0x977143,'metal')
   if(lod===2)continue
   p.box(0,1.063,.296,.813,.979,.116,0x203645,'paint')
   p.box(0,1.271,.366,.647,.296,.073,0x5a9085,'glass')
   for(let j=0;j<3;j++)p.rod((j-1)*.212,.973,.369,.044,.084,[0x86bf63,0xe4ac47,0xc54629][j],'coat',half)
   p.plane(0,.731,.36,.658,.134,0xffffff,strip('升降控制台',0x203645))
   p.rod(0,1.814,0,.093,.266,0xf89026,'lit')
   p.rod(0,1.712,0,.117,.071,0x344149,'metal')
  }
  light(b,681.381,5.652,-14.288,0xffcd94,10.817,3.762,9.673,'showcase',PI,1.297)
  for(const x of [678.437,684.099])light(b,x,2.618,-13.364,0xffbd7b,6.641,1.761,6.477,'showcase',PI,.726)
  light(b,683.846,6.387,-18.251,0xbee9ff,23.471,3.641,8.714)
  for(const x of [673.36,687.377])light(b,x,4.378,-14.681,0xffc280,17.688,3.244,8.256)
 },{high:43,mid:116,reach:337})
 streetCell(town,'船工食堂',659.12,-25.416,17.7,(b,lod)=>{
  west(b,lod)
  for(const x of stools)barStool(b.at(x,.012,-13.766),lod)
  prop(b,'dock.spool',664.341,-13.216,.157,lod,{size:.994,seed:4})
  prop(b,'dock.spool',664.914,-14.571,-.094,lod,{size:1.111,seed:6})
  prop(b,'dock.cart',664.147,-28.877,-half,lod)
  prop(b,'dock.chain',664.172,-32.459,half,lod,{w:4.016})
  tub(b,653.876,-13.419,.929,19,lod,0x956439)
  sidewalkCard(b,661.069,-13.319,-.134,.864,lod===2?null:print('diner','poster',1),lod)
  directory(b,654.364,-9.271,.923,'diner',lod)
  if(!lod){
    for(const x of stools)b.box(x,.013,-13.117,.441,.012,.157,0x344441,'grate')
  }
 })
 streetCell(town,'海虎机电',706.115,-27.775,17.661,(b,lod)=>{
  east(b,lod)
  dockPipe(b,lod)
  prop(b,'dock.screw',700.684,-15.787,.196,lod)
  prop(b,'dock.spool',704.476,-16.291,-.252,lod,{size:.872,seed:3})
  prop(b,'dock.spool',703.66,-15.588,.192,lod,{size:1.064,seed:4})
  prop(b,'dock.cart',711.971,-15.385,-.272,lod)
  prop(b,'dock.chain',711.912,-13.719,.013,lod,{w:3.015})
  sidewalkCard(b,706.411,-15.805,.211,.833,lod===2?null:print('engine'),lod,0xbe842c)
  directory(b,713.085,-9.431,-.687,'deck',lod)
  for(const x of [699.573,709.533]){
    const p=b.at(x,0,-9.186)
    p.solid(0,0,.31,.316,4.551,0,'lamp')
    light(p,0,4.063,0,0xffdc96,16.386,1.623,8.13,'point')
    p.rod(0,2.16,0,.063,4.342,0x324658,'metal')
    p.rod(0,.324,0,.144,.69,0xe29a36,'metal')
    p.box(0,4.487,0,1.113,.163,.451,0x394659,'metal')
    p.box(0,4.367,0,.979,.059,.386,0xffdb9c,'lit')
  }
 })
 streetCell(town,'旧港作业面',682.37,-25.717,36.51,dockApron,{high:18,mid:92,reach:217,paving:true})
}
function lifeAtDocks(add){
 attendant(add,658.531,-15.897,-.137,257,'kitchen',.192)
 for(const [j,seed] of [[0,67],[2,203]]){
   const n=add([[stools[j],-13.74,.016,PI]],'commuter','day',seed,0,true)
   Object.assign(n,{idle:'sit',seatHeight:.606,fixed:true})
 }
 for(const [x,z,yaw,m,seed,role] of [
  [663.748,-12.062,2.391,'sip',43,'commuter'],[660.073,-12.924,-3.003,'wait',106,'passenger'],
  [670.822,-14.102,-2.86,'phone',34,'courier'],[678.037,-13.775,-2.765,'idle',58,'commuter'],
  [685.748,-13.598,-2.994,'phone',91,'passenger'],[693.744,-16.275,-1.887,'wait',52,'courier'],
  [701.804,-14.219,.354,'talk',147,'commuter'],[702.334,-13.164,-2.763,'talk',153,'passenger'],
  [706.622,-14.761,3.061,'idle',189,'courier'],[708.941,-15.087,2.786,'wait',110,'commuter']
 ])wait(add,x,z,yaw,m,seed,role)
 loopRoute(add,[[655.766,-10.928],[662.441,-10.662],[670.018,-10.308],[674.396,-10.97],[673.671,-11.564],[667.785,-11.367],[661.196,-11.497],[655.673,-11.938]],189,'day','courier')
 loopRoute(add,[[667.277,-12.38],[674.181,-12.247],[681.772,-12.446],[687.931,-12.416],[688.769,-11.234],[683.221,-11.039],[675.531,-11.213],[667.321,-11.378]],123,'stroll','commuter')
 loopRoute(add,[[696.391,-13.461],[696.118,-18.19],[696.492,-21.79],[697.519,-22.171],[697.473,-17.488],[697.465,-13.862],[701.417,-11.236],[710.977,-11.857],[711.033,-10.911],[701.308,-10.626]],118,'day','courier')
}
