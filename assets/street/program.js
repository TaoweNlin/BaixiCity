import {press} from './press.js'
// One contact sheet supplies the film posters, arcade art, travel glossies,
// album sleeves and the projectionist's hand-lettered programme.
import {PlaneGeometry} from 'three'
import {drawOnce,seeded,PI} from './kit.js'
import {brush,typeset,foil,paper,ink} from './print.js'
const stories=[
 ['远岸列车','EASTBOUND','RAIL   /   04', '#ee6433','#e8b35e','#21616e'],
 ['风从海上来','A SUMMER WIND','SAIL   /   11','#24559a','#68cacc','#162f5a'],
 ['银色轨迹','AURORA','SPACE   /   12','#201f4b','#804367','#391739'],
 ['糖果游园','TICKET TO JULY','PLAY   /   07','#147388','#f99684','#783343']
]
function film(c,n){
 const [cn,en,no,sky,horizon,land]=stories[n]
 const {dot,line,ring,rect,poly,path,star,text,gradient}=brush(c)
 const rng=seeded(6093+n)
 rect(0,0,512,768,gradient(0,501,sky,horizon))
 for(let i=0;i<62;i++){
    const x=rng()*526,y=rng()*421
    if(i%8===0)star(x,y,rng()*7+6,paper)
    else dot(x,y,rng()*2+.25,paper)
 }
 if(n===0){
    dot(327,258,153,'#ffedb6')
    poly('#ae5847',[0,409],[221,282],[339,367],[463,243],[526,265],[526,619],[0,641])
    c.save();c.translate(-38,329);c.rotate(-.151)
    rect(-10,145,598,22,land)
    for(let i=0;i<2;i++){
       const x=i*317
       rect(x,0,311,133,paper);rect(x,13,311,106,'#dd3c28')
       rect(x+6,16,299,71,land)
       for(let j=1;j<6;j++)rect(x+j*51,13,7,93,paper)
       rect(x+41,68,215,9,'#ffb455')
       for(let j=0;j<2;j++)dot(x+42+j*213,132,14,land)
    }
    c.restore()
    line(0,222,512,171,land,6);line(90,102,90,556,land,12)
    for(let k=0;k<5;k++)poly(land,[k*135-117,556],[k*135+9,414-k*19],[k*135+143,559])
 }else if(n===1){
    dot(178,242,122,'#ffeca9')
    rect(0,393,512,199,'#13668a')
    for(let i=0;i<78;i++)rect(rng()*512,396+rng()*134,9+rng()*99,2+rng()*3,'#b6e4cd')
    poly('#ec562d',[64,383],[443,383],[372,447],[157,447])
    poly(paper,[263,82],[264,364],[98,364])
    poly('#ffbb4d',[276,159],[413,364],[276,364])
    for(let i=0;i<8;i++){
       const x=58+rng()*389,y=197+rng()*191
       if(x>164&&x<346)continue
       path(land,'M'+x+' '+y+'q19 -12 30 7q18 -17 37 -9q-25 2 -38 19q-9 -17 -29 -17')
    }
    for(let s of [-1,1]){c.save();c.translate(256,0);c.scale(s,1);path(land,'M256 499Q161 426 26 498L0 510Q-52 467 -141 531L-263 521V579H256Z');c.restore()}
 }else if(n===2){
    dot(232,275,144,'#ff9887');dot(193,245,135,sky)
    c.save();c.translate(244,309);c.rotate(-.572);c.scale(1,.228)
    ring(0,0,241,paper,8);ring(0,0,213,foil,3);c.restore()
    star(330,261,34,'#ffe281');star(125,212,15,paper)
    for(let j=0;j<36;j++)line(j*17,536,j*17,521-rng()*Math.abs(j-14)*6,land,19)
    c.save();c.translate(294,450);c.rotate(.227)
    path(paper,'M-18 96 Q-51 21 -20 -39 Q-39 -47 -27 -71 Q-7 -107 14 -68 Q19 -40 2 -34 Q25 28 67 58 L22 89 L12 61 L8 98Z')
    path('#f5bf92','M-14 -32Q38 -23 70 -65T154 -95 Q108 -73 76 -32T-14 -18Z')
    c.restore()
 }else{
    rect(0,311,512,252,'#ef8868')
    for(let j=0;j<8;j++)line(256,321,84*j-54,545,paper,25)
    dot(256,286,182,'#fcba5a');ring(256,286,175,'#fff8e0',7)
    for(let j=0;j<5;j++){
      c.save();c.translate(256,306);c.rotate(j*2*PI/5)
      path('#fff6cb','M0 20 Q-130 -49 -25 -143L0 -114L27 -143Q126 -52 0 20');c.restore()
    }
    dot(256,306,47,land);dot(256,306,28,'#ffca62');star(256,306,21,paper)
    for(let i=0;i<6;i++){dot(i*111,536,63,land);star(i*111,508,18,paper)}
 }
 rect(0,541,512,227,land)
 for(const x of [18,494])line(x,17,x,747,paper,4)
 rect(18,19,476,61,land)
 text(press().initials+'    •    '+no,256,49,27,foil,405,'Georgia',730)
 text(cn,256,606,76,paper,414,'SimSun',920)
 text(en,256,681,29,foil,377,'Arial',790)
 line(17,743,495,743,paper,5);line(59,716,458,716,foil,2)
}
function monitor(c,n){
 const {rect,text,star,ring,line,dot}=brush(c)
 const [,en,,,sun,land]=stories[n]
 rect(0,0,512,256,'#132542')
 if(n<2){
    const glow=n?'#ffac33':'#56f6fd'
    const rng=seeded(105+n)
    for(let j=0;j<45;j++)dot(rng()*512,rng()*256,rng()*1.3+.9,paper)
    for(let j=0;j<18;j++)line(256,147,j*52-184,256,glow,2)
    for(let j=0;j<6;j++)line(0,155+3*j*j,512,155+3*j*j,glow,1)
    const motif=n?['00011000','10111101','11111111','10111101','11111111','01100110','10000001']:['0100010','0010100','0111110','1101011','1111111','0111110','0100010']
    for(let k=0;k<3;k++)for(let j=0;j<motif.length;j++)for(const [i,f]of [...motif[j]].entries())if(f==='1')rect(72+k*163+i*6,16+j*6,6,6,k===1?sun:glow)
    text(n?'WAVE  17':'ORCA  DASH',256,103,51,sun,404,'Arial',950)
    text('P R E S S   S T A R T',256,189,21,paper,287,'Arial',880)
    for(let j=0;j<60;j++)rect(0,j*4,512,1,'#07161a55')
 }else if(n===2){
    rect(0,0,512,256,land);rect(14,13,484,231,'#7c2530')
    text('本 日 场 次',256,56,37,foil,421,'SimSun',900)
    for(let j=0;j<3;j++){
       line(31,85+j*50,481,85+j*50,foil,1)
       text(stories[j][0],168,110+j*50,29,paper,221)
       text(['15:30','17:10','19:30'][j],376,110+j*50,30,foil,108,'Georgia')
    }
 }else{
    rect(0,0,512,256,'#102f3a')
    for(const j of [7,15]){rect(j,j,512-j*2,256-j*2,'#e5ab62');rect(j+2,j+2,508-j*2,252-j*2,'#16343a')}
    for(let k=-2;k<=2;k++)star(256+51*k,60,k?11:16,foil)
    text(press().hotel,256,127,57,paper,429,'Georgia')
    text(press().hotelCaption,256,194,32,foil,300,'SimSun')
 }
}
let map
const pieces=[]
export function programmeAtlas(){
 if(!map)map=drawOnce(press().programme,2048,1024,c=>{
    for(let j=0;j<8;j++){
       c.save();c.translate(j%4*512,j<4?0:768);c.beginPath();c.rect(0,0,512,j<4?768:256);c.clip()
       if(j<4)film(c,j);else monitor(c,j-4)
       c.restore()
    }
 },{bright:1.018})
 return map
}
export function printPanel(b,i,x,y,z,w,h,twist=0){
 if(!typeset()){b.box(x,y,z,w,h,.008,0xe0825c,'paint');return}
 const sheet=programmeAtlas()
 if(!pieces[i]){
    const face=new PlaneGeometry(1,1),uv=face.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setXY(j,(i%4*512+3+uv.getX(j)*506)/2048,1-(3+(i<4?0:768)+(1-uv.getY(j))*(i<4?762:250))/1024)
    face.afRigid=true;face.name='场刊 / '+i;pieces[i]=face
 }
 b.put(pieces[i],x,y,z,w,h,1,0xffffff,sheet,0,0,twist)
}
