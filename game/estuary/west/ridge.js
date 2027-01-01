import {Build} from '../../library/kit.js'
import {ground} from '../plan.js'
import {Panels,ellipse,bar,pi,tau,signs,pale,white,porcelain,silver,steel,carbon,ink,
       deep,foam,honey,cedar,lemon,pink,orange} from './envelope.js'
import {board,badge} from './art.js'
import {teaCover} from './plantation.js'
import {rosette} from './harbor-garden.js'

const fir=0x12565c,spring=0x6cba58,tea=0x49a575,reed=0xf5be78,gold=0xffce67
const cast=0x374452,rock=0x9aafae,sand=0xe4d3b7
function place(b,x,z,yaw=0){
 const c=Math.cos(yaw),s=Math.sin(yaw),y=ground(x,z)
 return {f:b.at(x,y,z,yaw),floor:(u,v)=>ground(x+u*c+v*s,z+v*c-u*s)-y}
}

function trestle({f,floor},lod,w,d,top,tint){
 f.solid(0,0,w,d,top+.547,-.281,'stand')
 f.box(0,top-.04,0,w,.082,d,honey,'wood')
 for(const a of signs){
   const x=(w*.5-.148)*a
   for(const h of signs){
      const z=(d*.5-.083)*h,y=floor(x,z)-.019
      f.box(x,(top+y)*.5,z,.096,top-y,.093,tint,'metal')
      if(!lod)f.box(x,y+.067,z,.113,.174,.108,silver,'metal')
   }
   if(lod===2)continue
   f.box(0,top-.142,(d*.5-.021)*a,w-.021,.131,.067,tint,'metal')
   if(!lod){
      f.box(x,top-.565,0,.106,.079,d,silver,'metal')
      bar(f,[x,top-.539,-d*.438],[x,top-.139,d*.438],.024,steel)
   }
 }
}

// The bamboo trays show successive drying stages. The table is level and
// its legs are fitted to the measured grade at each individual foot.
function drying(b,lod,x,z,a,stage){
 const site=place(b,x,z,a),{f}=site
 const w=4.64,d=2.194,top=1.071
 trestle(site,lod,w,d,top,fir)
 const g=new Panels(f)
 for(let i=0;i<4;i++)for(const j of signs){
    const X=(i-1.5)*1.113,Z=.517*j
    const r=lod===2?6:lod?9:18
    const edge=rad=>ellipse(X,Z,rad,rad,r)
    const lip=edge(.494),bed=edge(.446),y=top+.129
    const tint=[0xa6d23f,0x65a938,0x8f931e,0x705536,0x774521,0xb2844a][stage+i]
    g.sweep(edge(.459),top,lip,y,cedar,'wood')
    if(lod===2){
       g.cap(lip,y,tint,'green')
       continue
    }
    g.sweep(lip,y,bed,y,reed,'wood')
    g.cap(bed,y-.01,tint,teaCover())
    if(lod)continue
    g.sweep(edge(.49),top+.082,edge(.491),top+.102,lemon,'paint')
    for(let k=0;k<9;k++){
       const v=k*2.412+stage*1.503
       const u=X+.277*Math.cos(v),p=Z+.277*Math.sin(v)
       const leaf=g.mat('green'),C=(k%3===0)?0xb2bd57:tint
       const A=[u-.031,y-.017,p-.068],B=[u+.081,y-.015,p+.044]
       const P=[u+.071,y+.07+.036*Math.sin(v*6.23),p-.016]
       const D=[u-.069,y-.013,p+.059]
       leaf.face(A,D,P,null,C);leaf.face(D,B,P,null,C)
    }
 }
 if(lod<2){
    board(f,stage?'aroma':'tea',0,top-.168,d*.5+.034,1.244,.303)
    f.box(0,top-.168,d*.5+.002,1.337,.363,.043,pale,'ceramic')
 }
 g.close()
}
function nursery(b,lod,x,z,a,seed){
 const site=place(b,x,z,a),{f,floor}=site
 const top=.743,w=4.828,d=1.264
 const g=new Panels(f)
 trestle(site,lod,w,d,top,tea)
 const leaf=g.mat('green')
 for(let j=0;j<2;j++){
    const X=(j-.5)*2.354
    f.box(X,top+.071,0,2.267,.142,1.185,0xf8f7e2,'ceramic')
    if(lod===2){
       f.box(X,top+.176,0,2.174,.233,1.066,spring,'green')
       continue
    }
    f.box(X,top+.143,0,2.162,.035,1.088,0x5e4330,'wood')
    for(let k=0;k<5;k++)for(const side of signs){
       const u=X+(k-2)*.404,v=side*.262
       const palette=(seed+j+k)*2+side
       rosette(leaf,u,top+.16,v,.273+.065*Math.sin(palette),palette,lod,false)
       if(!lod){
          f.box(u,top+.241,v+.153,.025,.181,.014,carbon,'metal',0,0,.19)
          f.box(u,top+.332,v+.176,.122,.076,.012,k<2?lemon:white,'paint',0,0,.19)
       }
    }
 }
 const sunshade=g.mat('canvas')
 const pc=(u,v,dh=0)=>{
   const t=(u-.5)*4.955,s=(.5-v)*1.968
   return [t,2.479+.504*Math.sin(v*pi*.915)+.047*Math.cos(2*pi*u)+dh,s-.031]
 }
 const ribs=lod===2?3:7
 for(let j=0;j<ribs;j++){
    const draw=(a,c,dh)=>pc((a+j)/ribs,c,dh)
    const col=j%2===0?0x89bf59:0xeff5be
    sunshade.grid(1,lod?4:10,(u,v)=>draw(u,v,0),col)
    if(lod<2)sunshade.grid(1,lod?4:10,(u,v)=>draw(u,v,-.024),col,true)
 }
 for(const s of signs){
    const u=s*2.333,y=floor(u,-.411)
    f.box(u,1.408+y*.5,-.411,.061,2.816-y,.065,pale,'metal')
    f.box(0,pc(.5,s===-1?1:0)[1]-.015,.973*s-.031,4.954,.124,.059,fir,'paint')
    bar(f,[u,2.261,-.411],[u,2.737,.601],.031,silver)
    if(lod===2)continue
    for(let j=0;j<8;j++)bar(f,pc(s>0?.97:.03,j/8,-.031),pc(s>0?.97:.03,(j+1)/8,-.031),.026,silver)
 }
 if(lod<2)badge(f,seed===3?'jade':'sprout',0,2.463,1.01,1.838,.425,fir)
 g.close()
}

