import {drawOnce} from './ink.js'
import {decalText as text} from '../../library/kit.js'
import {Walk,P,T,sin,abs,scale,stone,satin,tube,blue,white,orange,navy,aqua,bronze} from './form.js'
import {wing} from './sail.js'
import {cutGlass,vitrines,door,letters,storefrontSigns} from './retail.js'
import {oceanScreen} from './mural.js'
import {festival} from './flags.js'
import {highGallery,sill} from './eaves.js'
import {diningDoor,overlook,roofPark} from './terrace.js'

let concertArt
export function concert(){
 return concertArt??=drawOnce('Estuary / Waveform',1536,288,(g,W,H)=>{
   const sweep=g.createLinearGradient(0,0,W,H)
   for(const [p,c]of [[0,'#ff3516'],[.35,'#ff1969'],[.63,'#3624e3'],[1,'#0095fe']])sweep.addColorStop(p,c)
   g.fillStyle=sweep;g.fillRect(0,0,W,H)
   for(let i=0;i<24;i++){
    g.beginPath();g.moveTo(0,12+i*4)
    g.bezierCurveTo(570,430-i*5,810,-120+i*5,W,206+i*4)
    g.strokeStyle=i%4===0?'#ecfffb45':'#fff2cc20'
    g.lineWidth=i%4===0?3:2;g.stroke()
   }
   g.fillStyle='#ffed79'
   g.beginPath();g.arc(182,140,97,0,T);g.fill()
   g.fillStyle='#fe3174'
   for(let i=0;i<7;i++){const h=35+63*sin(1.13*i)**2;g.fillRect(123+17*i,143-h*.5,11,h)}
   text(g,'潮 音 季',577,135,157,'#fff',515,900)
   text(g,'MUSIC AT THE BAY',1134,124,61,'#f2fffa',533,900,'Arial')
   text(g,'N O R T H   /   橙 翼 北 座',1121,212,35,'#4efcff',514)
   g.fillStyle='#fff7e5';g.fillRect(307,247,477,4)
 },{bright:2.094})
}

