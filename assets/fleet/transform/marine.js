import {TAU,lerp,mix,V,group,module,joint,bilateral,piece,ball,link,pin,ring,tube,hex,bolt,outline,sheet,grid,shell,pod,lathe,band,soft,rail,quad} from './forge.js'
// The orange-tipped bow folds outboard as the forward spar of the outer wing.
// Local origin at the joint of the sliding spars. The port half is authored.
export function outerBlade(h,m){
 const slider=joint(h,'外翼 · 劈浪尖',575,427,362),g=slider.slot
 const top=[[47,432,362],[129,382,362],[250,360,369],[428,353,364],[575,360,357]]
 const edge=[[47,432,362],[143,410,395],[260,398,411],[422,385,421],[575,381,424]]
 const chine=[[47,438,362],[150,444,399],[268,439,427],[433,431,435],[575,429,434]]
 const sole=[[51,443,362],[166,476,370],[281,486,379],[436,491,374],[575,487,371]]
 const inside=[[47,432,362],[145,405,325],[260,389,306],[428,379,291],[575,383,285]]
 const low=[[51,442,362],[161,454,331],[268,456,304],[434,450,294],[575,446,291]]
 shell(g,m.chalk,[top,edge],false,5,4,null,3)
 shell(g,m.milk,[edge,chine],true,4,4,null,2.2)
 shell(g,m.ink,[chine,sole],true,5,4)
 shell(g,m.ash,[top,inside],true,4,4)
 shell(g,m.milk,[inside,low],false,4,4)
 shell(g,m.bore,[low,sole],false,5,4)
 // Access seam crosses both bevels. In flight this becomes the spanwise fracture.
 for(let f of [.43,.81]){
    let p=[rail(inside,f),rail(top,f),rail(edge,f),rail(chine,f)]
    tube(g,m.anod,p.map(([x,y,z],i)=>[x,y-(i===1?1:.1),z+(i>1?2.45:0)]),.82,8)
 }
 tube(g,m.navy,[[105,443,392],[194,444,413],[277,439,429],[435,431,436],[575,429,436]],2.11)
 tube(g,m.ash,edge,1.15,24)
 const deck=(u,v)=>{
   const a=rail(top,u),b=rail(inside,u)
   const p=mix(a,b,v*.82)
   return [p[0],p[1]-1.6-3.5*Math.sin(v*Math.PI),p[2]]
 }
 grid(g,m.ink,42,8,(u,v)=>deck(.17+.83*u,v),true)
 grid(g,m.navy,42,5,(u,v)=>{let p=deck(.17+.83*u,.32*v);p[1]-=.58;return p},true)
 tube(g,m.mach,Array.from({length:24},(_,i)=>deck(.17+.83*i/23,1)),1.36,27)
 shell(g,m.sun,[
  [[76,412,366],[88,383,370],[138,357,373],[206,342,371]],
  [[76,414,367],[106,395,383],[157,371,386],[205,344,371]],
  [[75,420,367],[116,403,381],[169,377,375],[206,345,372]]
 ],true,4,8)
 tube(g,m.peel,[[76,413,366],[87,383,371],[138,357,374],[206,341,372]],1.72)
 for(let i=0;i<2;i++){
    grid(g,m.chalk,2,6,(u,v)=>{let p=deck(.586+i*.045+.029*u+.024*v,.083+.801*v);p[1]-=1.4;return p},true)
 }
 for(let [x,y,z] of [[174,432,408],[237,410,414],[470,421,435],[549,393,433]])hex(g,m,x,y,z,2.4)
 return slider.pivot
}
function sternShoe(h,m){
 const o=joint(h,'水橇 · 后滑体',589,427,362),g=o.slot
 const ridge=[[551,363,358],[695,353,352],[827,348,350],[952,365,349],[1035,395,346],[1087,439,349]]
 const rail1=[[551,382,426],[697,378,431],[827,373,434],[941,390,424],[1024,417,399],[1087,439,350]]
 const rail2=[[551,429,435],[694,428,436],[828,430,439],[932,435,431],[1027,446,407],[1086,441,350]]
 const sole=[[551,487,371],[695,490,366],[831,486,358],[948,481,356],[1033,457,356],[1084,444,350]]
 const in1=[[551,380,284],[697,376,282],[831,369,280],[938,377,296],[1036,405,322],[1087,438,348]]
 const in2=[[551,446,291],[695,444,287],[830,432,282],[939,436,291],[1025,446,316],[1085,442,349]]
 shell(g,m.milk,[ridge,rail1],false,4,3)
 shell(g,m.milk,[rail1,rail2],true,4,4,null,3.5)
 shell(g,m.ink,[rail2,sole],true,4,4)
 shell(g,m.ash,[ridge,in1],true,4,3)
 shell(g,m.ash,[in1,in2],false,4,4)
 shell(g,m.seal,[in2,sole],false,4,3)
 grid(g,m.ink,35,5,(u,v)=>{
   let p=mix(rail(ridge,u*.812),rail(in1,u*.812),v*.82*(1-.89*soft(.55,1,u)))
   p[1]-=1.6+2.5*Math.sin(Math.PI*v);return p
 },true)
 tube(g,m.seal,[[574,378,426],[576,407,437],[579,422,438]],1.5)
 sheet(g,m.ash,[[563,383],[584,376],[599,397],[588,413],[575,417]],429,4,.84,[],3)
 hex(g,m,585,396,435,3.34)
 tube(g,m.navy,[[564,430,437],[701,428,438],[828,431,440],[928,436,434],[1022,445,412]],2.2)
 tube(g,m.ash,rail1,1.21)
 sheet(g,m.bore,[[543,427],[579,413],[743,417],[782,425],[744,448],[557,450],[514,443]],429,8,.9,[],5)
 sheet(g,m.ocean,[[565,431],[580,422],[749,425],[733,440],[552,441]],437,2,1,[],3)
 sheet(g,m.cyan,[[570,431],[586,425],[739,428],[730,437],[561,438]],439,1,1,[],3)
 sheet(g,m.line,[[577,431],[589,428],[730,430],[724,434],[570,435]],440,1,.4,[],2)
 shell(g,m.ash,[
  [[788,377,435],[823,391,440],[873,425,438],[882,434,437]],
  [[792,377,435],[827,391,440],[877,425,438],[887,434,436]]
 ],true,3,1)
 for(let [x,y,z] of [[586,406,437],[736,395,438],[840,411,441],[908,418,437],[965,426,420]])hex(g,m,x,y,z,2.65)
 return o.pivot
}
function pontoonLink(h,m,x,b){
 const w=joint(h,b?'伸缩桥 · 后':'伸缩桥 · 前',x,358,117),g=w.slot
 // Load-bearing strut, pivot covers and nested piston.
 link(g,m.anod,[x,350,101],[x,392,305],24,21,10)
 link(g,m.alu,[x,350,140],[x,389,294],19)
 sheet(g,m.ink,[[x-34,167],[x+34,167],[x+32,229],[x+25,288],[x-26,288],[x-33,226]],(u,v)=>-364-(v-136)*.212,42,3.34,[],6,'xz')
 sheet(g,m.navy,[[x-27,175],[x+26,175],[x+23,221],[x+17,263],[x-20,263]],(u,v)=>-319-(v-136)*.212,2,1.1,[],4,'xz')
 for(let z of [b?198:181,303]){
   let y=z<200?347:372
   link(g,m.bore,[x-41,y,z],[x+41,y,z],28,28,24)
   link(g,m.mach,[x-43,y,z],[x+43,y,z],23,23,24)
   for(let s of [-1,1]){
     link(g,m.anod,[x+s*43,y,z],[x+s*45,y,z],17,17,22)
     link(g,m.brass,[x+s*45,y,z],[x+s*48,y,z],12,10,16)
     bolt(g,m,[x+s*48,y,z],[s,0,0],6)
   }
   bolt(g,m,[x,y-27,z],[0,-1,0],5.23)
 }
 for(let s of [-1,1]){
    link(g,m.anod,[x+s*28,331,192],[x+s*28,359,293],6.89)
    link(g,m.mach,[x+s*28,336,212],[x+s*28,354,277],4.52)
    link(g,m.alu,[x+s*35,335,215],[x+s*35,352,272],3.74)
    link(g,m.bore,[x+s*32,337,212],[x+s*32,340,224],7.46)
    bolt(g,m,[x+s*21,338,208],[0,-1,0],3.76)
 }
 return w.pivot
}
function noseSkin(h,m){
 // Flush rise at the chine and continuous sharp V-stem at the waterline.
 const table=[
  // x    crown   knuckle      chine      outer keel   center keel
  [19,   382,    383,2,      385,4,     392,3,       395],
  [122,  310,    348,66,     381,110,   425,101,     478],
  [222,  273,    323,109,    368,170,   462,161,     529],
  [339,  257,    305,131,    370,183,   496,170,     566],
  [443,  292,    343,120,    374,174,   499,152,     557],
  [532,  334,    356,113,    395,145,   487,133,     537],
  [621,  347,    379,84,     408,98,    476,98,      527],
  [698,  365,    404,79,     431,86,    474,103,     516],
  [788,  365,    394,77,     423,89,    472,92,      510],
  [837,  307,    358,100,    390,126,   467,123,     510],
  [924,  277,    313,151,    362,188,   461,178,     502],
  [1017, 268,    308,151,    357,190,   452,176,     494],
  [1103, 317,    329,122,    359,158,   443,150,     480],
  [1161, 362,    368,86,     379,105,   428,105,     456]
 ]
 const spine=table.map(q=>[q[0],q[1],0]),railA=table.map(q=>[q[0],q[2],q[3]])
 const railB=table.map(q=>[q[0],q[4],q[5]]),railC=table.map(q=>[q[0],q[6],q[7]])
 const keel=table.map(q=>[q[0],q[8],0])
 const surface=(p,t,z)=>mix(rail(p[0],t/13),rail(p[1],t/13),z)
 const rect=(m0,t,u,r1,r2,y=-.2)=>{
   const path=(f,c)=>{let T=t+(u-t)*f,a=surface([spine,railA],T,r1(T)+c*(r2(T)-r1(T)));a[1]+=y;return a}
   grid(h,m0,28,4,path)
 }
 shell(h,m.ink,[spine,railA],false,6)
 shell(h,m.navy,[railA,railB],false,6,3)
 shell(h,m.ink,[railB,railC],true,5,2)
 shell(h,m.ink,[railC,keel],true,5)
 tube(h,m.seal,railB,2.59,72)
 tube(h,m.ocean,railC,1.74,72)
 for(let i of [1.75,3,5,9.75,11.35]){
   let u=i/(railB.length-1)
   tube(h,m.anod,[rail(railB,u),rail(railC,u+.012),rail(keel,u+.012)],1.14,9)
 }
 // Paint shares the exact same ruled surface as the bow. A cap line over
 // the join hides the material cut without any coplanar geometry.
 let end=t=>.61+.124*Math.sin(Math.PI*t*.36)
 rect(m.milk,0,3.65,()=>0,end,-1.37)
 rect(m.sun,0,3.65,end,()=>1,-1.67)
 tube(h,m.ink,railA.slice(0,5).map(([x,y,z])=>[x,y-1.8,z]),1.46,28)
 const rTop=[[808,346,95],[872,297,115],[970,267,108],[1067,278,108],[1134,312,102]]
 const rEdge=[[814,367,109],[894,324,160],[988,300,185],[1080,322,167],[1144,341,133]]
 const rBottom=[[816,389,111],[906,348,183],[995,332,194],[1091,344,173],[1140,353,136]]
 shell(h,m.milk,[rTop,rEdge,rBottom],true,6,7)
 const stripe=(u,v)=>{
   let t=.49+.505*u
   let p=rail([rail(rTop,t),rail(rEdge,t),rail(rBottom,t)],.255+.414*v,.41)
   p[1]-=1.78;p[2]+=1.8;return p
 }
 grid(h,m.sun,20,4,stripe,true)
 tube(h,m.anod,rBottom,2.27,24)
 for(let [x,y,z] of [[910,342,185],[972,318,195],[1063,335,183]])hex(h,m,x,y,z,2.56)
 // Inboard gunwale and recessed saddle footwell.
 sheet(h,m.seal,[[539,382],[590,378],[656,393],[797,380],[835,361],[863,376],[815,447],[622,466]],87,5,1.4,[],6)
 sheet(h,m.anod,[[612,453],[692,442],[773,435],[838,389],[816,444],[693,478],[628,477]],96,7,1.4,[],5)
 tube(h,m.edge,[[617,452,104],[708,439,105],[769,435,105],[816,402,115]],2.4)
 sheet(h,m.ink,[[292,324],[361,307],[432,337],[474,375],[435,409],[382,415],[341,399]],153,18,2.17,[],5)
 sheet(h,m.seal,[[315,334],[356,316],[412,338],[427,382],[367,396],[348,383]],172,4,1,[],4)
 for(let j=0;j<4;j++)sheet(h,m.anod,[[328+j*6,337+j*14],[370+j*8,334+j*14],[375+j*8,340+j*14],[330+j*6,344+j*14]],175,4,.63)
 for(let [x,y,z] of [[353,315,170],[368,402,170],[449,393,171]])hex(h,m,x,y,z,3.7)
}
function pump(h,m){
 const c=module(h,'双涡流喷泵')
 pod(c,m.bore,[[951,360,441,54,75],[1055,350,470,78,86],[1164,358,462,65,88],[1177,375,451,51,85]],3,14,.52)
 const shape=[[18,371],[155,368],[142,443],[42,448]]
 const gap=[[38,384],[137,381],[126,431],[52,433]]
 sheet(c,m.alu,shape,1166,16,3,[gap],4,'zy')
 sheet(c,m.black,gap,1175,2,0,[],4,'zy')
 for(let j=0;j<4;j++){
   let z=47+j*21
   sheet(c,m.anod,[[z,383],[z+6,383],[z+17,434],[z+11,434]],1176,5,.71,[],1,'zy')
   link(c,m.laser,[1182,388,z+2],[1182,419,z+10],1.47)
 }
}
export function surfKit(f,m){
 const skeg=joint(f,'水翼 · 中央艇底',556,420,0)
 const halves=bilateral(f,'水翼',h=>({
   bow:outerBlade(h,m),rear:sternShoe(h,m),struts:[pontoonLink(h,m,408,0),pontoonLink(h,m,913,1)]
 }))
 bilateral(skeg.slot,'艇舷',h=>{noseSkin(module(h,'V 形艇底'),m);pump(h,m)})
 pod(skeg.slot,m.seal,[[1120,331,465,81],[1158,350,451,94],[1179,374,445,42],[1184,388,424,7]],4,20,.62)
 return {keel:skeg.pivot,halves}
}