function boxGarden(b,lod,x,z,w,tint,key){
 const {f,floor}=place(b,x,z)
 f.solid(0,0,w,.921,1.246,-.208,'planter')
 f.box(0,.263,0,w,.741,.923,porcelain,'stone')
 f.box(0,.617,0,w+.071,.143,.977,tint,'paint')
 f.box(0,.689,0,w-.162,.041,.814,0x463929,'wood')
 const g=new Panels(f),leaf=g.mat('green')
 const count=Math.round(w/.65)
 if(lod===2)f.box(0,.852,0,w-.249,.415,.773,0x6aa34b,'green')
 else for(let i=0;i<count;i++){
    const u=w*((i+.5)/count-.5)
    rosette(leaf,u,.71,.096*Math.sin(i*1.821),.488-.067*Math.sin(i*2.319),i+key,lod,i%3!==1)
 }
 if(!lod){
    for(let i=0;i<Math.ceil(w);i++){
       const u=(i-(Math.ceil(w)-1)/2)*w/Math.ceil(w)
       f.box(u,.327,.466,w/Math.ceil(w)-.037,.412,.036,pale,'stone')
    }
    f.box(0,.532,.482,w-.22,.043,.061,0xffeaa8,'lit')
 }
 g.close()
}

function post(b,lod,x,z,a,k,col){
 const {f}=place(b,x,z,a)
 f.solid(0,0,.541,.498,2.671,0,'lamp')
 if(lod===2)f.box(0,1.441,0,.19,2.881,.19,col,'paint')
 else{
  f.rod(0,.077,0,.303,.369,rock,'stone')
  f.rod(0,1.357,0,.095,2.645,col,'paint')
 }
 f.anchor('light',0,2.698,0,0,{fixture:'street',color:0xffd59a,power:5.9,reach:5.4})
 if(lod===2)return
 f.rod(0,2.689,0,.189,.444,0xffdb9b,'lit')
 f.rod(0,2.928,0,.26,.076,col,'paint')
 if(!lod){
    for(let j=0;j<6;j++){
       const p=f.at(0,2.68,0,j*pi/3)
       p.box(0,0,.194,.023,.432,.022,col,'metal')
    }
    f.rod(0,2.422,0,.202,.095,gold,'metal')
    f.rod(0,.379,0,.139,.197,gold,'metal')
 }
 if(k)for(const s of signs)badge(f.at(0,0,0,s<0?pi:0),k,0,1.968,.144,1.85,.472,col)
}