// Lit facade follows the exact footprint instead of a projected plane.
// A pair of deep jambs and support returns close the ends of the screen.
function led(m,w,from,to,y,h,d,mat){
 const far=m.lod===2
 w.panel(m.page(mat),d,y,h,white,from,to,{smooth:true,uv:(u,v)=>[(u-from)/(to-from),v]})
 const edge=m.page(),mull=m.page(satin)
 const thickness=far?.29:.232
 for(const [bottom,x]of [[y-thickness,y],[y+h,y+h+thickness]]){
   w.panel(edge,d+.04,bottom,x-bottom,white,from,to)
   if(!far){
     w.band(mull,.034,bottom,d+.04,bottom,navy,from,to)
     w.band(edge,d+.04,x,.025,x,white,from,to)
     w.panel(m.page(tube),d+.051,bottom+.056,.049,aqua,from,to)
   }
 }
 const low=y-thickness,high=y+h+thickness
 for(const s of [from,to]){
   const a=w.pos(s,.025,low),b=w.pos(s,d,low),c=w.pos(s,d,high),e=w.pos(s,.025,high)
   if(s===from)mull.quad(a,b,c,e,navy)
   else mull.quad(b,a,e,c,navy)
   w.base(m.b,s,d).box(0,y+h/2,0,.286,h+thickness*2-.057,.28,white,'coat')
 }
}
export function arcBand(m,w,y,depth,width,col=white,from=0,to=w.L,returnColour=0x679cb2){
 const band=m.page()
 if(m.lod===2){
   w.panel(band,.28,y,width,col,from,to)
   return
 }
 w.profile(band,[[.0,y],[depth-.073,y,returnColour],[depth,y+.083,col],
       [depth,y+width-.044,col],[depth-.073,y+width,col],[0,y+width,col]],from,to)
 if(m.lod===0)w.panel(m.page(tube),depth+.012,y+.105,.057,aqua,from,to)
}
export function gallery(m,w,entry,bayCount,north,title){
 const {b,lod}=m,step=w.L/bayCount
 const doorAt=s=>abs(w.delta(s,entry))<5.6
 const satinPage=m.page(satin)
 const head=5.23
 if(lod===2){
    cutGlass(m,w,0,0,head,1,2.6,0x358ba5)
    return
 }
 w.panel(m.page(stone),.0,.0,.33,0x375461)
 vitrines(m,w,.33,head-.33,bayCount)
 arcBand(m,w,5.18,1.48,.462)
 if(lod===0){
   w.panel(satinPage,.053,3.889,1.215,0x183748)
   storefrontSigns(m,w,4.042,.89,bayCount,.103,j=>doorAt((j+.5)*step))
   w.panel(m.page(tube),.13,3.859,.052,0xffffc5)
 }
 for(let i=0;i<bayCount;i++){
   const s=i*step
   if(doorAt(s))continue
   const frame=w.base(b,s,.064)
   frame.box(0,2.61,.082,.203,5.2,.26,white,'coat')
   if(lod)continue
   frame.box(0,2.77,.224,.084,4.15,.067,i%2?blue:bronze,'metal')
   frame.box(0,.246,.057,.315,.492,.423,navy,'stone')
   const u=s+step*.5
   if(!doorAt(u)){
    const arch=w.base(b,u,.119)
    const left=w.frame(u-1.104),right=w.frame(u+1.104)
    if(i%2&&left.u*right.u+left.v*right.v>.882){
      door(arch,1.887,0,0x1b3a57,0xffedac,3.16,0)
    }else if(i%4===0){
      arch.box(0,3.616,.869,step*.733,.102,1.832,i%8?orange:blue,'canvas',0,0,.115)
      arch.box(0,3.391,1.782,step*.717,.24,.064,white,'coat')
      for(const k of [-1,1])arch.line([k*(step*.31),3.511,1.64],[k*(step*.31),3.876,.029],.043,navy)
    }
    for(const k of [-1,1]){
      const q=w.base(b,u+k*step*.25,.047)
      q.box(0,2.05,0,.063,3.78,.092,navy,'coat')
    }
   }
   if(i%3===0){
     const fin=w.base(b,s,.139)
     const q=[.218,3.241,.313]
     fin.line([0,.191,.037],q,.134,white)
     fin.line(q,[.992,5.237,1.012],.123,white)
     fin.line(q,[-1.017,5.246,1.023],.108,white)
   }
 }
 const portal=w.base(b,entry,.232)
 door(portal,4.317,.0,navy,orange,3.786,lod)
 portal.box(0,4.056,.84,7.7,.231,2.08,white,'coat')
 portal.box(0,3.923,1.83,7.61,.056,.069,0x87edff,'neon')
 portal.box(0,4.602,.325,7.6,.973,.256,navy,'coat')
 letters(portal,title||(north?'橙翼北座':'虎鲸百货'),0,4.609,.524,4.893,.68,white,.108,lod)
 for(const k of [-1,1]){
   const pier=w.base(b,entry+3.228*k,.191)
   pier.box(0,2.219,.128,.412,4.417,.476,white,'coat')
   if(!lod){
    pier.box(0,2.22,.384,.159,3.462,.044,orange,'lit')
    pier.box(-.266*k,.302,.265,.18,.57,.169,navy,'metal')
   }
 }
}
function curtainLine(m,w,from,to,lo,hi,levels,pitch,skip,accent,ceiling){
 const {b,lod}=m
 if(lod===2)return
 const repeats=Math.round(w.L/pitch)
 const count=Math.ceil((to-from)/w.L*repeats)
 const head=(hi-lo)/levels
 for(let j=0;j<count;j+=lod?3:1){
   const s=w.L*j/repeats
   if(skip(s))continue
   const edge=w.base(b,s,.027)
   const major=!(j%4),top=ceiling(s)+.062
   edge.box(0,(top+lo)/2,.061,major?.181:.061,top-lo,major?.353:.133,major?white:0x84b8cb,'metal')
   if(!lod&&major)edge.box(0,(top+lo)/2,.268,.064,top-lo,.046,accent,'lit')
 }
 for(let f=1;f<levels;f++){
   const y=lo+f*head
   if(lod)w.panel(m.page(),.149,y-.112,.293,white)
   else arcBand(m,w,y-.22,.68,.483)
 }
}
function capStorey(m,w,height,north){
 const {b,lod}=m
 const cx=north?123:118,cz=north?-118:-29
 const insetLoop=scale(w.loop,cx,cz,north?.502:.561,north?.56:.546)
 // At skyline range remove only alternate points on the small inner drum.
 // The outer surveyed rim, billboard and terrace edges stay unchanged.
 const reduced=lod===2?insetLoop.filter(([x,z],j,p)=>{
    if(j%2===0||j===p.length-1)return true
    const [u,v]=p[j-1],[a,c]=p[j+1]
    return abs((x-u)*(c-v)-(z-v)*(a-u))>.166*Math.hypot(a-u,c-v)
 }):insetLoop
 const inset=new Walk(reduced)
 const cap=height+(north?3.81:4.852)
 cutGlass(m,inset,0,height,cap,1,1.96,0x3c85ad)
 const wave=s=>.714+.625*sin(2*T*s/inset.L+.837)
 const hood=s=>cap-.316+wave(s)
 const flange=s=>1.14+.71*wave(s)
 const opts={arcStep:lod===2?7.737:lod?4.964:2.459}
 if(lod===2)inset.profile(m.page(),[[0,cap-.331],[flange,hood,0xc6dded],
    [flange,s=>hood(s)+.451,white],[0,cap+.13,white]],0,inset.L,opts)
 else inset.profile(m.page(),[[0,cap-.33],[.26,cap-.294,navy],
   [flange,hood,0xc9e0e3],[flange,s=>hood(s)+.412,white],
   [s=>flange(s)-.079,s=>hood(s)+.484,white],[0,cap+.13,white]],0,inset.L,opts)
 m.cap(inset.loop,cap+.13,0xdae9ed)
 roofPark(m,w,height,north)
 if(lod===2)return
 const exits=north?[[149.51,-120.4],[103,-111.3]]:[[143.12,-24.3],[99,-22.7]]
 const entries=exits.map(p=>inset.nearest(...p))
 for(const s of entries)diningDoor(m,inset,s,height,true)
 if(!lod){
   const number=Math.round(inset.L/2.179)
   for(let j=0;j<number;j++){
     const s=j*inset.L/number
     if(entries.some(t=>abs(inset.delta(s,t))<1.35))continue
     const q=inset.base(b,s,.058)
     q.box(0,(cap+height)*.5,0,.111,cap-height,.158,white,'coat')
   }
 }
 const local=b.at(cx,cap+.13,cz)
 for(const k of [-1,1]){
    local.box(0,.36,k*6.46,8,.68,6.18,0x629eb8,'glass')
    local.box(0,.108,k*6.46,8.46,.216,6.8,white,'coat')
    if(!lod)for(let j=-3;j<=3;j++)local.box(j,.716,k*6.46,.075,.047,6.22,0xc3d8e2,'coat')
 }
 if(!lod){
   for(let j=0;j<3;j++){
     const x=(j-1)*3.06
     local.box(x,.48,0,2.644,.95,3.067,0xe7e9df,'ribs')
     local.rod(x,.994,0,1.022,.085,0x4a606b,'metal')
     for(let k=0;k<5;k++)local.box(x,1.049,0,2,.037,.045,0xbdd0d4,'metal',k*P/5)
   }
 }
}
function topWings(m,north,y){
 const cap=m.h.h
 // Feet are tied back into the roof slab. Sequential rotations trace
 // the shoreline and leave slots of blue sky between the sails.
 if(north){
    wing(m,137,-96,.794,16,9.75,y,cap-.36)
    wing(m,149,-115,1.468,24,13.4,y,cap,1)
    wing(m,141,-135,2.318,17,10,y,cap-.49)
 }else{
    wing(m,117,4,.52,15.7,9.85,y,cap-.72)
    wing(m,134,-13,1.116,18.9,10.4,y,cap,1)
    wing(m,142,-38,1.56,22,12.73,y,cap-.36)
    wing(m,133,-54,2.234,15.5,9.39,y,cap-.72,1)
 }
}

