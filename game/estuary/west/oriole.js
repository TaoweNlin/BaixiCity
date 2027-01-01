import {Panels,bar,lineRun,samples,signs,pi,tau,pale,white,porcelain,silver,steel,
        carbon,ink,deep,aqua,foam,lemon,orange,honey,cedar} from './envelope.js'
import {site,bench,beacon} from './horticulture.js'
import {Border,bamboo} from './bank.js'
import {badge} from './art.js'

const brass=0xe1a050,sea=0x26767b,fern=0x42604a
const scopeBank=['R003','R052','W248','W249','W250','W251','W252','W254','W255','W261','P204','P205','QS033','QS034']
const lowerBank=['W249','W251','W252','W258','W260','W261','P204','P205','S133','QS052','QS044','QS053']
const stones=[0xd1c9af,0x9ea9a2,0xe4d4bd,0xbfb29a]

// Ground-mounted field glasses. A split yoke carries two independent
// barrels. The darker eye cups face the path, the lenses face the water.
function viewer(b,lod,x,z,a,H=1.564){
 const {f}=site(b,x,z,a)
 f.solid(0,0,.449,.478,H+.151,-.125,'post')
 f.rod(0,.031,0,.349,.245,carbon,'metal')
 f.rod(0,.155,0,.218,.181,brass,'metal')
 f.rod(0,H*.494,0,.111,H-.348,sea,'metal')
 f.rod(0,H-.245,0,.143,.153,metal,'metal')
 f.box(0,H-.172,0,.581,.114,.157,sea,'metal')
 for(const s of signs){
   const X=s*.153
   f.box(s*.271,H-.073,0,.054,.251,.129,sea,'metal')
   f.rod(X,H,.032,.106,.536,pale,'paint',pi*.558)
   f.rod(X,H-.014,.267,.118,.136,sea,'metal',pi*.558)
   if(lod<2){
      f.rod(X,H+.063,-.254,.072,.132,carbon,'rubber',pi*.558)
      f.rod(X,H+.068,-.312,.049,.027,ink,'glass',pi*.558)
      f.rod(X,H-.041,.331,.093,.033,ink,'glass',pi*.558)
      f.rod(X,H-.044,.351,.067,.013,0x59dff1,'glass',pi*.558)
      f.rod(s*.306,H,0,.036,.044,brass,'metal',0,pi*.5)
   }
 }
 if(!lod){
   f.box(0,.92,-.127,.173,.262,.103,silver,'metal')
   f.box(0,.934,-.191,.099,.034,.019,ink,'metal')
   f.rod(0,.086,0,.344,.054,pale,'paint')
 }
}
const metal=0xb7bdba

// Origami kingfisher over a river stone. Both sides of each folded plane
// are modelled, so the bird reads equally well from the upper trail.
function kingfisher(b,lod){
 const {f}=site(b,-749.183,-542.378,-.421)
 f.solid(0,0,1.427,1.084,.72,-.119,'plinth')
 f.solid(0,.031,.219,.199,2.49,.471,'post')
 f.box(0,.241,0,1.467,.798,1.142,porcelain,'stone')
 f.box(0,.688,0,1.561,.118,1.199,sea,'paint')
 f.rod(0,1.531,0,.091,1.715,brass,'metal')
 f.box(0,.497,.58,.718,.227,.058,brass,'metal')
 if(lod<2)badge(f,'bird',0,.427,.657,.91,.222,pale)
 const g=new Panels(f),m=g.mat('coat')
 const point=(x,y,z)=>[x,y+2.496,z]
 const tip=point(.011,.265,1.193),head=point(0,.454,.704),throat=point(.018,.026,.731)
 const keel=point(0,-.283,.06),rump=point(0,.027,-.728),ridge=point(0,.222,-.134),tail=point(0,.463,-1.767)
 const double=(a,b,c,C,D=C)=>{
    m.face(a,b,c,null,C)
    m.face(c,b,a,null,D)
 }
 for(const s of signs){
   const eye=point(s*.212,.197,.603),chest=point(s*.252,-.094,.292),flank=point(s*.337,.027,-.352)
   const elbow=point(s*.932,.314,.174),edge=point(s*1.131,.062,-.648)
   const primary=point(s*1.993,.881+s*.167,-.607)
   const inner=point(s*.741,.127,-.433),outer=point(s*1.328,.089,-1.037)
   double(tip,head,eye,s===1?brass:orange)
   double(tip,eye,throat,orange)
   double(head,eye,ridge,aqua)
   double(throat,eye,chest,pale)
   double(eye,chest,ridge,sea)
   double(keel,throat,chest,brass)
   double(chest,flank,keel,orange)
   double(ridge,chest,flank,ink)
   double(keel,flank,rump,sea)
   double(flank,ridge,rump,deep)
   double(ridge,elbow,chest,tide,sea)
   double(elbow,primary,chest,white,foam)
   double(elbow,inner,primary,foam,white)
   double(ridge,inner,elbow,0x64d2d3)
   double(inner,primary,edge,aqua,sea)
   double(inner,edge,flank,white,pale)
   double(edge,outer,flank,sea,aqua)
   double(rump,point(s*.254,.305,-1.397),tail,deep)
   double(tail,flank,point(s*.254,.305,-1.397),sea)
   if(!lod)f.put('globe',...eye,.088,.077,.077,ink,'coat')
 }
 g.close()
}
const tide=0x36bfb8

