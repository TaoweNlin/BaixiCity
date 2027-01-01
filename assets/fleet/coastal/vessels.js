import {K,hp,pi,tau} from '../surface.js'
import {guard,bench,boards,shell,cleat,rescue,fender,aerial,ferryShape} from '../marina.js'
const {paint,accent,black,dark,slate,metal,rim,chrome,milk,front,marker,warm,rubber}=K
const S=[-1,1],blue=0x2281ab,navy=0x0b2944,cream=0xf4f4eb,cord=0xd8d5ba,red=0xf3502d
const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
const mix=(a,d,t)=>a+(d-a)*t
const line=(b,a,d,r=.013,tone=chrome,n=7)=>b.rod(a,d,r,tone,n)
const guy=(b,a,d,r=.008,col=metal)=>line(b,a,d,r,col,5)
const cap=(b,x,y,z,r,h,c)=>line(b,[x,y,z],[x,y+h,z],r,c,10)
function railNet(b,points,h=.629){
 // Double laced safety net, made of cut strips rather than a billboard.
 for(let j=1;j<points.length;j++){
  const a=points[j-1],d=points[j],len=Math.hypot(a[0]-d[0],a[2]-d[2])
  const ul=Math.max(1,Math.round(len/.246))
  const p=(u,v)=>[mix(a[0],d[0],u),mix(a[1],d[1],u)+v*h,mix(a[2],d[2],u)]
  for(let i=-2;i<ul;i++){
   const l=Math.max(0,i),t=Math.min(ul,i+3)
   for(const s of [0,1]){
    const v=x=>.027+.938*Math.abs(s-(x-i)/3)
    b.face([p(l/ul,v(l)),p(t/ul,v(t)),p(t/ul,v(t)+.013),p(l/ul,v(l)+.013)],cord)
   }
  }
 }
}
function quickHull(b,rows,x){
 const faces=rows.map(([z,w,y])=>[[x-.659*w,-.44,z],[x-w,y,z],[x+w,y,z],[x+.659*w,-.44,z]])
 b.grid(faces,paint,true);b.face(faces[0],paint);b.face(faces.at(-1),paint)
}
function launchHull(b){
 const deck=[[-4.229,.973,.773],[-4.017,1.178,.75],[-3.522,1.338,.757],[-2.638,1.442,.771],
 [-1.275,1.487,.805],[.478,1.432,.868],[1.833,1.201,.91],[3.176,.723,.978],
 [4.112,.251,1.044],[4.452,.056,1.082],[4.519,.012,1.102]]
 shell(b,deck,0,false)
 for(const s of S){
  const rail=deck.slice(0,-1).map(([z,w,y])=>[s*w*.954,y+.017,z])
  guard(b,rail,.536,2,chrome,.012)
  railNet(b,rail,.53)
  cleat(b,s*1.047,.766,-3.822,.736)
  cleat(b,s*.521,1.012,3.34,.689)
  fender(b,s*1.514,.564,-1.663,.44,.074)
  fender(b,s*1.459,.614,.622,.451,.074)
  for(const [x,y,z] of [[1.397,.493,.866],[1.276,.529,1.459],[1.121,.558,2.006]]){
   line(b,[s*(x-.091),y,z],[s*(x+.029),y,z],.079,chrome,12)
   line(b,[s*(x+.029),y,z],[s*(x+.037),y,z],.059,navy,12)
  }
 }
 b.loft([[-4.594,.699,.094,.177,.038],[-4.46,.819,.098,.198,.037],[-4.119,.907,.14,.251,.046]],cream,2)
 boards(b,0,.219,-4.368,1.372,.366,.076)
 for(const x of [.243,.637]){
  b.wire([[x,.794,-4.174],[x,.446,-4.399],[x,.221,-4.527],[x,.202,-4.626],[x,-.379,-4.626]],.0155,chrome,6)
 }
 for(let j=0;j<5;j++)b.box(.442,-.271+j*.236,-4.608+j*.042,.389,.027,.077,metal)
 b.endSign('van',-.263,.479,-4.242,.543,.17,-1)
 for(const s of S){
  cap(b,.808*s,.775,-4.041,.068,.239,metal)
  b.box(s*.809,1.021,-4.049,.163,.084,.106,s>0?marker:K.stop,.028)
 }
}
function launchCabin(b,g,n){
 const far=n===2
 b.loft([[-1.761,.987,.743,1.397,.142],[-1.442,1.081,.751,1.444,.164],
 [.813,.993,.809,1.458,.136],[1.389,.926,.862,1.38,.136],[2.177,.542,.893,1.169,.087]],cream,far?1:2)
 b.loft([[-1.91,.876,1.989,2.097,.042],[-1.782,1.174,1.953,2.162,.071],
 [.51,1.012,1.934,2.1,.077],[.897,.609,1.93,2.016,.038]],blue,1)
 const pts=[[-1.071,-1.666],[-1.053,-.55],[-.98,.81],[-.786,1.244],[0,1.406],[.786,1.244],[.98,.81],[1.053,-.55],[1.071,-1.666]]
 const windows=pts.map(([x,z])=>[[x,1.374,z],[.932*x,1.973,z-.561*Math.max(0,z/1.406)]])
 for(let i=0;i<windows.length-1;i++){
  const [a,d]=windows[i],[f,k]=windows[i+1]
  g.face([a,f,k,d],far?K.smoke:dark)
  if(!far)line(b,a,d,.029,navy,6)
 }
 if(far)return
 for(const k of [0,1])b.wire(windows.map(v=>v[k]),.041,navy,5)
 line(b,...windows.at(-1),.03,navy)
 b.box(0,1.257,-1.769,.781,.45,.043,navy)
 if(!n){
  b.box(0,1.103,-1.892,.748,.053,.241,0xc69563)
  b.box(0,1.021,-2.002,.748,.053,.241,0xc69563)
  b.box(0,1.376,-1.805,.671,.027,.046,warm)
  b.box(0,1.468,-1.207,.681,.059,.993,0xb88461)
  b.box(0,1.583,-.576,.384,.189,.166,dark,.024)
  b.endSign('transit',0,1.592,-.673,.356,.126,-1,true)
  for(const s of S)line(b,[s*.864,1.422,-1.646],[s*.961,1.845,-1.61],.017,chrome)
 }
 for(const s of S){
  b.box(.372*s,1.482,-1.795,.072,.986,.064,0xb87854)
  b.box(.654*s,1.416,-1.717,.486,1.038,.105,cream,.04)
  b.box(.644*s,1.868,-1.781,.376,.083,.068,navy)
  b.box(.601*s,1.481,-1.107,.351,.174,.896,0x28749b,.071)
  b.box(.827*s,1.63,-1.073,.088,.28,.881,navy,.032)
  if(!n){
   b.box(.634*s,1.719,-1.114,.199,.035,.295,cream)
   b.box(.737*s,1.96,-.472,.052,.037,1.777,warm)
   b.sideSign('deck',1.078*s,1.164,-.736,.487,.153)
  }
 }
 b.box(0,1.466,.539,1.146,.161,.407,navy,.064)
 b.box(.242,1.619,.46,.361,.162,.073,dark,.022)
 b.endSign('speed',.242,1.62,.417,.333,.121,-1,true)
}
export function sail(b,g,n){
 if(!n)launchHull(b)
 else quickHull(b,[[-4.23,.973,.775],[-3.411,1.369,.772],[-1.1,1.479,.817],[1.675,1.249,.911],[3.47,.657,1.004],[4.492,.044,1.102]],0)
 launchCabin(b,n===2?b:g,n)
 // Standing rig, forestay and backstay. The yards are fixed in the local
 // frame and the two cotton surfaces are bound to their own bolt ropes.
 b.rod([0,1.051,.651],[0,12.367,.536],.068,rim,n?6:12,.034)
 line(b,[0,2.937,.637],[-.497,3.075,-3.577],.052,rim)
 guy(b,[0,12.073,.534],[0,1.076,4.349],.01)
 guy(b,[0,12.033,.543],[.094,.881,-4.055],.009)
 if(n===2)return
 b.box(0,12.371,.541,.112,.114,.082,warm)
 for(const s of S){
  line(b,[0,6.715,.581],[s*.957,6.731,.501],.024,rim)
  line(b,[0,9.667,.569],[s*.612,9.699,.556],.02,chrome)
  b.wire([[s*1.279,.835,.243],[s*.955,6.733,.501],[s*.614,9.704,.553],[0,11.716,.55]],.009,metal,5)
  guy(b,[s*1.269,.843,-.381],[0,6.736,.617])
  line(b,[s*.689,.865,2.039],[s*.514,1.268,2.81],.015,chrome)
  b.box(s*.775,1.163,-3.384,.479,.112,.798,0xe5d5b9,n?0:.051)
 }
 if(n)return
 boards(b,0,.872,-2.914,2.014,2.168,.101)
 for(const s of S){
  b.loft([[-3.92,.172,.847,1.059,.058,.997*s],[-3.484,.223,.812,1.142,.078,1.012*s],
   [-1.841,.208,.821,1.166,.077,1.084*s]],cream,2)
  b.box(1.026*s,1.185,-2.802,.406,.11,1.689,0xeaa067,.052)
  b.box(1.214*s,1.31,-2.816,.107,.359,1.689,0x2587ad,.041,[0,0,-.154*s])
  cap(b,1.183*s,1.222,-1.897,.089,.196,metal)
  cap(b,1.183*s,1.423,-1.897,.121,.044,chrome)
  b.wire([[s*1.271,.87,.246],[s*1.127,1.437,-1.899],[s*1.124,1.44,-2.079],[s*.708,1.082,-3.566]],.012,cord,5)
  for(let i=0;i<3;i++)b.ring(.723*s,.902+i*.017,-2.354,.118,.011,cord,[hp,0,0],13,4)
  line(b,[s*.628,.839,-4.092],[s*.622,1.427,-4.109],.019,chrome)
 }
 line(b,[-.624,1.427,-4.109],[.624,1.427,-4.109],.016,chrome)
 rescue(b,-.687,1.266,-4.164,false,.204)
 b.box(0,1.188,-3.372,.198,.662,.267,cream,.052)
 b.ring(0,1.482,-3.492,.231,.017,chrome,[.223,0,0],22,5)
 for(let i=0;i<6;i++){
  const a=T*i/6
  line(b,[0,1.482,-3.492],[Math.cos(a)*.229,1.482+.223*Math.sin(a),-3.492+.051*Math.sin(a)],.008,metal,5)
 }
 cap(b,0,1.457,-3.492,.052,.052,navy)
 b.box(0,1.286,1.98,.663,.059,.374,navy,.025,[.149,0,0])
 for(const z of [-1.28,-.689])b.box(0,2.152,z,1.261,.041,.444,0x1b394f,.014)
 b.wire([[0,1.448,4.182],[0,1.412,4.339],[0,1.283,4.458],[0,1.091,4.483]],.031,chrome)
 cleat(b,0,1.082,3.889,.712,H)
}
const T=tau,H=hp
function shortened(b,g,n){
 const far=n===2,glass=far?b:g
 for(const s of S){
  quickHull(b,[[-9.917,1.174,1.298],[-8.652,1.398,1.341],[4.81,1.391,1.42],[8.537,1.044,1.688],[10.727,.036,1.964]],s*1.82)
 }
 b.loft([[-10.14,2.736,.852,1.395],[-9.023,3.207,.801,1.427],[5.331,3.192,.818,1.463],[8.729,2.432,1.374,1.726]],cream,1)
 b.box(0,1.827,-.561,5.866,.816,14.982,cream)
 b.box(0,3.618,-.717,6.303,.336,15.796,paint)
 b.box(0,4.02,2.726,5.129,.791,6.831,cream)
 b.box(0,5.495,2.75,5.386,.311,7.064,cream)
 b.box(0,5.452,-4.172,5.072,.184,7.363,navy)
 b.box(0,2.807,-7.969,5.767,1.497,.168,navy)
 b.box(0,4.946,-.623,4.981,1.136,.141,dark)
 const windowMaterial=far?K.smoke:dark
 for(const s of S){
  glass.face([[s*2.896,2.187,-7.978],[s*2.894,2.187,6.919],[s*2.771,3.55,6.939],[s*2.771,3.55,-7.956]],windowMaterial)
  glass.face([[s*2.521,4.409,-.597],[s*2.521,4.409,6.112],[s*2.451,5.435,6.182],[s*2.451,5.435,-.636]],windowMaterial)
  b.box(s*2.453,4.111,-4.008,.073,.557,7.963,paint)
  b.box(s*2.959,2.171,-.586,.073,.142,14.882,accent)
  for(const z of [-7.321,-3.821,-.971])b.box(s*2.23,4.582,z,.095,1.871,.087,metal)
  for(const z of [-.601,6.071])b.box(s*2.522,4.953,z,.184,1.221,.159,slate)
  if(!far){
   b.sideSign('city',s*2.975,1.86,.426,2.047,.473)
   for(let j=0;j<10;j++)b.box(2.864*s,2.888,-7.923+1.637*j,.186,1.364,.126,navy)
   for(let j=0;j<6;j++)b.box(1.427*s,4.101,-7.272+1.177*j,1.621,.667,.173,0x254861)
   b.box(s*1.816,2.264,-.439,1.621,.592,14.363,0x26677a)
   for(const z of [-9.161,5.671])cap(b,3.188*s,.286,z,.165,1.029,cream)
   for(const z of [-6.026,-1.817])b.ring(2.972*s,4.334,z,.268,.068,red,[0,H,0],9,4)
  }
 }
 glass.face([[-2.891,2.187,6.919],[2.891,2.187,6.919],[2.771,3.55,6.939],[-2.771,3.55,6.939]],windowMaterial)
 glass.face([[-2.521,4.409,6.112],[2.521,4.409,6.112],[2.451,5.435,6.182],[-2.451,5.435,6.182]],windowMaterial)
 b.box(0,6.377,2.099,.119,1.728,.107,rim)
 b.box(0,6.723,2.098,1.217,.113,.142,cream)
 if(!far)b.endSign('transit',0,4.054,6.162,2.427,.483,1,true)
}
function salon(b){
 // Cabin seats sit above a separate aisle floor. Underseat foot space,
 // tray tables and grab rails remain visible at passenger eye height.
 for(const s of S){
  b.box(s*.692,1.536,-.578,.043,.008,14.34,0xc19463)
  b.box(s*2.57,3.093,-.704,.426,.041,13.984,rim)
  b.box(s*2.383,3.157,-.701,.047,.11,14.034,metal)
  b.box(s*2.358,3.033,-.766,.041,.024,13.872,warm)
  b.box(s*2.463,2.012,-.627,.812,.123,14.432,navy)
  for(let k=0;k<10;k++){
   if(k===1||k===8)continue
   const z=-7.364+k*1.426
   b.box(s*1.716,1.735,z+.126,1.559,.082,.229,slate)
   for(const j of S){
    const x=s*(1.689+j*.384)
    const upholstery=k===0||k===9?K.fabricRed:K.fabricSea
    b.box(x,1.668,z+.116,.129,.301,.159,metal)
    b.box(x,1.879,z+.187,.718,.173,.557,upholstery,.057)
    b.box(x,2.242,z,.708,.877,.165,upholstery,.062,[-.107,0,0])
    b.box(x,2.596,z-.037,.549,.167,.177,cream,.039,[-.112,0,0])
    b.box(x,2.319,z-.108,.514,.429,.029,slate,0,[-.108,0,0])
    b.box(x,2.321,z-.125,.479,.388,.019,0x8096a3,0,[-.108,0,0])
    b.box(x,2.484,z-.146,.119,.037,.027,navy)
    b.box(x+.353*s,2.089,z+.128,.067,.091,.438,metal)
    b.box(x+.353*s,2.138,z+.126,.093,.046,.462,dark)
    if(j<0)b.sideSign('rail',s*.943,2.186,z+.042,-.127,.076)
   }
   line(b,[s*.894,1.538,z],[s*.894,3.503,z],.018,metal,6)
   line(b,[s*2.356,3.088,z-.316],[s*2.516,3.51,z-.316],.018,metal,6)
  }
  b.box(s*1.149,3.361,4.805,.923,.273,.102,black)
  b.endSign('route',s*1.149,3.356,4.742,.866,.237,-1,true)
  // Raised wheelhouse with two pilot chairs, plotter and twin wipers.
  b.box(.919*s,4.304,4.079,.546,.171,.593,navy,.058)
  cap(b,.916*s,3.72,4.089,.103,.518,metal)
  b.box(.919*s,4.619,3.784,.538,.667,.137,dark,.049,[-.126,0,0])
  b.box(.919*s,4.753,5.164,.603,.27,.177,rubber,.061)
  b.endSign('transit',.919*s,4.773,5.061,.531,.178,-1,true)
  b.wire([[.148*s,4.415,6.24],[.616*s,4.714,6.287],[1.557*s,4.828,6.293]],.018,rubber,6)
  cap(b,1.771*s,6.227,.426,.044,.832,chrome)
  cap(b,1.771*s,7.041,.426,.083,.115,s>0?marker:warm)
 }
 for(let k=0;k<6;k++){
  const z=-6.91+2.389*k
  b.box(0,3.473,z,.711,.065,1.129,metal)
  for(let j=0;j<7;j++)b.box(0,3.431,z-.377+j*.128,.533,.015,.036,dark)
 }
 b.box(0,4.573,4.891,.932,.091,.269,slate,.027)
 b.ring(.291,4.694,4.821,.164,.018,black,[.48,0,0],18,5)
}
export function catamaran(b,g,n,variant){
 if(n){shortened(b,g,n);return}
 ferryShape(b,g,variant,true)
 salon(b)
 // Netting along the lower embarkation deck and upper sun deck, inside
 // the posts. End gaps leave the passenger gates clear.
 for(const s of S){
  const P=seq(9,t=>[s*2.948,3.792,mix(-8.087,1.523,t)])
  railNet(b,P,.806)
  railNet(b,seq(5,t=>[s*3.118,1.477,mix(-4.573,3.719,t)]),.719)
  b.wire([[s*2.918,2.403,-8.623],[s*2.944,3.759,-7.711],[s*2.944,4.613,-7.516]],.044,chrome)
  for(const z of [-5.511,-2.743,.047,2.776]){
   b.box(s*.638,3.433,z,.142,.017,2.284,warm)
  }
  for(let j=0;j<4;j++){
   const z=-6.423+2.702*j
   b.box(s*2.788,3.296,z,.106,.204,1.496,slate)
   b.sideSign(j%2?'railAd':'paleAd',s*2.721,3.293,z,-1.419,.183,true)
  }
  // Twin satellite domes and solar canopy louvers.
  for(const z of [-6.096,-3.954,-1.801]){
   b.box(s*1.161,5.714,z,1.926,.068,1.916,slate)
   for(let j=-3;j<=3;j++)b.box(s*1.161,5.752,z+j*.246,1.837,.019,.221,0x214869)
   for(const d of S)b.box(s*1.161+.934*d,5.772,z,.021,.017,1.839,rim)
  }
  for(const z of [1.297,3.371]){
   b.box(s*2.046,5.692,z,.921,.193,1.38,cream,.061)
   for(let j=-3;j<=3;j++)b.box(s*2.046,5.788,z+j*.136,.777,.031,.083,metal)
  }
  cap(b,1.554*s,5.646,-.564,.029,.785,chrome)
  line(b,[1.554*s,6.227,-.561],[1.554*s,5.832,.349],.022,chrome)
  for(const z of [7.217,8.053])cleat(b,s*2.419,1.682,z,1.678)
  // Fender racks and service access below the rail.
  const x=3.315*s
  for(let j=0;j<5;j++){
   const z=-4.827+2.204*j
   b.box(s*3.21,.991,z,.153,.212,2.094,navy,.017)
   b.box(s*3.287,.985,z,.023,.047,1.636,chrome)
  }
  b.box(x,1.292,-6.201,.173,.166,1.436,slate)
  b.sideSign('caution',s*3.407,1.293,-6.193,1.323,.134)
  b.box(s*2.622,4.946,3.814,.067,.267,.437,navy)
  b.box(s*2.663,4.946,3.814,.027,.127,.293,s===1?K.stop:marker)
 }
 // Aft fold-up boarding plate, sloped access ladder and hydraulic rams.
 b.box(0,.651,-10.375,2.209,.166,.596,cream,.039)
 for(let j=0;j<9;j++)b.box((j-4)*.226,.744,-10.374,.202,.013,.541,0xac764e)
 for(let j=0;j<3;j++)b.box(1.337,.844+.224*j,-10.437+.173*j,.625,.096,.25,metal)
 for(const x of [1.026,1.672]){
  b.wire([[x,.679,-10.532],[x,1.033,-10.617],[x,1.967,-9.815],[x,1.978,-9.116],[x,1.437,-8.941]],.023,chrome,6)
  line(b,[x,1.417,-9.751],[x,2.176,-9.718],.034,metal)
 }
 b.box(0,2.541,-7.978,1.821,.684,.071,0x2f5363)
 b.box(0,2.603,-8.042,.071,1.713,.117,metal)
 b.endSign('arrow',0,1.911,-8.047,1.322,.227,-1,true)
 // Open lower foredeck with a mooring bollard, guard wires and anchor.
 b.wire([[-2.081,2.157,8.749],[0,2.198,8.811],[2.081,2.157,8.749]],.031,chrome)
 for(const x of [-1.472,0,1.472])cap(b,x,1.689,8.677,.024,.49,chrome)
 b.box(0,1.837,8.468,.563,.336,.458,slate,.034)
 cap(b,0,2.086,8.502,.299,.094,metal)
 b.endSign('van',0,1.446,8.847,1.141,.283,1)
}
