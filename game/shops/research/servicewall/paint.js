// Painted scenery and the print shop use one atlas. UV boxes include full bleed.
import {seeded} from '../../../library/kit.js';

export const cells=Object.freeze({
 mural:[0,0,2048,1040],utility:[0,1040,1024,640],exit:[1024,1040,1024,640],
 flea:[0,1680,240,368],cinema:[240,1680,240,368],band:[480,1680,240,368],
 note:[720,1680,236,368],grid:[956,1680,160,302],digits:[956,1982,160,66],
 address:[1116,1680,344,170],maintenance:[1116,1850,344,100],volts:[1116,1950,184,98],
 fleet:[1300,1950,160,98],fire:[1460,1680,224,178],number:[1684,1680,364,178],
 alert:[1460,1858,240,190],meter:[1700,1858,184,190],patch:[1884,1858,164,190],
});
const tau=2*Math.PI;
const box=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const dot=(g,c,x,y,r,u=r,a=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,u,a,0,tau);g.fill()};
const path=(g,c,d,s=0)=>{
 const p=new Path2D(d);
 if(s){g.strokeStyle=c;g.lineWidth=s;g.stroke(p);}
 else{g.fillStyle=c;g.fill(p);}
};
const text=(g,c,s,x,y,size,w,weight=900,font='Arial')=>{
 g.fillStyle=c;g.font=weight+' '+size+'px "'+font+'","Microsoft YaHei",sans-serif';g.textAlign='center';
 g.textBaseline='middle';g.fillText(s,x,y,w);
};
const wash=(g,colors,x,y,w,h)=>{
 const p=g.createLinearGradient(0,y,0,y+h);
 colors.forEach((s,i)=>p.addColorStop(i/(colors.length-1),s));box(g,p,x,y,w,h);
};
function cormorant(g,x,y,s,ink){
 g.save();g.translate(x,y);g.rotate(-.14);g.scale(s,s);
 path(g,ink,'M-64 -16 Q-25 -28 -4 -5 Q16 -35 58 -25 Q14 -19 0 6 Q-19 -12 -64 -16Z');
 g.restore();
}
function kingfisher(g){
 const d='#103952',m='#175a80',v='#228cb0',k='#61dcc9',w='#fff7d9',r='#ff884c',o='#edad46';
 // The far wing curls to the left, the nearer wing crosses the sun.
 g.save();g.translate(78,24);g.scale(.931,.926);
 path(g,d,'M979 488 C876 400 763 342 574 217 C593 248 609 266 642 298 L599 274 Q631 320 669 343 L624 324 Q653 364 704 397 L665 381 Q701 424 749 449 L700 436 Q738 482 847 526 L958 534Z');
 path(g,v,'M938 474 L626 261 Q654 296 724 339 L653 303 Q688 354 827 410 L690 355 Q777 437 898 462 L747 432 Q827 498 950 504Z');
 path(g,k,'M781 439 Q713 391 702 375 Q800 433 896 446Z');
 path(g,d,'M1245 555 Q1207 450 1119 418 Q1030 373 888 413 Q785 457 544 602 L674 571 L593 618 Q668 603 738 581 Q798 619 978 610 Q1127 631 1214 576Z');
 path(g,m,'M861 466 L635 569 L756 541 L674 580 L888 526Z');
 path(g,v,'M1154 524 Q1067 379 885 436 Q828 456 719 539 Q905 475 1020 489Z');
 path(g,k,'M778 497 Q960 371 1091 455 Q938 414 778 497Z');
 path(g,o,'M758 552 Q806 600 925 595 Q1021 616 1124 601 L1092 519 Q990 551 758 552');
 path(g,r,'M758 552 Q934 516 1075 487 L1107 539 Q922 606 758 552Z');
 path(g,w,'M1059 481 Q1128 432 1181 482 L1209 558 Q1181 601 1085 602 Q1129 557 1101 522 Q1079 557 1030 576 Q1052 549 1059 481Z');
 path(g,d,'M1008 496 Q1081 434 1037 308 Q1002 229 1103 105 Q1066 123 1044 152 L1063 101 Q1024 118 978 182 Q920 270 948 360 Q892 318 811 154 L799 123 Q778 190 811 275 L778 221 Q770 330 856 427 L786 377 Q824 461 929 518Z');
 path(g,m,'M1004 478 Q1051 442 1019 337 Q994 224 1024 179 Q935 284 978 365 L953 376 Q896 343 820 199 Q838 302 943 402 Q883 376 816 301 Q846 402 958 454 Q897 445 851 404 Q933 491 1004 478Z');
 path(g,v,'M989 450 Q973 333 999 260 Q957 320 988 365 Q971 435 834 246 Q945 455 989 450Z');
 path(g,k,'M967 468 Q920 438 890 396 Q913 447 967 468Z');
 path(g,w,'M937 469 L982 482 L956 486Z');
 path(g,d,'M1078 444 Q1190 365 1289 466 Q1317 504 1299 538 Q1256 595 1165 561 Q1167 498 1078 444Z');
 path(g,v,'M1113 439 Q1191 393 1272 462 Q1188 433 1113 439Z');
 path(g,k,'M1210 424 Q1175 437 1145 460 L1220 440Z');
 path(g,r,'M1136 465 Q1215 506 1250 493 Q1227 536 1174 516Z');
 path(g,w,'M1167 522 Q1249 561 1287 510 Q1269 587 1190 550Z');
 dot(g,w,1254,482,17);dot(g,'#081e2b',1254,482,12);dot(g,'#ffffff',1256,479,4);
 path(g,d,'M1282 485 L1524 700 L1283 549 Q1262 500 1282 485Z');
 path(g,r,'M1286 527 L1435 639 L1293 549Z');
 path(g,k,'M1287 492 L1442 632 L1294 510Z');
 for(let j=0;j<7;j++)dot(g,k,1159+j*12,438-Math.sin(j*.54)*7,6,2.7,.44);
 g.restore();
}
function harbour(g){
 const r=seeded(828173);
 const dark='#184963',pale='#fff7dc',blue='#3876a2',mint='#6ac9c0';
 wash(g,['#69bbb6','#9ad9c4','#ffeeb9'],0,0,2048,783);
 dot(g,'#ffd970',1212,458,319);
 dot(g,'#f37549',1212,458,296);
 for(const [x,y,w] of [[-40,281,610],[63,307,532],[193,195,417],[1515,177,411],[1330,360,795],[1398,392,673],[1250,277,420],[1221,295,297]]){
   path(g,pale,'M'+x+' '+y+' q'+(w*.45)+' -6 '+(w*.63)+' -16 l'+(w*.37)+' 16Z');
 }
 path(g,'#61aaa6','M0 478 L325 324 611 481 741 440 1030 635 1320 533 1515 574 1729 333 1816 381 2050 262 V880 H0Z');
 path(g,'#337d8b','M0 439 L263 424 433 492 675 567 780 673 1107 622 1414 621 1780 503 2056 282 V892 H0Z');
 for(let j=0;j<42;j++){
   const x=1340+710*r(),y=654-(x-1340)*.177+24*r();
   box(g,r()>.48?'#f0edd3':'#a1d8c5',x,y-72*r(),24+41*r(),131);
 }
 path(g,dark,'M0 586 Q377 481 775 689 Q1366 679 1853 551 L2048 535 V918 H0Z');
 // Old breakwater marker. The flag and thin cables are painted negative space.
 g.save();g.translate(1666,438);
 path(g,pale,'M-45 154 L-26 -49 H21 L50 159Z');
 path(g,'#f47743','M-37 71 L31 53 L38 106 L-40 122Z');
 box(g,dark,-40,-53,77,14);box(g,pale,-23,-88,46,35);
 box(g,dark,-25,-88,7,35);box(g,dark,18,-88,7,35);box(g,dark,-5,-21,9,24);
 path(g,'#e86741','M-36 -89 L0 -126 36 -89Z');
 box(g,dark,-2,-147,4,39);path(g,pale,'M0 -148 L66 -130 L0 -124Z');
 g.restore();
 wash(g,['#63cdbe','#1a87a3','#0d536f'],0,676,2048,364);
 path(g,'#3676a4','M0 743 C278 642 452 767 659 746 C882 703 1200 836 1558 748 C1776 668 1889 512 2048 585 V1041 H0Z');
 path(g,'#f7efd7','M0 738 Q271 626 605 738 Q408 695 221 725 L324 732 Q173 766 0 804Z');
 path(g,pale,'M713 794 Q994 692 1187 746 Q1009 721 897 755 L1013 744 Q869 778 713 794Z');
 path(g,dark,'M-20 948 C324 685 581 883 887 906 C1137 925 1555 741 1765 753 L2052 623 V1060 H-20Z');
 path(g,pale,'M1056 845 C1298 786 1442 858 1591 761 C1743 666 1781 478 2057 582 Q1916 572 1857 632 Q1913 610 1926 625 Q1714 662 1687 748 L1743 723 Q1613 857 1420 826 Q1560 812 1582 791 Q1447 835 1306 822 Q1171 817 1056 845Z');
 path(g,'#4ebcb6','M14 942 Q310 760 702 920 Q345 818 124 934 Q458 850 839 1006 Q467 934 0 1035Z');
 path(g,pale,'M296 806 Q567 705 897 853 C621 751 562 812 394 799 L460 803Z');
 path(g,mint,'M1234 960 C1738 875 1796 659 2058 634 Q1921 699 1836 798 Q1951 771 2047 693 V1011Z');
 for(let j=0;j<119;j++){
   const x=487+r()*1347,y=674+r()*268;
   dot(g,r()>.3?pale:'#eab94a',x,y,r()*13+2,r()*2.3+1,-.09);
 }
 for(let j=0;j<23;j++)dot(g,pale,1577+r()*296,706-r()*121,2+r()*6);
 for(const [x,y,s] of [[579,199,.65],[442,239,.42],[503,232,.34],[1453,214,.53],[1543,269,.28],[1371,191,.31]])cormorant(g,x,y,s,dark);
 kingfisher(g);
 g.save();g.translate(395,382);g.rotate(-.13);
 text(g,pale,'汐',0,0,111,124);text(g,pale,'風',0,104,111,124);
 box(g,'#e56b3b',-48,166,96,31);text(g,pale,'港 町',0,182,24,85);
 g.restore();
}


