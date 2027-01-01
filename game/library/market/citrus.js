import * as T from 'three'
import {pm,pi,tau,top,X,Z,ink,deep,rubber,chrome,steel,cream,teal,orange,oak,wood,enamel,screw,stamp,seeded,
 wheel,lathe,casewood,leaf,shade,ribbon} from './fittings.js'
import {drink} from '../../actors/streetside/bits.js'
const fruit=new T.SphereGeometry(1,12,9)
const pulp=fruit.attributes.position
for(let i=0;i<pulp.count;i++){
 const x=pulp.getX(i),y=pulp.getY(i),z=pulp.getZ(i),s=1+.032*Math.sin(x*6+z*3)
 pulp.setXYZ(i,s*x,y*(.962-.112*Math.pow(Math.abs(y),20)),s*z)
}
fruit.computeVertexNormals()
const carafe=lathe([[0,0],[.043,0],[.048,.013],[.048,.151],[.046,.182],[.029,.217],[.022,.238],[.022,.286],[0,.287]],18)
function fruitBox(b,x,y,z,seed,yaw=0,colour=0xfa751a){
 const r=seeded(seed)
 const p=casewood(b,x,y,z,{yaw,w:.432,d:.345,h:.192})
 if(b.low){p.box(0,.19,0,.393,.064,.311,colour,'body');return}
 p.box(0,.142,0,.397,.046,.306,0xbd6b28,'canvas')
 for(let k=0;k<2;k++)for(let i=0;i<4-k;i++)for(let j=0;j<3-k;j++){
   const a=(i-1.5+.5*k)*.096+.004*r(),q=(j-1+.5*k)*.094+.005*r(),h=.2+k*.079+.009*r(),radius=.043+.006*r()
   const tint=new T.Color(colour).lerp(new T.Color(0xffc53b),.367*r())
   p.piece(fruit,a,h,q,radius,radius,radius,tint,[.421,.017,0,7.113],[r()*.29,r()*tau,.348*r()])
   p.cylinder(a,h+radius*.854,q,.005,.008,0x665328,'wood',0,.621,6)
   if(r()>.61)leaf(p,a,h+.041,q,tau*r(),.069,.031,0x4e803d)
 }
}
function soda(b,x,y,z,shade=0xefa12f){
 const t=b.at(x,y,z)
 t.mesh(carafe,0,0,0,shade,[.221,.187,.008,1.017])
 if(b.low)return
 t.cylinder(0,.284,0,.026,.021,chrome,'alloy',0,1,18)
 t.cylinder(0,.24,0,.023,.027,orange,'paint')
 t.cylinder(0,.103,0,.0485,.087,cream,'canvas',0,1,18)
 t.label('fruit',0,.105,.0486,.044,.077,[0,0,.024],'label')
}
function citrusPress(b,x,y,z){
 const p=b.at(x,y,z,.272)
 p.box(0,.032,0,.27,.066,.282,teal,'paint',.022)
 p.cylinder(0,.264,-.082,.026,.456,chrome,'alloy')
 p.cylinder(0,.244,.026,.109,.077,chrome,'metal',0,1.187,22)
 p.cylinder(0,.307,.026,.094,.083,cream,'alloy',0,.267,22)
 p.cylinder(0,.386,.026,.099,.084,teal,'paint',0,.395,20)
 p.cylinder(0,.457,.026,.024,.063,chrome,'alloy')
 p.box(0,.484,-.032,.087,.057,.189,teal,'paint',.016)
 p.cable([[0,.493,-.078],[.033,.596,-.004],[.049,.613,.169],[.053,.595,.247]],.013,chrome,'alloy')
 p.line([.05,.61,.147],[.057,.589,.282],.021,oak,'wood')
 drink(p,0,.067,.02,cream,false)
}
export function citrus(b){
 const accent=b.variant?0xe2562f:0x117c72
 const yellow=0xffaf24
 b.box(0,.41,0,1.688,.108,.81,ink,'metal',.038)
 b.box(0,.635,0,1.621,.432,.771,accent,'paint',.061)
 b.box(0,.821,0,1.698,.06,.829,cream,'paint',.014)
 b.box(0,.894,0,1.977,.103,.971,oak,'wood',.016)
 b.box(0,.938,0,1.989,.026,.974,0xe7b680,'wood',.011)
 b.label('can',.212,.641,.397,.738,.304,0,'label')
 for(const s of pm){
   b.cylinder(-.441,.307,0,.029,.971,steel,'metal',Z)
   wheel(b,-.441,.308,s*.45,.307,{metal:accent})
   b.box(.674,.204,s*.311,.063,.4,.066,ink,'metal',.019)
   b.cylinder(.674,.016,s*.311,.051,.032,rubber,'rubber')
   b.cylinder(.869,1.536,s*.374,.022,1.496,chrome,'alloy')
   b.cylinder(-.851,1.536,s*.374,.022,1.496,chrome,'alloy')
   for(const x of [-.851,.869]){
    b.cylinder(x,1.211,s*.374,.033,.114,accent,'paint')
    b.line([x,1.879,s*.374],[x*.74,2.214,s*.374],.011,chrome,'metal')
    b.line([x,2.207,s*.376],[x,2.212,s*.597],.017,ink,'metal')
   }
 }
 b.cable([[.711,.653,-.368],[1.179,.837,-.369],[1.227,.833,0],[1.179,.837,.369],[.711,.653,.368]],.023,chrome,'alloy')
 b.cylinder(1.227,.837,0,.033,.493,rubber,'rubber',Z)
 shade(b,2.178,1.184,2.253,{canvas:accent,drop:.083,rise:.195,seams:9})
 fruitBox(b,-.519,.955,.176,519,-.103)
 fruitBox(b,-.025,.955,.18,448,.071,0xdbdc34)
 fruitBox(b,-1.263,.012,-.014,663,.321,0xff9322)
 casewood(b,1.087,.014,-.079,{h:.265,w:.434,d:.421,yaw:-.196})
 fruitBox(b,1.106,.279,-.083,9124,-.151)
 if(!b.low){
  for(const x of [-.663,-.529,-.395,-.261,-.127,.007,.141])soda(b,x,.951,-.228,x<-.22?yellow:0xadbf51)
  citrusPress(b,.536,.957,-.022)
  b.label('seal',.681,.656,.397,.177,.163,[0,0,.049],'label')
  for(let i=0;i<7;i++)b.box(.163*i-.14,.463,.389,.117,.006,.008,chrome,'alloy')
  b.cable([[-.837,2.217,.372],[-.436,2.082,.392],[.011,2.048,.389],[.445,2.07,.377],[.869,2.214,.374]],.004,ink)
  for(let i=0;i<6;i++){
    const x=(i-2.5)*.268,y=2.044+x*x*.23
    b.cylinder(x,y-.021,.399,.017,.048,ink,'rubber')
    b.ball(x,y-.072,.399,.059,.079,.059,0xffcd8d,'neon')
  }
  b.cylinder(-1.023,1.716,.352,.018,1.027,chrome,'alloy')
  b.box(-1.021,1.561,.362,.393,.754,.025,cream,'wood',.01)
  b.label('fruit',-1.021,1.561,.376,.373,.723,0,'print')
  ribbon(b,[[.812,2.119,.357],[.826,2.058,.388],[.88,1.939,.383],[.932,1.881,.45]],.045,yellow)
  soda(b,.281,.955,.255)
  drink(b,.505,.955,.349,teal,true)
  b.box(.73,1.048,.319,.143,.214,.032,ink,'rubber',.008,[-.153,0,0])
  b.label('code',.73,1.048,.339,.136,.178,[-.153,0,0],'label')
 }
 b.solid(.004,0,2.611,.99,2.31,0,'market')
 b.ao(0,0,3.33,1.397)
}
