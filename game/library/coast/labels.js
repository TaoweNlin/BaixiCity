import {TAU,drawOnce,decalText} from '../kit.js'
const swatch=(name,latin,short,sub,ink,tint,front,edge)=>({name,latin,short,sub,ink,tint,front,edge})
export const stalls=[
 swatch('早潮面包','FIRST TIDE','面包','天然酵母 · 当日出炉',0x883e29,0xc45c39,0xffe4b2,0xe6a458),
 swatch('青湾花舍','AOBAY','花舍','鲜切花 · 植物标本',0x164d40,0x418568,0xffedc6,0xeab552),
 swatch('观潮相馆','LUMEN','相馆','冲印 · 胶片 · 证件照',0x173453,0x20677e,0xf5f3da,0xff8f35),
 swatch('微波唱片','LOW WAVE','唱片','黑胶 · 试听 · 二手',0x323350,0x464e77,0xffcdac,0xf26c57),
 swatch('木棉咖啡','KAPOK','咖啡','手冲 · 冷萃 · 烘焙',0x472f26,0x996042,0xffeac0,0xef9749),
 swatch('白汐帆板社','TRADE WIND','帆板','帆板租赁 · 入门课程',0x164b6a,0x20889b,0xffefd5,0xf9bc45),
 swatch('晴浪冰室','SODA CLUB','冰室','海盐苏打 · 手作冰淇淋',0x0c5863,0x1b9690,0xffefd5,0xff7f44),
 swatch('白汐湾','BAIXI BAY','栈道','南 岸   ·   海 风 步 道',0x15435a,0x217781,0xffefd5,0xffae42)
]
const css=c=>'#'+c.toString(16).padStart(6,'0')
function icon(g,i,scale,paper,accent,ground){
 g.save();g.scale(scale,scale)
 const poly=(c,...P)=>{g.fillStyle=c;g.beginPath();for(const [x,y]of P)g.lineTo(x,y);g.closePath();g.fill()}
 const disc=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
 const arc=(x,y,r,w,c,a=0,b=TAU)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(x,y,r,a,b);g.stroke()}
 g.lineCap='round'
 if(i===0){
    disc(0,-6,57,paper);disc(-42,1,39,paper);disc(42,1,39,paper)
    g.fillStyle=paper;g.fillRect(-67,1,134,46);g.fillStyle=accent;g.fillRect(-63,31,126,11)
    for(let j=-1;j<=1;j++)arc(32*j-15,-2,32,9,ground,-1.115,-.069)
 }else if(i===1){
    for(let j=0;j<6;j++){disc(0,48,26,paper);g.rotate(TAU/6)}
    disc(0,0,24,accent)
 }else if(i===2){
    g.fillStyle=paper;g.fillRect(-76,-43,152,97);g.fillRect(-37,-64,74,24)
    disc(0,4,48,ground);arc(0,4,34,7,paper);disc(-9,-5,14,accent);disc(55,-26,8,accent)
 }else if(i===3){
    disc(0,0,73,paper)
    for(let j=0;j<3;j++)arc(0,0,62-j*8,4,ground)
    disc(0,0,31,accent);disc(0,0,8,ground)
 }else if(i===4){
    arc(51,-4,26,11,paper);arc(-8,-17,47,22,paper,.0,Math.PI)
    poly(paper,[-66,-22],[50,-22],[30,17],[-44,17]);g.fillStyle=accent;g.fillRect(-66,49,135,8)
    for(let j=-1;j<=1;j++)arc(j*27-14,-50,19,6,accent,-.89,.51)
 }else if(i===6){
    g.rotate(.092);poly(paper,[-45,-35],[45,-35],[32,62],[-32,62])
    poly(accent,[-34,-13],[34,-13],[28,33],[-28,33]);disc(-8,1,6,paper);disc(8,21,4,paper)
    poly(paper,[9,-31],[24,-72],[33,-72],[20,-31])
    arc(-43,-47,24,7,accent,2.42,5.713)
 }else{
    disc(34,-31,26,accent)
    poly(paper,[-60,32],[-4,-76],[-4,26]);poly(paper,[7,25],[7,-30],[58,25])
    poly(paper,[-62,43],[71,33],[40,54],[-33,61])
 }
 g.restore()
}
export function identity(i,kind='sign',n=0){
 const p=stalls[i],ink=css(p.ink),accent=css(p.edge),paper=css(p.front),tone=css(p.tint)
 const [W,H]=({round:[384,384],poster:[384,576],flag:[256,704],sign:[1024,256],menu:[480,602],line:[800,108],word:[392,86]})[kind]
 const scale=({round:2/3,sign:.6875,poster:.75,line:.72})[kind]??1
 return drawOnce('bay13/print/'+[i,kind,n].join('/'),Math.round(W*scale),Math.round(H*scale),(g,width,height)=>{
    const w=W,h=H
    g.scale(width/w,height/h)
    const fill=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)}
    const word=(s,x,y,d,c,a,weight=900,font='Microsoft YaHei')=>decalText(g,s,x,y,d,c,a,weight,font)
    const stamp=(x,y,s,fg=paper,ac=accent,bg=ink)=>{
       g.save();g.translate(x,y);icon(g,i,s,fg,ac,bg);g.restore()
    }
    fill(0,0,w,h,ink)
    if(kind==='round'){
       g.strokeStyle=accent;g.lineWidth=8;g.beginPath();g.arc(192,192,159,0,TAU);g.stroke()
       stamp(192,188,1.604);return
    }
    if(kind==='flag'){
       fill(0,0,w,h,n?ink:tone);fill(17,0,7,h,accent);fill(w-23,0,7,h,accent)
       stamp(128,119,1.095,paper,accent,n?ink:tone)
       word(p.short[0],129,302,146,paper,162);word(p.short[1],129,474,146,paper,162)
       fill(49,573,158,7,accent);word('0'+(i+1),127,637,65,paper,127,900,'Arial');return
    }
    if(kind==='poster'){
       const base=n?ink:paper,text=n?paper:ink
       fill(0,0,w,h,base);fill(0,0,w,31,accent);fill(18,44,7,75,tone)
       word(p.latin,201,84,47,text,w-92,900,'Arial')
       g.save();g.translate(192,255);g.rotate(.146)
       for(let k=-7;k<=7;k++)fill(k*29-8,-99,9,244,tone)
       g.beginPath();g.arc(0,0,131,0,TAU);g.fillStyle=ink;g.fill();stamp(0,0,1.141);g.restore()
       word(p.name,192,444,57,text,325);word(p.sub,192,510,23,text,334)
       fill(18,544,345,8,accent);return
    }
    if(kind==='line'){
       if(n===0)word(p.sub,w*.5,h*.505,h*.615,paper,w-59)
       if(n===1){
          stamp(75,54,.457,paper,accent)
          fill(140,12,5,84,accent)
          word(p.latin.split('').join(' '),463,56,63,paper,568,900,'Arial')
       }
       if(n===2){
          const hours=['07:00 – 20:30','08:00 – 21:00','09:30 – 19:30','11:00 – 23:00','07:30 – 21:30','08:30 – 18:00']
          fill(11,14,211,80,accent)
          word('OPEN',116,56,54,ink,164,900,'Arial')
          word(hours[i],506,56,67,paper,471,800,'Arial')
       }
       return
    }
    if(kind==='word'){
       const d=(w-8)/p.name.length
       for(const [j,ch] of [...p.name].entries())word(ch,4+(j+.5)*d,42,76,paper,d-2)
       return
    }
    if(kind==='menu'){
       fill(10,10,w-20,h-20,paper)
       fill(19,19,w-38,111,ink);word('S O D A   /   05',w*.5,76,44,paper,397,900,'Arial')
       const labels=['白汐海盐冰','青柠气泡水','日落橘子茶','岛屿椰奶','夏日蜜桃冰']
       labels.forEach((k,j)=>{
          const y=193+j*75;word(k,167,y,46,ink,274)
          word([16,12,14,12,18][j]+'',388,y,48,tone,71,900,'Arial')
          fill(59,y+36,w-119,3,accent)
       })
       fill(44,h-45,w-88,9,tone);return
    }
    fill(0,7,w,6,accent);fill(0,h-13,w,6,accent);fill(243,47,4,162,tone)
    stamp(125,128,1.239)
    word(p.name,623,97,113,paper,686)
    word(p.latin.split('').join(' '),625,192,36,accent,664,900,'Arial')
 },{unlit:kind!=='poster'&&kind!=='menu'&&kind!=='flag',bright:kind==='round'?1.081:.863})
}
