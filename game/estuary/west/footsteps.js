import {drawing,frame,paved,ground,bridgeHeight,deckLevel,avenue,within,pointInRing} from '../plan.js'
import {benches,seatTop,duty,kioskFloor,seatedGuests} from './benches.js'
import {liftSites} from '../terminal.js'
import {sample} from '../track.js'
import {walkClear,streetPlan} from '../../client/paths.js'

// Half-open public corridors measured on the survey: [way, start m, end m,
// optional sidewalk side]. Keep order stable — registerCitizens gives each
// resident a number before the density filter. Paths stop short of junctions,
// tree pits, vendor counters, the group-photo lane and private courtyards.
const trips={
 breakwater:[
  ['W102',9,47],['W115',6,55],['W116',6,146],['W120',5,156],['W127',2,43],
  ['W124',6,132],['W132',5,47],['W133',2,21],['W134',10,48],['W152',6,45],
  ['W153',6,56],['W154',6,54],['W198',6,51],['W288',4,133],['W290',2,136],
  ['W309',9,44],['W310',5,57],['W311',6,37],['W313',2,96],['W314',6,53],
  ['W315',7,59],['W316',8,47]
 ],
 terrace:[
  ['R003',73,152,1],['R003',197,299,1],['R003',317,420,1],['R003',2,117,-1],
  ['R003',317,506,-1],['R051',11,222,1],['R052',99,170,-1],
  ['R052',195,246,-1],['R053',11,95,1],['R053',106,175,1],['R054',11,82,1],['R054',94,169,1],
  ['W238',11,318],['W239',2,42],['W241',2,45],['W242',6,84],['W243',6,134],
  ['W244',11,203],['W246',11,133],['W248',2,65],['W251',3,81],['W252',2,241],
  ['W255',6,87],['W256',11,77],['W257',5,134],['W258',2,135],['W260',2,74],
  ['W262',16,118],['W263',8,91],['W265',9,115],['W266',11,86],['W267',4,55],
  ['W270',12,76]
 ],
 sports:[
  ['W274',7,88],['W274',102,136],['W274',154,191],
  ['R004',99,259,1],['R004',2,106,-1],['R004',116,174,-1],['R055',10,157,1],['W276',10,105],['W277',5,35],['W277',57,144],
  ['W278',12,32],['W282',10,122],['W283',2,158],['W284',10,175],['W291',2,86],
  ['W293',2,116],['W059',7,81],['W060',6,137]
 ],
 coast:[
  ['R004',317,411,1],['R004',422,558,1],['R055',175,417,1],
  ['R056',462,517,1],['R056',114,170,-1],['R057',235,291,1],['R058',13,119,1],
  ['R059',9,111,1],['R059',123,192,1],['W271',10,113],['W273',9,89],
  ['W280',9,200],['W295',13,102],['W296',7,83],['W298',6,53],['W299',9,76],
  ['W302',9,72],['W303',2,83],['W306',7,65],['W307',10,79]
 ],
 campus:[
  ['R022',2,97,1],['R022',189,270,1],['R024',2,105,1],
  ['R024',194,261,-1],['W029',2,42],['W030',6,117],['W035',2,111],['W036',2,90],
  ['W039',10,43],['W041',4,61],['W043',2,83],['W045',2,101],
  ['W046',12,57],['W047',12,67],['W048',2,148],['W050',6,211],['W052',6,57],
  ['W053',8,35],['W058',5,67],['W063',6,42],['W064',9,65],['W066',9,71],
  ['W068',12,56],['W068',87,141],['W070',13,79]
 ],
 lab:[
  ['R003',1352,1426,1],['R003',1435,1526,1],['R003',1545,1697,1],['R041',11,74,1],
  ['W157',6,87],['W159',4,92],['W161',5,44],
  ['W162',9,81],['W164',5,84],['W166',11,84],
  ['W169',5,96],['W170',6,92],['W173',6,91],['W176',11,77],['W178',9,175],
  ['W179',6,82],['W187',6,74],['W188',2,97]
 ],
 boulevard:[
  ['R003',518,629,1],['R003',640,750,1],['R003',771,878,1],['R003',890,979,1],['R003',983,1110,1],
  ['R003',1128,1241,1],['R004',570,644,1],['R004',656,749,1],
  ['R004',770,888,1],['R004',900,1110,1],['R004',770,869,-1],['R004',881,1061,-1],
  ['R004',1128,1261,1],['R004',1273,1326,1],['R004',1438,1525,1],
  ['R004',1603,1724,-1],['R004',1740,1849,1]
 ],
 day:[
  ['R021',280,370,1],['W011',2,29],['W013',2,29],['R026',129,155,1],
  ['R026',190,213,-1],['R028',84,140,1,.849],['R028',145,187,1,.849],['R028',201,246,1],['R028',250,306,1],
  ['R028',6,49,-1],['R029',69,98,1],['R029',145,181,1],['R029',54,80,-1],['R029',84,125,-1],
  ['R029',145,170,-1],['R030',8,93,-1],['R031',8,92,1],['R033',39,95,1],['R034',145,200,1],
  ['R034',99,140,-1],['R035',69,95,1],['R035',99,140,1],['R035',39,65,-1],['R035',205,232,-1],
  ['R037',6,76,1],['W081',5,48],['W090',2,101],['W092',8,87],['W093',6,105]
 ],
 neon:[
  ['R027',265,291,1],['R027',206,231,-1],['R027',265,291,-1],['W073',6,82],
  ['W073',94,187],['W074',12,131],['W075',10,65],['W076',2,29],['W077',8,93],
  ['W079',6,139],['W082',8,94],['W085',6,80],['W086',8,68],['W088',2,56],
  ['W096',10,51],['W097',2,82],['W098',2,56],['W107',2,31],['W108',9,66],
  ['W110',6,32],['W112',6,59]
 ],
 festival:[
  ['R038',9,217,1],['R038',9,215,-1],['W129',5,35],['W130',6,36],['W131',5,35],
  ['W136',10,102],['W138',9,153],['W140',2,50],['W141',10,103],['W143',4,98],
  ['W144',10,106],['W145',6,70],['W146',2,60],['W147',2,65],['W148',5,65],
  ['W149',2,41],['W150',5,93],['W151',8,60]
 ],
 wharf:[
  ['W025',43,186],['W026',184,252],['W026',266,363],['R046',8,85,1],['R046',104,203,-1],
  ['R047',109,203,1],['W191',8,88],['W192',6,52],
  ['W192',62,150],['W193',10,111],['W194',10,110],['W197',6,75],
  ['W209',7,106],['W212',2,58],['W226',10,114],
  ['W231',6,67],['W232',6,103],['W234',7,111],['W236',8,77]
 ],
 terminal:[
  ['R048',234,320,1],['W213',10,106],['W214',5,134],['W215',10,106],['W217',6,96],
  ['W218',6,133],['W219',2,82],['W222',2,70],['W223',2,92],['W026',2,168]
 ],
 docks:[
  ['W001',22,243],['W001',342,504],['W001',526,726],['W001',780,913],['W001',917,1098],
  ['W001',1136,1271],['W001',1302,1481],['W001',1544,1821],['W002',39,227],['W002',318,515],
  ['W002',530,743],['W002',773,960],['W002',966,1104],['W002',1158,1321],['W002',1329,1521],
  ['W002',1552,1911],['W023',27,209],['W023',211,335],['W023',350,469],['W023',484,629],
  ['W023',636,747],['W023',758,841],['W023',848,960],['W024',8,87],['W024',91,151],
  ['W024',154,208],['W024',211,288],['W024',297,367]
 ],
 bridges:[
  ['R006',4,95,1],['R006',4,95,-1],['R009',4,95,1],['R009',4,95,-1],['R012',4,95,1],
  ['R012',4,95,-1],['R015',4,95,1],['R015',4,95,-1]
 ],
 cove:[
  ['W121',2,111],['W122',2,114],['W121',11,104,0,-1.409],['W122',9,106,0,-1.451],['W123',7,102],['W123',145,184],['W123',187,277]
 ],
}

