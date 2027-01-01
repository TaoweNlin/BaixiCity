// One original set of printing plates for the bay. Use the same crest,
// lighthouse and sea birds on the linen binding and the luggage decals.
import {rng} from '@arcforge2/core'
import {swatch,waveMark,turn} from './assembly.js'
const paper='#fff0ce',burnish='#b86b36',pale='#ffe7ad',foam='#fff4d5',pine='#0e4356'
function path(g,d,c,s=null,w=2){
 const p=new Path2D(d)
 if(c){g.fillStyle=c;g.fill(p)}
 if(s){g.strokeStyle=s;g.lineWidth=w;g.stroke(p)}
}
function dot(g,x,y,r,c){
 g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,turn);g.fill()
}
function ink(g,y,h,...tints){
 const gradient=g.createLinearGradient(0,y,0,y+h)
 tints.forEach((t,i)=>gradient.addColorStop(i/(tints.length-1),t))
 return gradient
}
function stretch(g,x,y,s,fn){
 g.save();g.translate(x,y);g.scale(s,s)
 g.lineCap='round';g.lineJoin='round'
 fn(g)
 g.restore()
}
function cut(g,w,h,pad,r=2){
 g.beginPath();g.roundRect(pad,pad,w-pad*2,h-pad*2,r);g.clip()
}
function edge(g,w,h,size=1){
 g.save()
 g.strokeStyle=burnish
 for(const d of [6,13,16,27]){
    g.lineWidth=(d===13?4.6:1.8)*size
    g.strokeRect(d*size,d*size,w-d*2*size,h-d*2*size)
 }
 for(const i of [1,-1])for(const k of [1,-1]){
   g.save();g.translate(i>0?0:w,k>0?0:h);g.scale(i*size,k*size)
   path(g,'M16 86 Q26 36 87 16 L16 16Z',pale,burnish,2.7)
   for(let j=0;j<6;j++)path(g,'M19 19 L'+(22+j*9)+' '+(72-17*Math.sqrt(j)),null,burnish,2.1)
   path(g,'M16 132 Q37 71 111 36 L152 16 M85 63 Q51 60 40 102',null,burnish,2)
   dot(g,26,26,6.9,burnish)
   dot(g,26,26,2.4,paper)
   g.restore()
 }
 g.restore()
}
function fibre(g,w,h){
 const noise=rng(w+h*8392)
 for(let j=0;j<2254;j++){
   g.fillStyle=j%3===0?'rgba(92,47,11,.087)':'rgba(255,255,224,.12)'
   g.fillRect(noise.next()*w,noise.next()*h,1.26+noise.next()*5,.68+noise.next()*1.394)
 }
}
// The wing markings repeat as tiny silhouettes in the cover's horizon.
function tern(g,outline=0){
 const bird='M6 10 Q39 7 61 33 Q81 9 122 12 Q88 25 72 50 L61 67 L51 50 Q39 27 6 10Z'
 if(outline)path(g,bird,paper,paper,outline)
 path(g,bird,pine)
 path(g,'M13 11 Q46 20 61 41 Q89 15 113 14 Q82 29 68 45 L62 63 L56 42 Z',paper)
 path(g,'M64 33 L81 34 L62 41 Z','#be5432')
}
// A cut-around lighthouse, two banks of surf and a stone promontory.
function tower(g,outline=0){
 const rim='M3 180 Q-1 142 37 140 Q33 117 61 115 L69 48 L61 39 L63 23 L74 15 L79 1 L84 14 L99 24 L97 39 L89 49 L98 115 Q138 109 139 141 Q163 143 157 181Z'
 path(g,rim,paper,paper,outline||.7)
 dot(g,82,103,53,'#8acbc1')
 dot(g,91,97,43,'#ffbb65')
 for(let j=0;j<8;j++)dot(g,34+j*13,108+Math.cos(j*2.1)*6,14,paper)
 path(g,'M58 142 L69 42 L89 42 L103 144Z','#ffe6b8',pine,3.2)
 path(g,'M86 49 L98 140 L87 140Z','#e9b077')
 path(g,'M65 89 L96 88 L93 68 L67 70Z M63 120 L98 120 L96 105 L64 105Z','#ed5626')
 path(g,'M60 47 L60 38 L99 38 L98 47Z M67 38 L67 22 L92 22 L92 38Z M79 17 L78 1',pine,pine,2.7)
 path(g,'M60 23 L79 10 L100 23Z','#ee6329',pine,2.1)
 for(let j=0;j<3;j++)dot(g,71.5+8*j,30.5,3.4,'#ffbd58')
 for(let j=0;j<3;j++)path(g,'M76 '+(61+18*j)+' l0 -7 l5 0 l0 7Z',pine)
 path(g,'M8 162 L16 148 L41 144 L60 126 L81 128 L92 122 L103 127 L127 123 L140 143 L154 151 L155 165 Z','#438382')
 path(g,'M11 166 L41 144 L66 142 L79 151 L104 134 L129 141 L144 157 L156 166Z',pine)
 path(g,'M10 163 Q31 154 57 161 Q71 167 98 158 Q125 149 154 160 L155 168 L117 172 L140 178 L17 177Z','#38a6a3')
 path(g,'M2 166 Q48 154 65 168 L120 167 L84 171 L12 170Z',paper)
}
function surge(g,outline=0){
 const roll='M1 149 Q50 151 58 99 C64 58 35 54 17 67 C15 18 56 3 89 15 Q117 17 128 49 C144 46 158 76 145 90 Q165 111 201 114 L213 134 L158 128 Q70 174 1 149Z'
 if(outline)path(g,roll,paper,paper,outline)
 path(g,'M-2 149 C91 143 42 91 83 32 L136 57 Q143 115 224 128 Q160 123 145 115 Q85 152 -2 149Z','#3c9c9d')
 path(g,'M0 149 C93 139 52 62 54 43 Q21 38 16 68 Q20 -10 101 22 C166 45 74 164 0 149Z',ink(g,10,128,'#17848a',pine,'#086175'))
 for(let j=0;j<8;j++){
    const s=6.7*j
    path(g,'M'+(1+s)+' 150 C'+(99+s)+' '+(137-.41*s)+' '+(48+s)+' '+(67+.036*s)+' '+(52+s*.9)+' 36',null,j%2?'#63ccbd':'#138f94',2.7)
 }
 path(g,'M27 142 Q102 132 102 32 Q109 120 65 137Z',paper)
 path(g,'M134 90 Q154 127 202 125 Q163 130 131 101 C122 99 118 130 91 130 Q112 118 119 94Z',foam)
 path(g,'M13 65 Q6 29 33 24 Q37 13 53 13 Q70 2 83 11 Q119 9 125 32 Q149 44 136 56 Q156 62 146 89 Q133 72 128 81 Q109 71 130 63 Q126 48 111 57 Q102 47 118 40 Q108 33 104 42 Q79 50 96 24 Q69 29 88 47 Q74 65 61 39 Q41 45 59 62 Q53 72 43 54 Q22 43 13 65Z',foam)
 for(let k=0;k<16;k++){
     const u=k*.172
     dot(g,78-69*Math.cos(u),57-57*Math.sin(u),1.2+(k*19)%4,foam)
 }
}
function yacht(g){
 path(g,'M2 95 L105 95 L88 106 L18 106Z',pine)
 path(g,'M13 89 Q43 66 60 0 L61 87Z M67 26 L68 87 L99 87Z',foam,burnish,1.3)
 path(g,'M65 23 L88 29 L64 33Z','#db491e')
 path(g,'M-12 111 L116 110 L71 114 L95 118 L2 117 L39 115Z','#fedb93')
}
export function jacket(){
 return swatch(704,928,(g,w,h)=>{
   g.fillStyle=paper;g.fillRect(0,0,w,h)
   g.save();cut(g,w,h,24)
   dot(g,435,339,236,ink(g,107,441,'#ed571e','#ff8832','#ffba58'))
   path(g,'M689 172 L464 197 L587 201 L507 221 L679 197Z M252 206 L64 220 L320 220 Z M591 151 L425 167 L614 158Z',paper)
   for(let j=1;j<9;j++){
     g.fillStyle='#ffe3a6'
     g.fillRect(383+j*16,304+13*j,253-16*j,3)
   }
   stretch(g,100,132,.61,tern);stretch(g,163,165,.28,tern)
   g.fillStyle=ink(g,401,560,'#399c99','#4ca9a2','#224763')
   g.fillRect(8,407,w,546)
   for(let j=0;j<43;j++){
     g.fillStyle=['#20727e','#70cbb1','#f6ce88','#f48361'][j%4]
     g.fillRect(316+134*Math.sin(j*17.22),410+j*7,236+178*Math.cos(j),1.4+.23*j)
   }
   stretch(g,507,256,1.571,yacht)
   stretch(g,9,273,2.563,surge)
   for(let i=-1;i<9;i++)for(let j=0;j<6;j++)waveMark(g,i*110+(j%2)*55,702+j*43,135,j%4===2?'#ffd59d':'#76c0b5')
   g.restore()
   edge(g,w,h,1.23);fibre(g,w,h)
 },'Coast edition / embossed sunset')
}
export function bookmark(){
 return swatch(178,338,(g,w,h)=>{
   g.fillStyle=paper;g.fillRect(0,0,w,h)
   edge(g,w,h,.44)
   stretch(g,19,132,.873,tower);stretch(g,113,83,.281,tern)
   dot(g,86,40,13,burnish);dot(g,86,40,6,pine)
 },'Letterpress / lighthouse')
}
export function postcard(){
 return swatch(372,448,(g,w,h)=>{
   g.fillStyle=paper;g.fillRect(0,0,w,h)
   cut(g,w,h,20)
   g.fillStyle=ink(g,22,341,'#ffb7b5','#ffded2',paper)
   g.fillRect(14,14,345,410)
   dot(g,260,292,84,'#fffad6')
   path(g,'M12 354 L89 290 L175 343 L237 305 L266 321 L321 276 L366 323 L364 404 L4 404Z','#7398a1')
   path(g,'M-12 373 Q88 321 145 345 L221 368 Q335 304 358 361 L366 406 L-8 404Z','#2e6969')
   g.fillStyle='#4fb4b0';g.fillRect(17,375,340,64)
   for(let k=0;k<5;k++)g.fillRect(271+9*k,379+k*6,122-k*21,3)
   path(g,'M13 69 L114 115 L217 97 L276 50 M107 111 L152 221 M173 109 L242 156 M26 71 L51 187',null,'#77453f',6)
   const flower=(x,y,r)=>{
      for(let n=0;n<5;n++)dot(g,x+Math.cos(n*1.256)*r,y+Math.sin(n*1.256)*r,r*.85,n%2?'#f98585':'#ffebe0')
      dot(g,x,y,r*.35,'#fa5133')
   }
   for(const [x,y,r] of [[76,77,23],[41,156,17],[136,111,14],[199,72,21],[275,53,14],[164,205,12],[235,147,23],[305,249,8],[87,256,6]])flower(x,y,r)
   fibre(g,w,h)
 },'Spring tide / enclosed card')
}
export function travelSeals(){
 return swatch(564,718,(g,w,h)=>{
    g.save();g.translate(32,120);g.rotate(-.14);g.scale(1.663,1.663);tower(g,13);g.restore()
    g.save();g.translate(334,28);g.rotate(.149);g.scale(1.58,1.58);tern(g,14);g.restore()
    g.save();g.translate(116,495);g.rotate(-.161);g.scale(1.757,1.8);surge(g,13);g.restore()
 },'Travel decals / East Isle, tern, surf')
}
