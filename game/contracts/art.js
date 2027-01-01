// Original, resolution-independent ticket art. Compact procedural accents
// share the same palette and aspect ratio in the board and the receipt.
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const lines=(x,y,h,color,count=6)=>repeat(count,i=>'<rect x="'+(x+i*6)+'" y="'+y+'" width="3" height="'+h+'" fill="'+color+'"/>')
const star=(x,y,r,color='#fff9dd')=>'<path fill="'+color+'" transform="translate('+x+' '+y+') scale('+r/12+')" d="M0 -12Q1 -1 11 0Q1 1 0 12Q-1 1 -11 0Q-1 -1 0 -12Z"/>'
const gull=(x,y,k)=>'<path d="M-18 -6Q-5 -8 0 2Q6 -7 20 -9Q8 -5 0 8Q-9 -4 -18 -6" transform="translate('+x+' '+y+') scale('+k+')" fill="#fffbe9"/>'
function buildings(y,ink,lamp,seed){
 let x=-22,s=''
 for(let i=0;x<720;i++){
   const h=17+(i*23+seed*33)%57,w=17+(i*13+seed)%29,top=y-h
   s+='<path fill="'+ink+'" d="M'+x+' '+y+'v-'+h+'h'+w+'v'+h+'z"/>'
   if(i%3===0)s+='<rect x="'+(x+6)+'" y="'+(top-9)+'" width="'+(w-10)+'" height="12" fill="'+ink+'"/>'
   if(i%4===0)s+='<rect x="'+(x+10)+'" y="'+(top-24)+'" width="2" height="25" fill="'+ink+'"/>'
   if(i%3!==1)s+=lines(x+4,top+5,4,lamp,(w-5)/6|0)
   x+=w+2
 }
 return s
}
const sky=(x,y,k,c='#fff9db')=>'<path fill="'+c+'" transform="translate('+x+' '+y+') scale('+k+')" d="M0 33Q7 27 25 28Q44 9 64 17Q90 -7 115 19Q135 15 141 23L199 28L172 31L92 34H0"/>'
function backgrounds(id){
 const city=id==='parcel'?['#e57465','#ffdb9e','#a25665','#ffbd73','#663d5e','#ffc479']:id==='frames'?
    ['#a06ca6','#ffbeb4','#805d99','#ffd6b0','#554272','#ffbda9']:['#267dc1','#8ee3db','#2666a1','#69d6d5','#18407e','#66eddf']
 return '<rect width="720" height="250" fill="url(#bxsky)"/><circle cx="549" cy="108" r="85" fill="#ffffdb" opacity=".88"/>'+
    sky(0,38,.83)+sky(306,55,.55)+sky(541,64,1.12)+sky(167,100,.66)+
    '<path d="M0 195L117 119L144 125L192 101L315 160L485 87L540 135L622 112L664 148L720 126V220H0Z" fill="'+city[0]+'" opacity=".55"/>'+
    buildings(205,city[0],city[1],7)+buildings(228,city[2],city[3],1)+
    '<path d="M0 197H720V250H0Z" fill="'+city[4]+'"/>'+
    repeat(60,i=>'<path stroke="'+city[5]+'" stroke-width="'+(1+i%2)+'" opacity="'+(.29+(i%6)/12)+'" d="M'+((i*239+39)%741-21)+' '+(199+(i*13)%52)+'h'+(5+(i*7)%32)+'"/>')
}
function box(){
 return `<path d="M16 174Q137 130 221 56Q272 145 341 178M221 39V189M144 113V192M184 89V192M252 108V192M297 149V191M0 189H377" fill="none" stroke="#7b485d" stroke-width="4"/>
 <g fill="#fff3c9" transform="translate(48 170)"><path d="M0 10h146l-12 18H18z"/><path d="M28 8V-10H113L123 8Z"/><rect x="42" y="-21" width="32" height="12" rx="2"/><path fill="#452f53" d="M20 22H139L125 30H27Z"/>`+lines(38,-6,7,'#603a5b',12)+`</g>
 <g transform="translate(457 122) rotate(-12)">
  <path d="M-152 60L-38 -33L180 -7L102 98L-115 90Z" fill="#56294c" opacity=".39"/>
  <g stroke="#532844" stroke-width="4" stroke-linejoin="round">
  <path d="M-128 -19L66 -63L148 -18V54L-41 101L-128 53Z" fill="#692f42"/>
  <path d="M-122 -16L-36 29L143 -14V47L-36 92L-122 48Z" fill="#f49a5e"/>
  <path d="M-38 30L145 -14V49L-38 92Z" fill="#fff0ca"/>
  <path d="M-128 32L-40 78L148 31L148 41L-40 88L-128 42Z" fill="#188e94"/>
  <path d="M-128 9L-40 54L148 8V18L-40 64L-128 19Z" fill="#dc4444"/>
  <path d="M-128 -19L58 -67L148 -18L-40 30Z" fill="#ffe6b9"/>
  <path d="M-128 -19L-40 30L148 -18V-7L-40 41L-128 -8Z" fill="#183d68"/>
  </g>
  <ellipse cx="64" cy="-41" rx="31" ry="13" fill="#ff863b"/>
  <path d="M-112 -19Q-78 -27 -72 -37Q-53 -18 -36 -35Q-33 -10 60 -26L-36 16Z" fill="#19668a"/>
  <path d="M-98 -18Q-56 -14 -47 -31Q-44 -10 3 -19Q-29 -3 -62 -9Z" fill="#40c2be"/>
  <path d="M-70 -33L15 16V81L36 76V10L-49 -39Z" fill="#148887"/>
  <path d="M-100 -3L88 -50L105 -41L-84 5V78L-100 69Z" fill="#4db7aa"/>
  <path d="M50 -29L79 -14L127 -26L98 -42Z" fill="#fff2d7"/>
  <path stroke="#954052" stroke-width="2" d="M64 -29l29 -7M69 -26l33 -7M76 -23l16 -4"/>
  <path d="M-15 -19C-99 -61 -85 -119 -29 -62Q-12 -43 -15 -19M-14 -20C-1 -119 109 -104 54 -56Q29 -33 -14 -20" fill="none" stroke="#0d4e63" stroke-width="17"/>
  <path d="M-15 -19C-96 -64 -80 -114 -29 -62Q-12 -43 -15 -19M-14 -20C-1 -117 109 -100 54 -56Q29 -33 -14 -20" fill="none" stroke="#44d2bf" stroke-width="9"/>
  <path d="M-18 -27Q-45 -10 -57 40L-36 28L-23 46Q-33 -8 -6 -21M-12 -24Q24 10 74 7L59 -2L78 -14Q24 -7 -4 -29" fill="#088b8c"/>
  <circle cx="-15" cy="-26" r="13" fill="#ffdc75" stroke="#b9452a" stroke-width="4"/>
 </g>`+gull(103,58,.96)+gull(142,41,.55)+star(328,69,17)+star(589,55,9)+star(619,122,20)
}
function camera(){
 const flower=(x,y,k)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+repeat(5,i=>'<path transform="rotate('+72*i+')" d="M0 3C-13 -2 -17 -27 -3 -25L0 -20L4 -25Q21 -23 0 3" fill="#fff3e5" stroke="#fc819d" stroke-width="1.4"/>')+'<circle r="5" fill="#ffba3c"/></g>'
 const wheel='<g transform="translate(154 120)" stroke="#835083" fill="none"><circle r="78" stroke-width="4"/><circle r="72"/>'+repeat(20,i=>'<g transform="rotate('+i*18+')"><path d="M0 0 0 -79"/><rect x="-5" y="-82" rx="4" width="10" height="12" stroke-width="2" fill="#ffd6af"/></g>')+'<circle r="10" fill="#ffdec3"/><path d="M-30 90L0 0L30 90" stroke-width="6"/></g>'
 return wheel+`<g transform="translate(488 124) rotate(10)">
  <path d="M-116 33C-268 88 -270 -64 -174 -20L-106 8" stroke="#5c264b" stroke-width="13" fill="none"/>
  <path d="M-116 33C-268 88 -270 -64 -174 -20L-106 8" stroke="#ffb58c" stroke-width="4" fill="none"/>
  <g stroke="#342644" stroke-width="5">
    <path d="M-67 -39L-52 -98H39L74 -36" fill="#e5ac70"/>
    <rect x="-116" y="-85" width="36" height="32" fill="#35506f" rx="6"/>
    <rect x="-139" y="-68" width="270" height="145" rx="18" fill="#1d6570"/>
    <rect x="-139" y="-68" width="270" height="41" rx="11" fill="#ffe3c5"/>
    <rect x="-142" y="-40" width="45" height="105" rx="13" fill="#18747c"/>
    <rect x="-31" y="-87" width="60" height="27" rx="6" fill="#fef4c0"/>
  </g>
  <circle cx="-76" cy="-9" r="8" fill="#ff603d"/><rect x="87" y="-58" width="27" height="16" rx="4" fill="#3a395e"/>
  <g transform="translate(10 7)">
   <circle r="80" fill="#111a32"/>
   <circle r="72" fill="#695a85" stroke="#ffeec4" stroke-width="4"/>
   <circle r="65" stroke="#151e3b" stroke-dasharray="2 3" stroke-width="9" fill="#131e40"/>
   <circle r="53" fill="#5e71bb" stroke="#eab471" stroke-width="3"/>
   <circle r="42" fill="#191c46"/><path d="M-49 17Q-63 -39 -5 -51L28 -42Q-16 -35 -27 -1Z" fill="#63dcdd"/>
   <path d="M48 12Q32 63 -22 48Q23 39 27 20Z" fill="#fc779e"/>
   <circle r="24" fill="#08152d"/><circle cx="11" cy="-19" r="12" fill="#fffce6"/>
   <circle cx="-12" cy="5" r="6" fill="#bdfbff"/>
  </g></g>`+flower(314,143,.87)+flower(636,58,.91)+flower(670,90,.52)+flower(626,198,.63)+star(304,44,14)+star(584,182,17)
}
function plane(){
 const ring=(x,y,r)=>'<g transform="translate('+x+' '+y+') rotate(23) scale('+(.549*r/100)+' '+(r/100)+')">'+
   '<circle r="100" fill="none" stroke="#116895" opacity=".5" stroke-width="4"/><circle r="100" fill="none" stroke="#f1ffea" stroke-width="2.8"/>'+
   repeat(3,k=>'<g transform="rotate('+(k*120+21)+')"><path d="M-76 -49Q-33 -114 40 -89Q-32 -104 -76 -49Z" fill="#94ffec"/><path d="M-34 -100Q0 -117 31 -101Q0 -107 -34 -100Z" fill="#fff6d4"/><path d="M-16 -105Q-1 -113 16 -105Q0 -108 -16 -105Z" fill="#ffc056"/><path d="M-59 -78Q-18 -108 66 -60" stroke="#69f2ea" opacity=".77" stroke-width="3" fill="none"/></g>')+
   '<path d="M0 -116L6 -101L0 -89L-6 -101Z" fill="#ffad31" stroke="#ffefb1" stroke-width="1.5"/>'+star(0,-108,6)+'</g>'
 return ring(156,157,48)+ring(293,124,85)+sky(4,176,1.3)+sky(570,182,1.36)+`<path d="M-22 226Q162 249 449 107Q231 272 0 257M30 216Q227 196 370 113Q232 203 30 216" fill="#fffae0"/>
 <g transform="translate(506 112) rotate(-15)" stroke-linejoin="round" stroke="#144070" stroke-width="4">
    <path d="M-178 -59L181 -47L-79 91L-84 13Z" fill="#fff8d3"/>
    <path d="M-85 12L181 -47L-29 39L-79 91Z" fill="#2168ab"/>
    <path d="M-79 91L-56 26L181 -47Z" fill="#103768"/>
    <path d="M-57 26L181 -47L23 100Z" fill="#c8f6e9"/>
    <path d="M85 -1L22 59L10 48Z" fill="#f6752a" stroke="none"/>
    <path d="M-153 -46L84 -45L-137 -34Z" fill="#ff9b3e" stroke="none"/>
 </g>`+star(466,31,16)+star(660,105,20)+star(344,185,12)+gull(77,71,.8)+gull(108,57,.54)
}
function container(){
 const stripe=lines(3,7,21,'#183150',13)
 return `<g transform="translate(169 133)" fill="none" stroke="#213968" stroke-width="6"><path d="M-43 94V-65H80V90M-70 -52H123M-60 -60L77 -111L112 -58M-39 2L59 -66M23 52L81 -23"/><path d="M78 -49V24M102 -49V24" stroke-width="2"/></g>
 <g transform="translate(470 130) rotate(-8)" stroke-linejoin="round" stroke="#19345d" stroke-width="4">
 <path d="M-137 -60 62 -92 150 -47 150 55 -47 88 -137 41Z" fill="#ed602c"/>
 <path d="M-137 -60L62 -92L150 -47L-47 -11Z" fill="#ffd681"/>
 <path d="M-47 -11L150 -47V55L-47 88Z" fill="#fb9544"/>
 <path d="M-137 -60L-47 -11L-47 88L-137 41Z" fill="#b34734"/>
 `+repeat(12,i=>'<path stroke="#c85930" stroke-width="7" d="M'+(-34+15*i)+' '+(-3-2.69*i)+'v80"/>')+
 `<path d="M-124 -44L-62 -10V68L-125 35Z" fill="#dc7143"/><path d="M-94 -25V52M-117 -32V37M-72 -4V59" stroke="#ffeaa6"/>
 <path d="M-54 -13L-54 90M147 -43V54" stroke-width="6"/>
 <g transform="translate(9 3) skewY(-10)" stroke="none"><rect width="82" height="50" rx="3" fill="#fff6de"/>`+stripe+`<path d="M8 36h62" stroke-width="6"/></g>
 <path d="M-35 -116L-119 -65M-35 -116L131 -51" fill="none"/>
 </g>`+star(323,89,13)+star(635,173,18)+star(560,28,10)+gull(74,67,.8)
}
export function artwork(id){
 const colors={parcel:['#f96749','#ffda85'],frames:['#b481e5','#ffcfac'],current:['#1789df','#a0f6e7'],relay:['#5552b9','#d2bcff']}[id]
 return '<svg role="presentation" focusable="false" viewBox="0 0 720 250" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="bxsky" x2="0" y2="1"><stop stop-color="'+colors[0]+'"/><stop offset=".84" stop-color="'+colors[1]+'"/></linearGradient></defs>'+backgrounds(id)+({parcel:box,frames:camera,current:plane,relay:container}[id])()+'</svg>'
}
export function icon(id){
 const shape={relay:'<path d="M2 21V8l10-5 10 5v13H2ZM6 21V11h12v10M6 15h12M6 18h12"/>',parcel:'<path d="m3 8 9-5 9 5v10l-9 4-9-4zM3 8l9 5 9-5m-9 5v9M7 6l9 5v5"/>',frames:'<path d="M2 7h5l2-3h6l2 3h5v13H2Z"/><circle cx="12" cy="13" r="4"/>',current:'<path d="M2 5l20-2-9 18-3-8-8-8 20-2-12 10"/>',point:'<path fill="currentColor" stroke="none" d="M12 0Q13 10 24 12Q14 13 12 24Q10 14 0 12Q11 10 12 0"/>',arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',close:'<path d="M5 5l14 14M19 5 5 19"/>',check:'<path d="M3 12l6 6L21 5"/>',restart:'<path d="M4 7V2m0 5h5M4 7a9 9 0 1 1-1 9"/>'}
 return '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">'+(shape[id]||shape.point)+'</svg>'
}
