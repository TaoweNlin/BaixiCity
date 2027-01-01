import {K,pi,hp,tau} from '../surface.js'
import {fender} from '../axles.js'
import {seq,shift,cubic,mix,roundUnit,lampAnchor,lightCassette} from '../detail.js'
import {mountCommuter,trikeFit} from './rig.js'
import {handlebars} from './controls.js'

const {paint,accent,graphite,metal,slate,chrome,black,rubber,leather,front,stop,marker}=K
const sides=[-1,1],ivory=0xfff2d4,teal=0x12494c,brass=0xde9555
const rear=.288,half=.511
export function courier(b,g,bar,variant){
 const fit=trikeFit,z=-fit.front,far=b.far
 const steering=handlebars(b,g,bar,fit)
 const rider=mountCommuter(b,g,bar,fit,variant)
 // Motor, rear swing arm, springs and tubular carrier under the bed.
 b.rod([-half,rear,z],[half,rear,z],.056,graphite,b.high?18:7)
 b.rod([-.116,rear,z],[.116,rear,z],.129,metal,b.high?24:9)
 b.box(0,.306,-.462,.614,.268,.581,graphite,.048)
 for(const s of sides){
  b.rod([s*.393,rear,z],[s*.289,.299,-.21],.041,black,far?6:11)
  b.box(s*.281,.435,-.798,.066,.093,1.076,metal)
  b.rod([s*.349,rear,z],[s*.327,.629,z+.096],.026,chrome,9)
  fender(b,s*half,z,rear,.328,.11,-1.341,1.311,paint)
  if(!far){
   const coil=seq(b.high?69:30,t=>{
    const a=t*tau*6
    return [s*(.349-.022*t)+.053*Math.cos(a),rear+.051+.271*t,z+.096*t+.053*Math.sin(a)]
   })
   b.wire(coil,.009,accent,b.high?9:5)
   b.box(s*.514,.257,z-.339,.187,.243,.021,rubber,.007,[-.187,0,0])
   b.box(s*.514,.164,z-.371,.167,.012,.011,metal)
   b.wire(seq(b.high?23:11,t=>[s*.617,rear+.329*Math.cos((t-.5)*2.681),z+.329*Math.sin((t-.5)*2.681)]),.008,chrome,7)
   b.rod([s*.321,.326,-.451],[s*.443,.568,-.39],.017,graphite,8)
   b.box(s*.316,.329,-.456,.015,.164,.475,metal,.006)
   for(let j=0;j<6;j++)b.box(.327*s,.341,-.592+j*.063,.012,.067,.031,graphite,.005)
  }
 }
 shield(b,g,fit)
 cargoBed(b,g,variant)
 return {rider,steering,axles:[
  {x:half,z,r:rear,w:.163},{z:fit.front,r:fit.radius,w:fit.tire,bike:true,front:true}
 ]}
}
function shield(b,g,fit){
 const far=b.far
 b.loft([[-.471,.147,.334,.531],[-.338,.251,.219,.593],[-.194,.228,.156,.657],[.027,.171,.126,.533],[.253,.122,.128,.251],[.593,.112,.136,.284],[.692,.101,.231,.407]],graphite,2)
 b.loft([[-.23,.166,.431,.721],[-.151,.201,.308,.763],[-.036,.204,.274,.749],[.143,.19,.329,.707],[.251,.149,.392,.666],[.287,.119,.531,.592]],paint,3)
 // A sprung saddle with a rolled light seam. Contact height .794 m.
 b.loft([[-.174,.096,.719,.768],[-.111,.167,.704,.813],[-.027,.181,.701,.822],[.089,.167,.686,.794],[.197,.151,.667,.782],[.281,.116,.658,.739],[.311,.071,.663,.711]],leather,2)
 b.loft([[.581,.146,.184,.214],[.636,.194,.19,.373],[.693,.235,.389,.791],[.763,.248,.542,.962,.076],[.832,.224,.633,1.029,.082],[.923,.183,.687,1.038,.108],[.975,.128,.744,1.007,.106]],paint,3)
 b.loft([[.827,.123,.911,1.01],[.899,.154,.839,1.086,.072],[.971,.13,.832,1.059,.083],[.99,.099,.841,1.006,.067]],ivory,3)
 const x0=.997,y0=.918
 const frontChart=(x,y,d)=>[.121*x,y0+.121*y,x0-.007*(x*x+y*y)+d]
 if(!far){
  roundUnit(b,g,frontChart,{side:1,forward:true,short:true})
  const lip=t=>[.149*Math.cos(pi*t),y0+.137*Math.sin(pi*t),x0-.023]
  b.wire(seq(b.high?31:13,lip),.0097,chrome,8)
  b.rod([0,.713,.979],[0,.805,.981],.016,chrome,9)
  for(let j=0;j<3;j++)b.box(0,.749+j*.019,.98,.102-j*.021,.007,.009,graphite,.003)
 }else{
  b.rod([0,y0,.981],[0,y0,1.017],.123,ivory,16)
  b.rod([0,y0,1.018],[0,y0,1.03],.091,front,16)
 }
 for(const s of sides){
  lampAnchor(b,s,frontChart(s*.355,0,.061))
  b.box(s*.161,.187,.374,.194,.048,.513,graphite,.018)
  b.box(s*.167,.216,.398,.164,.017,.458,rubber,.007)
  b.box(s*.256,.182,.367,.013,.024,.49,chrome)
  b.rod([s*.19,.758,.827],[s*.246,.772,.921],.017,metal,9)
  b.rod([s*.242,.771,.903],[s*.251,.776,.951],.038,black,far?6:16)
  b.rod([s*.251,.776,.951],[s*.253,.777,.963],.03,s>0?K.turnL:K.turnR,far?6:17,.023)
  if(far)continue
  b.wire([[s*.271,.162,.073],[s*.274,.174,.557],[s*.262,.269,.639],[s*.24,.43,.67],[s*.254,.646,.746],[s*.235,.751,.778]],.011,chrome,8)
  b.wire([[s*.172,.761,-.109],[s*.183,.74,.033],[s*.17,.712,.107],[s*.145,.696,.186],[s*.108,.693,.293]],.0041,ivory,6)
  b.wire([[s*.117,.193,.145],[s*.219,.166,.169],[s*.267,.179,.311]],.017,slate,8)
  b.box(s*.194,.516,.018,.026,.183,.194,graphite,.011)
  b.sideSign('battery',s*.209,.527,.019,.173,.069)
  for(let i=0;i<6;i++){
   b.box(s*.203,.223,.275+i*.047,.084,.01,.008,K.tread)
  }
  const line=t=>cubic([s*.19,.49,.718],[s*.246,.56,.748],[s*.217,.736,.875],[s*.123,.806,.955],t)
  b.wire(seq(21,line),.009,ivory,b.high?9:6)
  b.wire(seq(21,t=>shift(line(t),0,-.023)),.005,chrome,b.high?8:5)
  if(b.high){
   for(const y of [.354,.639]){
    const a=[s*.19,y,.118];b.rod(a,shift(a,s*.011),.012,metal,9)
   }
   b.rod([s*.113,.895,.938],[s*.129,.896,.943],.011,chrome,9)
  }
 }
}

