import {C,S,H,PI,T,rod,span,barrier,ladder,pane,fenceBox,beacon,vent,badge,bandShape} from './common.js'
const box=(b,x,y,z,w,h,d,c)=>b.box(x,y,z,w,h,d,c,'paint')
function bollard(b,x,z){
 rod(b,x,.081,z,.209,.158,C.iron)
 rod(b,x,.688,z,.115,1.139,C.gold)
 for(const y of [.506,.942])rod(b,x,y,z,.12,.144,C.navy)
 rod(b,x,1.274,z,.107,.052,C.white)
 b.solid(x,z,.284,.284,1.32,0,'bollard')
}
function pallet(b,w,d,sealed=false){
 for(const x of [-.414,0,.414]){
  box(b,w*x,.083,0,w*.13,.166,d,0x9e6441)
  b.box(w*x,.031,0,w*.18,.047,d,0x70442d,'wood')
 }
 for(let j=0;j<6;j++)b.box(0,.183,((j+.5)/6-.5)*d,w,.046,d*.142,0xd59764,'wood')
 if(sealed){
  b.box(0,.692,0,w*.916,.97,d*.893,0xbf9462,'canvas')
  for(const s of S){
   box(b,w*.253*s,1.185,0,.057,.012,d*.904,C.navy)
   for(const t of S)box(b,w*.253*s,.693,d*.448*t,.057,.976,.019,C.navy)
  }
  badge(b,11,0,.814,d*.459,.269,.166)
 }
}
function forklift(b,n){
 // Counterweight, low battery pack, front axle and paired lift uprights.
 b.solid(0,.155,1.652,4.216,2.761,0,'lift')
 box(b,0,.547,-.306,1.511,.657,2.523,C.gold)
 box(b,0,1.128,-1.016,1.479,.666,1.027,C.orange)
 box(b,0,2.637,-.197,1.578,.133,1.638,C.navy)
 box(b,0,.991,-.21,1.473,.207,.944,C.iron)
 for(const s of S){
  box(b,s*.51,1.854,1.188,.152,3.689,.168,C.iron)
  box(b,s*.418,.232,1.968,.148,.086,1.514,C.navy)
  for(const z of [-.941,.55]){
   span(b,[s*.691,.81,z],[s*.678,2.607,z-.118],.062,C.navy)
   rod(b,s*.74,.38,z,.378,.287,C.black,n?6:14,'rubber',0,H)
  }
 }
 if(n)return
 for(const s of S){
  box(b,s*.434,1.597,1.211,.044,2.747,.177,C.plate)
  box(b,s*.449,1.127,1.329,.072,1.921,.054,C.steel)
  rod(b,s*.273,1.669,1.156,.046,2.435,C.steel,9,'metal')
  rod(b,s*.273,1.116,1.156,.087,1.115,C.iron)
  box(b,s*.284,.232,2.743,.107,.048,.142,C.steel)
  for(const z of [-.941,.55]){
   rod(b,s*.891,.386,z,.231,.069,C.iron,12,'metal',0,H)
   rod(b,s*.926,.386,z,.157,.058,C.gold,12,'paint',0,H)
   rod(b,s*.954,.386,z,.073,.023,C.navy,9,'metal',0,H)
  }
  box(b,s*.722,1.036,-.984,.046,.403,.731,C.gold)
  badge(b,3,s*.748,1.09,-.991,.47,.271,s*H)
  b.box(s*.616,2.58,.618,.221,.084,.057,C.warm,'lit')
  box(b,s*.641,.747,.048,.341,.074,.561,C.iron)
  rod(b,s*.307,2.009,3.279,.112,.296,C.iron,9,'metal',0,H)
 }
 box(b,0,3.645,1.186,1.221,.139,.185,C.iron)
 box(b,0,1.712,1.167,1.154,.147,.216,C.iron)
 box(b,0,.388,1.343,1.237,.169,.137,C.iron)
 badge(b,15,0,3.635,1.289,1.019,.101)
 for(let j=-2;j<=2;j++)box(b,.29*j,2.731,-.153,.055,.057,1.354,C.iron)
 rod(b,0,1.454,-1.198,.19,1.113,C.steel,12,'metal',0,H)
 box(b,0,1.151,-.316,.681,.212,.613,C.black)
 b.box(0,1.486,-.573,.639,.696,.128,C.dark,'rubber',0,0,-.143)
 span(b,[0,.987,.449],[0,1.469,.352],.048,C.iron)
 b.put(bandShape(.046,14),0,1.48,.349,.329,.329,.329,C.black,'rubber',.75)
 beacon(b,-.534,2.722,-.693,C.orange)
 b.box(0,.679,-1.582,1.266,.294,.026,C.navy,'paint')
 badge(b,15,0,.686,-1.599,1.251,.19,PI)
 pallet(b.at(0,.281,2.042),1.294,1.074,true)
}
export function yard(b,n,r){
 const p=b.at(1.327,0,4.237,.829)
 if(n===2){p.solid(0,.155,1.652,4.216,2.761,0,'lift');return}
 forklift(p,n)
 for(const x of [-5.678,5.994]){
  box(b,x,.023,2.92,.092,.021,14.074,C.gold)
  box(b,x+(x>0?1:-1)*3.849,.023,5.854,7.748,.021,.102,C.gold)
 }
 if(n)return
 for(let i=-2;i<=2;i++)box(b,0,.024,2.4+i*2.625,.097,.019,1.051,C.light)
 for(const [x,z,rot,n] of [[-9.979,7.199,.017,3],[-7.667,7.195,-.131,1],[9.452,6.051,-.055,2],[6.424,-2.998,.004,1]]){
  for(let j=0;j<n;j++)pallet(b.at(x,.211*j,z,rot+j*.041),1.852,1.316,j===n-1)
  b.solid(x,z,1.891,1.368,n*.2+1.01,0,'pallet',rot)
 }
 for(const x of [-6.188,6.481])bollard(b,x,5.461)
 for(let j=0;j<5;j++){
  const p=b.at(-2.501+j*1.209,0,-2.487)
  rod(p,0,.541,0,.357,1.076,j%3?C.orange:C.teal,10)
  for(const y of [.153,.796,1.058])rod(p,0,y,0,.364,.047,C.steel,10,'metal')
  badge(p,11,0,.556,.362,.366,.208)
 }
 b.solid(-.087,-2.483,5.613,.764,1.181,0,'drums')
}

