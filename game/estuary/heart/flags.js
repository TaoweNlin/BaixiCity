// Printed gradients, overlaid plates and punched dots share a single
// texture. Every sign follows its wall's developed length, even around
// the two tight return radii at the south end of the department store.
import {drawOnce} from './ink.js'
import {T,satin,white,navy} from './form.js'

const prints=[
 ['#ff1874','#ffc21b','#041697','#00bafc','#071275'],
 ['#006aff','#0638c1','#ffce0b','#00f7da','#0033ab'],
 ['#00b6f0','#fef634','#0039bd','#ff3074','#04a5ff'],
 ['#ff7c36','#ffda49','#ed1768','#087eff','#0022aa']
]
let ink
export function posters(){
 if(ink)return ink
 return ink=drawOnce('Estuary / Festival pennants',1024,768,g=>{
   const paint=(path,col)=>{g.fillStyle=col;g.fill(new Path2D(path))}
   const spot=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,T);g.fill()}
   for(const [j,[base,sun,back,surf,low]]of prints.entries()){
     g.save()
     g.translate(j*256,0)
     g.beginPath();g.rect(0,0,256,768);g.clip()
     if(j%2){g.translate(256,0);g.scale(-1,1)}
     g.fillStyle=base;g.fillRect(0,0,256,768)
     spot(34+j*27,184,141,sun)
     for(let k=0;k<10;k++)for(let i=0;i<8;i++){
       if(k+i>10)continue
       spot(241-16*k,13+17*i,1+(11-i-k)*.403,'#fff')
     }
     if(j%2===0){
       paint('M-6 579 L275 201 L299 791 L-6 791Z',back)
       paint('M-5 591 L264 227 L291 291 L-5 681Z','#fff')
       paint('M-19 675 L264 295 L275 324 L-8 722Z',surf)
       paint('M157 801 Q113 538 317 428 L315 837Z',surf)
       paint('M-7 454 Q162 266 273 244 Q145 296 -19 572Z',back)
       paint('M-1 400 Q108 347 201 226 Q142 349 -4 438Z','#fff')
     }else{
       spot(358,457,311,back)
       spot(364,483,253,base)
       spot(350,533,188,'#fff')
       spot(357,529,139,surf)
       paint('M-1 574 Q95 719 242 593 Q144 789 -12 650Z',surf)
       paint('M-18 555 Q107 715 218 575 Q99 673 -14 449Z','#fefaf3')
     }
     paint('M-8 619 Q152 645 277 814 L-8 819Z',low)
     for(const [x,y]of [[62,275],[198,208],[131,382],[209,648],[33,584]]){
       g.save();g.translate(x,y)
       paint('M0 -16 Q.7 -1 11 0 Q.9 .5 0 16 Q-1 1 -11 0 Q-1 -1 0 -16','#fff')
       g.restore()
     }
     for(let n=0;n<3;n++){
       g.save();g.translate(31+n*22,706)
       paint('M0 0 L16 -29 H30 L14 0Z','#fffded')
       g.restore()
     }
     g.restore()
   }
 },{bright:1.966})
}
export function festival(m,w,s,wide,y,h,d,version){
 const from=s-.5*wide,to=s+.5*wide
 const options={smooth:true,uv:(u,v)=>[(version+.019+.962*(u-from)/wide)*.25,.016+.968*v]}
 w.panel(m.page(posters()),d,y,h,white,from,to,options)
 if(m.lod===2)return
 const border=m.page(satin)
 for(const left of [from,to]){
   const a=w.pos(left,.023,y),b=w.pos(left,d,y),c=w.pos(left,d,y+h),e=w.pos(left,.023,y+h)
   if(left===from)border.quad(a,b,c,e,navy)
   else border.quad(b,a,e,c,navy)
   m.pipe(b,c,.095,white,satin,m.lod?4:6)
 }
 w.band(border,.023,y,d,y,0x608aa4,from,to)
 w.band(border,d,y+h,.023,y+h,white,from,to)
 if(!m.lod){
   for(const y0 of [y,y+h])w.panel(border,d+.012,y0-.068,.136,white,from,to)
 }
}