// Profiles control the original walkers. The city's enrichWalks distributes
// other residents along the same checked route using arc-length offsets.
const style={
 breakwater:'ssfwd',terrace:'ssdwj',sports:'jjdsj',coast:'sddwf',
 campus:'ddwsf',lab:'wdwfd',boulevard:'ddfwf',day:'wdfds',
 neon:'swdwf',festival:'swssw',wharf:'wdfdd',terminal:'wwdsf',
 docks:'sjdsj',bridges:'dwdsj',cove:'ssjdw'
}
const gait={s:['passenger','stroll'],d:['commuter','day'],w:['passenger','carry'],
            j:['commuter','jog'],f:['courier','rush']}
const isWater=(x,z)=>z< -268&&z> -400&&pointInRing(x,z,drawing.river)
 ||x>161&&x<254&&z> -108&&pointInRing(x,z,drawing.inlet)

// Closed offset paths with mitred joins. At every bend keep both edges of
// the ribbon on their own sidewalk, even on long, curving hillside streets.
function section(way){
 const {length,lines}=frame(way.points)
 const nodes=lines.map((l,i)=>{
   const a=lines[i-1]||l
   const k=1/Math.max(1.24,1+a.u*l.u+a.v*l.v)
   return [l.x,l.z,-(a.v+l.v)*k,(a.u+l.u)*k,l.s]
 })
 const e=lines.at(-1)
 nodes.push([e.x+e.u*e.len,e.z+e.v*e.len,-e.v,e.u,length])
 return {way,nodes,length}
}
function ribbon(track,begin,end,side,id,slip=0){
 const {way:w,nodes,length}=track
 const bridge=w.k==='bridge',deck=w.k==='deck'
 const width=side?paved(w):0
 // Hanger anchor blocks narrow the cable and arch sidewalks. Straddle
 // their tactile strip and preserve the clear outer lane on truss bridges.
 const narrow=w.name==='月帆桥'||w.name==='熠潮桥'
 // The new verge puts streetlights at 0.66 m behind the kerb and
 // furniture at 0.87–1.20 m. Use the uninterrupted walking strip behind it.
 const walk=w.w>=18?1.728:w.w>=10?2.012:1.985
 const centre=side*(bridge?(narrow?7.985:8.541):width*.5+walk)+slip
 const radius=bridge?(narrow?.318:.277):side?(w.w>=18?.278:.315):Math.min(.395,w.w*.111)
 const rise=deck&&(w.name==='映潮桥'||w.name==='回声桥'||w.name==='飞轮桥'||w.name==='青少年轮滑坡道')
 const stride=rise?1.82:deck?6.4:11.87+id%5
 const spans=[]
 let p=begin
 for(let i=1;i<nodes.length;i++){
   const b=nodes[i],a=nodes[i-1]
   if(b[4]<=begin||a[4]>=end)continue
   const q=Math.min(end,b[4]),n=Math.max(1,Math.ceil((q-p)/stride))
   for(let j=0;j<=n;j++){
     const s=p+(q-p)*j/n,u=(s-a[4])/(b[4]-a[4])
     const x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u
     const nx=a[2]+(b[2]-a[2])*u,nz=a[3]+(b[3]-a[3])*u
     // A few cm of curb-following drift breaks up perfectly parallel lines.
     const v=centre+(bridge?0:.036*Math.sin(id*1.354+s*.146))
     const pin=[x+nx*v,z+nz*v,nx*radius,nz*radius,s]
     if(spans.length&&s-spans.at(-1)[4]<.406){
       if(s===end)spans[spans.length-1]=pin
     }else spans.push(pin)
   }
   p=q
 }
 const route=[]
 const put=(pin,k,a=0)=>{
   const [x,z,u,v,t]=pin,X=x+k*u+a*v,Z=z+k*v-a*u
   route.push([X,Z,deck?deckLevel(w.name,X,Z,t,length):ground(X,Z)])
 }
 // U-turns are a short half-circle instead of two abrupt pivots.
 for(const pin of spans)put(pin,-1)
 if(!bridge)put(spans.at(-1),0,1)
 for(let j=spans.length;j-->0;)put(spans[j],1)
 if(!bridge)put(spans[0],0,-1)
 return route
}

