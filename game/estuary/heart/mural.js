// An original vector campaign for the C-wing led wall. The three source
// canvases are immutable; scan, a tail beat, spray and parallax use GPU time.
import {drawOnce} from './ink.js'
import {seeded,decalText} from '../../library/kit.js'
const T=Math.PI*2
function draw(g,color,desc,stroke=0){
 const p=new Path2D(desc)
 if(stroke){g.lineWidth=stroke;g.strokeStyle=color;g.stroke(p)}
 else {g.fillStyle=color;g.fill(p)}
}
function disc(g,x,y,r,color){
 g.beginPath();g.arc(x,y,r,0,T);g.fillStyle=color;g.fill()
}
function gradient(g,x,y,a,b,...colors){
 const v=g.createLinearGradient(x,y,a,b)
 colors.forEach((c,j)=>v.addColorStop(j/(colors.length-1),c))
 return v
}
function star(g,x,y,r,c='#fff'){
 g.save();g.translate(x,y);g.scale(r,r)
 draw(g,c,'M0 -1 Q.055 -.13 .84 0 Q.05 .11 0 1 Q-.06 .12 -.84 0 Q-.08 -.1 0 -1')
 g.restore()
}
function bubbles(g,seed,count,front){
 const r=seeded(seed)
 for(let i=0;i<count;i++){
  const x=36+r()*1850, y=44+r()*560
  if(front&&x>700&&x<1520&&y<465)continue
  if(front&&((x>1461&&y>482)||(x<364&&y>217&&y<443)))continue
  if(!front&&x<363&&y>280)continue
  const d=2+9*r()**3
  if(r()<.065)star(g,x,y,12+16*r())
  else if(d>6){
   g.beginPath();g.arc(x,y,d,0,T)
   g.lineWidth=2;g.strokeStyle='#edffffa6';g.stroke()
   disc(g,x+d*.42,y-d*.37,d*.23,'#fff')
  }else disc(g,x,y,d,r()<.37?'#fff':'#dcffff80')
 }
}
function water(g){
 g.fillStyle=gradient(g,166,533,1707,4,'#0732d5','#007cff','#00d3ff','#00eff5')
 g.fillRect(0,0,1920,640)
 draw(g,'#0523b9','M0 -10 H477 Q284 281 383 650 H0Z')
 draw(g,'#fa13a7','M-52 -100 H167 Q-45 254 166 757 H12 Q-230 323 -52 -100')
 draw(g,'#ff5c2a','M192 -21 H289 Q53 243 265 732 H218 Q-1 297 192 -21')
 draw(g,'#ffd83f','M302 -4 H345 Q167 213 251 447 Q140 210 302 -4')
 draw(g,'#13ffff','M328 638 C404 193 664 70 933 -31 C677 113 489 301 447 655Z')
 draw(g,'#e2feff','M388 515 Q507 148 824 37 Q537 206 388 515Z')
 draw(g,'#b0faff','M343 478 Q377 140 733 -36 Q375 78 343 478Z')
 const light=g.createRadialGradient(1037,173,8,1061,299,299)
 light.addColorStop(0,'#fffa10');light.addColorStop(.82,'#ffe702');light.addColorStop(1,'#ffc502')
 disc(g,1061,301,285,light)
 g.beginPath();g.arc(1061,301,297,-1.13,.81)
 g.strokeStyle='#ffeca8';g.lineWidth=3;g.stroke()
 draw(g,'#fff82b','M1115 599 L1448 235 1471 239 1184 591Z')
 draw(g,'#ff5c25','M1310 598 L1573 296 1584 322 1380 593Z')
 draw(g,'#02b1eb','M1490 444 Q1762 240 1908 -12 L1980 -20 1975 655 1145 685Z')
 draw(g,'#046be8','M1315 699 Q1680 288 1991 94 L2124 665Z')
 draw(g,'#02f3ed','M1498 758 L2056 90 2098 225 1556 839Z')
 draw(g,'#fff','M1435 722 Q1730 271 2021 194 Q1640 400 1435 722Z')
 draw(g,'#ff7856','M1779 675 Q1847 345 2100 218 L2012 329 1888 700Z')
 // Transitional bubbles on the back plane establish the depth of the leap.
 for(let i=0;i<20;i++){
  const x=411+i*14,y=123+i*13
  draw(g,'#ffffff79','M'+x+' '+y+' l32 -84 9 5 -32 84Z')
 }
 bubbles(g,137,206,false)
 for(let i=0;i<4;i++){
  g.beginPath();g.ellipse(1286,251,498+63*i,176+20*i,-.54,2.85,5.64)
  g.lineWidth=i===0?6:2;g.strokeStyle='#e9fffbad';g.stroke()
 }
 draw(g,'#001c7da8','M0 242 L317 242 273 417 -1 417Z')
 decalText(g,'HARBOR',145,295,66,'white',253,900,'Arial')
 decalText(g,'O R C A',145,374,85,'#5efbf9',243,900,'Arial')
 // Keep the corner lockup dark against both the sun disc and the foam.
 draw(g,'#04258bee','M1468 609 L1538 509 H1921 V609Z')
 for(let i=0;i<4;i++)draw(g,i===0?'#ffcd51':'#fff','M'+(1513+i*25)+' 592l38 -63h13l-38 63Z')
 decalText(g,'橙 翼 广 场',1760,562,52,'#fff',223,900)
}
function orca(g){
 // Foreshortened near fin, occluded far fin, long lower lip and distinct
 // saddle patch form a readable silhouette from both ends of the curve.
 draw(g,'#0a2c6a','M1096 385 C1178 478 1267 485 1320 437 Q1183 394 1160 335Z')
 draw(g,'#13315c','M628 497 C518 452 518 377 405 388 Q438 422 461 488 Q497 552 590 535 C571 563 557 605 563 618 C635 574 671 548 683 504Z')
 draw(g,'#4b81bf','M421 395 Q501 414 526 467 Q484 428 450 444Z')
 draw(g,'#eaffff','M433 428 C460 498 496 530 579 521 Q482 512 433 428Z')
 draw(g,'#22baf7','M545 532 Q587 527 605 528 L567 599 Q577 555 600 533Z')
 const back=gradient(g,967,72,1126,491,'#1056a4','#062e72','#061c48','#092554','#0676bb')
 draw(g,back,'M600 499 C709 436 731 368 843 299 C860 254 786 158 744 144 C831 116 948 170 1027 204 C1135 147 1254 89 1360 83 C1439 78 1497 105 1504 158 C1508 185 1489 207 1462 223 C1433 302 1326 362 1209 388 C1121 477 1006 487 917 476 C774 460 725 542 618 537 Q586 526 600 499Z')
 draw(g,'#2283d4','M604 509 C694 444 752 341 853 300 C835 326 713 455 604 509Z')
 draw(g,'#4870a4','M773 146 Q842 158 872 254 C877 210 834 156 773 146Z')
 draw(g,'#6c92cc','M866 297 Q947 269 1057 201 Q994 223 913 248 Q869 250 866 297Z')
 draw(g,'#1090d2','M993 230 C1174 128 1392 1 1484 130 C1411 78 1280 92 1193 153Z')
 draw(g,'#8fcdfb','M1043 202 Q1352 20 1456 106 C1373 65 1224 107 1043 202Z')
 draw(g,'#d8f8ff','M1296 108 Q1378 82 1435 110 Q1366 93 1296 108Z')
 draw(g,'#e1fcff','M647 527 C777 498 730 438 830 386 Q834 448 939 443 C1071 438 1206 318 1290 314 Q1391 291 1460 220 C1432 299 1324 359 1208 382 Q1123 457 977 470 C813 480 734 550 647 527Z')
 draw(g,'#94cdf5','M733 496 Q823 416 829 400 Q834 475 1012 445 C906 498 815 461 733 496Z')
 draw(g,'#fff','M1024 427 C1222 320 1165 314 1327 295 Q1404 273 1460 220 Q1396 346 1024 427Z')
 draw(g,'#f9ffff','M1139 246 C1153 205 1247 137 1320 161 C1334 180 1292 232 1221 243 Q1164 254 1139 246Z')
 draw(g,'#91cef1','M1164 244 Q1265 234 1319 166 C1288 229 1246 236 1164 244Z')
 draw(g,'#051530','M1341 253 Q1430 242 1497 185 Q1490 200 1462 223 Q1433 242 1341 253Z')
 disc(g,1358,218,8.2,'#081126');disc(g,1360,216,3.1,'white')
 draw(g,'#032354','M1106 314 C1101 365 965 421 961 524 C978 565 1154 529 1194 362 C1199 327 1162 306 1106 314Z')
 draw(g,'#085fb0','M975 532 Q1087 536 1168 391 Q1118 533 975 532Z')
 draw(g,'#3eabfb','M995 455 Q1045 376 1119 337 Q1005 435 995 455Z')
}
function splashes(g){
 draw(g,'#00edee','M280 690 C402 500 476 626 674 552 Q744 524 839 578 Q689 573 483 674Z')
 draw(g,'#fff','M311 661 Q394 520 604 560 C470 495 462 519 397 444 Q504 477 534 485 Q632 574 769 548 Q508 623 311 661Z')
 draw(g,'#a4f9ff','M438 676 Q582 531 905 575 Q619 596 539 658Z')
 draw(g,'#fff','M975 668 C1272 595 1295 540 1497 447 Q1418 544 1186 665Z')
 draw(g,'#6effff','M1368 581 Q1464 524 1588 378 Q1505 543 1368 581Z')
 for(const [x,y,r]of [[497,483,22],[903,205,12],[645,389,13],[1224,219,12],[1350,114,9],[1517,184,30],[1543,141,14],[1648,346,25],[890,535,32],[1707,413,18]])star(g,x,y,r)
 bubbles(g,65,173,true)
}

