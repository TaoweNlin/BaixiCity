// One in-world film campaign. The car, typography, skyline and all motion
// are authored as paths (the LED mask is evaluated at native resolution).
import {drawOnce,decalText,TAU,seeded} from '../../library/kit.js'
import {NativeSurface} from '../../library/native-surface.js'
const ivory='#fff7d9',flame='#ff5726',gold='#ffc33f',navy='#111847',deep='#090f2c',mint='#51eede',blue='#3847b5'
function firstRun(g,W,H){
 const random=seeded(5882)
 const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const label=(text,x,y,w,size,c)=>decalText(g,text,x,y,size,c,w,900,'Arial')
 const path=(d,c)=>{g.fillStyle=c;g.fill(new Path2D(d))}
 const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=c;g.fill()}
 const grad=(x,y,X,Y,...colors)=>{
    const q=g.createLinearGradient(x,y,X,Y)
    colors.forEach((c,k)=>q.addColorStop(k/(colors.length-1),c));return q
 }
 box(0,0,W,H,grad(0,14,1910,H,navy,blue,'#fd4192',flame))
 dot(463,314,352,grad(0,22,0,390,'#fff897','#ff8f36','#fe307e'))
 path('M0 347L268 215L527 348L693 203L1242 385L1280 512H0',navy)
 for(let k=0;k<36;k++){
   const y=119+random()*210,x=k*34-11
   box(x,y,24+random()*16,388,k%4===1?'#28419e':'#27265f')
   box(x+4,y-16,11,26,blue)
   for(let i=0;i<32;i++)if(random()>.38)box(x+(i%3)*8,y+Math.floor(i/3)*13,4,7,k%3?mint:gold)
 }
 for(let j=0;j<33;j++){
   const x=random()*W,y=random()*H
   g.save();g.translate(x,y);g.rotate(-.189)
   box(-19,0,54+random()*314,random()*5.5,j%2?ivory:flame)
   g.restore()
 }
 path('M0 371L808 334L1246 442L1943 367L2210 584H0',deep)
 path('M48 392L937 386L329 429Z',gold)
 path('M15 451L1175 405L1138 417L533 448Z',mint)
 g.save()
 g.translate(115,28);g.rotate(-.042)
 // Side elevation of a fictional fastback, with a long rear haunch.
 path('M42 259L129 220L271 203L369 141Q409 115 565 134L640 159L780 242L895 257L919 296L903 354L851 367L62 366L4 335Z',navy)
 path('M4 312L23 269L173 223L294 211L386 147Q468 108 604 160L736 226L811 234L872 255L879 286L900 316L859 345H43Z',grad(442,156,418,341,'#fff5c8','#ff902a','#ef243a','#b91652'))
 path('M302 220L391 155Q462 132 557 148L573 205Z',deep)
 path('M409 157L347 209L448 204L534 145Z',mint)
 path('M345 212L464 197L524 149L492 145L408 173Z',blue)
 path('M573 153L599 161L693 209L586 206Z',navy)
 path('M39 268L192 238L217 242L161 274L52 281Z',ivory)
 path('M31 295L184 286L149 328L23 320Z',navy)
 path('M620 253L684 217L847 242L791 262Z',navy)
 path('M704 235L831 241L799 249L677 245Z',flame)
 path('M334 244L602 209L531 233L492 289Z',ivory)
 path('M377 275L493 289L467 320L413 291Z',mint)
 for(const x of [231,714]){
   g.save();g.translate(x,338)
   dot(0,0,88,deep);dot(0,0,68,'#708fbc');dot(0,0,64,navy)
   dot(0,0,48,'#ed602a');dot(0,0,42,deep)
   for(let j=0;j<12;j++){
      g.rotate(TAU/12)
      path('M-5 0L-11 33L-4 62L4 62L0 32L6 3Z','#c3e5ff')
   }
   dot(0,0,16,navy);dot(0,0,8,gold)
   g.restore()
 }
 path('M175 259L-173 279L132 269Z',mint)
 path('M798 226L1329 173L822 242Z',gold)
 path('M818 242L1367 213L825 258Z',ivory)
 label('07',420,308,134,96,navy)
 g.restore()
 // The condensed second field sits on the planar part of the facade.
 g.save();g.translate(1142,60);g.transform(1,-.041,-.177,1,0,0)
 box(-25,9,643,49,navy)
 label('A   B A I X I    P I C T U R E',300,34,521,29,mint)
 label('逆风海岸',322,187,721,173,navy)
 label('逆风海岸',313,173,721,173,ivory)
 box(-29,283,728,10,gold)
 label('COASTLINE     /     SEVEN',314,340,676,47,ivory)
 g.restore()
 for(let j=0;j<5;j++){
    const q=1859+j*46
    g.save();g.translate(q,77);g.rotate(.29)
    box(0,0,18,351,j===2?gold:ivory)
    g.restore()
 }
 label('帆 下 影 城    •    正 在 热 映',494,51,647,43,navy)
}
import {typeset} from '../../../assets/street/print.js'
let screen
export function projection(){
 if(screen)return screen
 if(typeof document==='undefined'&&!typeset())return new NativeSurface({name:'screen'})
 const graphic=drawOnce('film.coastline',2048,512,firstRun,{bright:1.14})
 screen=new NativeSurface({name:'帆下影城 · 弧面放映'})
 screen.userData.bxEstuarySurface={id:'north.film',textures:[graphic.map],wgsl:/* wgsl */`
 fn architecture(i:SurfaceIn)->Surface{
   var s=newSurface(i);
   let u=i.uv;
   let t=frame.clock.x;
   let pixel=vec2f(981.,246.);
   let art=textureSample(tex0,edge,u).rgb;
   let size=max(fwidth(u*pixel),vec2f(.002));
   let focus=1.-smoothstep(.329,1.13,max(size.x,size.y));
   let cell=abs(fract(u*pixel)-.5);
   let coarse=1.-smoothstep(.278,.526,max(cell.x,cell.y));
   let glint=pow(max(0.,cos(6.283*(u.x*.89-u.y*.116+t*.142))),25.);
   let ripple=pow(max(0.,cos(6.283*(u.x*2.7+u.y*.13+1.944*t))),23.);
   let lamp=smoothstep(.28,.77,art.r)*smoothstep(.14,.6,art.g);
   let gleam=(.095*glint+.317*ripple*step(u.x,.49))*lamp;
   let image=art*(1.043+.31*glint)+vec3f(.552,.881,1.42)*gleam;
   s.albedo=vec3f(.017,.022,.039);
   s.emission=image*(1.07+.241*coarse*focus)*mix(1.327,1.04,frame.clock.y);
   s.roughness=.241;
   s.metallic=.376;
   return s;
 }`}
 return screen
}