// Segment against an oriented, shoulder-expanded rectangle. Test once when
// registering the city, never at animation time. Temporary traffic does not
// permanently divert a resident. Street furniture and railings do.
function blocked(path,world){
 if(!world)return false
 let a=path.at(-1)
 for(const b of path){
   const x=(a[0]+b[0])*.5,z=(a[1]+b[1])*.5,dx=b[0]-x,dz=b[1]-z
   const low=Math.min(a[2],b[2])+.061,top=Math.max(a[2],b[2])+1.77
   for(const q of world.near(x,z,Math.max(Math.abs(dx),Math.abs(dz))+.55).boxes){
     if(!(q.mask&1)||q.y>=top||q.y+q.h<=low||q.id==='traffic'||q.id==='scooter'||q.id==='coupe')continue
     if(q.id==='tree'){
       const t=clamp(((q.x-x)*dx+(q.z-z)*dz)/(dx*dx+dz*dz||1),-1,1)
       const u=x+t*dx-q.x,v=z+t*dz-q.z
       if(u*u+v*v<.713*.713)return true
       continue
     }
     const w=q.w*.5+.312,d=q.d*.5+.312
     const X=(x-q.x)*q.c-(z-q.z)*q.s,u=dx*q.c-dz*q.s
     if(Math.abs(X)>w+Math.abs(u))continue
     const Z=(z-q.z)*q.c+(x-q.x)*q.s,v=dz*q.c+dx*q.s
     if(Math.abs(Z)>d+Math.abs(v))continue
     if(Math.abs(X*v-Z*u)<=w*Math.abs(v)+d*Math.abs(u))return true
   }
   a=b
 }
 return false
}
// In the furnished streets a constant offset can clip both a trunk and a
// kerbside planter. Resolve each cross section in the local tangent frame,
// keeping both directions inside the same free interval. Only the obstructed
// authored corridors require this pass, performed once when the town opens.
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
function spaceAt(world,x,z,nx,nz,prefer,extent){
 const y=ground(x+nx*prefer,z+nz*prefer),ones=[]
 for(const q of world.near(x+nx*prefer,z+nz*prefer,3.173).boxes){
   if(!(q.mask&1)||q.y>=y+1.88||q.y+q.h<=y+.03||
      q.id==='traffic'||q.id==='scooter'||q.id==='coupe')continue
   const dx=q.x-x,dz=q.z-z,along=dx*nz-dz*nx
   const u=Math.abs(nx*q.c-nz*q.s),v=Math.abs(nx*q.s+nz*q.c)
   const length=(q.w*v+q.d*u)*.5
   if(Math.abs(along)>length+.956)continue
   const lateral=dx*nx+dz*nz
   const half=Math.max(q.id==='tree'?.753:0,(q.w*u+q.d*v)*.5+.374*(u+v))
   if(lateral-half<=extent&&lateral+half>.581)ones.push([lateral-half,lateral+half])
 }
 let lo=.618
 const slots=[]
 const gap=hi=>{
   if(hi-lo<.379)return
   const radius=Math.min(.311,(hi-lo)*.496)
   slots.push({x,z,nx,nz,radius,low:lo+radius,high:hi-radius})
 }
 ones.sort((a,b)=>a[0]-b[0])
 for(const [a,b]of ones){
   if(a>lo)gap(a)
   lo=Math.max(lo,b)
 }
 gap(extent)
 return slots
}

