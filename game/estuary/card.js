// A print for the loading screen. No atlas, external typeface, or network.
import {seeded,TAU} from '../library/kit.js'
const {round,cos,sin}=Math
const path=(d,c,t='')=>'<path fill="'+c+'" d="'+d+'" '+t+'/>'
const line=(d,c,w=1)=>'<path fill="none" d="'+d+'" stroke="'+c+'" stroke-width="'+w+'"/>'
const dot=(x,y,r,c)=>'<circle cx="'+round(x)+'" cy="'+round(y)+'" r="'+round(r)+'" fill="'+c+'"/>'
const group=(x,y,a,s,inside)=>'<g transform="translate('+x+' '+y+') rotate('+a+') scale('+s+')">'+inside+'</g>'
const white='#fffcf3',ice='#cdf8ff',blue='#176aca',navy='#102c5b',ink='#0b234c',yellow='#ffd447'
function clouds(x,y,s,k){
 const r=seeded(k)
 let g=''
 for(let i=0;i<23;i++){
    const t=(i+.5)/23
    const a=88+261*r()
    const V=sin(t*Math.PI)**1.76
    const h=74+V*a*.62
    const X=round(683*t)
    g+=dot(X,-h*.154-h*.228*V,h*.483,'#d9eaff')
    g+=dot(X+4,-h*.272-h*.253*V,h*.384,white)
 }
 g+=path('M-71 1Q117 38 289 8T739 17L655 151H70Z','#d8ecff')
 g+=path('M-41 5l187-7 62 7 89-22 71 4 48-23 106 3-90 25 170-3 70 24H66Z','#b4dbff')
 return group(x,y,0,s,g)
}
function glints(){
 const r=seeded(19803)
 let g=''
 for(let j=0;j<8;j++){
    const x=862+r()*746,y=172+r()*416
    g+=group(round(x),round(y),4,.31+.582*r(),path('M0 49 -3 3 -36 0 -3 -3 0 -49 3 -3 36 0 3 3Z',white))
 }
 return g
}
function sails(){
 let z=''
 for(const [x,y,s]of [[749,528,1.04],[878,520,.769]]){
   let body=path('M-49 0Q-56 -98-42 -289Q-32 -339 37 -402Q59 -264 30 -11Z','url(#sheet)')
   body+=path('M-48 0Q-54 -192 -42 -287Q-35 -343 36 -403Q-19 -326-21 -279Q-42 -92-31 0Z',white)
   body+=path('M-2 0Q37 -224 34 -375Q60 -236 28 0Z','#0562a7')
   for(let j=0;j<15;j++){
      const y=-101-16*j
      body+=line('M-25 '+y+'Q5 '+(y+7)+' 41 '+(y+2),j%3?ice:white,j%3?1.5:3)
   }
   body+=line('M-6 0Q38 -178 34 -378',ice,4)+line('M-42 -265Q48 -203 44 -36',white,8)
   body+=line('M-41 -250Q30 -202 44 -42',yellow,3)
   z+=group(x,y,0,s,body)
 }
 return z+path('M737 351Q814 379 907 349L887 376Q821 397 740 368Z','#2588bd')+line('M737 350Q814 378 907 348',white,5)
}
function festival(){
 let body=path('M-11 442Q231 358 461 439L767 494V558H-20Z','#026fab')
 body+=path('M-10 431Q166 345 462 426L732 484 724 516 441 466Q210 415 -10 481Z','#efefe7')
 body+=line('M0 450Q221 366 457 443L711 488','#ff702b',7)
 for(let i=0;i<15;i++){
    const x=i*45+15
    const y=421+round((x-195)**2*.00035)
    body+=path('M'+x+' '+y+'h35v109h-35Z',i%3?'#43ceec':'#2977c1')
    body+=line('M'+x+' '+y+'v106',ice,4)
 }
 body+=path('M0 550V504Q240 462 516 507T786 532V569Z','#ffecc5')
 for(const [x,y,s]of [[391,419,1.38],[572,462,.94],[659,480,.59]]){
    body+=group(x,y,-8,s,path('M-7 12Q-4 -63 -117 -59Q-71 -105 90 -82Q127 -77 131 -62Q8 -80 7 15Z','#ff7339')+path('M-94 -62Q-37 -85 106 -69Q47 -70 0 -25Z','#ffc82e')+line('M-121 -57Q-65 -109 112 -78',white,5)+line('M0 15Q-4 -40-104 -57M4 15Q22 -75 121 -64',white,5))
 }
 return body
}
function blossom(x,y,k,s){
 const r=seeded(k)
 let g=''
 const hues=['#dd2c71','#ed4682','#ff77a3','#ff93bc','#ffcee3','#fff3ef']
 for(let j=0;j<45;j++){
    const a=TAU*r(),R=139*r(),h=R*sin(a)*.616
    g+=dot(R*cos(a),h,15+30*r(),hues[Math.max(0,Math.min(5,round(2.42+2*r()-h*.042)))])
 }
 for(let j=0;j<36;j++){
    const a=TAU*r(),t=r()*160
    g+=group(t*cos(a),t*sin(a)*.64,360*r(),.442+r()*.93,path('M2-6 Q6-10 15-7Q13 4 0 6Q-7 2-10-4L-3-8Z',r.pick([white,'#ffd0e3','#ff477d'])))
 }
 return group(x,y,3,s,g)
}
function orca(){
 let g=''
 g+=path('M944 436Q1144 238 1132 184L1088 96Q1169 112 1194 188Q1299 143 1384 184Q1458 209 1462 247Q1464 280 1412 303Q1360 345 1217 342Q1081 339 1002 428L975 467Q992 532 903 548Q902 517 929 478Q872 483 833 446Q876 416 944 436Z',navy)
 g+=path('M961 430Q1039 361 1093 348Q1179 327 1194 299Q1209 332 1304 303Q1399 272 1460 254Q1454 280 1411 302Q1355 337 1237 338Q1078 333 994 428L966 466Q960 511 913 533L942 468L875 451Z','#b4e6f5')
 g+=path('M1106 325Q1134 289 1183 298Q1234 343 1324 301L1456 255Q1396 335 1251 330Q1167 323 1106 325Z',white)
 g+=path('M970 440Q1014 369 1082 306Q1132 251 1194 200Q1328 136 1420 213Q1317 168 1191 234Q1125 268 1078 344Z','#205ca6')
 g+=path('M1318 238C1333 196 1398 205 1393 223C1375 248 1335 259 1318 238Z',white)
 g+=path('M1255 281Q1270 338 1182 391Q1151 403 1145 389C1142 380 1174 301 1211 288L1244 277Z',ink)
 g+=path('M1171 372Q1178 327 1214 300L1246 291Q1234 324 1171 372','#225999')
 g+=dot(1415,247,4,white)
 g+=line('M1411 261q12 4 46-8',ink,3)
 g+=line('M1195 189Q1337 133 1436 213',ice,4)
 g+=path('M828 506Q938 536 1037 398Q988 474 949 529Q911 589 836 528L857 525ZM1021 430L1183 369Q1128 414 1021 430',white)
 const r=seeded(61388)
 for(let j=0;j<53;j++){
    const t=r(),x=866+t*332,y=478-107*t+74*(r()-.5)
    g+=group(x,y,-42+.1*j,.394+.71*r(),path('M0 2Q-11-10 30-4Q4 14 0 2Z',j%4?white:'#55f5ff'))
 }
 return '<g transform="translate(-27 -11)">'+g+'</g>'
}
export function printBay(skyline,wheel,water,seaSpan,birds){
 const day=['<svg class="b-print" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>',
 '<linearGradient id="az" x2="0" y2="1"><stop stop-color="#0065d6"/><stop offset=".253" stop-color="#51c6fe"/><stop offset=".6" stop-color="#e2ffff"/></linearGradient>',
 '<linearGradient id="surface" x2="0" y2="1"><stop stop-color="#01add6"/><stop offset=".65" stop-color="#05497a"/><stop offset="1" stop-color="#0f2955"/></linearGradient>',
 '<linearGradient id="sheet" x2="1" y2=".23"><stop stop-color="#0758c3"/><stop offset=".6" stop-color="#1ebcf5"/><stop offset=".91" stop-color="#81fcfb"/></linearGradient>',
 '</defs><rect width="1600" height="900" fill="url(#az)"/>']
 day.push(clouds(-90,293,1.057,983),clouds(393,331,.689,617),clouds(1036,251,.971,671),clouds(825,419,.913,712))
 day.push(dot(1239,273,201,yellow),line('M1048 225A199 199 0 0 1 1387 149',white,3),birds())
 day.push(path('M-123 426L330 309 390 316 440 286 561 318 607 299 788 419 886 417 956 383 1133 422 1249 349 1381 378 1511 231 1600 292V570H-110Z','#77cfe4'))
 day.push(skyline(111,541,.674,'#73bddf',white,false),skyline(589,563,.991,'#427aa6','#adf8f2',false),sails(),wheel(662,370,134).replaceAll('#344b69','#e45f32').replaceAll('#283957',navy).replaceAll('#203554','#f99046'),festival())
 day.push('<rect y="546" width="1600" height="354" fill="url(#surface)"/>',water(337).replaceAll('#ffb774',ice).replaceAll('#ffe9b9',white))
 day.push(line('M820 567Q1012 468 1359 524T1670 511',navy,24),line('M819 561Q1012 462 1359 518T1670 505',ice,18),line('M819 548Q1012 449 1359 505T1670 492','#129abe',3))
 day.push(orca(),glints(),blossom(1493,514,841,1.085),blossom(1622,401,925,1.495))
 day.push(seaSpan().replaceAll('#ffda9b',white).replaceAll('#ec664a','#31d4ce').replaceAll('#efa176','#31bdd6').replaceAll('#ffda92',ice))
 day.push(blossom(82,657,51,1.387),blossom(-15,562,47,1.071),blossom(1549,684,422,1.376))
 return day.join('')+'</svg>'
}