function scuff(g,x,y,w,h,r,n=18){
 for(let j=0;j<n;j++){
   const u=x+w*r(),v=y+6*r(),s=.4+3*r(),a=h*(.1+.91*r());
   wash(g,[r()>.38?'#542a1232':'#15334428','#4426170a','#15334400'],u,v,s,a);
 }
}
const tile=(g,kind,r)=>{
 const mural=kind==='mural',exit=kind==='exit',w=mural?2048:1024,h=mural?1040:640;
 if(mural)harbour(g);
 else{
   if(exit){
     box(g,'#dfd7c2',0,0,w,h);box(g,'#e3ad6b',0,395,w,9);
     box(g,'#216376',0,407,w,233);box(g,'#16445e',0,414,w,226);
     box(g,'#356178',0,606,w,34);
   }else{
     box(g,'#b6bcb1',0,0,w,h);box(g,'#537886',0,318,w,322);
     box(g,'#345a69',0,366,w,274);box(g,'#7ab8aa',0,324,w,7);
   }
 }
 for(let row=0,y=0;y<h;row++){
   const lower=!mural&&y>=(exit?408:318);
   const dx=mural?109:lower?47:exit?147:114,dy=mural?49:lower?23:exit?68:53;
   const stagger=mural||!exit&&lower;
   for(let x=stagger&&row%2?-dx*.5:0;x<w;x+=dx){
     g.globalAlpha=(mural?.096:lower?.14:.059)*r();
     box(g,r()>.5?'#fbefc5':'#283342',x,y,dx,dy);
     g.globalAlpha=1;
     const gw=mural?3.1:lower?1.45:1.91;
     box(g,mural?'#4247343a':'#1524316b',x,y,dx,gw);
     box(g,mural?'#42473437':'#15243157',x,y,gw,dy);
     box(g,mural?'#fff6d63e':'#fff6d66b',x+gw,y+gw,dx-gw,gw*.48);
     box(g,mural?'#fff6d628':'#fff6d63a',x+gw,y+gw,gw*.51,dy-gw);
     if(mural){
       for(let j=0;j<13;j++){
         const v=r()>.5,s=r()*4;
         box(g,r()>.5?'#c9bfa672':'#f7ecd66b',x+(v?r()*dx:1),y+(v?1:r()*dy),v?r()*8:s,v?s:r()*5);
       }
     }
     if(r()>.96)path(g,'#1f373924','M'+x+' '+y+'l6 4 -3 7 9 6 -5 4',1.4);
   }
   y+=dy;
 }
 // Sun-bleached paint, mortar bleed and quiet runoff stains above the plinth.
 for(let j=0;j<(mural?7100:960);j++){
   const x=w*r(),y=h*r();
   const ox=mural?12:4;
   box(g,r()>.46?'#fff3d92e':'#1e32211a',x,y,ox*r(),.3+1.36*r());
 }
 wash(g,['#181c297f','#24394818','#ffffff00'],0,0,w,h*.133);
 wash(g,['#31324300','#31324317','#10203178'],0,h*.737,w,h*.263);
 for(let j=0;j<28;j++)scuff(g,w*r(),3,w*.031,r()*h*.35,r,7);
 for(let j=0;j<18;j++)scuff(g,w*r(),h*.906,h*.034,h*.09,r,9);
 if(mural){
   scuff(g,53,320,30,552,r);
   scuff(g,1891,134,80,799,r);
   path(g,'#ffecbd','M642 969 Q914 888 1399 926 Q972 908 806 959 L932 934Z');
 }else if(exit){
   scuff(g,866,208,117,201,r);
   scuff(g,120,214,15,96,r);
   text(g,'#38707f','C3',117,246,74,105);
   text(g,'#38707f','物流通道',117,299,19,103);
   text(g,'#38707f','SERVICE',117,320,13,99);
 }else{
   scuff(g,391,255,29,273,r);
   scuff(g,790,261,78,294,r);
   scuff(g,186,402,90,179,r);
   text(g,'#f3e3b0','BX / 卸货区',778,517,21,133);
   path(g,'#f3e3b0','M861 512 h41 v-7 l29 12 -29 12 v-7 h-41Z');
 }
};
function poster(g,key,r){
 const p='#ffefcf',j='#233655',s='#ef6344',d='#0f695f';
 if(key==='flea'){
   box(g,p,0,0,240,368);box(g,d,13,13,214,342);
   text(g,p,'浮岛市集',120,60,48,185);text(g,p,'港 口 手 作 与 旧 物',120,101,18,195);
   dot(g,'#e2b949',119,193,75);
   path(g,j,'M68 233 Q30 199 91 157 Q164 133 181 198 Q164 249 92 234Z');
   path(g,p,'M68 233 Q99 248 176 206 Q127 268 68 233Z');
   path(g,s,'M69 193 Q55 147 40 145 Q24 190 69 201 Q23 195 47 228 Q64 235 69 193Z');
   dot(g,p,147,188,11);dot(g,j,151,189,6);
   text(g,p,'07.14   —   07.16',120,287,25,183);text(g,p,'每天  10:00 至 19:00',120,318,17,186);
 }else if(key==='cinema'){
   box(g,'#1c344f',0,0,240,368);dot(g,s,121,154,94);dot(g,'#1c344f',169,127,78);
   for(let i=0;i<38;i++)dot(g,p,22+r()*192,30+178*r(),.8+r()*1.5);
   text(g,p,'海风放映',119,54,43,187);text(g,p,'OUTDOOR  CINEMA',120,91,17,176);
   path(g,p,'M91 212 Q106 160 129 157 L156 157 139 165 Q94 168 171 225 Q151 253 91 212Z');
   path(g,'#5b9c9b','M0 215 Q41 178 80 218 Q142 265 239 195 V266 H0Z');
   text(g,p,'夏日露天电影',120,290,28,182);text(g,p,'19:30      广 场 南 堤',120,332,19,181);
 }else if(key==='band'){
   box(g,'#f7af42',0,0,240,368);
   g.save();g.translate(120,124);g.rotate(-.26);
   dot(g,j,0,0,88);dot(g,s,0,0,42);dot(g,p,0,0,9);
   for(let a=0;a<5;a++)path(g,p,'M'+(-71+5*a)+' -18 q12 -30 '+(42-5*a)+' '+(-48+5*a),2);
   path(g,p,'M13 -22 l29 12 -10 16 -44 -8Z');g.restore();
   box(g,j,0,211,240,111);
   text(g,p,'岸线乐队',120,246,43,188);text(g,p,'LIVE   /   22:00',120,289,25,192);
   text(g,j,'同 好 募 集   第 2 场',120,339,16,177);
 }else{
   box(g,'#eae9d9',0,0,236,368);text(g,d,'告  示',118,45,38,185);
   box(g,d,19,82,199,3);
   text(g,j,'本街区管线检修',118,118,22,184);text(g,j,'途经此处请注意避让',118,154,18,188);
   for(let i=0;i<6;i++)box(g,'#263545ab',25,196+i*13,182-64*r(),3);
   text(g,j,'白汐市街道服务处',135,318,15,159);
   g.strokeStyle='#ba313e';g.lineWidth=3;g.beginPath();g.arc(151,304,39,0,tau);g.stroke();
   text(g,'#ba313e','街 办',151,299,18,74);
 }
 for(let a=0;a<380;a++)box(g,r()>.5?'#f9f3d944':'#0f24321a',236*r(),368*r(),5*r(),1.5*r());
 wash(g,['#fff5d77f','#8c6b3115','#fdfaf927','#9b7c3240','#e8dbba6a'],0,0,240,368);
 box(g,'#fffde955',0,184,245,3);box(g,'#84755435',0,181,245,2);
 box(g,'#4637352f',114,0,3,368);box(g,'#ffffe655',117,0,4,368);
}