function furnish(track,a,c,side,shift,world){
 const {way,nodes}=track
 const w=paved(way)*.5,prefer=(way.w>=18?1.779:2.052)+side*shift
 const width=way.w*.5-w+(way.w>=18?.368:1.083)
 const maximum=Math.ceil((c-a)/.749)
 const step=.533*(c-a)/maximum
 let j=1,previous=[],pick=null
 for(let k=0;k<=maximum;k++){
   const s=a+(c-a)*k/maximum
   while(j<nodes.length-1&&s>nodes[j][4])j++
   const left=nodes[j-1],right=nodes[j]
   const u=(s-left[4])/(right[4]-left[4])
   const mix=i=>left[i]+u*(right[i]-left[i])
   const U=mix(2)*side,V=mix(3)*side,k0=1/Math.hypot(U,V)
   const free=spaceAt(world,mix(0)+w*U,mix(1)+w*V,U*k0,V*k0,prefer,width)
   // Retain each side of a split around a tree until the next street
   // fixture has been seen. Otherwise two locally valid positions on
   // opposite sides of a trunk could be joined through its centre.
   for(const gap of free){
      let length=0,cost=Infinity,from=null,d=0
      let lo=gap.low,hi=gap.high
      for(const p of previous){
         const L=Math.max(gap.low,p.lo-step),H=Math.min(gap.high,p.hi+step)
         if(H<L||p.length<length)continue
         const u=clamp(prefer,L,H)
         const value=p.cost+Math.abs(u-prefer)+.43*Math.abs(u-p.d)
         if(p.length>length||value<cost){
            length=p.length;cost=value;lo=L;hi=H;from=p;d=u
         }
      }
      if(!from){d=clamp(prefer,lo,hi);cost=Math.abs(d-prefer)}
      cost+=4.42*(.311-gap.radius)
      Object.assign(gap,{d,cost,lo,hi,from,length:length+1})
      if(!pick||gap.length>pick.length||gap.length===pick.length&&gap.cost<pick.cost)pick=gap
   }
   previous=free
 }
 if(!pick||pick.length<=Math.max(19,maximum*.54))return null
 const count=pick.length-1,line=new Array(count+1)
 line[count]=pick
 for(let i=count-1;i>=0;i--){
    const q=line[i+1],p=q.from
    p.d=clamp(prefer,Math.max(p.lo,q.d-step),Math.min(p.hi,q.d+step))
    line[i]=p
 }
 // Spread an avoidance offset over the approach to the obstruction.
 for(let k=0;k<6;k++)for(let n=1;n<count;n++){
   const i=k%2?n:count-n,p=line[i]
   const a=line[i-1].d,b=line[i+1].d
   p.d=clamp((a+b+.193*prefer)/2.193,Math.max(p.low,a-step,b-step),Math.min(p.high,a+step,b+step))
 }
 const edge=(p,dir)=>{
    const d=p.d+p.radius*dir,x=p.x+p.nx*d,z=p.z+p.nz*d
    return [x,z,ground(x,z)]
 }
 const first=[],second=[]
 for(let i=0;i<=count;i++){
    const p=line[i]
    if(i>0&&Math.abs(p.d-line[i-1].d)>.684)return null
    first.push(edge(p,side));second.push(edge(p,-side))
 }
 // Simplify both rails together. A 3 cm tolerance retains the shoulder
 // allowance; long stretches still have periodic navigation waypoints.
 const kept=[0]
 function cut(a,b){
    let at=-1,max=.032*.032
    for(let i=a+1;i<b;i++){
       const t=(i-a)/(b-a)
       for(const path of [first,second]){
          const x=path[i][0]-path[a][0]-t*(path[b][0]-path[a][0])
          const z=path[i][1]-path[a][1]-t*(path[b][1]-path[a][1])
          const d=x*x+z*z
          if(d>max){max=d;at=i}
       }
    }
    if(at<0&&b-a>20)at=(a+b)>>1
    if(at<0){kept.push(b);return}
    cut(a,at);cut(at,b)
 }
 cut(0,count)
 const path=kept.map(i=>first[i])
 for(let i=kept.length;i-->0;)path.push(second[kept[i]])
 for(const [x,z]of path)if(!within(x,z,-.681)||avenue(x,z,.447)||isWater(x,z))return null
 return blocked(path,world)?null:path
}
function bypass(raw,world){
 // Non-deck detours are only allowed on land, away from live lanes.
 const {route}=streetPlan(raw,world)
 if(route.length>raw.length+36)return null
 let a=route.at(-1)
 for(const b of route){
   const n=Math.max(1,Math.ceil(Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]))/1.08))
   for(let j=1;j<=n;j++){
     const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n
     if(!within(x,z,-.657)||avenue(x,z,.406)||isWater(x,z))return null
   }
   b[2]=ground(b[0],b[1])
   a=b
 }
 return blocked(route,world)?null:route
}