// The seam of each landing follows grade. Tile edges never bridge a gap
// over the existing public paving; the central door paths remain open.
function runner(b,lod,x,z,width,depth,tint){
 if(lod===2)return
 const g=new Panels(b),stone=g.mat('stone')
 const m=lod?2:8,n=lod?2:6
 const pt=(s,t,y=.038)=>{
    const X=x+(s-.5)*width,Z=z+(.5-t)*depth
    return [X,ground(X,Z)+y,Z]
 }
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const s=(i+.011)/n,t=(i+.989)/n,u=(j+.023)/m,v=(j+.977)/m
    stone.face(pt(s,u),pt(t,u),pt(t,v),pt(s,v),i===0||i===n-1?tint:(i+j)%3===1?0xf6ebda:0xdeceb3)
 }
 g.close()
}

function orchardPot(b,lod,x,z,col){
 const {f}=place(b,x,z)
 const g=new Panels(f),n=lod?10:18
 f.solid(0,0,1.539,1.539,1.397,-.129,'planter')
 const loop=r=>ellipse(0,0,r,r,n)
 g.sweep(loop(.548),-.143,loop(.782),.698,0xece8e5,'stone')
 g.sweep(loop(.782),.698,loop(.809),.795,col)
 g.cap(loop(.809),.795,0x564738,'wood')
 const m=g.mat('green')
 if(lod<2)for(let i=0;i<6;i++)rosette(m,.452*Math.cos(i*pi/3),.77,.452*Math.sin(i*pi/3),.331,i+7,lod)
 const trunk=[[0,.697,0],[.116,1.337,-.107],[-.076,1.784,.117],[.078,2.501,-.037]]
 for(let j=0;j<3;j++)bar(f,trunk[j],trunk[j+1],.077-.014*j,0x66443b,'wood')
 for(let i=0;i<(lod===2?4:9);i++){
   const t=i*2.39996,s=Math.sin(t),c=Math.cos(t),r=.718-.051*i
   const p=[r*s,1.907+.112*i+.081*Math.cos(i*1.217),r*c]
   if(lod===2)p[1]=2.066+.217*i
   bar(f,trunk[i<4?1:2],p,.043,0x6a5941,'wood')
   const tone=[0x5f863c,0x96b346,0x377e47,0x5c9642][i%4]
   f.put(lod?'globe':'frond',...p,1.126,.667,1.138,tone,'green',.112,t,.158)
   if(lod===2)continue
   for(let j=0;j<(lod?1:5);j++){
      const q=t+j*1.352
      f.put('globe',p[0]+.538*Math.sin(q),p[1]-.114+.122*Math.sin(i+j),p[2]+.536*Math.cos(q),.177,.168,.177,(i+j)%3===1?gold:orange,'coat')
   }
 }
 g.close()
}

export function greenhouseYard(b,lod){
 drying(b,lod,-609.94,-674.42,.061,0)
 drying(b,lod,-603.864,-674.59,.086,2)
 nursery(b,lod,-594.391,-674.487,.045,3)
 nursery(b,lod,-581.612,-674.97,.036,5)
 orchardPot(b,lod,-598.91,-672.77,fir)
 orchardPot(b,lod,-578.064,-673.133,tea)
 post(b,lod,-591.02,-676.334,.379,null,fir)
 post(b,lod,-584.633,-676.438,-.398,null,fir)
 boxGarden(b,lod,-630.863,-669.17,8.921,tea,11)
 boxGarden(b,lod,-564.79,-664.19,8.137,fir,4)
 post(b,lod,-622.87,-669.748,.314,'tea',fir)
 runner(b,lod,-587.846,-675.8,4.315,3.192,tea)
}

export function moonCourt(b,lod){
 orchardPot(b,lod,-465.589,-605.046,deep)
 orchardPot(b,lod,-454.175,-604.836,deep)
 boxGarden(b,lod,-431.519,-604.968,7.878,deep,5)
 boxGarden(b,lod,-443.719,-604.949,6.918,deep,3)
 post(b,lod,-450.742,-604.99,-.342,'bath',deep)
 post(b,lod,-467.625,-604.94,.212,'lodge',deep)
 post(b,lod,-400.735,-606.236,.178,'cafe',cast)
 runner(b,lod,-460,-605.326,5.892,2.748,deep)
}

export function outdoors(town){
 for(const [draw,x,z,r,tag]of [
    [greenhouseYard,-595,-671,43,'新芽晒场'],
    [moonCourt,-436,-605,41,'月池前庭']]){
   const make=lod=>{
      const b=new Build()
      draw(b,lod)
      return b.finish({name:tag+' / '+lod})
   }
   town.store(town.cells.add({id:'qiansaka.'+tag,x,z,y:ground(x,z)+1.17,radius:r,reach:426,high:59,mid:156,base:2,make}))
 }
}
