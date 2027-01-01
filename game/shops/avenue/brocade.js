// The service face of a stall is seen first by a passenger getting off
// the bus. Design it as fabric, with a printed crest on a bamboo frame.
import {PI,TAU,drawOnce} from '../../library/kit.js'
import {brush,typeset,hex,foil,paper} from './print.js'
const dark=0x263249,rattan=0xd4964c,wood=0x774130
function dye(kind,name,en,no,tint,base){
 if(!typeset())return null
 return drawOnce('夜集 · '+name,640,392,g=>{
    const {dot,rect,ring,line,path,star,text}=brush(g)
    const pale=hex(tint),deep=hex(base)
    rect(0,0,640,392,deep)
    for(const x of [2,16,619,634])rect(x,2,4,390,pale)
    for(let j=0;j<5;j++)for(let i=-1;i<10;i++){
       const x=i*80+j%2*40,y=338+j*18
       dot(x,y,40,deep)
       for(let k=0;k<4;k++)ring(x,y,39-k*8,k===0?foil:pale,k?1:2)
    }
    for(let i=0;i<9;i++)for(let j=0;j<3;j++){
       const x=55+i*66+(j%2)*21,y=69+j*68
       star(x,y,i%3?4:9,pale)
    }
    dot(182,177,126,pale);ring(182,177,117,deep,3);dot(182,177,101,deep)
    g.save();g.translate(182,177)
    if(kind==='fruit'||kind==='pearls'){
       for(const x of [-29,27])dot(x,12,44,paper)
       path(foil,'M0 -11 Q-47 -66 -57 -70 Q-2 -72 0 -11 M0 -8 Q63 -14 72 -60 Q4 -74 0 -8')
       star(47,22,13,pale)
    }else if(kind==='photo'){
       rect(-64,-33,128,88,paper);rect(-25,-53,56,26,paper)
       dot(0,10,41,deep);ring(0,10,32,pale,7);star(4,8,18,paper)
    }else if(kind==='tea'){
       path(paper,'M-69 -33 H38 V14 Q38 58 -17 58 Q-69 58 -69 12Z')
       ring(39,-1,27,paper,9);line(-76,65,58,65,foil,8)
       for(let i=-1;i<=1;i++)line(i*34-23,-78,i*34-8,-46,pale,6)
    }else if(kind==='shells'||kind==='fans'){
       for(let i=-3;i<=3;i++){g.save();g.rotate(i*.36);path(paper,'M-5 30L-24 -56Q0 -92 22 -58L5 30Z');g.restore()}
       dot(0,0,24,pale);line(0,0,0,64,foil,11)
    }else{
       for(let i=0;i<5;i++){g.rotate(TAU/5);path(paper,'M0 0 Q-40 -40 -8 -74 L0 -64 L10 -74 Q40 -43 0 0')}
       dot(0,0,16,foil)
    }
    g.restore()
    rect(321,78,274,180,deep)
    text('杏 花 夜 集   /   '+String(no+1).padStart(2,'0'),455,99,24,foil,245,'SimSun')
    line(323,126,589,126,pale,3)
    text(name,457,181,56,paper,261,'SimSun',940)
    text(en,457,240,20,pale,253,'Arial')
    line(326,270,591,270,paper,2)
    for(let j=1;j<5;j++)rect(127*j,0,2,392,'#1d1c2440')
 },{bright:.943})
}
export function streetCloth(b,stall,tint,base,lod){
 const q=b.at(0,0,-1.291,PI)
 for(const s of [-1,1])q.box(s*1.693,1.314,.009,.091,2.618,.093,wood,'wood')
 q.box(0,.442,.013,3.364,.877,.038,wood,'wood')
 for(let j=-7;j<=7;j++)q.box(j*.213,.389,.043,.196,.675,.029,j%4?0xab6340:0xcf8c52,'wood')
 q.box(0,.831,.033,3.589,.101,.113,rattan,'wood')
 q.box(0,.087,.066,3.593,.14,.191,dark,'metal')
 q.box(0,2.586,.043,3.642,.126,.203,dark,'metal')
 const cloth=dye(stall.kind,stall.title,stall.label,stall.num,tint,base)
 if(cloth)q.plane(0,1.677,.053,2.636,1.536,0xffffff,cloth)
 q.rod(0,.898,.049,.035,2.773,rattan,'wood',0,PI*.5)
 q.box(0,2.496,.096,2.782,.023,.119,0xffd271,'lit')
 if(lod===0)for(const s of [-1,1]){
    const x=s*1.469
    for(let j=0;j<4;j++)q.box(x,1.029+.174*j,.192,.042,.053,.053,rattan,'wood')
    q.rod(x,2.304,.186,.012,.591,dark,'metal')
    q.put('ball',x,2.124,.153,.305,.519,.288,stall.num%2?0xff9e40:0xffcf7e,'lit')
    for(const j of [-1,1])q.rod(x,2.124+j*.243,.153,.084,.073,dark,'coat')
    for(let j=-2;j<=2;j++){
       const w=.319-j*j*.017
       q.put('ring',x,2.124+j*.071,.154,w,w,.091,0xc7462c,'coat',PI*.5)
    }
    q.rod(x,1.775,.153,.031,.164,0xd64626,'canvas')
 }
}