// Plazas and waiting groups are curated separately from the street loops.
// Open squares have asymmetric circuits. Leave the central sightline and
// each actual shop entrance open. Loops on either side of a ferry boarding
// gate service different stalls rather than cutting across the photo point.
const plazas=[
 ['朝海中庭','neon',[[105,-66],[116,-70.6],[128,-75],[145,-75.5],[153,-73.5],
   [152,-69.5],[140,-66.8],[127,-66.3],[119,-65.5],[110,-64.8]]],
 ['虎鲸百货外廊','breakwater',[[153,-65],[156,-63],[157.12,-56],[156.87,-36],
   [153,-21],[147.4,-9.6],[143.58,-5.84],[149.52,-17.82],[152.2,-25],[155.42,-38.15],[155.41,-49.3],[155.78,-58.1]]],
 ['扬帆广场','campus',[[180,-123],[198,-121.7],[216,-122],[232,-123],
   [241,-125],[243,-119],[236,-116],[212,-116.7],[194,-117.2],[180,-119.5]]],
 ['星轮南广场','neon',[[92.04,51.67],[108,48.69],[113.6,47.8],[130,43.7],[139,43],[141,45.1],
   [135,46.35],[109,50.09],[95.2,52.4],[92.08,53.8]]],
 ['霓湾等车庭','terminal',[[-31.5,-6],[-31.4,-34],[-27.5,-38.7],[-19,-36],
   [-17,-29],[-18.13,-24],[-18,-17],[-19.8,-8],[-25.3,-6.5]]],
 ['光庭北庭','neon',[[-24,-44.3],[-11,-47.5],[9,-47.7],[24,-45.3],
   [23,-43.14],[17.05,-38.12],[9,-42.25],[-10,-43],[-21,-42.6]]],
 ['上庭换乘廊','terminal',[[-30.75,-663],[-30.3,-636],[-30.7,-594],[-28.7,-593],
   [-28,-604],[-29,-649],[-29.15,-662]]],
 ['柳汀换乘街','terminal',[[-30.43,-492],[-30,-454],[-27,-452.5],
   [-26,-459],[-24,-458.31],[-23,-463.8],[-22,-465.2],[-29,-469],[-28,-491]]],
 ['海棠码头西街','festival',[[-502.3,75],[-482.5,73.7],[-477,71],
   [-476.5,65],[-473,64.3],[-473.1,72],[-477.3,75.8],[-498.5,76.1]]],
 ['海棠码头东街','festival',[[-447.1,74.34],[-441.2,73.52],[-430.3,74],
   [-418.3,72.1],[-416,73.8],[-420,76.6],[-440,75.84]]],
 ['白帆客运廊','terminal',[[-333.5,44.7],[-331,41],[-326,40.2],
   [-323.57,45],[-323.27,57],[-324.47,58.21],[-327.8,50.06],[-331.8,48.1]]],
 ['纸灯巷市集','festival',[[364,-81],[375,-79],[388,-80.3],[395,-83],
   [403,-84.1],[414,-81],[423,-78.2],[420,-76.3],[408,-79],
   [397,-80.33],[390,-78.8],[369,-77.3],[364,-78.2]]],
 ['海风剧场前庭','festival',[[497,42.7],[508.6,43.16],[511.75,50.22],[511.61,64.1],
   [504.2,71],[494.3,73.41],[489,71.93],[500.65,70.29],[506.93,66.74],[509.16,62.24],[509.23,53.5],[505.47,46.29]]],
 ['白浪旅客集散厅','terminal',[[811,3.2],[817,-1.3],[839,-2.6],[849,-2.3],
   [858,1.1],[854,3.1],[834.3,.15],[817.3,1.4],[812.8,6.1]]],
 ['北埠迎宾广场','terminal',[[856,16],[865,8.75],[877,8.06],[890.9,6],
   [897.2,7.6],[898.3,11.6],[892.5,15.2],[868.2,13.5],[859.2,16.4]]]
]
// Companions share an eye line and a common clock. A single mark can be
// dropped when obstructed, a conversation is either kept as a pair or not.
const meetingHeight=(x,z)=>x>634&&x<779&&Math.abs(z-42)<2.61?8.4
 :x>154&&x<264&&(Math.abs(z+72)<2.36||Math.abs(z-64)<2.36)
 ?bridgeHeight(x,z):ground(x,z)
