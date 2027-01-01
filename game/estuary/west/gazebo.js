import {ground} from '../plan.js'
import {Panels,bar,pi,tau,signs,samples,lineRun,white,pale,porcelain,carbon,deep,silver,
      steel,ink,lemon,foam,turquoise,orange,honey,cedar} from './envelope.js'
import {cycle} from './courts.js'
import {badge} from './art.js'

const pine=0x035f61,tea=0x4baa67,brass=0xedb768
function pavilion(f,dy,lod){
 const g=new Panels(f),shell=g.mat('paint'),lens=g.mat('glass')
 const n=lod===2?20:lod?32:64
 const paving=g.mat('stone')
 const rim=(j,k,y=.032)=>{
   const a=j*tau/n,x=4.716*k*Math.cos(a),z=-3.739*k*Math.sin(a)
   return [x,dy(x,z)+y,z]
 }
 for(let j=0;j<n;j++){
   for(const [a,c,t] of [[.319,1,j%2?0xe0d6b9:0xd7ceae],[.94,.965,brass]]){
     if(lod===2&&a>.9)continue
     const y=a>.9?.055:.032
     paving.face(rim(j,c,y),rim(j+1,c,y),rim(j+1,a,y),rim(j,a,y),t)
   }
   paving.face(rim(j,.319),rim(j+1,.319),[0,.032,0],null,0xafa995)
 }
 const pt=(t,r,off=0)=>{
    const a=tau*t,u=Math.cos(a),v=-Math.sin(a)
    return [4.887*u*r,4.627-.91*r+.333*Math.cos(2*a-.95)*r+.272*Math.cos(3*a)*r+off,3.824*v*r]
 }
 for(let j=0;j<n;j++){
    const t=j/n,q=(j+1)/n
    const tint=Math.floor(j*16/n)%4===1?0xe1eceb:0xfffbef
    shell.face(pt(t,1),pt(q,1),pt(q,.398),pt(t,.398),tint)
    shell.face(pt(t,.398,-.208),pt(q,.398,-.208),pt(q,1,-.208),pt(t,1,-.208),pale)
    shell.face(pt(t,1,-.209),pt(q,1,-.209),pt(q,1,.001),pt(t,1,.001),pine)
    shell.face(pt(q,.398,-.211),pt(t,.398,-.211),pt(t,.398,.015),pt(q,.398,.015),brass)
    lens.face(pt(t,.398),pt(q,.398),[0,4.742,0],null,0x49abb5)
    lens.face(pt(q,.398,-.085),pt(t,.398,-.085),[0,4.651,0],null,0x96daca)
    if(lod===2)continue
    shell.face(pt(t,1.002,-.163),pt(q,1.002,-.163),pt(q,1.002,-.101),pt(t,1.002,-.101),brass)
    if(!lod){
       const a=pt(t,.481,-.3),b=pt(t,.997,-.299)
       bar(f,a,b,.049,honey,'wood')
       bar(f,pt(t,.397,.029),pt(t,1,.027),.021,white)
    }
    if(j%(n/8)===0){
       bar(f,pt(t,.405,.026),[0,4.752,0],.025,pine,'metal')
       if(!lod)f.rod(...pt(t,.689,-.312),.119,.034,0xffdda1,'lit')
    }
 }
 f.solid(0,0,7.161,5.493,.953,3.41,'roof')
 for(const u of signs)for(const s of signs){
   const x=u*3.056,z=s*1.94,y=dy(x,z)
   f.solid(x,z,.318,.34,3.626-y,y,'column')
   f.box(x,(y+2.644)/2,z,.169,2.644-y,.171,steel,'metal')
   f.rod(x,y+.113,z,.249,.386,porcelain,'stone')
   const a=Math.atan2(-z/3.824,x/4.887)/tau
   bar(f,[x,2.521,z],pt(a,.884,-.192),.094,pine,'metal')
   bar(f,[x,2.161,z],pt(a,.486,-.169),.067,brass,'metal')
   if(lod===2)continue
   f.rod(x,2.642,z,.132,.175,brass,'paint')
   for(const k of signs)f.box(x+k*.1,(y+2.59)/2,z,.031,2.59-y,.134,honey,'wood')
   if(s<0)for(let k=1;k<=5;k++){
      const X=x-u*k*.181,Z=z-k*.128
      const bottom=dy(X,Z),top=pt(Math.atan2(-Z/3.824,X/4.887)/tau,.9,-.42)[1]
      f.box(X,(bottom+top)*.5,Z,.083,top-bottom,.15,honey,'wood',u*.316)
   }
 }
 for(const j of [-1,0,1]){
   const x=j*1.548,z=-1.681+.184*j*j,h=dy(x,z),p=f.at(x,h,z,-.186*j)
   p.solid(0,0,1.448,.588,.786,0,'bench')
   p.box(0,.137,0,1.32,.476,.426,white,'stone')
   p.box(0,.428,0,1.459,.075,.536,honey,'wood')
   if(lod<2)p.box(0,.584,-.231,1.441,.389,.069,cedar,'wood',0,0,-.116)
 }
 const table=f.at(.378,dy(.378,-.298),-.298)
 table.solid(0,0,.875,.875,.78,0,'table')
 table.rod(0,.379,0,.109,.755,pine,'metal')
 table.rod(0,.723,0,.465,.086,honey,'wood',0,0,!lod)
 if(!lod)for(const s of signs){
    table.rod(s*.212,.841,-.062,.066,.148,white,'ceramic')
    table.rod(s*.212,.923,-.062,.057,.017,0xa28d42,'paint')
 }
 f.anchor('light',0,3.349,0,0,{power:6.1,fixture:'canopy',reach:4.6,color:0xffdc8b})
 g.close()
}

