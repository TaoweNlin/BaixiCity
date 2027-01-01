import {NativeSurface} from '../../library/native-surface.js'
import {plan,Panels,pi,tau,signs,bar,white,pale,silver,steel,porcelain,ink,carbon,honey,cedar,
 orange,lemon,foam,turquoise,glass,vents} from './envelope.js'
import {mullions,portal,canopy,screen,sill,fins,entry} from './fronts.js'
import {garden,solar,louvers} from './roofkit.js'
import {steppedPlinth} from './hill.js'
import {board,badge} from './art.js'
const mint=0x47bbb1,fir=0x1f695b,tea=0x7ec452,pollen=0xcbea60
let glazing
export function clearGlass(){
 return glazing??=new NativeSurface({name:'街屋 / 橱窗玻璃',transparent:true,depthWrite:false})
}

function sprigs(b,lod){
 // Benches are placed above the uphill retaining course. All branches and
 // foliage share a herb mesh, not one material clone per seedling.
 const p=new Panels(b),leaf=p.mat('green')
 for(const side of signs)for(let row=0;row<3;row++){
   const x=side*(2.628+row*3.009)
   const f=b.at(x,0,.446)
   f.box(0,1.448,0,1.78,.32,8.357,white,'paint')
   f.box(0,1.618,0,1.712,.057,8.278,0x57412d,'wood')
   for(const s of signs){
      f.box(s*.869,1.477,0,.041,.063,8.401,mint,'metal')
      for(const z of [-3.652,0,3.652])f.box(s*.747,1.19,z,.078,.293,.086,carbon,'metal')
   }
   f.box(0,3.432,0,.237,.169,8.716,white,'paint')
   f.box(0,3.341,0,.183,.032,8.541,0xffefcc,'lit')
   const ridge=7.333*Math.round(x/7.333)
   const drop=6.405-Math.abs(x-ridge)*.629-3.394
   for(const s of signs)f.rod(0,3.394+drop*.5,s*3.689,.026,drop,silver,'metal')
   if(lod)continue
   for(let j=0;j<15;j++)for(let k=0;k<3;k++){
     const sx=x+(k-1)*.532,sz=(j-7)*.527+.446
     const a=.75*Math.sin(sx*53+sz*7)
     for(let i=0;i<6;i++){
        const angle=i*tau/6+a,h=1.944+.134*Math.sin(a+.52*i+row*.7),r=.33+(i%2)*.089
        const point=(t,y,s=0)=>[sx+Math.cos(angle)*r*t-Math.sin(angle)*s,y,sz+Math.sin(angle)*r*t+Math.cos(angle)*s]
        const l=point(.635,h,-.114),v=point(1,h-.049),c=point(.635,h,.114)
        const root=point(.04,1.623),spine=point(.611,h+.055)
        const tone=[0x5eaa3c,0xb5ce4d,0x288449,0x78b642,0x94cd55,0x64ad37][(row+j+i)%6]
        for(const [a,b]of [[l,root],[root,c],[c,v],[v,l]]){
           leaf.face(a,b,spine,null,tone);leaf.face(b,a,spine,null,0x43843b)
        }
     }
   }
 }
 p.close()
}

function conservatory(b,h,lod){
 const g=plan(b,h,lod),f=g.door.f.at(0,0,-g.door.z*1.00061)
 // The span is the survey's 22 x 12 m rectangle rotated two degrees.
 const span=g.door.L,run=11.999
 const tip=6.394,eave=4.086,n=3
 const skin=new Panels(f),ceiling=skin.mat('glass'),end=skin.mat('glass')
 g.wall(0,1.174,porcelain,'ceramic')
 g.lip(1.161,1.274,.134,mint)
 if(lod===2){
   g.windows(1.174,eave,1,1.453)
 }else{
   for(let i=0;i<g.sides.length;i++){
      const s=g.sides[i]
      // One clear, single-sided laminate. The backing wall and rows of
      // leaves supply the second plane; there is no stacked glass volume.
      if(s.nz<-.9){
        s.f.box(0,2.623,-.036,s.L,2.957,.081,fir,'ribs')
        const wall=s.f.at(0,0,-.119,pi)
        screen(wall,lod,'grove',0,2.64,.088,3.088,2.314)
        continue
      }
      const n=Math.max(1,Math.round(s.L/1.477))
      for(let j=0;j<n;j++)s.f.plane(s.L*((j+.5)/n-.5),2.634,0,s.L/n,2.929,white,clearGlass())
   }
   f.box(0,1.079,0,span-.194,.142,run-.184,steel,'metal')
   f.box(0,1.164,0,1.488,.027,run-.229,pollen,'paint')
   sprigs(f,lod)
 }
 g.lip(3.992,4.181,.155,pale)
 if(lod<2){
   mullions(g,1.247,4.079,1.485,.109,white)
   g.lip(3.136,3.234,.074,steel,'metal')
   g.lip(1.033,1.133,.079,fir)
 }
 const W=span/n
 for(let j=0;j<n;j++){
   const x=(j-1)*W
   const peak=[x,tip,run*.5]
   const a=[x-W*.5,eave,run*.5],c=[x+W*.5,eave,run*.5]
   end.face(a,c,peak,null,glass)
   end.face([c[0],c[1],-run*.5],[a[0],a[1],-run*.5],[peak[0],tip,-run*.5],null,glass)
   if(lod<2){
     end.face([a[0],a[1],-run*.5],[c[0],c[1],-run*.5],[peak[0],tip,-run*.5],null,0x7dbcb3)
     const fan=f.at(x,2.389,-5.784)
     fan.rod(0,0,0,.621,.142,carbon,'grate',pi*.5)
     fan.rod(0,0,.101,.136,.107,porcelain,'metal',pi*.5)
     for(let blade=0;blade<4;blade++)fan.box(0,0,.091,1.093,.108,.065,silver,'metal',0,blade*pi*.25)
   }
   for(const side of signs){
     const at=(u,v)=>[x+side*W*u*.5,tip-(tip-eave)*u,(.5-v)*run]
     const n2=lod===2?2:8
     for(let i=0;i<n2;i++){
        const v=i/n2,t=(i+1)/n2,dye=[0x73c8bf,0x62b4bd,0x8acbb2,0x3695ab][(i+j+(side>0?1:0))%4]
        const pts=[at(0,v),at(1,v),at(1,t),at(0,t)]
        if(side<0)pts.reverse()
        ceiling.face(...pts,dye)
        if(!lod)ceiling.face(...pts.reverse(),0x93cabc)
     }
     for(const zsign of signs)bar(f,[peak[0],tip,zsign*(run*.5+.043)],[x+side*W*.5,eave,zsign*(run*.5+.043)],.084,white)
     if(lod<2){
       for(let i=1;i<8;i++)bar(f,at(0,i/8),at(1,i/8),.054,pale)
       bar(f,at(.587,0),at(.587,1),.037,white)
       for(const zsign of signs){
         const row=f.at(x,0,zsign*6)
         for(let k=1;k<4;k++){
           const t=k/4
           row.box(side*W*t*.5,eave+(tip-eave)*(1-t)*.5,0,.072,(tip-eave)*(1-t),.137,white,'metal')
         }
       }
     }
   }
   f.box(x,tip+.029,0,.178,.173,run+.227,white,'paint')
   if(lod<2)f.box(x,5.104,-run*.5-.104,.144,2.147,.157,white,'metal')
 }
 portal(g,'seed',fir,4.542,1.577,3.454)
 g.close();skin.close()
}

