import {CircleGeometry} from 'three'
import {seeded} from '../kit.js'
import {finish} from '../../pipeline/finish.js'
import {glowTube} from '../letters.js'
import {soft,corner,brass,steel,cream,teak,oak,coal,pane,spoke,plate,pendant,light,die,panelDoor,balconyBox,half,halves,rev} from '../quarters/craft.js'
import {awning,goods,boardStand} from '../quarters/tackle.js'
import {stalls,identity} from './labels.js'
const lamp=glowTube()
const disc=new CircleGeometry(.5,36)
const jar=rev([[.012,0],[.096,0],[.118,.271],[.139,.279],[.141,.322],[.007,.322]],12)

function bouquet(b,x,y,z,r,theme){
 const q=b.at(x,y,z)
 const mix=[0xffc177,0xffab82,0xfd8b82,0xffded1,0xfff4c0,0xc9a5ff]
 q.put(jar,0,0,0,1,1,1,r.pick([0xd2c4a1,steel,0x38777c,0x963924]),'coat')
 const base=.535+r()*.175
 for(let i=0;i<9;i++){
    const a=i*2.3994,h=base+r()*.155
    const X=Math.sin(a)*(.068+i*.0136),Z=Math.cos(a)*(.062+i*.0147)
    q.line([0,.31,0],[X,h,Z],.009,0x436338,'solid')
    q.put('frond',X*.819,.216+h*.472,Z*.816,.078,.264,.086,0x6d9945,'green',.76,a,.58)
    q.put('frond',X,h,Z,.133,.136,.147,mix[(theme+(i%4===1))%mix.length],'solid',r(),a)
    if(!(i%3))q.put('frond',X,h+.041,Z,.107,.068,.075,0xffd894,'paint',0,a)
 }
}
function record(b,x,y,z,j){
 const t=b.at(x,y,z,.117*Math.sin(j*13.41))
 t.box(0,0,0,.494,.494,.039,[0xdf6436,0xffcd71,0x74a39e,0x69648f,0xeaa4a5][j%5],'coat')
 t.rod(0,0,.022,.192,.026,0x182238,'solid',half,0,true)
 t.rod(0,0,.044,.068,.027,cream,'paint',half,0,true)
 t.box(-.172,.184,.028,.067,.043,.012,cream,'paint')
}
function stock(p,i,v,lod,n){
 const r=seeded(2141+i*731+n*117)
 const t=p.at(0,.059,0)
 t.box(0,.309,-.629,3.415,.604,1.074,v.tint,'wood')
 t.box(0,.661,-.592,3.476,.109,1.11,teak,'wood')
 for(const s of halves){
   plate(t,s*.72,1.694,-2.247,1.083,1.619,identity(i,'poster',s>0?1:0),brass,v.ink,.031)
   pendant(t,s*.984,3.174,-.716,.464,v.ink,.813,lod)
 }
 if(i===5&&n===1){
    const g=t.at(-.043,.713,-.72)
    g.xf.scale({x:.746,y:.684,z:.818})
    boardStand(g,{count:4,lod,seed:522})
    return
 }
 const count=i===1?2:i===2?2:3
 for(let k=0;k<count;k++){
    const y=.718+k*(i===1?.85:.547),z=-.25-k*.198
    t.box(0,y-.042,z-.063,3.291,.088,.387,oak,'wood')
    t.box(0,y-.083,z+.122,3.193,.025,.037,0xffd99a,'lit')
    if(lod&&i!==2&&i!==3){
       // Keep the same display rhythm at street range. Hide the tiny parts
       // (camera dials, vinyl labels, stems and bakery trays) before the shelves.
       for(let j=0;j<6;j++){
          const x=(j-2.5)*.541,accent=[0xffb764,0xfbe9c9,0xff8263,0x82ada4][(i+j+n+k)%4]
          if(i===1){
             t.box(x,y+.142,z-.078,.231,.284,.234,v.tint,'coat')
             t.put('globe',x,y+.461,z-.096,.409,.456,.418,accent,'solid')
          }else if(i===0){
             if(j===5)continue
             const a=(j-2)*.642
             t.box(a,y+.039,z-.114,.581,.072,.436,0x9b632b,'wood')
             t.put('globe',a,y+.152,z-.063,.51,.164,.369,k===0?0xda7e32:0xe39846,'solid')
          }else t.box(x,y+.158,z-.107,.369,.281,.261,j%2?accent:v.tint,'coat')
       }
       continue
    }
    if(i===1){
       for(let j=0;j<6;j++)bouquet(t,(j-2.5)*.538,y,z-.078,r,j+k+n)
    }else if(i===0){
       for(let j=0;j<5;j++){
          const a=(j-2)*.642
          t.box(a,y+.039,z-.114,.581,.072,.436,0x9b632b,'wood')
          for(let s=0;s<3;s++){
             const x=a+(s-1)*.173
             t.put('ball',x,y+.152,z-.063,.157,.164,.369,k===0?0xda7e32:0xe39846,'solid',-.14,.092)
             for(let d=0;d<3;d++)t.box(x,y+.221,z+d*.068-.143,.079,.008,.018,0xffdd80,'paint',.341)
          }
       }
    }else if(i===2){
       for(let j=0;j<5;j++){
          const x=(j-2)*.621
          t.put(soft,x,y+.168,z-.072,.434,.282,.174,j%2?steel:0x222634,'coat')
          t.put(corner,x+.041,y+.348,z-.101,.197,.077,.139,0x1b2832,'coat')
          t.rod(x+.019,y+.161,z+.077,.128,.163,0x253641,'metal',half,0,true)
          t.rod(x+.019,y+.161,z+.17,.092,.043,0x406987,'glass',half,0,true)
          t.box(x-.123,y+.234,z+.024,.087,.066,.033,cream,'paint')
       }
    }else if(i===3){
       for(let j=0;j<6;j++)record(t,(j-2.5)*.541,y+.242,z-.062,k*3+j+n)
    }else for(const s of halves)goods(t.at(.819*s,y,z),{key:i===4?'bean':'pearl',n:6,w:1.512,seed:i+n+k+(s>0?2:0),lod})
    if(!lod)for(const s of halves){
       t.box(s*.871,y+.054,z+.153,.286,.117,.011,cream,'solid',0,0,-.23)
       t.box(s*.871,y+.058,z+.162,.202,.017,.008,v.ink,'paint',0,0,-.23)
    }
 }
}
export function projectingDisc(p,i,x,y,z,lod){
 const v=stalls[i],t=p.at(x,y,z)
 t.box(0,.707,-.568,.078,.109,1.552,v.ink,'metal')
 t.box(0,.264,-1.233,.164,1.131,.136,coal,'metal')
 t.line([0,.072,-1.171],[0,.708,-.625],.036,brass,'metal')
 t.rod(0,0,0,.592,.174,v.ink,'coat',0,half,true)
 for(const s of halves){
    t.rod(0,.49,.231*s,.033,.427,coal,'metal')
    const f=t.at(.091*s,0,0,s*half)
    f.put(disc,0,0,.019,1.094,1.094,1,0xffffff,identity(i,'round'))
    f.put(spoke,0,0,.029,1.186,1.186,1.186,v.edge,lamp)
 }
}
const blade=[-4.775,-5.046,4.533,-4.697,4.227,2.788]
// Six street rooms use the same 12 m bay and the surveyed back wall.
// The two windows and a recessed vestibule leave the public walk untouched.
export function coastShop(b,i,lod){
 const v=stalls[i],alt=i%2===1
 const plinth=i===2||i===5?0x82a8a9:i===4||i===0?0xe5be85:0xe4deca
 const trim=i===0||i===4?oak:v.ink
 const box=(x,y,z,w,h,d,t,m='solid')=>b.box(x,y,z,w,h,d,t,m)
 const top=[5.72,5.23,6.708,5.927,5.717,5.493][i]
 box(0,top*.5,-2.51,12,top,.334,v.ink,'concrete')
 box(0,.048,-1.051,12,.105,2.878,plinth,finish('granite'))
 box(0,3.239,-1.002,12,.172,2.961,0xd7a974,'wood')
 box(0,3.91,-1.121,12,1.297,2.676,v.ink,'ribs')
 box(0,top-.321,-1.179,11.977,.691,2.616,plinth,'stone')
 box(0,top-1.016,-1.376,11.96,1.14,2.457,v.tint,'ribs')
 if(top>6.1)box(0,4.951,-1.37,11.971,1.104,2.359,v.ink,'metal')
 for(const s of halves){
    box(s*5.757,1.692,-1.036,.476,3.315,2.974,plinth,'tile')
    box(s*1.968,1.691,-1.064,.394,3.19,2.726,trim,'wood')
    box(s*1.504,1.672,-1.749,.91,3.169,1.281,v.tint,'wood')
    box(s*5.79,4.241,-1.109,.411,1.312,2.743,v.tint,'paint')
 }
 // Keep the silhouette visible across the boulevard. Only the interior
 // and the very fine hardware change after crossing the opposite street.
 const distant=lod===2
 const radius=i===2?1.294:1.113
 box(0,3.658,.191,11.766,.079,.106,v.edge,'brass')
 box(0,4.569,.277,11.876,.187,.577,trim,'coat')
 box(0,4.691,.273,11.974,.112,.606,steel,'metal')
 box(0,3.997,.24,5.875,.989,.109,v.ink,'paint')
 box(0,4.619,.43,11.867,.051,.192,brass,'brass')
 // Same physical letters and casting depth even in the middle tier.
 if(!distant||typeof document!=='undefined')die(b,v.name,0,4.06,.362,v.name.length*.817,.672,v.front,.129)
 for(const s of halves){
    if(!distant)plate(b,4.018*s,4.051,.344,2.904,.538,identity(i,'line',s<0?1:0),trim,v.ink,.037)
    box(s*5.661,1.512,.428,.159,2.851,.117,trim,'coat')
    box(s*5.659,1.787,.506,.043,2.311,.075,v.edge,lamp)
    box(s*5.703,.332,.412,.351,.531,.211,coal,'stone')
    const center=s*3.829
    const win=b.at(center,0,0)
    if(distant){
       win.box(0,1.65,-.558,3.453,2.416,.278,0x294257,'glass')
       win.box(0,1.267,-.229,3.271,.087,.317,oak,'wood')
    }else stock(win,i,v,lod,s<0?0:1)
    box(center,.342,.001,3.507,.642,.427,trim,'wood')
    box(center,.674,.034,3.516,.135,.447,plinth,'tile')
    box(center,2.631,.058,3.516,.119,.226,v.ink,'metal')
    box(center,2.998,.028,3.516,.217,.109,v.tint,'coat')
    for(let j=0;j<=3;j++){
       const x=center+3.376*(j/3-.5)
       box(x,1.827,.076,j===0||j===3?.098:.057,2.259,.141,trim,'metal')
       if(j<3){
          b.plane(x+.565,1.675,.019,1.079,1.893,0x90baca,pane)
          b.plane(x+.565,2.804,.031,1.069,.325,0xa4c9cd,pane)
       }
    }
    if(!distant){
       box(center,1.016,.11,3.402,.039,.079,brass,'brass')
       box(center,.759,.083,3.403,.035,.037,v.front,'paint')
       for(let k=0;k<5;k++)box(center+(k-2)*.575,.327,.239,.043,.497,.052,v.edge,'brass')
    }
    const door=b.at(s*.716,0,-.709,s*.129)
    panelDoor(door,0,.059,.035,1.367,2.582,distant?1:0,trim)
    box(s*1.59,1.65,-.316,.113,3.109,1.34,plinth,'paint')
    if(!distant)plate(b,s*1.769,1.67,.311,.514,.912,identity(i,'poster',s===1?1:0),brass,trim,.018)
    if(alt)awning(b.at(center,0,.128),3.888,2.901,radius,v.tint,lod,i===1?9:7,v.front)
    else{
       box(center,3.106,.639,3.921,.124,1.307,v.ink,'metal')
       for(const j of [-1,1])b.line([center+j*1.617,3.638,.227],[center+j*1.617,3.111,1.216],.027,steel,'metal')
       box(center,3.076,1.286,3.918,.092,.076,v.edge,lamp)
       box(center,3.169,1.256,3.988,.117,.153,v.tint,'coat')
    }
    if(!distant&&(i===1||i===4))balconyBox(b,center,4.728,.302,3.438,41+i+s,lod,i===1?'flower':'hedge')
    if(!distant){
       for(let m=0;m<7;m++)box(center+(m-3)*.537,top-.353,.071,.108,.726,.161,trim,'metal')
       box(center,top-.606,.129,3.875,.064,.108,v.edge,'brass')
    }
 }
 if(!alt)awning(b.at(0,0,.219),3.585,2.797,1.076,v.tint,lod,7)
 box(0,2.653,-.217,3.066,.156,.748,v.ink,'metal')
 if(!distant)plate(b,0,2.813,.211,2.309,.361,identity(i,'line',2),brass,coal,.018)
 box(0,top+.107,-1.233,11.966,.217,2.888,v.ink,'metal')
 box(0,top+.207,-1.226,12,.083,2.955,plinth,'stone')
 if(!lod){
    pendant(b,0,3.131,-.497,.328,trim,.794,lod)
    for(let k=0;k<15;k++){
       box((k-7)*.771,3.144,-1.052,.081,.096,2.751,oak,'wood')
    }
 }
 box(0,.142,-.328,2.955,.124,.699,0xad876a,'wood')
 box(0,.121,.189,3.16,.064,.299,0xf3ded3,'stone')
 if(distant){
    b.rod(blade[i],4.922,1.638,.592,.174,v.ink,'coat',0,half,true)
    b.box(blade[i],5.629,1.07,.078,.109,1.552,v.ink,'metal')
    if(i===2||i===3||i===5)box(i===2?3.011:-2.917,top+.866,-.749,3.624,1.,.064,trim,'coat')
    return
 }
 projectingDisc(b,i,blade[i],4.922,1.638,lod)
 if(i===2||i===3||i===5){
    const X=i===2?3.011:-2.917
    for(let j of halves)box(X+j*.892,top+.539,-.813,.091,1.232,.131,coal,'metal')
    plate(b,X,top+.866,-.749,3.599,.974,identity(i),steel,trim,.039)
 }
}
export function coastShopAnchors(b,i){
 const v=stalls[i]
 b.solid(0,-1.148,12,3.127,4.5,0,'commercial')
 for(const s of halves)light(b,s*3.412,2.441,-.382,0xffcf92,21,2.491,4.781)
 light(b,0,2.674,.599,v.edge,11.13,2.124,4.522)
}