function plaque(b,lod,x,z,a){
 const {f,floor}=site(b,x,z,a)
 f.solid(0,0,1.874,.313,1.913,-.059,'sign')
 f.box(0,1.286,0,1.891,1.061,.107,fern,'paint')
 f.box(0,1.862,0,2.086,.113,.407,honey,'wood',0,0,.096)
 for(const s of signs){
   const y=floor(.821*s,0)-.119
   f.box(.821*s,(y+1.822)*.5,-.092,.143,1.822-y,.163,cedar,'wood')
 }
 if(lod===2)return
 badge(f,'bird',0,1.466,.083,1.643,.397,pale)
 for(let j=0;j<7;j++){
    f.box((j-3)*.207,.987,.072,.14,.147,.033,j===4?lemon:0x80c7a5,'paint')
    if(!lod)f.box((j-3)*.207,1.116,.071,.152,.016,.033,pale,'paint')
 }
}

export function upperPond(b,lod){
 const g=new Border(b,lod,scopeBank)
 // North shore is level with the high trail. The two viewing clearings
 // are independent of the hard-surfaced central stair and the path to it.
 g.stoneMat(-767.017,-549.328,3.237,1.869,.117,0xdacbb0,.042)
 g.stoneMat(-780.591,-547.61,2.169,1.156,.233,0xdbcaad,.037)
 viewer(b,lod,-767.147,-548.413,-.273)
 viewer(b,lod,-780.111,-547.189,.383,1.341)
 bench(b,lod,-768.612,-550.071,-.291,2.598,false,sea)
 g.steps([[-765.861,-554.132],[-765.69,-551.871],[-766.729,-549.841]],.784,.385,stones,673)
 g.border('P204',2.303,1.974,1.697,.821,['woodruff','reed','woodruff','ivory','laurel','iris','woodruff'],371)
 g.row([[-798.319,-562.591],[-791.052,-558.634],[-783.141,-559.37],[-778.181,-562.02]],2.13,1.664,.719,['woodruff','reed','gold','woodruff'],135)
 g.row([[-787.352,-568.592],[-780.854,-571.369],[-769.189,-570.211]],2.475,1.934,.89,['reed','woodruff','laurel','ivory','woodruff'],241)
 g.row([[-768.832,-566.568],[-763.281,-568.925],[-754.703,-573.322],[-743.69,-573.665]],2.478,1.843,.87,['woodruff','reed','mallow','woodruff'],534)
 for(const [x,z,H,k]of [
   [-776.494,-514.389,3.168,72],[-769.973,-513.397,3.061,85],
   [-763.579,-515.222,3.489,91],[-786.738,-522.647,3.768,115],
   [-783.14,-551.919,3.177,132],[-790.74,-566.206,4.792,157]
 ])bamboo(g,x,z,H,k)
 for(const [x,z,w,d,h,a]of [
   [-771.788,-548.533,1.813,.697,.891,.219],[-773.475,-548.028,.941,.616,.499,.128],
   [-782.812,-546.732,1.476,.763,.885,.66],[-783.819,-545.973,.881,.691,.627,.522],
   [-775.231,-514.017,1.422,.678,.812,-.299],[-768.238,-513.772,1.383,.767,.911,.421],
   [-797.185,-532.722,1.829,.846,.944,1.409]
 ])g.stone(x,z,w,d,h,a)
 for(const [x,z]of [[-764.326,-549.829],[-778.379,-548.109],[-790.698,-553.127]])beacon(b,lod,x,z,.758,sea)
 g.close()
}

