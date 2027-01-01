import {pm,top,X,steel,chrome,deep,ink,rubber,enamel,wood,oak,teal,orange,yellow} from '../../../actors/streetside/forge.js'
import {rail,pedestal} from './furniture.js'

const red=0xed562e,blue=0x357e99,honey=0xe2ae71,tape=0xffd799
function crate(b,lod,colour=teal){
 b.box(0,.178,0,.575,.342,.456,colour,'paint',.018)
 b.box(0,.342,0,.604,.042,.482,colour,'paint',.01)
 b.box(0,.028,0,.586,.05,.466,colour)
 if(lod)return
 b.box(0,.367,0,.554,.019,.442,ink,'rubber',.011)
 b.box(0,.38,0,.486,.014,.381,colour,'paint',.006)
 for(const s of pm){
  b.box(0,.273,.232*s,.151,.04,.028,deep,'rubber',.009)
  b.box(0,.311,.244*s,.184,.025,.034,colour)
  for(let i=0;i<4;i++)b.box(.289*s,.167,i*.124-.186,.024,.298,.021,colour)
  for(let i=0;i<5;i++)b.box(i*.124-.248,.153,.228*s,.023,.217,.021,colour)
 }
 b.label('serial',.062,.149,.243,.099,.057)
}
function parcel(b,lod,colour){
 b.box(0,.174,0,.587,.348,.46,colour,'body',.009)
 b.box(0,.348,0,.082,.004,.459,tape,'canvas')
 b.box(0,.315,.231,.082,.067,.004,tape,'canvas')
 if(lod)return
 for(const q of pm){
  b.box(.294*q,.174,0,.003,.026,.462,oak,'canvas')
  b.box(.206*q,.351,0,.013,.006,.465,ink,'canvas')
  b.box(.206*q,.176,.232,.013,.348,.006,ink,'canvas')
 }
 b.label('parcel',-.099,.179,.234,.123,.123)
 b.label('serial',.084,.181,.234,.168,.091)
 b.label('post',-.109,.354,0,.158,.079,top,'label')
}
function pallet(b,lod){
 if(lod===2){
  b.box(0,.54,0,1.24,1.08,.991,honey,'body')
  b.box(-.318,1.22,0,.604,.31,.969,teal)
  return
 }
 // Fork sleeves are actually open. The jack slides between the timber
 // blocks and the upper and lower slats rather than through the pallet.
 for(const side of [-1,0,1]){
  const x=.534*side
  b.box(x,.013,0,.154,.026,1.047,wood,'wood')
  for(const a of [-1,0,1])b.box(x,.078,a*.447,.142,.104,.139,oak,'wood')
 }
 for(let i=0;i<7;i++){
  const z=(i-3)*.151
  b.box(0,.143,z,1.256,.026,.131,i%2?wood:honey,'wood')
  if(!lod)for(const s of pm)b.cylinder(.532*s,.158,z,.006,.005,steel,'metal',0,1,6)
 }
 for(const s of pm)for(const back of pm){
  const a=b.at(.307*s,.156,.242*back)
  parcel(a,lod,back===s?honey:0xc8874e)
  parcel(b.at(.307*s,.51,.242*back),lod,s>0?0xd59a5d:0xeab679)
  if(s<0)crate(b.at(.307*s,.864,.242*back),lod,back<0?blue:teal)
  else if(back<0)parcel(b.at(.307*s,.864,.242*back),lod,honey)
 }
 if(!lod){
  b.shade(0,.003,0,1.583,1.32,top,.508,.441)
  for(const s of pm)b.box(.249*s,.137,.526,.171,.035,.012,orange)
 }
}
function jack(b,lod){
 if(lod===2){
  b.box(0,.248,.789,.571,.344,.478,red)
  b.line([0,.259,.94],[0,.941,1.502],.042,deep)
  return
 }
 for(const s of pm){
  b.box(.266*s,.084,.216,.169,.062,1.227,red,'paint',.012)
  b.box(.266*s,.083,.846,.191,.071,.132,red)
  b.cylinder(.266*s,.046,-.339,.046,.141,ink,'rubber',X)
  b.cylinder(.088*s,.088,1.034,.088,.073,rubber,'rubber',X)
  if(!lod){
   b.cylinder(.128*s,.088,1.034,.058,.013,steel,'metal',X)
   b.cylinder(.138*s,.088,1.034,.028,.023,chrome,'alloy',X,1,7)
   b.line([.263*s,.105,.729],[.196*s,.309,.864],.051,red,'paint',true)
  }
 }
 b.box(0,.163,.865,.719,.147,.249,red,'paint',.029)
 b.box(0,.294,.864,.467,.221,.189,red,'paint',.023)
 b.cylinder(0,.252,1.021,.093,.243,steel,'alloy')
 b.cylinder(0,.411,1.021,.043,.115,chrome,'alloy')
 b.cylinder(0,.473,1.021,.047,.211,ink,'rubber',X)
 b.line([0,.467,1.017],[0,1.026,1.537],.031,deep,'metal')
 b.line([0,.481,1.051],[0,.685,1.239],.053,rubber,'rubber')
 b.cable([[-.022,1.005,1.517],[-.169,1.089,1.597],[-.189,1.171,1.643],
   [.189,1.171,1.643],[.169,1.089,1.597],[.022,1.005,1.517]],.024,ink,'rubber',16)
 if(!lod){
  b.cylinder(0,1.183,1.651,.032,.258,rubber,'rubber',X)
  b.line([0,1.041,1.555],[0,1.109,1.611],.016,red,'paint')
  b.label('serial',-.137,.296,.961,.115,.062)
  b.label('brand',.136,.299,.961,.1,.1)
  b.shade(0,.003,.86,.974,.772,top,.435,.633)
 }
}
function cone(b,lod){
 b.box(0,.034,0,.406,.068,.406,rubber,'rubber',.018)
 b.cylinder(0,.348,0,.156,.594,orange,'paint',0,.198,12)
 if(lod===2)return
 const radius=y=>.156-.125*(y-.051)/.594+.003
 for(const y of [.266,.433]){
  const lo=radius(y)
  b.cylinder(0,y+.044,0,lo,.088,enamel,'label',0,radius(y+.088)/lo,12)
 }
 b.cylinder(0,.641,0,.037,.026,red,'paint',0,1,12)
 if(!lod){
  b.cylinder(0,.651,0,.022,.008,ink,'rubber')
  b.cylinder(0,.076,0,.169,.035,red,'paint',0,1,12)
  b.shade(0,.003,0,.642,.627,top,.371,.55)
 }
}
export function freightBay(b,lod){
 rail(b,'loading',lod)
 for(const x of [2.439,3.643])pedestal(b.at(x,0,-2.786),2.397,ink,lod)
 const station=b.at(3.159,0,-1.467,-.077)
 pallet(station,lod)
 jack(station,lod)
 cone(b.at(3.673,0,1.94,.216),lod)
 cone(b.at(2.742,0,1.87,-.273),lod)
 if(!lod){
  b.box(3.043,.507,-2.737,1.278,.266,.056,yellow,'metal')
  b.label('stripe',3.043,.507,-2.704,1.229,.211,0,'label')
 }
}
