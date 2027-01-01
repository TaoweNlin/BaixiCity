import * as T from 'three'
import {box} from '@arcforge2/physics'
import {arch,header} from './dispatch.js'
import {Forge,both,bake,stamped,swatch,bevelRect,bolt,slats,tube,label,waveMark,barcode,
    ink,iron,graphite,enamel,orange,gold,alloy,ice,steel} from '../craft/assembly.js'

// The personnel hatch sits in the centre leaf of JG066. Leave the two
// original Hydrocat plates and facade visible. This remains in the port
// after the job ends, including the small apron collision extension.
function instructions(){
 return swatch(512,283,(g,w,h)=>{
   g.fillStyle='#113148';g.fillRect(0,0,w,h)
   g.fillStyle='#eb6225';g.fillRect(7,7,w-14,63)
   label(g,'BX     /     0 4',27,38,36,'#fff8d3','left',850)
   label(g,'东屿转运仓',w/2,151,79,'#fff2ce','center',850)
   label(g,'EAST  ISLE     /     DEPOT',w/2,231,30,'#73dbda','center',700)
   barcode(g,323,16,146,41,'#143747',57)
 },'Old port / gate directory')
}
export function entrance(root){
 const g=new T.Group(),b=new Forge()
 root.add(g)
 const x=683.5,z=18.481
 g.position.set(x,0,z)
 g.name='East Isle / bay 04'
 b.box(0,2.006,.078,4.645,4.016,.377,ink,'metal')
 arch(b,4.934,4.362,.796,.592,.189,.467,ink,'metal')
 arch(b,4.754,4.285,.728,.502,.305,.441,orange)
 arch(b,4.426,4.102,.691,.306,.44,.223,enamel)
 arch(b,3.836,3.805,.604,.237,.414,.167,graphite,'metal')
 arch(b,3.464,3.554,.473,.088,.378,.076,0x6dcfcf,'led')
 for(const s of both){
    const p=b.at(.815*s,0,.296)
    p.box(0,1.715,0,1.611,3.413,.109,0x394f63,'metal',.017)
    bevelRect(p,0,1.125,.048,1.47,2.087,.091,.169,0x4a6176,'metal')
    bevelRect(p,0,2.624,.047,1.458,.643,.097,.102,ink,'metal')
    bevelRect(p,0,2.624,.103,1.282,.51,.037,.097,0x2a8a9b,'screen')
    p.box(0,2.747,.126,1.055,.047,.018,0xb0ffec,'led')
    p.box(.672*s,1.164,.114,.049,1.746,.042,steel,'metal')
    for(let j=0;j<6;j++)p.box(.615*s,.548+j*.174,.108,.142,.037,.025,0x24344c,'metal')
    p.box(-.642*s,1.521,.157,.076,.632,.112,ink,'rubber',.016)
    p.box(-.642*s,1.521,.229,.032,.418,.032,0xb2fecd,'led')
    p.box(0,.256,.132,1.472,.266,.076,graphite,'rubber')
    for(let j=0;j<8;j++)p.box(j*.172-.601,.259,.178,.091,.216,.023,gold,'paint',0,[0,0,-.551])
    const q=b.at(2.171*s,0,.562)
    q.box(0,1.898,0,.221,1.085,.084,ink,'rubber',.017)
    q.box(0,1.94,.043,.094,.787,.039,ice,'neon',.012)
    q.box(0,.41,-.027,.461,.775,.251,graphite,'metal',.029)
    slats(q,0,.446,.097,.324,.357,4,steel)
    for(const h of [.93,2.616,3.171])for(const k of both)bolt(q,k*.107,h,-.009,.026,iron)
    for(const y of [2.884,2.973])q.box(0,y,.009,.243,.033,.024,orange,'paint')
    b.box(s*1.028,3.82,.58,1.113,.108,.067,0x142434,'rubber')
    b.box(s*1.028,3.821,.628,1.049,.063,.045,ice,'neon')
    b.box(.54*s,.014,.72,1.065,.024,.574,steel,'metal')
    for(let j=0;j<3;j++)b.box(.54*s,.028,.53+.145*j,1.04,.013,.036,ink,'rubber')
 }
 const map=swatch(448,464,(c,w,h)=>{
   c.fillStyle='#3e5267';c.fillRect(0,0,w,h)
   waveMark(c,224,211,339,'#b9cde0')
   label(c,'D  /  0 4',224,360,39,'#edeee2','center',850)
   for(const k of both)for(const a of both){c.fillStyle='#91a6b8';c.fillRect(225+197*k,230+207*a,7,7)}
 },'Freight company / enamel tile')
 stamped(g,map,-.863,1.469,.41,.991,1.044,0,0,.429,.061)
 bevelRect(b,.875,1.482,.434,1.035,.597,.086,.061,ink,'rubber')
 stamped(g,instructions(),.875,1.481,.483,.998,.551,0,0,.38,.3)
 // The roof sign and the opening shutter share a single number plate design.
 bevelRect(b,0,4.071,.549,1.71,1.008,.37,.176,ink,'metal',.023)
 bevelRect(b,0,4.071,.697,1.556,.897,.165,.153,orange,'paint')
 bevelRect(b,0,4.071,.77,1.413,.783,.135,.155,graphite,'metal',.009)
 stamped(g,header(),0,4.062,.842,1.207,.627,0,0,.363,.667)
 for(const j of both)for(const k of both)bolt(b,j*.61,4.063+k*.325,.853,.022,alloy)
 const q=b.at(2.707,.009,.19)
 bevelRect(q,0,1.57,.237,.612,.978,.392,.082,graphite,'metal')
 bevelRect(q,0,1.571,.442,.531,.888,.072,.066,enamel,'paint')
 q.box(0,1.712,.511,.426,.312,.081,ink,'metal',.016)
 q.box(0,1.726,.565,.318,.187,.031,0x2e606d,'screen')
 for(let j=-1;j<=1;j++)q.box(.012*j,1.724+.047*j,.582,.212,.014,.008,ice,'neon')
 q.box(0,1.362,.526,.386,.099,.077,ink,'rubber')
 q.box(0,1.362,.567,.316,.022,.009,0x78feb4,'neon')
 for(const j of both)tube(q,[[.113*j,1.185,.164],[.123*j,.625,.172],[.14*j,.332,.023],[.137*j,.18,-.09]],.034,ink)
 bake(g,b,'Dry works / personnel hatch')
 const barrier=box({x:x+.227,z:18.681,w:5.508,d:1.147,y:0,h:4.227,id:'depot.apron',mask:7})
 return {g,barrier}
}
