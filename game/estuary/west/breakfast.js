import {Panels,ellipse,bar,signs,pi,tau,white,pale,steel,carbon,ink,blue,deep,foam,
  turquoise,lemon,honey,cedar,pink,orange,rose} from './envelope.js'
import {board} from './art.js'

// Pleated, scallop-edged dock parasols. The canopy closes around the same
// pole as the terrazzo table; chairs sit back from the retail lane.
function umbrella(b,lod,col,trim){
 const g=new Panels(b)
 const N=lod===2?8:12,ny=lod===2?1:lod?2:4,nx=lod?1:3
 const globes=g.mat('canvas'),seams=g.mat('paint')
 const p=(i,t,k,dy=0)=>{
   const a=tau*(i+t)/N,q=4*t*(1-t),r=.061+(1.674-.087*q)*k
   return [r*Math.cos(a),3.069-.525*k+.117*Math.sin(pi*k)+.034*q*k+dy,r*Math.sin(a)]
 }
 for(let j=0;j<N;j++){
    const color=j%2===0?col:j%3===0?trim:pale
    const above=(u,v)=>p(j,u,v),below=(u,v)=>p(j,u,v,-.036)
    globes.grid(nx,ny,above,color)
    if(lod<2)globes.grid(nx,ny,below,color,true)
    for(let i=0;i<nx;i++){
        const u=i/nx,v=(i+1)/nx
        const curtain=t=>p(j,t,1,-.148-.067*Math.sin(pi*t))
        seams.face(p(j,u,1),p(j,v,1),curtain(v),curtain(u),color)
    }
    if(lod)continue
    bar(b,[0,2.31,0],p(j,0,.527,-.034),.016,steel)
    for(let k=0;k<ny;k++)bar(b,p(j,0,k/ny,-.05),p(j,0,(k+1)/ny,-.05),.019,white)
 }
 b.rod(0,1.541,0,.037,3.072,white,'metal')
 b.rod(0,3.054,0,.113,.096,trim,'paint')
 if(!lod)b.rod(0,2.397,0,.083,.236,carbon,'metal')
 g.close()
}

function icedCup(f,lod,c){
 f.rod(0,.101,0,.067,.194,c,'ceramic')
 f.rod(0,.198,0,.071,.017,white,'paint')
 if(!lod){
   f.rod(0,.096,0,.068,.092,white,'paint')
   f.rod(.018,.254,0,.009,.114,rose,'paint',0,-.133)
   f.box(.008,.101,.071,.056,.032,.01,c,'paint')
 }
}
function cafeChair(f,lod,c){
 f.solid(0,0,.496,.561,.841,0,'seat')
 f.box(0,.433,0,.473,.056,.447,c,'paint')
 if(lod===2){
    f.box(0,.527,-.213,.461,.623,.056,c,'paint')
    f.box(0,.216,0,.138,.462,.138,steel,'metal')
    return
 }
 for(const s of signs){
    bar(f,[s*.211,.003,.202],[s*.172,.443,.157],.022,steel)
    bar(f,[s*.212,.003,-.207],[s*.171,.441,-.16],.022,steel)
    bar(f,[s*.167,.441,-.186],[s*.186,.792,-.238],.022,c,'paint')
 }
 f.box(0,.772,-.238,.47,.16,.062,c,'paint',0,0,-.142)
 if(!lod){
    for(const k of [-1,0,1])f.box(k*.103,.774,-.201,.072,.038,.016,pale,'ceramic',0,0,-.132)
 }
}
export function breakfast(b,lod,side){
 const c=side?rose:blue,t=side?orange:turquoise
 b.solid(0,0,1.136,1.136,.81,0,'table')
 umbrella(b,lod,c,t)
 b.rod(0,.093,0,.341,.178,steel,'metal')
 b.rod(0,.444,0,.087,.612,carbon,'metal')
 b.rod(0,.748,0,.561,.094,honey,'wood',0,0,!lod)
 for(let i=0;i<3;i++){
    const a=i*tau/3+.303
    cafeChair(b.at(.896*Math.sin(a),0,.896*Math.cos(a),a+pi),lod,i===0?c:i===1?t:pale)
 }
 if(lod)return
 b.rod(0,.796,0,.549,.024,pale,'ceramic',0,0,true)
 icedCup(b.at(-.352,.809,.068),lod,orange)
 icedCup(b.at(.161,.809,-.281),lod,t)
 const tray=b.at(.181,.809,.197,-.56)
 tray.box(0,.004,0,.303,.027,.276,deep,'ceramic')
 tray.box(0,.027,0,.276,.016,.24,pale,'ceramic')
 for(let i=0;i<4;i++)tray.put('globe',.001,.069,.05*(i-1.5),.151,.066,.058,i%2?orange:0xcc7a38,'coat',.113,.066)
 for(const s of signs)tray.box(.014,.067,s*.103,.098,.042,.023,s<0?white:lemon,'paint')
}

export function dailyMenu(b,lod,sign,shade){
 b.solid(0,0,.926,.582,1.187,0,'stand')
 if(lod===2){
    b.box(0,.583,0,.854,1.154,.224,shade,'paint')
    return
 }
 for(const s of signs){
   const facing=b.at(0,0,0,s>0?0:pi)
   const slope=-.178
   facing.box(0,.677,.148,.895,.968,.083,honey,'wood',0,0,slope)
   facing.box(0,.657,.209,.818,.879,.031,ink,'metal',0,0,slope)
   board(facing,'menu'+sign,0,.659,.232,.775,.832,0,slope)
   for(const h of signs){
      const x=h*.416
      bar(facing,[x,.005,.309],[x,1.17,.088],.046,cedar,'wood')
      if(!lod)facing.box(x,.029,.313,.098,.061,.099,carbon,'metal')
   }
   facing.box(0,.201,.282,.865,.126,.041,shade,'paint',0,0,slope)
 }
 b.box(0,1.186,0,.976,.081,.114,shade,'paint')
 if(lod)return
 for(const s of signs){
   b.rod(s*.373,1.143,0,.047,.072,steel,'metal',0,pi*.5)
   b.box(.417*s,.439,0,.042,.037,.492,steel,'metal')
 }
}
