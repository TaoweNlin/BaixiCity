import {drawOnce} from '../heart/ink.js'
import * as T from 'three'

// Both flanks are printed from the same developed pattern. U runs from
// the nose to the flukes, V is the angle along a meridian, belly to back.
export const fabrics=[
 ['#15358e','#071952','#101c51','#10e6e6','#ff9228'],
 ['#2bdbd0','#007dab','#163b86','#ffe936','#ff6350'],
 ['#ffb027','#f55a32','#be204a','#fff970','#20d4ff']
]
export function broadcloth(index){
 const [air,sky,dusk,wind,sun]=fabrics[index]
 const mat=drawOnce('白帆 / 鲸翼 '+index,1024,512,c=>{
    const paint=(d,color)=>{
       c.fillStyle=color;c.fill(new Path2D(d))
    }
    const stroke=(d,color,w)=>{
       c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(d))
    }
    const spot=(x,y,w,h,color,a=0)=>{
       c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,Math.PI*2);c.fill()
    }
    const gradient=c.createLinearGradient(0,0,0,469)
    gradient.addColorStop(0,air);gradient.addColorStop(.47,sky);gradient.addColorStop(1,dusk)
    c.fillStyle=gradient;c.fillRect(0,0,1024,512)
    // A sweep of reflected colour behind the dorsal fin.
    paint('M344 -10 C487 152 411 115 516 147 Q709 230 1040 24 L1047 -10Z',air)
    paint('M412 -5 Q556 231 995 -6 L904 -10 Q570 141 474 -11Z',wind)
    paint('M443 -5 Q549 170 832 37 Q552 191 435 -5Z','#fcfffb')
    paint('M530 -10 Q683 152 966 -9Z',sun)
    paint('M588 156 Q853 139 935 15 Q819 174 588 156Z','#f7fffc')
    paint('M1032 96 C800 221 680 292 543 254 Q686 341 1031 155Z',wind)
    paint('M1033 166 Q794 303 602 285 Q807 347 1036 208Z','#f5fffc')
    paint('M997 209 Q871 320 717 306 Q886 357 997 209Z',sun)
    // Cream throat and the characteristic upswept white saddle.
    paint('M-15 296 C45 314 75 359 153 322 C210 298 249 417 517 393 Q673 388 544 317 C624 311 673 337 723 367 Q825 419 1044 341 V540 H-12Z','#fcfbea')
    paint('M199 333 Q347 421 498 408 Q612 397 575 371 C616 422 421 445 199 333Z','#a7eff8')
    c.lineCap='round'
    stroke('M-4 296 C45 316 74 359 153 322 Q162 318 178 325','#0f2350',6.5)
    stroke('M151 316 Q163 309 175 316','#0f2350',5)
    // The large pale eye patch is independent of the bead eye.
    paint('M201 219 C207 173 284 138 345 162 C390 179 340 234 269 243 C223 251 199 242 201 219Z','#fffff7')
    paint('M207 210 C248 128 370 152 358 188 C315 160 271 171 207 210Z','#bdefff')
    spot(145,250,24,20,'#fcffff',-.14)
    spot(142,250,20,17,'#08153a',-.14)
    spot(135,243,7,5,'#f6ffff')
    spot(150,256,3.5,2.3,wind)
    spot(171,281,21,6,sun,-.122)
    for(const [x,y,r]of [[402,207,17],[462,252,9],[887,261,26],[72,145,9]]){
      c.save();c.translate(x,y);c.scale(r,.73*r)
      paint('M0 -1.5 Q.06 -.1 1.1 0 Q.1 .05 0 1.5 Q-.1 .05 -1.1 0 Q-.1 -.1 0 -1.5','#fff')
      c.restore()
    }
    for(let i=0;i<3;i++)for(let j=0;j<5;j++)spot(638+j*23-i*9,194+i*15,.9+j*.68,1+j*.47,'#eaffff')
    // Radial fabric gores and two fine stitch rows.
    for(let i=56;i<1023;i+=84){
       const d='M'+i+' -2q-9 256 0 516'
       stroke(d,'#07184021',2.8);c.setLineDash([3,2]);stroke(d,'#ffffff45',1.1);c.setLineDash([])
    }
    for(let i=0;i<=512;i+=64)stroke('M0 '+i+'H1024','#c4f3ff18',1.2)
 },{unlit:false,bright:1.05})
 mat.roughness=.69;mat.side=T.DoubleSide
 if(mat.emissive&&!mat.emissiveMap){
   mat.emissiveMap=mat.map;mat.emissive.setRGB(.073,.073,.073)
 }
 return mat
}