function strip(g,key,w,h,r){
 const sea='#1b6070',frost='#f5f1db',ink='#172c43',coral='#ba382d',sun='#f3ba41';
 box(g,frost,0,0,w,h);
 if(key==='grid'){
   wash(g,['#233648','#78a5ad','#35495f'],0,0,w,h);
   for(let j=-368;j<160;j+=24){
     path(g,'#203445','M'+j+' 0l368 368',2);path(g,'#304355','M'+j+' 368l368 -368',2);
   }
   path(g,'#dbfaff35','M0 175L160 88V129L0 214Z');
 }else if(key==='digits'){
   box(g,ink,0,0,w,h);
   for(let i=0;i<5;i++){
     box(g,i===4?coral:'#364953',8+i*29,7,27,52);
     text(g,frost,'21709'[i],22+i*29,34,33,22,600,'Consolas');
   }
 }else if(key==='address'){
   box(g,sea,0,0,w,h);box(g,frost,10,10,w-20,h-20);box(g,sea,16,16,w-32,h-32);
   text(g,frost,'设 备 间',114,65,46,162);text(g,frost,'PLANT RM.',114,116,21,153);
   box(g,frost,206,27,5,116);text(g,frost,'17',268,88,85,96);
 }else if(key==='maintenance'){
   box(g,ink,0,0,w,h);box(g,sun,11,12,60,76);
   path(g,ink,'M51 20 L23 56 H38 L32 80 63 41 H44Z');text(g,frost,'检 修 通 道',206,36,38,229);
   text(g,frost,'KEEP ACCESS CLEAR',206,73,17,206);
 }else if(key==='volts'){
   box(g,sun,0,0,w,h);path(g,ink,'M9 82 L44 12 79 82Z');path(g,sun,'M46 32 L33 59 H43 L37 74 57 48 H48Z');
   text(g,ink,'高压',127,37,33,91);text(g,ink,'当心触电',127,70,18,91);
 }else if(key==='fleet'){
   box(g,'#d7d5b3',0,0,w,h);box(g,sea,6,8,w-12,37);
   text(g,frost,'浦 风   AQUA',80,28,18,132);text(g,ink,'BX  •  A31',80,64,16,127);
   for(let j=0;j<46;j++)box(g,ink,11+3*j,77,1+r(),11);
 }else if(key==='fire'){
   box(g,coral,0,0,w,h);box(g,frost,11,12,w-22,h-24);box(g,coral,17,18,w-34,h-36);
   text(g,frost,'消火栓',112,66,54,171);text(g,frost,'请勿遮挡',112,124,29,161);
 }else if(key==='number'){
   box(g,ink,0,0,w,h);box(g,sun,12,13,135,h-26);
   text(g,ink,'03',80,91,101,121);
   text(g,frost,'后 勤 区',250,66,38,177);text(g,frost,'消防通道',250,119,25,163);
 }else if(key==='alert'){
   box(g,'#d7d5c6',0,0,w,h);box(g,coral,12,10,w-24,47);
   text(g,frost,'防 火 门',120,33,33,155);text(g,ink,'请保持常闭',120,99,34,191);
   text(g,ink,'KEEP  CLOSED',120,148,21,192);
 }else if(key==='meter'){
   box(g,ink,0,0,w,h);dot(g,'#eff4e5',92,95,87);
   for(let j=-6;j<=6;j++){
     g.save();g.translate(92,95);g.rotate(j*.26);
     box(g,j>3?coral:ink,-1,-78,j%2?2:4,j%2?9:15);g.restore();
   }
   text(g,ink,'MPa',92,128,19,73);path(g,coral,'M87 92L127 41 97 99Z');dot(g,ink,92,95,9);
 }else if(key==='patch'){
   box(g,ink,0,0,w,h);dot(g,'#6edbc7',82,80,68);
   path(g,ink,'M30 95 Q43 54 67 71 Q81 8 101 72 Q129 54 137 92 Q87 144 30 95Z');
   dot(g,frost,60,83,7);dot(g,frost,104,83,7);text(g,frost,'SALT  CLUB',82,163,19,138);
 }
}
export function paint(){
 const c=document.createElement('canvas');c.width=c.height=2048;
 const g=c.getContext('2d',{alpha:false}),r=seeded(71937);
 for(const [key,[x,y,w,h]] of Object.entries(cells)){
   g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
   if(y<1680)tile(g,key,r);
   else if(x<956)poster(g,key,r);
   else strip(g,key,w,h,r);
   g.restore();
 }
 const grain=document.createElement('canvas');grain.width=grain.height=256;
 const p=grain.getContext('2d'),im=p.createImageData(256,256);
 for(let i=0;i<im.data.length;i+=4){
   const n=r()>.5?252:12;
   im.data[i]=im.data[i+1]=im.data[i+2]=n;im.data[i+3]=r()**3*21;
 }
 p.putImageData(im,0,0);g.fillStyle=g.createPattern(grain,'repeat');g.fillRect(0,0,2048,2048);
 return c;
}