export function warehouse(b,n,r){
 // Lean-to loading apron with three independently coded bays.
 const doorXs=[-5.23,.702,6.634]
 b.box(1.093,.446,8.276,18.959,.871,2.493,C.iron,'concrete')
 box(b,-10.618,4.775,8.276,5.146,.278,3.024,C.light)
 pane(b,-10.486,2.483,9.592,4.16,1.57,4)
 badge(b,2,0,9.339,7.168,8.915,2.052)
 badge(b,0,-10.591,4.016,9.644,4.179,.914)
 box(b,0,6.407,10.264,27.597,.311,.157,C.gold)
 const shutter=r()>.453?0:1
 for(let j=0;j<3;j++){
  const x=doorXs[j],raised=j===shutter,h=raised?2.611:4.233
  box(b,x,5.373-h*.5,7.319,4.162,h,.088,raised?C.plate:C.steel)
  badge(b,j+6,x,5.891,7.426,2.243,.571)
  badge(b,15,x,.893,9.536,4.624,.156)
  for(const s of S)box(b,x+s*2.196,3.174,7.331,.142,4.751,.186,C.teal)
  if(n)continue
  for(let y=.047;y<h-.09;y+=.187)box(b,x,5.372-y,7.379,4.147,.027,.042,C.iron)
  box(b,x,5.34-h,7.407,4.286,.104,.084,C.iron)
  for(const s of S){
   box(b,x+1.949*s,.534,9.598,.278,.732,.206,C.dark)
   box(b,x+2.427*s,.034,10.739,.12,.029,2.418,C.gold)
   b.box(x+s*1.751,5.926,7.442,.231,.129,.081,j===shutter?0x8bffe3:C.orange,'lit')
  }
  if(raised){
   for(let k=-1;k<=1;k++){
    b.box(x+k*1.086,1.411,7.736,1.011,.983,.715,k%2?0x957655:0xbd935e,'canvas')
    box(b,x+k*1.086,1.411,8.101,.112,1.011,.018,C.steel)
   }
  }
  b.box(x,6.264,8.811,2.543,.106,.354,C.iron,'metal')
  b.box(x,6.191,8.824,2.288,.052,.277,C.white,'lit')
 }
 for(const s of S){
  const x=13.912*s
  box(b,x,5.831,-2.269,.121,1.335,16.042,C.dark)
  for(let j=0;j<4;j++)box(b,x+s*.066,5.844,-8.266+j*4.003,.079,1.117,3.697,C.glass)
  box(b,x,8.386,-2.085,.341,.212,18.946,C.plate)
  box(b,x,.989,-2.114,.19,.344,18.717,C.teal)
  if(n)continue
  for(const z of [-10.747,-6.577,-2.417,1.836,6.445]){
   box(b,s*13.984,4.279,z,.187,8.023,.217,C.iron)
   span(b,[s*14.211,8.39,z],[s*14.211,.342,z],.069,C.plate,'metal',false)
  }
  badge(b,2,s*14.221,3.286,-.189,5.949,1.61,s*H)
  for(let z=-11.31;z<7;z+=.653)b.box(7.138*s,9.979,z,14.553,.073,.048,C.plate,'metal',0,-.187*s)
  for(const z of [-8.214,-2.086,4.115]){
   b.box(6.682*s,10.134,z,5.474,.187,2.117,C.iron,'metal',0,-.187*s)
   b.box(6.682*s,10.243,z,5.339,.087,1.967,C.glass,'glass',0,-.187*s)
   for(let k=-2;k<=2;k++)b.box(s*6.682,10.302,z+.401*k,5.378,.062,.052,C.steel,'metal',0,-.187*s)
  }
  for(let j=0;j<2;j++)vent(b,6.159*s,6.967,-11.418,3.58,1.387,5,PI)
  for(let z=-10.461;z<4;z+=4.096){
   b.box(1.722*s,11.098,z,1.514,.797,1.903,C.steel,'metal')
   rod(b,1.722*s,11.516,z,.577,.133,C.iron,16,'grate')
  }
  for(let j=0;j<3;j++)box(b,13.897*s,2.806,-8.659+j*5.771,.222,1.947,2.803,C.plate)
 }
 if(n)return
 for(let x=-12.965;x<14;x+=3.637){
  box(b,x,6.428,8.633,.148,.141,3.399,C.iron)
  span(b,[x,5.193,7.272],[x,6.31,9.318],.067,C.iron)
  box(b,x,6.885,9.865,.167,.429,.166,C.plate)
 }
 for(let x=-13.631;x<14;x+=.384){
  const h=2.373-Math.abs(x)*.167
  if(h>.063)box(b,x,8.472+h*.5,7.151,.034,h,.025,C.plate)
 }
 box(b,11.771,1.872,7.286,2.412,3.507,.159,C.iron)
 box(b,11.766,1.86,7.378,2.074,3.173,.055,C.teal)
 pane(b,11.806,2.37,7.447,1.176,.662,2)
 box(b,12.561,1.348,7.452,.077,.491,.049,C.steel)
 vent(b,11.828,4.568,7.298,2.387,.872,4)
 ladder(b,13.939,.209,4.861,8.957,H)
 badge(b,11,9.729,3.451,7.278,.836,.419)
 for(const x of [-8.017,-2.327,3.662,9.511])bollard(b,x,9.987)
 for(const x of [-12.391,-10.969,-9.52])box(b,x,1.705,9.691,.107,3.087,.137,C.light)
 for(let j=0;j<3;j++)box(b,-10.488,3.509+j*.126,9.789,4.171,.064,.198,C.teal)
 box(b,-10.638,1.294,9.701,4.812,.118,.351,C.white)
}