function processing(b,h,lod){
 const g=plan(b,h,lod),f=g.door.f
 steppedPlinth(g,h,4.285,2.271)
 sill(g,4.285,.438,.401,pale)
 g.windows(4.723,9.479,1,1.942)
 g.deck(9.479,.392,.652,white,'paint',silver)
 g.lip(9.084,9.393,.44,mint)
 portal(g,'tea',fir,6.265,1.457,3.632)
 screen(f,lod,'grove',-5.797,6.92,.44,6.417,3.758)
 if(lod<2){
   mullions(g,4.723,9.115,1.942,.191)
   for(const s of g.sides){
      if(s.nx<-.86)louvers(s.f,lod,0,7.152,s.L-2,3.765,white,.737)
      if(s.nz<-.8){
        fins(s.f,lod,-8.961,6.814,11.476,3.443,.424,steel,.483)
        screen(s.f,lod,'tea',5.374,6.773,.535,9.869,2.312)
      }
   }
 }
 // Broken north light: three factory roof lights with raised ridge chevrons.
 const k=g.mat('paint')
 const angle=Math.atan2(-g.door.v,g.door.u)
 const local=(u,y,v)=>[u*Math.cos(angle)+v*Math.sin(angle),y,-u*Math.sin(angle)+v*Math.cos(angle)]
 for(let i=0;i<3;i++){
    const x=-12.62+8.119*i
    const edge=sign=>{
       const z=sign*7.543
       return [local(x-3.71,9.806,z),local(x+1.859,12.839,z),local(x+3.678,9.806,z)]
    }
    const [a,c,d]=edge(1),[e,h0,j]=edge(-1)
    k.face(a,d,c,null,pale);k.face(j,e,h0,null,pale)
    k.face(a,c,h0,e,0x66bcc4);k.face(c,d,j,h0,white)
    if(lod<2){
       bar(g.b,c,h0,.097,white)
       for(let i=0;i<7;i++){
         const z=7.552*(i-3)/3
         bar(g.b,local(x-3.71,9.893,z),local(x+1.86,12.914,z),.056,white)
         bar(g.b,local(x+1.86,12.914,z),local(x+3.678,9.861,z),.054,fir)
       }
    }
 }
 if(lod<2){
   for(const x of [8.771,11.771,14.771]){
      const p=g.b.at(x,9.841,-4.691)
      p.rod(0,1.059,0,1.31,2.15,white,'metal',0,0,!lod)
      p.rod(0,1.212,0,1.342,.249,mint,'paint',0,0,!lod)
      p.rod(0,2.267,0,1.327,.263,fir,'metal',0,0,!lod)
      p.rod(0,2.529,0,.567,.378,silver,'metal')
   }
   vents(g.b,11.711,9.851,-.691,4.717,1.793,!lod)
 }
 g.close()
}
function aroma(b,h,lod){
 const g=plan(b,h,lod)
 steppedPlinth(g,h,3.979,1.635)
 g.deck(3.979,.327,.59,white,'paint',0xb8cab8)
 g.lip(3.734,3.877,.379,fir)
 portal(g,'aroma',tea,4.167,1.164,3.462)
 for(const s of g.sides){
    if(Math.abs(s.nx)>.87&&s.L>6.63&&lod<2)louvers(s.f,lod,0,2.887,s.L-1.248,1.827,honey,.447,.51,s.nx*.65)
 }
 if(lod<2){
   solar(g.b,lod,0,4.278,-2.7,7.963,7.214,4,-.054)
   garden(g,0,4.301,5.333,4.877,1.268,white,13)
 }
 g.close()
}
const glasshouses={'雾光育苗温室':conservatory,'浅坂茶叶研制所':processing,'茶香实验室':aroma}
export function teaHouse(b,h,lod){
 const draw=glasshouses[h.name]
 if(!draw)return false
 draw(b,h,lod);return true
}