function cargoBed(b,g,variant){
 const far=b.far
 b.box(0,.591,-.823,.821,.119,1.196,graphite,.026)
 b.box(0,.654,-.819,1.302,.087,1.23,paint,.029)
 b.loft([[-1.425,.578,.72,1.447,.041],[-1.39,.615,.679,1.49,.039],[-1.33,.627,.669,1.509,.042],[-.313,.627,.669,1.509,.042],[-.244,.618,.675,1.49,.052],[-.213,.573,.723,1.447,.052]],ivory,2)
 b.box(0,1.516,-.817,1.314,.063,1.223,paint,.029)
 b.box(0,1.546,-.817,1.263,.026,1.187,slate,.011)
 b.box(0,1.081,-1.419,1.159,.792,.037,teal,.013)
 b.box(0,.552,-1.439,1.203,.107,.07,black,.03)
 b.endSign('private',0,.554,-1.482,.358,.109,-1)
 b.box(0,1.48,-1.429,.572,.051,.032,graphite,.011)
 b.box(0,1.483,-1.451,.527,.024,.013,stop,.005)
 for(const s of sides){
  const turn=s>0?K.turnL:K.turnR
  b.box(s*.268,1.08,-1.433,.513,.711,.041,ivory,.012)
  b.box(s*.635,1.158,-.813,.021,.502,1.089,teal,.011)
  b.sideSign('courier',s*.648,1.156,-.811,1.053,.44)
  b.box(s*.637,.856,-.814,.019,.09,1.077,paint)
  b.box(s*.637,.779,-.814,.019,.032,1.077,accent)
  b.sideSign('arrow',s*.654,.855,-1.136,.302,.061)
  b.sideSign('van',s*.654,.855,-.501,.187,.069)
  b.box(s*.148,1.113,-1.46,.03,.572,.017,metal)
  b.box(s*.516,.642,-1.44,.205,.111,.034,graphite,.011)
  if(far){
   b.box(s*.516,.642,-1.46,.169,.084,.015,stop)
   b.box(s*.611,.642,-1.46,.047,.043,.017,turn)
   continue
  }
  lightCassette(b,g,(u,v,d)=>[s*(.406+.208*u),.591+.101*v,-1.448-d],{small:true,side:s,rows:3})
  b.box(s*.287,1.024,-1.463,.127,.124,.028,graphite,.008)
  b.wire([[s*.15,1.038,-1.467],[s*.207,1.044,-1.481],[s*.313,1.044,-1.481],[s*.321,1.029,-1.472]],.011,chrome,8)
  b.endSign('caution',s*.268,.799,-1.458,.417,.057,-1)
  b.endSign(s>0?'parcel':'courier',s*.337,1.263,-1.456,.288,.121,-1)
  for(const z of [-1.344,-.301]){
   b.box(.632*s,1.071,z,.045,.787,.086,paint,.013)
   b.box(.657*s,1.098,z,.011,.739,.042,metal,.004)
   for(const y of [.777,1.021,1.374]){
    b.rod([s*.661,y,z],[s*.67,y,z],.011,chrome,8)
   }
  }
  for(const y of [.893,1.147,1.326]){
   b.box(.521*s,y,-1.461,.103,.055,.017,metal,.006)
   b.rod([s*.548,y-.044,-1.471],[s*.548,y+.044,-1.471],.01,chrome,9)
   b.box(s*.148,y-.078,-1.471,.044,.046,.017,black,.004)
  }
  b.rod([s*.151,.794,-1.474],[s*.151,1.389,-1.474],.011,chrome,b.high?14:7)
  b.box(s*.436,.678,-1.443,.107,.007,.063,slate)
  b.box(s*.338,.561,-1.467,.148,.028,.021,stop)
  if(b.high){
   b.box(s*.641,1.432,-.814,.016,.02,.942,metal)
   for(let i=0;i<9;i++){
    const z=-.392-i*.109
    b.rod([s*.646,1.43,z],[s*.653,1.43,z],.0058,chrome,8)
    b.rod([s*.635,.721,z],[s*.644,.721,z],.0055,metal,7)
   }
   b.box(s*.453,1.104,-.203,.024,.516,.023,slate)
   b.box(s*.451,1.392,-.204,.121,.051,.021,black)
  }
 }
 if(!far)b.endSign('transit',0,1.351,-.207,.547,.217,1)
 boxes(b,variant)
}
function boxes(b,variant){
 // Separate parcels instead of painted cargo. The webbing follows their
 // actual heights. The two transverse bungees bind into the bed on both sides.
 const contents=[
  [-.32,-1.116,.503,.464,.286,K.paper],[-.31,-.559,.46,.548,.201,variant?ivory:K.paper],
  [.231,-.967,.556,.656,.166,ivory],[.231,-.457,.573,.267,.264,K.paper],
  [.254,-1.014,.457,.441,.126,K.paper]
 ]
 const base=1.558
 for(const [i,[x,z,w,d,h,tone]] of contents.entries()){
  const y=base+(i===4?.166:0),center=y+h*.5,top=y+h
  const tape=tone===ivory?teal:0xad7848
  b.box(x,center,z,w,h,d,tone,.013)
  b.box(x,top+.002,z,.071,.006,d,tape)
  for(const s of sides)b.box(x,center,z+d*.5*s,.071,h,.006,tape)
  if(b.far)continue
  b.box(x,top+.006,z,.002,.002,d,0x704627)
  b.box(x,top+.004,z+.08,w,.005,.028,brass)
  for(const s of sides){
   b.box(x+w*.5*s,center,z+.08,.005,h,.028,brass)
   if(i!==4)b.sideSign('parcel',x+w*.5*s+.006*s,center,z-.048,Math.min(.188,d-.094),Math.min(h*.6,.081))
   b.endSign('parcel',x-w*.277,center,z+s*(d*.5+.004),.148,Math.min(.066,h*.59),s)
  }
  const face=(dx,dz)=>[x+dx,top+.012,z+dz]
  b.sticker('parcel',[face(-.188,.018),face(-.044,.018),face(-.044,-.066),face(-.188,-.066)])
 }
 for(const s of sides){
  b.wire([[.584*s,1.538,-1.365],[.584*s,1.662,-1.358],[.584*s,1.662,-.266],[.584*s,1.538,-.266]],.014,graphite,6)
  b.rod([-.593,1.658,-.807+s*.543],[.593,1.658,-.807+s*.543],.013,metal,8)
 }
 const spans=[[-1.122,1.855,1.861],[-.518,1.77,1.833]]
 for(const [z,left,right] of spans){
  const rail=[[-.635,1.547,z],[-.617,1.686,z],[-.581,left-.048,z],[-.542,left,z],[-.398,left,z],[.276,right,z],[.505,right,z],[.552,right-.024,z],[.617,1.692,z],[.637,1.537,z]]
  b.grid(rail.map(p=>[shift(p,0,0,-.023),shift(p,0,0,.023)]),graphite)
  b.wire(rail.map(p=>shift(p,0,.003,.007)),.0038,accent,4)
  if(!b.far){
   for(const s of sides){
    b.box(.634*s,1.559,z,.022,.076,.078,metal,.008)
    b.box(.648*s,1.559,z,.014,.042,.056,black)
   }
  }
 }
}
