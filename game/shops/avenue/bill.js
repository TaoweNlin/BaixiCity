import {drawOnce,seeded,PI} from '../../library/kit.js'
import {brush,typeset,paper,foil} from './print.js'
// Flat enamel print recessed between the glazing and the brass ribs.
function nightVoyage(){
 if(!typeset())return null
 return drawOnce('纸上夜航 · 开幕',768,1280,g=>{
    const {dot,line,ring,path,text,star,gradient,poly,rect}=brush(g)
    const gold='#ffe0a2',navy='#0e2637',azure='#81e7d3'
    const rnd=seeded(1127)
    rect(0,0,768,1280,gradient(0,906,'#102438','#0e4150','#408c94','#f6dea2'))
    for(let j=0;j<101;j++){
       const x=rnd()*768,y=rnd()*655
       if(j%9)dot(x,y,.8+rnd()*1.7,paper)
       else star(x,y,4+rnd()*9,gold)
    }
    ring(384,462,268,foil,2)
    dot(384,462,245,gradient(182,789,'#fff4c8','#f7ca6c','#ff8748'))
    for(let j=0;j<2;j++){
       const q=j?'#15495a':'#277579'
       const d=j*45
       poly(q,[0,514+d],[103,467+d],[219,573+d],[290,538+d],[414,640+d],[606,565+d],[768,454+d],[768,761],[0,761])
    }
    rect(0,679,768,419,gradient(679,948,'#329b9f','#105168',navy))
    for(let j=0;j<180;j++){
       const x=rnd()*768,y=680+rnd()*234
       rect(x,y,8+rnd()*108,1+rnd()*2.3,Math.abs(x-360)<105?gold:azure)
    }
    // The two sails also read as open book leaves.
    poly('#ed7137',[135,645],[629,645],[538,750],[243,750])
    poly('#a5392d',[243,750],[135,645],[383,669],[383,764])
    poly('#ffbd5f',[383,669],[629,645],[538,750],[383,764])
    for(const s of [-1,1]){
       g.save();g.translate(384,668);g.scale(s,1)
       path('#165664','M4 0 Q96 -37 264 -53 L201 -238 Q88 -251 4 -147Z')
       path('#fff0c7','M4 -9 Q129 -64 254 -59 L164 -290 Q83 -267 4 -190Z')
       path('#cf873e','M4 -13 Q115 -98 196 -100 L112 -300 Q53 -249 4 -209Z')
       path('#fff8d8','M4 -14 Q117 -157 186 -114 Q121 -173 54 -347 Q2 -265 4 -210Z')
       g.restore()
    }
    rect(0,908,768,372,navy)
    star(384,289,34,'#fffbee')
    for(let j of [-1,1])star(384+j*78,335,13,'#fffbee')
    line(47,49,719,49,gold,4)
    line(47,171,719,171,gold,2)
    text('H  A  R  U  M  I     /     N o .  0 1',384,112,35,gold,604,'Georgia')
    text('纸 上 夜 航',384,961,103,paper,648,'SimSun',900)
    text('N I G H T    V O Y A G E',384,1055,41,gold,543,'Georgia')
    line(86,1107,683,1107,gold,2)
    text('晴海书房   ·   立体书展',384,1171,39,paper,595)
    line(47,1232,719,1232,gold,4)
    for(let x of [22,746])line(x,27,x,1250,gold,4)
 },{bright:.991})
}
export function posterCase(q,art=nightVoyage()){
 const brass=0xd59d52,green=0x123a40,mid=0x80562d
 q.box(0,1.538,-.034,1.709,3.082,.388,green,'paint')
 q.box(0,.177,.069,1.802,.32,.413,green,'metal')
 q.box(0,.341,.109,1.849,.063,.412,brass,'brass')
 q.box(0,.411,.108,1.756,.066,.296,mid,'wood')
 q.box(0,1.668,.162,1.436,2.344,.119,brass,'brass')
 if(art)q.plane(0,1.668,.225,1.344,2.24,0xffffff,art)
 for(const s of [-1,1]){
    const x=s*.781
    q.rod(x,1.66,.159,.059,2.482,mid,'brass',0,0,true)
    for(const y of [.506,.636,2.654,2.816]){
       q.rod(x,y,.157,.078,.064,brass,'brass')
    }
    q.box(s*.698,1.668,.226,.023,2.326,.026,0xffd27b,'lit')
    for(let i=0;i<5;i++)q.box(s*(.113+i*.167),.196,.274,.029,.168,.024,brass,'brass')
 }
 q.box(0,2.958,.126,1.847,.111,.467,brass,'brass')
 q.box(0,3.042,.139,1.95,.073,.568,green,'metal')
 q.box(0,2.884,.225,1.428,.052,.327,0xffda72,'lit')
 q.solid(0,.074,1.768,.517,3.067,0,'poster.case')
 q.anchor('light',0,2.756,.422,0,{fixture:'canopy',power:4.87,reach:2.798,color:0xffc458,width:1.418})
}