const meetings=[
 [696.85,43.85,1.596],[204.6,-70.27,1.55],[212.24,65.83,1.633],
 // Cove and the two low bridges
 [151.34,-78.84,1.137],[144.24,-70.15,1.836],[158.85,-45.3,2.12],
 [158.82,-5.52,.531],[153.14,47.63,1.286],[132.05,64.45,-1.182],
 [191.12,-114.24,.923],[241.74,-106.79,-.643],[262.46,-32.37,.471],
 [268.23,22.83,1.606],[272.11,59.63,2.321],
 // Retail and local transit
 [-6.71,-27.52,1.117],[-15.77,-4.92,.864],[1.78,2.94,1.729],[49.3,-102.46,2.072],
 [-15.9,75.93,1.328],[-27.1,-622.3,.201],[-18.8,-466.4,-1.507],
 [361.2,-87.35,1.562],[392.8,-86.76,.913],[411.3,-65.65,-1.65],
 [364.83,-29.32,.405],[499.6,-62.66,.648],[515.46,-11.65,.796],
 [447.96,75.21,-1.304],[474.92,54.2,1.071],
 // Ferry arrivals
 [-495.37,64.76,1.373],[-445.27,64.41,.902],[-428.36,72.41,1.501],
 [-343.5,57.81,1.636],[-672.24,-119.92,-1.25],[-685.53,-184.35,1.809],
 [-470.65,-604.09,-1.456],[-419.01,-462.91,1.42],
 [234.35,-612.54,1.713],[374.72,-470.44,.359],
 [683.65,-538.34,.768],[803.8,-485.4,-1.094],[644.13,-111.2,1.432],
 [837.6,9.18,1.55],[855.17,38.42,1.1],[903,75.78,1.681]
]
const stops=[
 [650.63,43.76,.016,'idle'],[763.6,43.92,.036,'phone'],
 [185.1,65.79,.2,'wait'],[235.2,65.84,.27,'sip'],[227.67,-70.32,-.057,'phone'],[191.87,-70.33,-.17,'sip'],
 [121.98,-71.45,-2.17,'phone','commuter'],[153.67,-70.08,1.24,'sip'],
 [158.27,-63.86,1.85,'wait'],[159.74,-34.34,1.53,'sip'],
 [156.53,5.84,.97,'idle'],[153.04,26.03,1.58,'phone'],
 [155.46,68.26,.37,'sip'],[137.56,40.42,-2.74,'wait'],
 [96.68,43.96,1.83,'phone','courier'],[114.28,51.28,.13,'wait'],
 [174.16,-107.41,.57,'phone'],[222.73,-109.58,-.331,'sip'],
 [256.88,-85.26,-1.779,'idle'],[266.72,-70.31,-1.652,'wait'],
 [262.89,-39.67,.985,'phone'],[266.66,-19.41,-1.477,'wait'],
 [281.93,-98.41,1.812,'phone','courier'],[282.04,-39.98,1.575,'wait'],
 [-21.91,-31.1,-1.57,'phone'],[-22.16,-13.09,-1.61,'wait'],
 [-27.45,6.78,-.122,'sip'],[-10.8,17.79,1.62,'phone','courier'],
 [9.69,-20.32,2.81,'wait'],[17.56,-8.93,1.75,'phone'],
 [-24.59,73.62,-3.004,'wait'],[18.98,66.94,.26,'sip'],
 [-27.6,-643.82,-1.53,'wait'],[-25.01,-633.26,1.756,'phone'],
 [-26.09,-470.75,-1.415,'wait'],[-27.28,-464,-1.642,'phone'],
 [373.59,-88.12,-3.108,'wait'],[385.77,-88.42,3.041,'phone'],
 [380.78,-76.49,-.27,'sip'],[409.75,-75.36,.083,'wait'],
 [425.85,-76.13,-.26,'phone','commuter'],[401.36,-85.44,2.076,'wait'],
 [366.13,-7.52,-1.093,'phone'],[399.97,-42.18,-2.658,'wait'],
 [529.73,-79.05,-1.037,'phone'],[509.78,11.89,-2.81,'sip'],
 [381.42,74.21,2.988,'wait'],[414.56,74.73,-3.13,'phone'],
 [430.17,72.02,-2.782,'sip'],[519.67,62.45,-1.79,'phone','commuter'],
 [-586.29,38.71,-2.64,'wait'],[-487.87,72.29,-3.025,'phone'],
 [-468.42,64.47,-.011,'wait'],[-438.49,72.3,2.299,'sip'],
 [-422.78,64.54,.016,'wait'],[-365.01,55.63,-1.385,'phone'],
 [-321.2,39.35,-2.164,'wait'],[-511.93,76.38,-.323,'sip'],
 [-664.29,-154.08,-3.061,'wait'],[-606.92,-77.86,3.06,'phone'],
 [-653.52,-606.99,.31,'wait'],[-564.34,-667.56,-1.063,'phone'],
 [181.71,-466.87,1.773,'sip'],[226.06,-524.48,-.42,'phone'],
 [348.41,-444.76,.177,'wait'],[822.91,-435.01,.35,'sip'],
 [676.89,-535.46,1.51,'phone','courier'],[654.8,-115.05,-.442,'phone'],
 [599.61,61.21,-2.144,'sip'],[830.54,-9.19,1.171,'wait'],
 [846.39,10.02,.074,'wait'],[852.96,-4.3,-1.142,'phone'],
 [873.59,7.07,1.514,'wait'],[882.59,17.37,.152,'phone'],
 [905.35,37.15,1.726,'wait'],[877.44,76.71,.163,'sip']
]