export function flowerSlope(b,lod){
 const g=new Border(b,lod,scopeBank)
 // Alternating ribbons in contour, with gaps at W250, the bird-watching
 // station doorway and its access leading all the way back up to W248.
 const flowers=['iris','lilac','iris','ivory','mallow']
 const rows=[
   [[-762.273,-551.707],[-756.751,-557.442],[-750.069,-559.072],[-741.49,-558.644]],
   [[-761.743,-548.236],[-755.725,-553.542],[-749.946,-556.623],[-740.774,-555.284]],
   [[-759.503,-545.781],[-755.007,-550.053],[-748.711,-552.607],[-741.818,-551.958]],
   [[-752.349,-547.343],[-749.261,-549.191],[-741.736,-549.359]],
   [[-750.29,-546.562],[-743.851,-546.707],[-738.596,-545.258]],
   [[-750.96,-535.982],[-749.287,-531.618],[-744.123,-526.213],[-739.825,-522.617]],
   [[-750.192,-526.179],[-742.233,-520.944],[-736.317,-519.891]],
   [[-743.458,-517.918],[-735.698,-518.742],[-726.816,-520.415]]
 ]
 for(const [j,points]of rows.entries()){
    const C=flowers[j%flowers.length],D=flowers[(j+2)%flowers.length]
    g.row(points,1.922,1.504,.582,[C,C,D,C,'woodruff',C,'reed'],500+j*33)
 }
 kingfisher(b,lod)
 g.stoneMat(-749.273,-542.87,2.502,1.939,.156,0xd6ccae,.037)
 g.steps([[-751.699,-540.699],[-748.887,-540.348],[-746.082,-539.672]],.805,.409,stones,275)
 bench(b,lod,-749.463,-534.696,-1.295,2.528,true,sea)
 plaque(b,lod,-747.497,-531.061,1.636)
 for(const [x,z]of [[-747.553,-544.467],[-751.137,-542.586],[-748.09,-529.317],[-741.224,-521.292]])beacon(b,lod,x,z,.749,sea)
 g.close()
}

export function lowerPond(b,lod){
 const g=new Border(b,lod,lowerBank)
 g.border('P205',2.224,1.83,1.57,.663,['reed','woodruff','gold','laurel','woodruff','ivory','woodruff'],771)
 g.row([[-780.719,-477.752],[-785.037,-473.96],[-785.944,-468.846],[-781.526,-463.798]],2.29,1.674,.716,['laurel','woodruff','crimson','mallow','woodruff','ivory'],611)
 g.row([[-779.233,-458.069],[-772.142,-456.176],[-761.187,-456.481],[-750.337,-457.177]],2.109,1.576,.531,['reed','woodruff','iris','woodruff','ivory'],555)
 g.row([[-738.871,-476.818],[-736.73,-472.92],[-740.158,-465.469]],1.831,1.469,.856,['woodruff','gold','laurel'],125)
 g.row([[-783.618,-509.153],[-778.394,-512.764],[-777.308,-513.791]],2.131,1.574,.674,['woodruff','gold','reed','laurel'],571)
 // Low curving stone banks and sideline seats retain the original view
 // from W249 over the sound shell and avoid the ramp on both sides.
 for(const [x,z,w,d,h,a]of [
   [-780.428,-461.317,1.342,.921,.64,-.214],[-782.426,-463.163,1.417,.72,.828,-.836],
   [-782.307,-461.766,1.063,.822,.491,.141],[-769.309,-456.254,1.41,.648,.691,.29],
   [-736.933,-473.691,1.352,.712,.723,-1.28],[-777.771,-504.386,.959,.799,.819,.56],
   [-771.754,-488.43,1.428,.941,.813,-.421],[-751.461,-508.732,1.196,.646,.673,.307],
   [-745.618,-505.429,1.348,.742,.573,-.211],[-739.964,-505.962,.861,.681,.776,.117]
 ])g.stone(x,z,w,d,h,a)
 bench(b,lod,-780.496,-469.492,1.808,2.869,true,sea)
 bench(b,lod,-776.239,-460.922,2.256,2.779,true,sea)
 bench(b,lod,-744.411,-475.494,-1.011,2.116,false,sea)
 for(const [x,z]of [[-772.842,-459.808],[-779.241,-465.192],[-781.189,-475.046],[-744.039,-470.948],[-742.361,-476.391],[-750.163,-459.183]])beacon(b,lod,x,z,.714,sea)
 g.close()
}