const screen=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface {
 var s=newSurface(i);
 let p=i.uv;
 let t=frame.clock.x;
 let th=t*.824;
 let eye=normalize(frame.eye.xyz-i.world);
 let away=normalize(vec3f(i.normal.z,.0,-i.normal.x));
 let angle=dot(eye,away);
 let wave=sin(th);
 let tail=(1.-smoothstep(.193,.552,p.x));
 var uv=p;
 uv.y-=(.034+.019*tail)*wave+.059*tail*sin(th*2.-5.4*p.x);
 uv.x+=.017*cos(th)+.018*angle+.008*(p.y-.5)*wave;
 let spray=p+vec2f(.009*sin(th*.7)-.005*angle,.021*cos(t*1.55+p.x*5.));
 let base=textureSample(tex0,edge,p).rgb;
 let whale=textureSample(tex1,edge,uv);
 let foam=textureSample(tex2,edge,spray);
 var tint=mix(base,whale.rgb,whale.a);
 tint=mix(tint,foam.rgb,foam.a);
 let stripe=abs(fract(.64*p.x+.49*p.y-.247*t)-.5);
 tint+=vec3f(.16,.219,.276)*(1.-smoothstep(.0,.057,stripe))*foam.a;
 let coords=p*vec2f(690.,224.);
 let resolved=1.-smoothstep(.19,.65,max(fwidth(coords.x),fwidth(coords.y)));
 let wire=abs(fract(coords)-.5);
 let gap=smoothstep(.369,.488,max(wire.x,wire.y))*resolved;
 let shutter=1.-smoothstep(.003,.094,abs(fract(p.y-t*.23)-.5));
 let day=(1.-frame.clock.y)*(1.-.48*frame.clock.z);
 let primary=max(max(tint.r,tint.g),tint.b);
 let vivid=smoothstep(.067,.741,primary);
 let exposure=1.531+1.618*vivid*day+.196*shutter-.38*gap;
 let contrast=pow(max(tint,vec3f(0.)),vec3f(1.+vivid*.337*day));
 s.albedo=vec3f(0.);
 s.emission=contrast*exposure;
 s.roughness=.77;
 s.metallic=.0;
 s.kind=3.;
 return s;
}`

let cached
export function oceanScreen(){
 if(cached)return cached
 const a=drawOnce('Estuary / Wake',1536,512,g=>{g.scale(.8,.8);water(g)})
 const b=drawOnce('Estuary / Pilot',1536,512,g=>{g.scale(.8,.8);orca(g)})
 const c=drawOnce('Estuary / Spray',1024,342,g=>{g.scale(1024/1920,342/640);splashes(g)})
 a.userData.bxEstuarySurface={id:'estuary.heart.orca',wgsl:screen,textures:[a.map,b.map,c.map]}
 return cached=a
}