// Platform offsets are measured along the same guideway as the car doors,
// including the bends at Neon Bay and White Sail. Keep the yellow line, both
// boarding zones per car, the lift mouth and the rear seats unoccupied.
const waiters=[
 [[-8.42,'phone'],[-2.04,'wait'],[7.27,'wait']],
 [[-8.71,'wait'],[-2.27,'sip'],[7.9,'talk']],
 [[-9.22,'wait'],[-6.661,'phone'],[.749,'talk'],[8.31,'wait']],
 [[-14.92,'wait'],[-1.77,'wait'],[8.977,'phone']],
 [[-8.019,'talk'],[2.21,'phone'],[9.784,'wait']]
]
function platforms(place,available){
 for(const [i,{station,pick}]of liftSites.entries()){
   const groups=waiters[i]
   if(!groups)continue
   for(const [j,[s,idle]]of groups.entries()){
     const pair=idle==='talk'
     const stance=[]
     for(const shift of pair?[-.686,.686]:[0]){
       const u=s+shift
       if(Math.abs(u-pick)<2.814||Math.abs(Math.abs(u)-11.96)<1.562||Math.abs(Math.abs(u)-4.36)<1.562)break
       const t=sample(station.s+u,4.108+.133*Math.cos(1.759*i+j*2.126+shift))
       const turn=pair?shift<0?-.124:Math.PI+.083:-Math.PI/2+.313*Math.sin(i*3.116+j)
       const q=[t.x,t.z,station.y,t.yaw+turn]
       if(!available(q))break
       stance.push(q)
     }
     if(stance.length!==(pair?2:1))continue
     for(const [k,p]of stance.entries()){
       const n=place(p,(j+i+k)%2?'commuter':'passenger',idle,pair?k:null)
       n.path='station';n.fixed=true
     }
   }
 }
}

