// Fittings on the room face of a display, aligned to its existing bays.
// The book covers and the inventory behind the glass use the same stock.
import {PI,drawOnce,foot,seeded} from '../../library/kit.js'
import {shelving,edition} from './editions.js'
import {brush,paper,foil,ink,typeset} from './print.js'
import {flowers} from './wares.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const forest=0x164347,green=0x155451,walnut=0x874727,cherry=0x633525,honey=0xcf874e,brass=0xe2b464,white=0xfff0c1
const cushion=new RoundedBoxGeometry(1,1,1,2,.18)
const categories=[
 ['城市漫游','CITY WALKS'],['岛屿文学','FICTION'],['艺术设计','ART & DESIGN'],
 ['旅行地图','MAPS'],['儿童绘本','CHILDREN'],['海风月刊','PERIODICALS'],
 ['新书到店','JUST IN'],['收银台','CHECKOUT'],['自由阅览','READING'],
 ['月下书展','NIGHT VOYAGE'],['书市街口','STREET EXIT'],['杏花里站','BUS  17']
]
function plaque(b,no,x,y,z,w,h){
 const id=no%categories.length
 b.box(x,y,z,w+.076,h+.068,.062,brass,'brass')
 b.box(x,y,z+.028,w+.059,h+.047,.023,forest,'paint')
 if(!typeset())return
 b.plane(x,y,z+.041,w,h,0xffffff,shelfSign(id))
}
export function shelfSign(id){
 const [name,en]=categories[id]
 return drawOnce('架标 / '+name,512,128,c=>{
    const {rect,ring,line,star,text}=brush(c)
    rect(0,0,512,128,'#13363b')
    ring(65,65,49,foil,2)
    if(id===7||id===9)star(65,65,20,foil)
    else text(id===11?'17':id===10?'↗':('0'+(id+1)).slice(-2),65,67,48,paper,69,'Georgia')
    text([...name].join(' '),310,46,57,paper,327,'SimSun',920)
    text(en,310,100,24,foil,337,'Arial',690)
    line(132,15,132,114,foil,2)
 },{bright:.992})
}
export const shelfSignId=material=>categories.findIndex(([name])=>material.name==='架标 / '+name)
export function crossSign(q,no,w=1.879,drop=.831){
 q.box(0,0,0,w+.141,w*.272+.076,.144,cherry,'wood')
 for(const s of [-1,1]){
    q.rod(s*w*.394,drop*.5+w*.156,0,.018,drop,brass,'metal')
    plaque(q.at(0,0,0,s===1?0:PI),no,0,0,.081,w,w*.25)
 }
}
export function endWalls(b,p,lod){
 let seq=0
 for(const e of p.edges){
    if(!e.shop)continue
    for(const bay of e.bays){
       if(bay.post||bay.w<1.04)continue
       const q=e.local(b).at(bay.x,.04,-.973,PI),w=bay.w-.11
       const k=seq++,height=2.235
       if(k%4!==2){
         shelving(q,{w,height,start:.267,wood:k%3?walnut:cherry,seed:k*71+17,lod,light:true})
       }else{
         q.box(0,1.119,0,w,height,.395,forest,'paint')
         for(let s of [-1,1]){
            q.box(s*w*.479,1.121,.164,.1,height,.198,brass,'brass')
            q.box(s*w*.457,1.121,.196,.025,height,.073,cherry,'wood')
         }
         for(const row of [0,1]){
            q.box(0,.173+row*.946,.255,w+.04,.097,.358,honey,'wood')
            q.box(0,.217+row*.946,.414,w+.04,.024,.044,brass,'brass')
            const n=Math.max(1,Math.floor((w-.159)/.603))
            for(let i=0;i<n;i++)edition(q,i+row*4+k*3,(i-(n-1)*.5)*(w-.23)/n,.616+row*.946,.284,Math.min(.78,(w-.21)/n*1.31),-.093)
         }
       }
       q.box(0,.082,.139,w+.102,.155,.426,forest,'paint')
       q.box(0,2.256,.124,w+.122,.174,.43,cherry,'wood')
       q.box(0,2.346,.107,w+.141,.032,.475,honey,'wood')
       q.box(0,2.193,.349,w+.116,.033,.057,brass,'brass')
       if(!lod){
          plaque(q,k%6,0,2.273,.366,.982,.245)
          for(const j of [-1,1]){
             const t=q.at(j*w*.362,2.368,.003)
             if((k+j+5)%4===1)flowers(t,67+k,0,.648)
             else for(let i=0;i<3;i++)edition(t,k+i+j,0,.021+i*.042,.035,.349,-PI*.5,j*(.023+i*.031))
          }
       }
       q.solid(0,.179,w+.067,.347,2.388,0,'bookcase.liner')
    }
 }
}
function banker(q){
 q.rod(0,.018,0,.123,.036,brass,'brass',0,0,true)
 q.rod(0,.045,0,.089,.026,green,'coat')
 q.rod(0,.226,0,.017,.37,brass,'brass')
 q.rod(0,.097,0,.032,.088,brass,'brass')
 q.rod(0,.393,0,.022,.343,brass,'brass',0,PI*.5)
 for(let s of [-1,1]){
    q.line([s*.166,.393,0],[s*.166,.439,.081],.013,brass,'brass')
    q.put('ball',s*.167,.439,.082,.044,.044,.044,brass,'brass')
 }
 q.put(cushion,0,.454,.082,.331,.139,.192,0x09755b,'coat',.28)
 q.put(cushion,0,.398,.067,.337,.034,.198,brass,'brass',.28)
 q.put('ball',0,.387,.066,.29,.069,.171,white,'lit',.28)
 q.line([.125,.387,.076],[.121,.269,.076],.004,brass,'brass')
 q.rod(.121,.265,.076,.012,.021,brass,'brass')
}
function journal(b,seed){
 const r=seeded(803+seed)
 for(const s of [-1,1]){
   const q=b.at(s*.116,.027,0)
   q.box(0,-.022,0,.234,.009,.305,0x8c4028,'wood')
   q.box(0,0,0,.231,.036,.298,0xffedc6,'paper',0,-s*.078)
   for(let i=-5;i<=5;i++){
      const length=i%4?.128+r()*.048:.088
      q.box(-.083+length*.5,.0194+(.083-length*.5)*s*.078,i*.021,length,.0018,.003,0x8a6250,'paint',0,-s*.078)
   }
 }
 b.box(0,.021,0,.008,.014,.319,0xbd854b,'canvas')
 b.box(.033,.039,.106,.017,.002,.191,0xbd3c27,'canvas')
 b.rod(.313,.01,0,.008,.215,0xd69831,'wood',PI*.5,.202)
}
export function readingDesk(b,seed,lod){
 b.put(cushion,0,.731,0,2.189,.099,.872,walnut,'wood')
 b.box(0,.658,0,2.114,.083,.758,cherry,'wood')
 b.box(0,.691,0,2.131,.017,.784,brass,'brass')
 for(const s of [-1,1]){
   b.box(.933*s,.34,0,.078,.623,.652,forest,'paint')
   b.box(.933*s,.05,0,.147,.082,.741,brass,'brass')
   b.box(.933*s,.315,0,.091,.423,.421,walnut,'wood')
 }
 b.solid(0,0,2.164,.864,.811,0,'desk')
 foot(b,0,0,2.837,1.248)
 b.anchor('light',-.815,1.099,.227,0,{fixture:'canopy',power:1.6,reach:1.58,color:0xffc55d,width:.593})
 if(lod)return
 b.put(cushion,.031,.791,-.031,1.211,.012,.624,green,'canvas')
 banker(b.at(-.821,.781,.129,-.192))
 journal(b.at(.031,.798,-.088,-.096),seed)
 for(let i=0;i<4;i++)edition(b,seed+i,.813,.803+i*.041,-.018,.351,-PI*.5,.047*i)
 flowers(b.at(.503,.797,.127),seed,0,.528)
}
