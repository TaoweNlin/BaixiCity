// Vector art for the physical poster cabinets. These canvases are only
// in-memory paint targets. The release does not read any external image.
import {seeded,decalText} from '../library/kit.js'
const P=Math.PI,T=P*2,{cos,sin}=Math
const midnight='#131d45',dark='#102841',cream='#fff4d8',gold='#ffc735',citrus='#ff6834',rose='#fc4783',mint='#61f6e5',sky='#4dcdfd'
function work(w,h,fn){
 const page=document.createElement('canvas')
 page.width=w;page.height=h
 const g=page.getContext('2d'),rnd=seeded(741)
 g.lineJoin='round';g.lineCap='round'
 const gradient=(x,y,X,Y,...colors)=>{
    const fill=g.createLinearGradient(x,y,X,Y)
    colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c))
    return fill
 }
 function rect(x,y,w,h,c,r=0){
   g.fillStyle=c;g.beginPath()
   if(r>0)g.roundRect(x,y,w,h,r)
   else g.rect(x,y,w,h)
   g.fill()
 }
 function circle(x,y,r,c,width=0,t=T,start=0){
    g.beginPath();g.arc(x,y,r,start,t)
    if(width){g.lineWidth=width;g.strokeStyle=c;g.stroke()}else{g.fillStyle=c;g.fill()}
 }
 function path(d,c,stroke=0){
   const p=new Path2D(d)
   if(stroke){g.strokeStyle=c;g.lineWidth=stroke;g.stroke(p)}
   else{g.fillStyle=c;g.fill(p)}
 }
 function turn(x,y,a,k,draw){g.save();g.translate(x,y);g.rotate(a);g.scale(k,k);draw();g.restore()}
 function star(x,y,r,c){
    turn(x,y,.13,r,()=>path('M0 -1Q.05 -.08 1 0Q.06 .09 0 1Q-.063 .09 -1 0Q-.06 -.11 0 -1',c))
 }
 function lines(x,y,R,n,c){
   for(let j=0;j<n;j++)turn(x,y,j*T/n,1,()=>rect(-1.3,R,2.6,j%4?11:24,c))
 }
 fn({page,g,gradient,rect,circle,path,turn,star,lines,rnd,txt:(text,x,y,size,color,width)=>decalText(g,text,x,y,size,color,width,900,'Arial')})
 return page
}
function idol({g,rect,circle,path:p,gradient:mix,turn,star,txt,rnd,lines}){
 rect(0,0,768,1152,mix(0,0,621,1100,'#170956','#3a1976','#c65088'))
 circle(226,433,382,mix(0,115,0,822,'#ff476b','#ff8c35','#ffe46b'))
 lines(226,433,395,112,'#fef5c1')
 circle(226,433,352,'#ffe399',3)
 for(let i=0;i<49;i++){
    const x=rnd()*818,y=rnd()*768,r=rnd()*11+1
    star(x,y,r,i%2?cream:mint)
 }
 for(let j=0;j<8;j++){
    turn(687,372,.371,1,()=>rect(-14-j*22,-488,12,735,j%3?mint:sky))
 }
 for(let i=0;i<24;i++){
    const x=i*34-15,y=611-rnd()*158
    rect(x,y,36,330,i%3?'#202361':'#321c65')
    for(let j=0;j<18;j++)if(rnd()<.71)rect(x+4+(j%3)*9,y+16+Math.floor(j/3)*18,6,9,j%4?gold:mint)
 }
 // Wind-swept ponytail, flyaways and layered fringe of the city's radio host.
 p('M445 216C551 23 714 102 789 183C690 127 636 233 791 297C690 307 609 232 593 231C622 295 657 321 788 369C658 395 570 296 507 258Z',midnight)
 p('M474 186Q560 72 707 138C614 126 658 196 747 263Q632 200 598 202Q661 282 719 302Q632 313 474 186','#066699')
 p('M479 188Q607 57 790 201Q647 123 479 205 M585 214Q734 305 774 281Q734 333 585 214',mint)
 p('M507 175Q602 101 801 112M545 197Q672 307 720 301',sky,4)
 p('M423 161L516 190L494 261L410 218Z',dark)
 p('M441 159L488 174L456 228L428 204Z',citrus)
 p('M344 404C256 412 168 318 187 300Q169 223 308 185C468 131 585 241 572 348Q613 441 566 493Q538 461 532 446L529 551L457 503L341 547Z',midnight)
 p('M271 319Q285 274 402 287L485 403L455 531Q472 584 577 616L433 739L291 651Q343 576 326 507Q258 474 264 458L263 441L244 426L265 399Q260 360 271 319Z',mix(263,393,487,552,'#fff4da','#ffd5bc','#ff8e85'))
 p('M325 502L419 436L451 529L361 593Z','#de6379')
 p('M285 449Q296 445 308 449Q297 457 286 451','#a6395e')
 p('M279 361Q303 329 345 361Q307 357 279 374Z',dark)
 p('M280 376Q298 353 340 369Q304 384 280 376',cream)
 circle(304,368,10,blueInk)
 circle(301,365,4,cream)
 p('M278 343Q309 321 343 339',dark,4)
 p('M243 426L265 399M268 467Q274 488 313 504Q325 509 341 502','#99435d',3)
 p('M523 392L483 507L462 430Q450 516 422 529L423 443L386 510Q415 387 388 338Q386 365 374 393Q369 339 332 301Q304 325 269 309Q267 356 233 375L238 330Q196 332 163 283Q207 283 228 229Q378 102 502 220Q576 287 523 392',mix(261,182,511,402,'#14c4e2','#066295','#11215e'))
 p('M237 254Q282 166 429 205Q312 197 237 254 M246 292Q264 219 395 221Q284 240 246 292 M396 232Q510 220 520 334Q490 276 396 232 M384 296Q418 319 416 422Q402 317 384 296',mint)
 p('M303 234Q181 292 242 371M344 251Q417 293 410 431M386 254Q463 225 522 313',sky,5)
 // Satin headphones and the enamel tuning wheel.
 p('M335 199Q509 127 544 326',dark,29)
 p('M352 190Q490 170 533 306',gold,7)
 turn(478,382,.221,1,()=>{
    rect(-67,-94,144,193,midnight,59)
    rect(36,-77,40,156,cream,18)
    circle(0,0,74,dark)
    circle(0,0,65,'#2e6598')
    circle(0,0,59,mint,7)
    circle(0,0,44,midnight)
    circle(0,0,37,citrus,4)
    p('M-16 18L-7 -21H15L10 -9H3L-4 18ZM10 18L22 -19H27L18 18Z',cream)
 })
 p('M455 449Q607 590 507 724',midnight,12)
 p('M454 447Q607 581 508 724',mint,3)
 p('M337 577Q402 582 504 526L610 560L563 604Q707 638 779 795L761 1077L201 925L146 763Q171 668 257 635L258 574L304 586Z',dark)
 p('M337 586Q416 570 510 528L599 561L501 632L300 706Z',citrus)
 p('M265 590L322 582L340 666L307 686Z',cream)
 p('M548 633Q652 570 796 732L763 984L525 860L405 723Z',mix(485,615,674,749,'#f3ffff','#a8d6f4'))
 p('M519 653L563 636L711 750L669 817L536 754Z',citrus)
 p('M651 705L759 817L743 888L631 793Z',midnight)
 p('M260 634L153 706L138 805L248 862L300 686Z',cream)
 p('M155 709L241 652L257 668L171 788Z',gold)
 p('M193 811L422 628L442 660L265 874Z',blueInk)
 p('M318 681L497 605',cream,7)
 circle(541,697,30,mint)
 circle(541,697,21,midnight)
 circle(541,697,9,cream)
 for(const [x,y,r]of [[193,346,24],[598,549,32],[153,634,43],[656,416,31],[126,202,17],[517,271,21]])star(x,y,r,cream)
 for(let k=0;k<3;k++){
    turn(190+k*25,562,.43,1,()=>rect(-181,0,177,12,k===0?mint:cream))
 }
 txt('B A I X I    R A D I O',233,64,29,cream,376)
 txt('88.7',635,61,52,cream,174)
}
const blueInk='#2160a7'
function capsule(brush,k){
 const {g,rect,circle,path,turn,star,txt,lines,rnd,gradient}=brush
 const palettes=[['#0b3845','#20736a','#ffbf62'],['#f66f4b','#932858','#ffe8b0'],['#10b689','#187445','#ffcb3c'],['#104eb2','#102153','#ff7653'],
   ['#422486','#132450','#f34584'],['#0481a6','#0e4590','#dbef59'],['#19586e','#232652','#fec960'],['#402d64','#152442','#ee6546']]
 const [hi,lo,spot]=palettes[k]
 rect(0,0,512,784,gradient(0,0,412,741,hi,lo))
 circle(272,282,229,spot)
 circle(272,282,211,cream,3)
 lines(272,282,244,82,'#fff3ba')
 for(let j=0;j<13;j++){
    const p=new Path2D()
    for(let i=0;i<=64;i++)p.lineTo(i*8,416+14*j+sin(i*.132+j*.107)*49)
    g.strokeStyle=j%3===0?mint:'#ffffffd3'
    g.lineWidth=3;g.stroke(p)
 }
 const fruit=(x,y,w)=>{
   circle(x,y,w,citrus)
   circle(x,y,w*.881,cream)
   for(let i=0;i<8;i++)turn(x,y,T*i/8,.009*w,()=>path('M6 3L89 6Q94 36 67 59Z',i%3===0?gold:'#ff9a27'))
 }
 turn(257,283,k%2?-.178:.147,1,()=>{
    if(k===0||k===2){
       path('M-119 -122L113 -122L86 173Q14 209 -85 174Z',cream)
       path('M-103 -91H101L78 161Q-7 184 -76 161Z',gradient(0,-70,0,178,k===0?'#563431':'#f2b13e',k===0?'#af6741':'#e46338'))
       for(let i=0;i<9;i++)turn(-70+i%3*66,-86+Math.floor(i/3)*63,rnd(),1,()=>rect(-21,-19,51,51,'#fffcdc88',7))
       rect(-116,-126,232,36,midnight,13)
       rect(56,-219,15,119,hi,4)
       rect(-126,-116,253,19,cream,12)
       path('M-90 5H93L85 105H-85Z',hi)
       circle(0,54,37,spot)
       if(k===2){fruit(92,117,72);fruit(-102,-96,61)}
       else for(const v of [-1,1])turn(v*129,112*v,.56*v,1,()=>{circle(0,0,38,'#784336');path('M-4 -32Q20 -8 0 32',cream,5)})
       path('M-17 54Q-1 21 23 35Q28 66 -5 76Z',cream)
    }else if(k===1){
       for(let j=0;j<5;j++)turn(-67+j*32,96-j*44,.024*j,1,()=>{
          path('M-156 0L41 -47L145 1L-46 53Z',j%2?cream:hi)
          path('M-46 53L145 1V39L-46 96Z',j%2?mint:dark)
          path('M-156 0L-46 53V96L-156 41Z',citrus)
          rect(-31,58,14,24,cream)
       })
       rect(-31,-151,123,36,midnight,9)
       circle(34,-147,41,cream,13)
    }else if(k===4){
       circle(0,0,183,dark)
       for(let i=0;i<18;i++)circle(0,0,81+i*5,i%4?'#345b85':mint,1.7,P*.901+sin(i)*.05,-P*.756)
       circle(0,0,69,rose);circle(0,0,26,gold);circle(0,0,8,cream)
       path('M133 -187L169 -144L143 11L91 74',cream,16)
       rect(70,51,47,44,mint,4)
    }else if(k===5){
       rect(-135,-162,270,319,cream,74)
       rect(-114,-125,228,164,dark,31)
       rect(-93,-93,184,84,sky,15)
       rect(-56,-147,112,25,gold,5)
       rect(-131,51,262,24,hi)
       for(const s of [-1,1]){
         circle(74*s,97,22,citrus);circle(74*s,97,16,cream)
         rect(89*s-12,139,24,44,dark,4)
       }
    }else if(k===6){
       for(const s of [-1,1]){
          g.save();g.scale(s,1)
          path('M0 -82Q96 -162 159 -88L180 126Q101 65 0 148Z',cream)
          path('M22 -40Q76 -97 136 -53M22 -13Q76 -72 136 -26M22 16Q76 -43 136 3M22 47Q76 -12 136 36',hi,7)
          g.restore()
       }
       path('M0 -72V143',gold,5)
       path('M-56 -110L-56 3L-32 -21L-8 4L-8 -90Z',citrus)
    }else{
       rect(-178,-92,356,222,dark,28)
       rect(-178,-97,356,63,cream,24)
       rect(-69,-134,134,78,cream,14)
       rect(99,-126,43,39,midnight,8)
       rect(-43,-128,86,41,midnight,7)
       circle(0,13,118,cream)
       circle(0,13,106,midnight)
       circle(0,13,87,hi);circle(0,13,69,dark);circle(0,13,48,spot)
       circle(-19,-13,23,cream);circle(37,34,9,mint)
       circle(128,-12,13,rose)
    }
 })
 for(let i=0;i<9;i++)star(24+rnd()*466,88+rnd()*387,5+rnd()*23,cream)
 txt('B X    /    0'+(k+1)+'      S E R I E S',248,37,20,cream,398)
}
export function posters(){
 return {music:work(768,1152,idol),retail:Array.from({length:8},(_,k)=>work(512,784,b=>capsule(b,k)))}
}