export function walkDistrict(add,world){
 const ways=new Map(drawing.ways.map(w=>[w.id,w])),tracks=new Map()
 let next=0
 const occupied=[]
 const free=(x,z,y)=>!occupied.some(p=>Math.abs(x-p[0])<1.36&&Math.abs(z-p[1])<1.36&&
   Math.abs(y-p[2])<.88&&(x-p[0])**2+(z-p[1])**2<1.27**2)
 function available(p){
   return free(...p)&&(!world||walkClear(world,p[0],p[2],p[1],.398))
 }
 function at(p,role,idle,partner){
   const n=add([p],role,'day',4073+next++,0,true)
   n.idle=idle;n.local=true
   if(partner!=null)n.partner=partner
   if(idle==='sip'){n.prop='cup';n.holdCup=true}
   if(partner===1&&next%3===1)n.prop='cup'
   occupied.push(p)
   return n
 }
 // Seated roots are intentionally within the plank footprint. Do not ask
 // the obstacle planner to displace them. Empty seats retain their action.
 for(const [x,z,yaw,guest]of benches){
   if(!guest)continue
   const p=[x+.027*Math.sin(yaw),z+.027*Math.cos(yaw),.009,yaw]
   const n=add([p],guest==='cup'?'passenger':'commuter','day',3928+next++,0,true)
   Object.assign(n,{idle:'sit',seatHeight:seatTop,fixed:true,local:true})
   if(guest==='cup')n.prop='cup'
   occupied.push(p)
 }
 for(const booth of drawing.icons){
   if(booth.k!=='stall'||!booth.name.startsWith('海棠彩棚'))continue
   const i=Number(booth.name.slice(4))-1
   if(!duty[i])continue
   const [dx,face,mode]=duty[i]
   const p=[booth.x+dx,booth.z+face*.112,kioskFloor,face>0?.084:-3.073]
   const n=add([p],'clerk','day',3862+i,0,true)
   Object.assign(n,{mode,idle:mode,phase:i*.735,vendor:'haitang.'+i,fixed:true,local:true})
   occupied.push(p)
 }
 for(const [x,z,yaw]of meetings){
   const dx=.657*Math.sin(yaw),dz=.657*Math.cos(yaw)
   const a=[x-dx,z-dz,meetingHeight(x-dx,z-dz),yaw+.087]
   const b=[x+dx,z+dz,meetingHeight(x+dx,z+dz),yaw+Math.PI-.096]
   if(available(a)&&available(b)){at(a,'commuter','talk',0);at(b,'passenger','talk',1)}
 }
 for(const [x,z,yaw,idle,role='passenger']of stops){
   const p=[x,z,meetingHeight(x,z),yaw]
   if(available(p))at(p,role,idle)
 }
 platforms(at,available)
 let serial=0
 function walk(title,family,route,id){
   if(!route||route.length<3)return
   const modes=style[family],mode=modes[(id*43+Math.floor(id*.837))%modes.length]
   const [role,pace]=gait[title==='追风慢跑圈'?'j':mode]
   let origin=Math.floor(((.293+id*.61803398875)%1)*route.length)
   for(let j=0;j<route.length&&!free(...route[origin]);j++)origin=(origin+1)%route.length
   if(!free(...route[origin]))return
   const n=add(route,role,pace,5039+id,origin,true)
   n.path=title;n.slope=route.some(p=>p[2]!==0)
   occupied.push(route[origin])
 }
 for(const [title,family,pairs]of plazas){
   const route=pairs.map(([x,z])=>[x,z,ground(x,z)])
   walk(title,family,blocked(route,world)?bypass(route,world):route,serial++)
 }
 for(const [family,list]of Object.entries(trips)){
   for(const [key,a,b,side=0,shift=0]of list){
     const id=serial++
     if(!tracks.has(key))tracks.set(key,section(ways.get(key)))
     const track=tracks.get(key)
     const {name,k}=track.way
     let route=ribbon(track,a,b,side,id,shift)
     if(blocked(route,world)){
       const deck=k==='deck'||k==='bridge'
       const adapted=side&&!deck?furnish(track,a,b,side,shift,world):null
       if(adapted)route=adapted
       else{
         const delta=k==='bridge'?.121:side?.237:.414
         const left=ribbon(track,a,b,side,id,shift-delta),right=ribbon(track,a,b,side,id,shift+delta)
         route=!blocked(left,world)?left:!blocked(right,world)?right:deck?null:bypass(route,world)
       }
     }
     walk(name,family,route,id)
   }
 }
 // The three elevated garden seats are deliberately absent from the
 // public sit anchors. Appending also preserves every route seed above.
 for(const [i,[x,z,y,yaw,seatHeight,prop]]of seatedGuests(ground).entries()){
    if(!free(x,z,y))continue
    const n=add([[x,z,y,yaw]],i===1?'commuter':'passenger','day',7142+i,0,true)
    Object.assign(n,{idle:'sit',seatHeight,fixed:true,local:true})
    if(prop)n.prop=prop
 }
}
