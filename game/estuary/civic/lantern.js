// Paper Lantern Lane. All pitches are tied to the surveyed positions in
// the plan; the covered east-west walk and north-south alley remain clear.
import {Build,PI,TAU,seeded,atPoint,drawOnce,decalText} from '../../library/kit.js'
import {streetCloth} from '../../shops/avenue/brocade.js'
import {festivalString,booth} from '../../library/festival.js'
import {outdoorRadio,visualizer} from '../../library/radio.js'
import {garland,patioTable} from '../../library/veranda.js'
import {market} from '../../library/market/index.js'
import {finish} from '../../pipeline/finish.js'
import {bench,bin,bollard} from '../../library/street.js'
import {drawing} from '../plan.js'
import {waypanel} from './stationery.js'
import {arc,sheet,ellipse,radiusRect} from './stencil.js'
import {Mill,Walk,stone,membrane,satin,bronze,white,pearl,aqua,navy,lit} from '../heart/form.js'
const colors=[0xef5067,0x86e4d3,0xffca6a,0x769bd8,0x9f6abc,0xf5a2a6]
const deep=0x202544,steel=0x354668,wood=0xd88a4e,orange=0xee612a,lemon=0xffdc4d,mint=0x42f1de,red=0xcd353c
const {sin,cos}=Math
const programs=[
 ['grill'],['books'],['ice'],
 ['toy','海浪小铺','POCKET   WAVES'],['pearls','杏花糖串','SWEET   BLOOM'],['citrus'],['fans','夏扇堂','PAPER    FAN'],
 ['fruit','岭上林檎','FUJI    POP'],['shells','白沙贝饰','SHELL   LAB'],['photo','闪光相册','FLASH   CLUB'],
 ['books'],['tea','果叶茶屋','TEA   LEAF'],['food','金鱼烧','GOLD   FIN'],['crown','朝花小束','BLOSSOMS']
]
const pitch=drawing.icons.filter(h=>h.name.startsWith('杏花夜集摊位')).map((h,j)=>{
   const [kind,title,label]=programs[j]
   const yaw=h.z> -80?PI:0
   return {...h,kind,title,label,yaw,num:j}
})
const signal={x:407,z:-90,yaw:0}
const frame=(p,u,v)=>atPoint(p.x,0,p.z,p.yaw,{x:u,z:v})
function display(p,style,t,lod){
 if(lod===2)return
 const pick=(j)=>colors[(j+style.num)%6]
 const fruit=style.kind==='fruit'||style.kind==='food'
 const cats=style.kind==='toy'
 const flowers=style.kind==='crown'
 const candy=style.kind==='pearls'
 const N=lod===1?4:8
 for(let i=0;i<N;i++){
    const u=2.864*((i+.5)/N-.5),v=.875+sin(i*31)*.069
    const q=p.at(u,.994,v,sin(i*14)*.192)
    const tone=pick(i)
    if(cats){
       q.put('ball',0,.141,0,.246,.319,.231,tone,'coat')
       q.put('ball',0,.341,0,.294,.261,.275,white,'coat')
       if(!lod){
         for(const s of [-1,1]){
           q.put('frond',s*.09,.463,0,.108,.146,.096,tone,'cloth',0,0,-s*.167)
           q.put('ball',s*.056,.35,.123,.036,.049,.034,deep,'coat')
         }
         q.put('globe',0,.31,.138,.042,.035,.033,red,'paint')
       }
    }else if(candy){
       q.rod(0,.103,0,.094,.207,tone,'coat')
       q.rod(0,.408,0,.018,.493,wood,'wood')
       for(let j=0;j<4;j++)q.put('ball',0,.268+j*.107,0,.119,.118,.117,pick(i+j),'coat')
    }else if(fruit||flowers){
       q.box(0,.056,0,.327,.097,.397,wood,'wood')
       for(let k=0;k<(lod?2:5);k++){
          const a=k*TAU/5
          const X=.091*cos(a),Z=.118*sin(a),H=flowers?.386+.115*cos(a):.149+.021*sin(a)
          if(flowers)q.line([0,.059,0],[X,H,Z],.011,0x467c46,'green')
          q.put('frond',X,H,Z,.131,.123,.131,flowers?pick(i+k):i%2?red:orange,'paint')
          if(!lod)q.put('frond',X+.014,H+.057,Z,.059,.107,.056,0x85b63a,'green',0,0,-.544)
       }
    }else if(style.kind==='fans'){
       q.line([0,.017,0],[0,.239,-.046],.019,wood,'wood')
       q.rod(0,.339,-.047,.166,.052,tone,'cloth',PI*.5,0,true)
       q.rod(0,.339,-.015,.087,.032,white,'cloth',PI*.5)
    }else if(style.kind==='tea'){
       q.rod(0,.136,0,.105,.265,tone,'coat')
       q.rod(0,.274,0,.111,.026,white,'paint')
       q.rod(.052,.339,0,.012,.142,deep,'paint',0,-.139)
       q.put('ring',0,.141,.101,.106,.103,.261,white,'paint')
    }else{
       q.box(0,.198,0,.323,.386,.106,ink,'metal',0,0,-.176)
       if(style.kind==='photo'){
          q.box(0,.206,.068,.297,.338,.024,white,'paint')
          q.box(0,.221,.088,.256,.236,.014,tone,'coat')
          q.put('ball',.044,.269,.087,.098,.105,.078,lemon,'paint')
       }else{
          q.put('ring',0,.242,.048,.214,.243,.294,0xffd970,'brass')
          q.put('frond',0,.087,.084,.123,.13,.067,tone,'glass')
       }
    }
 }
 if(!lod){
    for(let i=0;i<5;i++){
       const a=p.at(-1.039+i*.514,1.74+.098*sin(i*.36),-1.12,.058*sin(i*11))
       a.box(0,0,0,.381,.689,.116,0xe8a574,'wood')
       a.box(0,0,.065,.342,.622,.041,pick(i),'cloth')
       a.put('ring',0,.036,.106,.222,.229,.329,white,'coat')
       a.box(0,-.148,.117,.217,.026,.023,deep,'paint')
    }
 }
}
const ink=0x1e3756
function pitchModel(b,p,lod){
 const m=b.at(p.x,0,p.z,p.yaw)
 if(p.kind==='ice'||p.kind==='grill'){booth(m,{kind:p.kind,lod,seed:p.num+17});return}
 if(p.kind==='books'||p.kind==='citrus'){
    market(m,{kind:p.kind,lod,seed:p.num})
    if(p.kind==='books'){
       for(const s of [-1,1]){
          m.rod(s*1.604,1.278,-.625,.054,2.596,ink,'metal')
          m.solid(s*1.604,-.625,.121,.118,2.564,0,'fence')
       }
       m.box(0,2.539,-.122,3.66,.141,1.774,p.num===1?mint:lemon,'canvas',0,0,.076)
       m.box(0,2.359,.736,3.66,.352,.127,ink,'coat')
       if(lod!==2)waypanel(m,p.num===1?'杏花画册':'旧港唱片','SATURDAY   /    SELECT',2.164,.341,2.361,.821,3,'B')
    }
    return
 }
 const c=colors[p.num%6],rust=p.num%2?0x853948:0x224b62
 const stripes=p.num%3===0
 m.solid(0,.841,3.491,.808,.961,0,'kiosk')
 m.solid(0,-1.193,3.552,.193,2.771,0,'kiosk')
 m.solid(0,0,3.938,2.673,.316,2.569,'kiosk')
 m.box(0,.464,.844,3.433,.933,.734,rust,'coat')
 m.box(0,.944,.833,3.581,.101,.84,wood,'wood')
 m.box(0,.111,.83,3.497,.139,.793,deep,'metal')
 m.box(0,.806,1.226,3.472,.11,.071,c,'paint')
 m.box(0,1.327,-1.201,3.548,2.565,.173,rust,'cloth')
 if(p.yaw===PI&&lod<2)streetCloth(m,p,c,rust,lod)
 for(const s of [-1,1]){
   const x=s*1.681
   for(const z of [-1.11,.989]){
      m.rod(x,1.341,z,.066,2.661,ink,'metal')
      m.solid(x,z,.183,.18,2.607,0,'booth.post')
   }
   m.box(x,.399,-.401,.12,.743,1.431,wood,'wood')
   const r=m.at(s*1.51,1.916,1.234)
   r.put('ball',0,0,0,.411,.68,.411,p.num%2?0xff5336:lemon,'lit')
   r.rod(0,0,0,.114,.839,ink,'metal')
   if(!lod)for(let j=-2;j<=2;j++)r.put('ring',0,j*.111,0,.449-.022*j*j,.449-.022*j*j,.287,red,'coat',PI*.5)
 }
 if(lod<2){
    for(let j=0;j<14;j++){
       const u=(j-6.5)*.246
       m.box(u,.468,1.224,.228,.521,.035,j%3?0xbc6338:wood,'wood')
    }
    for(let j=0;j<9;j++){
       const x=(j-4)*.414
       m.box(x,2.654,-.021,.412,.131,2.769,stripes&&j%2?white:c,'canvas',0,0,.143)
       m.box(x,2.244,1.339,.407,.461,.049,j%2===1?rust:c,'cloth',0,.028*sin(p.x+j),-.078)
       if(!lod)m.box(x,2.074,1.385,.32,.027,.019,white,'cloth')
    }
 }else m.box(0,2.632,0,3.822,.201,2.731,c,'canvas',0,0,.136)
 m.box(0,2.729,1.322,2.753,.551,.227,ink,'coat')
 m.box(0,2.399,1.356,2.754,.051,.292,0xffecaf,'lit')
 if(lod<2)waypanel(m,p.title,p.label,2.681,.509,2.732,1.441,p.num,'市')
 m.box(0,.429,1.267,1.222,.383,.041,c,'coat')
 m.put('ring',0,.43,1.307,.314,.311,.183,white,'paint')
 display(m,p,c,lod)
 m.anchor('light',0,2.193,1.131,0,{fixture:'canopy',power:8.31,reach:4.62,color:0xffc392})
 if(p.kind==='photo')m.anchor('merchant',-.591,0,2.204,PI,{action:'photo',title:'在夜市拍照'})
 if(p.kind==='crown')m.anchor('merchant',0,0,1.996,PI,{action:'florist',title:'挑一束小花',shop:p.title})
 if(p.kind==='tea')m.anchor('drink',0,0,1.947,PI,{action:'drink',title:'喝杯山茶',product:'山茶',vendor:p.title})
}
function show(b,lod){
 const q=b.at(signal.x,0,signal.z)
 outdoorRadio(q,{lod})
 const m=new Mill(q,{name:'折潮天弦'},lod),s=m.page(satin)
 const at=(t,j=0)=>[5.557*t,4.516+1.443*cos(PI*t*.5)+.244*sin(t*PI*2),j]
 const n=lod===2?14:26
 for(let k=0;k<n;k++){
   const u=k/n*2-1,v=(k+1)/n*2-1
   for(const z of [-1.351,1.641]){
      m.pipe(at(u,z),at(v,z),.131,ink,satin,7)
      m.pipe(at(u,z+.12),at(v,z+.12),.048,z<0?lemon:mint,lit)
   }
   m.page(membrane).quad(at(u,-1.37),at(u,1.636),at(v,1.636),at(v,-1.37),k%4===0?0xff8573:0xffd393)
   m.page(membrane).quad(at(v,-1.37),at(v,1.636),at(u,1.636),at(u,-1.37),k%4===0?0xf05e71:0xfda76f)
   if(k%2===0)m.pipe(at(u,-1.28),at(u,1.57),.074,deep)
 }
 for(const side of [-1,1]){
   const r=q.at(side*4.814,0,0)
   r.solid(0,0,1.429,1.816,4.61,0,'radio.tower')
   for(const z of [-1.318,1.625]){
     m.pipe([side*4.51,0,z],at(side,z),.124,navy,satin)
     m.pipe([side*4.51,.324,z],at(side*.68,z),.095,white,satin)
   }
   r.box(0,1.445,.351,1.377,2.831,.935,deep,'rubber')
   for(let j=0;j<3;j++){
      r.rod(0,.576+.843*j,.844,.368,.098,0x315374,'grate',PI*.5,0,true)
      r.rod(0,.576+.843*j,.921,.294,.083,0x11192d,'rubber',PI*.5,0,true)
      r.put('ring',0,.576+.843*j,.981,.399,.399,.546,j%2?mint:lemon,'lit')
   }
   r.rod(0,3.478,.171,.457,.711,deep,'metal',PI*.5)
   r.rod(0,3.478,.544,.364,.082,side>0?mint:0xff7547,'lit',PI*.5)
 }
 m.put()
 const g=sheet(q)
 for(let j=0;j<3;j++)g.strokeArc(0,.28,3.844+j*1.069,.14,PI-.14,j===0?.224:.098,j%2?0x87e5d6:0xde795f,.039,53)
 for(let j=0;j<17;j++){
    const z=.288+Math.sin(PI*(j+1)/18)*4.335
    const x=Math.cos(PI*(j+1)/18)*4.335
    g.paint(ellipse(x,z,.226,.226,12),0xe4ac56,.044)
 }
 g.flush()
}
function archive(b,lod){
 const x=391,z=-101.5,q=b.at(x,0,z,.284)
 const board=drawOnce('estuary.folded.tide',896,492,(g,w,h)=>{
   const field=g.createLinearGradient(0,0,w,h)
   field.addColorStop(0,'#2f2459');field.addColorStop(.731,'#13456b');field.addColorStop(1,'#1d3864')
   g.fillStyle=field;g.fillRect(0,0,w,h)
   g.fillStyle='#fe6850';g.beginPath();g.arc(688,226,184,0,TAU);g.fill()
   g.lineWidth=9
   for(let k=0;k<17;k++){
      g.strokeStyle=['#ffc95d','#fff0bd','#70e8e0'][k%3]
      g.beginPath()
      for(let j=0;j<=112;j++){
         const u=j/112,y=346+k*9+cos(u*7.571+k*.146)*48-sin(u*.731)*82
         g.lineTo(w*u,y)
      }
      g.stroke()
   }
   g.fillStyle='#142840';g.beginPath();g.arc(687,188,123,0,TAU);g.fill()
   for(let j=0;j<12;j++){
      g.strokeStyle='#316182';g.lineWidth=2
      g.beginPath();g.arc(687,188,40+j*6.5,.313+.06*j,5.577+j*.036);g.stroke()
   }
   g.fillStyle='#ffcd54';g.beginPath();g.arc(687,188,38,0,TAU);g.fill()
   decalText(g,'折潮电台',276,143,112,'#fff4ca',467,900)
   decalText(g,'杏花夜集    /    FM  88.7',279,249,42,'#90e9dc',466)
   decalText(g,'BAIXI   •   LIVE         SESSIONS',261,46,24,'#ffb54e',423)
   decalText(g,'晚  潮',727,431,51,'#fff4d8',285,900)
 },{bright:1.45})
 q.solid(0,0,5.73,1.566,4.969,0,'screen')
 q.box(0,3.133,0,5.873,3.274,.472,ink,'metal')
 q.box(0,1.518,0,5.964,.142,.72,0xe94d3d,'lit')
 q.box(0,4.819,0,6.136,.146,.817,ink,'metal')
 for(const side of [-1,1]){
    q.rod(side*2.411,.781,0,.238,1.596,ink,'metal')
    q.rod(side*2.411,.315,0,.634,.63,0xac917d,'stone')
    q.plane(0,3.172,.247*side,5.682,3.051,0xffffff,board,side<0?PI:0)
 }
 q.anchor('light',0,2.726,.831,0,{fixture:'neon',color:mint,power:8.55,reach:6})
}
function fairway(b,lod){
 const g=sheet(b)
 for(const [x,z,len,yaw]of [[383,-84,27,0],[408.5,-82,20.85,-.189],[437,-80,34,0]]){
    const p=b.at(x,.033,z,yaw)
    for(const s of [-1,1]){
       p.box(0,0,s*1.923,len,.019,.117,0xcb815a,'ceramic')
       p.box(0,.008,s*1.781,len,.023,.055,ink,'metal')
       if(!lod)for(let j=0;j<len;j++)p.box(j-len*.5+.36,.009,s*1.688,.25,.021,.073,red,'paint')
    }
 }
 g.paint(radiusRect(397,-84,5.484,5.266,1.12),0x274567,.053)
 g.strokeArc(397,-84,1.798,0,TAU,.125,0xe6ae6e,.06,44)
 g.flush()
 if(lod===0){
    const mat=drawOnce('estuary.folded.label',864,202,(g,w,h)=>{
       g.fillStyle='#274567';g.fillRect(0,0,w,h)
       decalText(g,'杏 花 夜 集',w*.5,69,104,'#ffe4ba',800)
       decalText(g,'F O L D E D   T I D E      /     F M    8 8 . 7',w*.5,161,34,'#6cdbd0',720,690,'Arial')
    },{unlit:false})
    b.plane(397,.072,-84,3.414,.871,0xffffff,mat,0,-PI*.5)
 }
 for(const [x,z,yaw,width,seed,H]of [[381,-87.64,0,21.07,2,4.627],[381,-78.758,0,21.707,5,4.898],
      [372,-83.119,PI*.5,8.571,7,4.614],[406,-78.527,.035,15.135,4,5.356],
      [422.5,-75.792,0,18.012,8,4.894],[424.35,-82.75,-.092,15.01,4,4.275],[433.86,-79.344,PI*.5,7.764,2,4.71]]){
   festivalString(b.at(x,0,z,yaw),{width,h:H,sag:H*.137,lod,seed})
 }
 for(const [x,z,w,a]of [[381.6,-83.134,20.768,.335],[397.225,-82.571,12.694,-.449],[416.205,-77.139,17.11,-.091]]){
    garland(b.at(x,0,z,a),{width:w,start:4.631,end:4.598,sag:.58,seed:12,lod,flags:true})
    for(const s of [-1,1]){
       const p=b.at(x,0,z,a).at(s*w*.5,0,0)
       p.rod(0,2.339,0,.053,4.7,steel,'metal')
       p.solid(0,0,.128,.127,4.589,0,'lamp')
    }
 }
 for(const [x,z,a,shade] of [[375.839,-79,.404,true],[386.937,-79.241,-.213,true],[399.861,-92.784,.042,false],[417.061,-76.911,-.419,false]]){
    patioTable(b.at(x,0,z,a),{seed:Math.floor(x),chairs:3,shade,lod,occupied:false})
 }
 for(const [x,z,a]of [[392,-93.805,0],[411.836,-92.71,PI],[403.153,-95.294,-.111]])bench(b.at(x,0,z,a),{shade:1})
 bin(b.at(366.614,0,-87.361,.164));bin(b.at(432.279,0,-76.113))
}
function locals(add){
 const stand=(p,mode,seed,role='passenger',extra={})=>{
   const n=add([[p.x,p.z,p.y||0,p.yaw]],role,'day',seed,0,true)
   n.idle=mode;Object.assign(n,extra)
 }
 for(const p of pitch){
    if(p.kind==='citrus'||p.kind==='books')continue
    stand(frame(p,-.099,-.142),'wipe',245+p.num*3,'clerk',{fixed:true,vendor:p.kind})
 }
 stand({...signal,y:.546},'wipe',96,'clerk',{fixed:true,vendor:'radio'})
 stand({x:409.938,z:-86.179,yaw:-2.761},'sip',251,'passenger',{prop:'cup',holdCup:true})
 stand({x:402.739,z:-86.718,yaw:2.101},'phone',73,'commuter')
 stand({x:382.394,z:-86.258,yaw:1.887},'talk',33,'passenger',{partner:0})
 stand({x:383.459,z:-86.777,yaw:-1.104},'talk',121,'commuter',{partner:1})
 stand({x:423.919,z:-75.614,yaw:-1.969},'idle',116,'passenger',{bouquet:1})
 stand({x:414.998,z:-86.521,yaw:1.55},'sip',74,'passenger',{prop:'cup',holdCup:true})
}
export function lanternLane(town){
 const groups=[['spot',407,-91,9,[show]],['led',391,-101,6,[archive]],['lights',399,-82,36,[fairway]]]
 for(let j=0;j<pitch.length;j+=3){
    const area=pitch.slice(j,j+3)
    const x=area.reduce((a,q)=>a+q.x/area.length,0),z=area.reduce((a,q)=>a+q.z/area.length,0)
    const radius=4+Math.max(...area.map(h=>Math.hypot(h.x-x,h.z-z)))
    groups.push(['row'+j,x,z,radius,area.map(q=>(b,lod)=>pitchModel(b,q,lod))])
 }
 let signalPoint
 for(const [name,x,z,radius,builders]of groups){
    const make=lod=>{
       const b=new Build()
       for(const draw of builders)draw(b,lod)
       return b.finish({name:'纸灯巷 / '+name+' / '+lod})
    }
    const base=town.store(town.cells.add({id:'nightmarket.'+name,x,y:2.22,z,radius,reach:312,high:47,mid:117,base:2,make}))
    if(name==='spot')signalPoint=base.anchors.find(a=>a.action==='broadcast')
 }
 const spin=visualizer()
 spin.root.position.set(signal.x,0,signal.z);spin.root.rotation.y=signal.yaw
 spin.root.updateMatrixWorld(true);spin.beat(0,false)
 town.fixed(signal.x,signal.z,5.56,spin,121,()=>{})
 const yard={playing:false,song:3,started:0,signal:signalPoint,pedestrians:locals,
   toggle(t){this.playing=!this.playing;if(this.playing)this.started=t},
   update(dt,t,p){
     const d=Math.hypot(p.x-signal.x,p.z-signal.z)
     if(d>51)this.playing=false
     if(d<139)spin.beat(this.playing?t-this.started:t,this.playing)
   }}
 return yard
}