function teaBikes(f,dy,lod){
 const g=new Panels(f),roof=g.mat('paint')
 const pt=(a,v,z=0)=>[(a-.5)*9.934,3.423-.599*v+.128*Math.sin(1.75*pi*a)+.131*Math.sin(pi*v)+z,(.5-v)*3.917]
 const n=lod===2?5:lod?10:20
 for(let k=0;k<5;k++){
    roof.grid(n/5,lod?2:5,(u,v)=>pt((u+k)/5,v),k===1||k===4?tea:white)
    roof.grid(n/5,2,(u,v)=>pt((u+k)/5,v,-.127),pale,true)
 }
 for(const v of [0,1])for(let j=0;j<n;j++){
   const a=(v?j+1:j)/n,t=(v?j:j+1)/n
   roof.face(pt(a,v,-.131),pt(t,v,-.131),pt(t,v,.016),pt(a,v,.016),v?pine:brass)
 }
 for(const s of signs){
    const x=s*4.129,z=-1.339,y=dy(x,z)
    const a=x/9.934+.5
    f.solid(x,z,.31,.293,2.978-y,y,'column')
    bar(f,[x,y,z],pt(a,.843,-.079),.091,pine,'metal')
    bar(f,[x,1.962,z],pt(a,.127,-.102),.076,silver)
 }
 f.solid(0,-.11,8.11,2.03,1.673,-.301,'bikes')
 f.solid(0,0,9.891,3.882,.319,2.749,'roof')
 for(const v of [0,1])for(const j of [-1,0,1]){
   const x=j*2.49+.28*v,z=-.688+1.182*v,y=dy(x,z)
   const b=f.at(x,y,z,v===0?pi:0)
   b.box(-.051,.004,0,2.094,.084,.886,steel,'metal',0,0,v?.196:-.196)
   if(lod===2)continue
   b.box(.574,.239,0,.422,.421,.107,pine,'paint')
   if(lod===1&&(v+j)%2===0||v===1&&j===1)continue
   cycle(b.at(0,.046,0),lod,[lemon,orange,pine,turquoise,tea,white][j+1+v*3])
 }
 const x=3.522,z=1.116,y=dy(x,z)
 const p=f.at(x,y,z,-.239)
 p.solid(0,0,.417,.513,1.281,0,'bollard')
 if(lod<2){
   badge(f,'cycle',.264,2.779,1.769,2.316,.567,pine)
   for(const side of signs)f.box(.264+side*.916,3.212,1.774,.049,.364,.054,pine,'metal')
   p.box(0,.602,0,.386,1.331,.451,porcelain,'metal')
   p.box(0,1.167,.233,.303,.216,.023,pine,'coat')
   p.box(0,1.192,.253,.186,.084,.017,foam,'lit')
 }
 g.close()
}
const map={'茶坞自行车棚':teaBikes,'松亭':pavilion}
export function gazebo(b,item,lod){
 const fn=map[item.name]
 if(!fn)return false
 const dy=(x,z)=>ground(x+item.x,z+item.z)-item.y
 fn(b.at(item.x,0,item.z),dy,lod)
 return true
}
