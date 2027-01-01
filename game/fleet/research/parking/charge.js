import {pm,top,Z,steel,chrome,ink,rubber,deep,enamel,mint,red,teal} from '../../../actors/streetside/forge.js'
import {guard} from './furniture.js'

const glass=0x27526c,cap=0x1e4859,body=0xe0ece7
function pillar(b,lod){
 b.box(0,.086,0,.514,.172,.553,0xb2b6b6,'stone',.027)
 b.box(0,1.647,0,.186,3.001,.268,cap,'metal',.017)
 b.box(0,3.16,1.009,.174,.234,2.963,enamel,'paint')
 b.line([0,1.866,.104],[0,3.131,1.895],.063,cap,'metal',true)
 if(lod===2)return
 b.box(0,.411,0,.227,.481,.302,steel,'alloy',.012)
 b.box(0,.613,0,.238,.079,.318,mint)
 b.box(0,1.331,.138,.055,1.332,.011,teal)
 b.label('plug',0,1.775,.147,.134,.134)
 if(lod)return
 b.box(0,.19,0,.378,.041,.436,ink,'metal',.009)
 for(const s of pm)for(const e of pm){
   b.cylinder(.139*s,.216,.166*e,.023,.027,chrome,'alloy',0,1,6)
 }
 b.cylinder(0,1.608,-.206,.047,2.834,steel,'alloy')
 for(const y of [.692,1.733,2.726])b.box(0,y,-.169,.133,.037,.188,ink,'metal',.007)
 b.cable([[0,.251,-.206],[0,.203,-.215],[0,.177,-.284],[0,.072,-.314],[0,.017,-.314]],.047,steel,'metal',7,7)
 b.shade(0,.003,0,.813,.886,top,.457,.522)
}
function wing(b,sign,lod){
 // Folded canopy with central drainage and two banks of inset PV laminates.
 const a=.057*sign,turn=[0,0,a]
 function beam(x,z,offset,w,h,d,col,tag='metal'){
  b.box(sign*x,3.073+Math.tan(.057)*x+offset,z,w,h,d,col,tag,0,turn)
 }
 beam(2.072,-1.208,0,3.973,.12,3.132,cap)
 beam(2.072,-1.208,.074,3.873,.033,3.016,glass,'screen')
 beam(2.072,.375,-.042,3.984,.178,.07,enamel,'paint')
 beam(2.072,.413,-.017,3.944,.052,.009,teal,'paint')
 if(lod===2)return
 for(const z of [-2.781,.289])beam(2.071,z,-.071,3.949,.194,.093,body)
 beam(4.042,-1.189,-.013,.097,.211,3.162,body)
 beam(.119,-1.193,.023,.061,.143,3.192,steel)
 for(const z of [-1.962,-.365]){
  beam(2.002,z,-.137,3.662,.127,.164,cap)
  beam(2.002,z,-.205,3.139,.034,.092,0xc9fef6,'neon')
 }
 for(let i=1;i<4;i++)beam(.15+i*.96,-1.209,.111,.031,.048,3.061,chrome,'alloy')
 for(let i=1;i<3;i++)beam(2.074,-2.73+1.01*i,.11,3.881,.049,.034,chrome,'alloy')
 if(lod)return
 for(let i=1;i<32;i++)if(i%8)beam(.149+i*.12,-1.21,.096,.006,.006,3.011,0x568294)
 for(let i=1;i<18;i++)if(i%6)beam(2.074,-2.729+i*.168,.096,3.859,.006,.008,0x567a95)
 for(const x of [.538,1.186,2.572,3.212])beam(x,-1.212,-.085,.055,.072,3.066,steel)
 for(const z of [-2.511,-.512])beam(4.093,z,.041,.034,.131,.141,teal,'paint')
 beam(2.055,.409,-.083,3.73,.016,.014,mint,'led')
}
function dispenser(b,lod){
 b.box(0,.065,0,.945,.13,.77,0xaab6b8,'stone',.036)
 b.box(0,.227,0,.767,.196,.587,deep,'rubber',.033)
 b.box(0,.924,0,.706,1.308,.524,body,'paint',.067)
 b.box(0,1.492,.01,.731,.732,.556,cap,'paint',.059)
 b.box(0,1.857,.008,.739,.092,.541,body,'paint',.033)
 b.box(0,1.792,.287,.539,.028,.022,mint,'neon')
 for(const sign of pm){
  const s=x=>sign*x
  guard(b.at(s(.628),0,.713),teal,true,lod)
  if(lod===2)continue
  const cord=[[s(.329),1.604,.035],[s(.465),1.591,.078],[s(.524),1.381,.165],
   [s(.528),.504,.243],[s(.609),.285,.265],[s(.732),.47,.184],[s(.743),.931,.204],[s(.55),1.237,.207]]
  b.cable(lod?[cord[0],cord[2],cord[4],cord[6],cord[7]]:cord,.022,rubber,'rubber',22,7)
  b.box(s(.361),1.43,.196,.078,.276,.131,steel,'metal',.016)
  b.line([s(.361),1.413,.206],[s(.512),1.358,.206],.063,deep,'rubber')
  b.line([s(.507),1.365,.206],[s(.587),1.158,.205],.052,enamel,'paint')
  b.box(s(.345),.711,0,.028,.76,.324,teal)
  if(lod)continue
  b.line([s(.395),1.398,.204],[s(.444),1.384,.207],.065,mint,'paint')
  b.line([s(.539),1.272,.206],[s(.596),1.164,.205],.038,ink,'rubber')
  b.line([s(.577),1.167,.207],[s(.618),1.093,.209],.036,teal,'rubber')
  b.cylinder(s(.374),1.602,.042,.045,.069,steel,'metal',[0,0,Math.PI/2])
  for(const z of pm)b.cylinder(s(.416),.141,.319*z,.021,.029,steel,'metal',0,1,6)
 }
 if(lod===2)return
 b.box(0,1.519,.289,.59,.394,.032,deep,'rubber',.014)
 b.label('plug',-.143,1.51,.31,.224,.224)
 b.label('code',.126,1.521,.31,.187,.187)
 b.box(0,1.134,.282,.512,.122,.081,ink,'paint',.019)
 b.label('danger',0,.878,.266,.163,.163)
 b.box(0,.503,.261,.516,.261,.036,steel,'metal',.016)
 b.label('id',0,1.35,-.271,.245,.245,Math.PI)
 if(lod)return
 b.shade(0,.003,0,1.327,1.05,top,.519,.477)
 b.cylinder(.139,1.134,.337,.047,.039,0xfbc140,'paint',Z,1,14)
 b.cylinder(.139,1.134,.365,.031,.033,red,'paint',Z,1.177,14)
 b.box(-.102,1.141,.327,.155,.033,.014,steel,'screen',.004)
 for(let i=0;i<6;i++)b.box(0,.401+i*.04,.286,.432,.019,.028,ink,'metal',0,[.157,0,0])
 b.label('serial',-.228,.801,.267,.112,.056)
 b.label('serial',.217,.801,.267,.112,.056)
 b.box(0,1.712,.266,.63,.029,.147,steel,'alloy',.008)
 for(const s of pm){
  b.box(.257*s,1.492,.306,.016,.284,.006,teal,'led')
  b.box(.313*s,.669,.247,.014,.622,.024,chrome,'metal')
  b.box(.115*s,1.351,.307,.187,.011,.011,mint,'led')
  for(let j=0;j<5;j++)b.box(.35*s,.483+j*.061,.001,.032,.026,.263,ink,'metal')
 }
}
export function chargeBay(b,lod){
 for(const s of pm){
   pillar(b.at(s*3.784,0,-2.229),lod)
   wing(b,s,lod)
   b.box(.787*s,2.982,.322,.067,.411,.079,ink,'metal')
 }
 b.box(0,3.014,-1.189,.245,.132,3.184,steel,'metal')
 if(!lod){
   b.cylinder(0,1.521,-2.728,.041,2.937,steel,'metal')
   b.box(0,.249,-2.734,.224,.231,.235,cap,'metal',.018)
   b.box(0,1.623,-2.732,.173,2.696,.102,cap,'metal')
 }
 dispenser(b.at(0,0,-1.799),lod)
}