// Keep the commercial floor plates level behind the developed shell.
export function promenade(m,north){
 const {b,lod,h}=m,w=new Walk(h.outline)
 const entry=w.nearest(...h.entry),lo=5.642,levels=north?3:4
 const roof=north?19.6:24.23
 const from=north?35.74:39.7,to=north?94.8:96.85
 const low=north?9.12:6.718,ht=north?8.257:15.286
 const skip=s=>s>from-.32&&s<to+.32
 gallery(m,w,entry,north?24:28,north)
 if(lod===2)w.panel(m.page(),.014,5.18,.462,white)
 const ceiling=highGallery(m,w,north,lo,roof,levels)
 curtainLine(m,w,0,w.L,lo,roof,levels,north?2.51:2.62,skip,north?0xffb74e:0x87e9ec,ceiling)
 led(m,w,from,to,low,ht,north?1.1:1.642,north?concert():oceanScreen())
 sill(m,w,from,to,low,north)
 overlook(m,w,north,lo,roof,levels)
 if(north)festival(m,w,99.836,4.296,6.461,11.936,1.982,2)
 else {
   festival(m,w,30.83,6.912,6.246,16.797,2.002,0)
   festival(m,w,104.919,4.552,6.965,15.879,2.065,1)
 }
 if(lod===2)m.cap(w.loop,roof,white)
 else{
   m.cap(w.loop,roof+.011,0xf1eddc)
   const sign=w.base(b,north?159.1:176,1.034)
   sign.box(0,roof-4.39,.0,19.23,3.7,.253,navy,'coat')
   sign.box(0,roof-6.307,.018,19.1,.113,.265,orange,'lit')
   letters(sign,north?'橙翼北座':'虎鲸百货',0,roof-4.36,.247,13.19,2.44,0xfff6da,.26,lod)
 }
 capStorey(m,w,roof+.011,north)
 topWings(m,north,roof+.011)
}
