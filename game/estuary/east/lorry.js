// Fleet envelopes use the same centre positions in the contact index and
// the visual build. Freight bays retain a clear aisle even at the rear lift.
import {PI,Pad,rounded,blue,ink,frost,mist,steel,sea,light,sun,coral,azure} from './skin.js'
import {freightTag} from './freight-labels.js'
import {unit} from './goods.js'
import {wheel} from './vehicles.js'
import {sign} from './livery.js'

const graphite=0x192942,ivory=0xe6f2f3,glass=0x103a56
const short={w:2.224,l:7.353,h:3.174,r:.407,cab:2.313}
const long={w:2.464,l:10.476,h:3.781,r:.492,cab:2.776}
// x, z, yaw, model, livery, fleet ID
const lots={
 '港机零担中转库':[
    [954.5,-664.542,0,long,'cross',1],
    [1024,-664.542,0,long,'container',2]
 ],
 '同城快运分拣中心':[
    [1084.5,-663.109,0,short,'parcel',3],
    [1100,-663.109,0,short,'parcel',4]
 ],
 '北埠电池周转库':[[963.5,-629.906,PI,short,'cell',5]],
 '快检一线库':[[985.5,-537.719,0,long,'scan',6]]
}

const liveries={
   parcel:[ivory,azure,sun],cell:[ivory,0x048589,sea],scan:[0x1f67c4,0x17497e,sun],
   cross:[0xffb32a,blue,0xff741b],container:[ivory,azure,sun]
}
function cab(p,lod,size,label){
 const {w,h,l,r,cab}=size,[body,trim,pin]=liveries[label]
 const van=size===short,W=w-.087,Y=2*r+.184,Z=-cab*.5
 if(lod===2){
   p.box(0,.793,Z,W,1.192,cab,body,'paint')
   p.box(0,Y+.901,Z-.07,W-.066,1.481,cab-.158,glass,'glass')
   p.box(0,h-.62,Z-.246,W-.064,.52,cab-.46,body,'paint')
   p.box(0,.718,.024,W*.782,.219,.153,light,'lit')
   return
 }
 const pad=new Pad()
 const roof=h-(van?.461:.803),belt=Y+.523
 const n=lod?2:5
 const row=(y,inset,front,round)=>{
    const loop=rounded(0,(-cab-front)*.5,W-inset,cab-front,round,n)
    return loop.concat([loop[0]]).map(([x,z])=>[x,y,z])
 }
 const low=row(Y,0,.012,.223),stripe=row(Y+.094,.009,.01,.214)
 const lower=row(belt-.091,.031,.036,.239),sill=row(belt,.039,.044,.236)
 const brow=row(roof-.211,.117,.422,.297),top=row(roof,.09,.41,.295)
 const loft=(a,b,color,kind='paint')=>pad.grid([a,b],color,kind,{wrap:true})
 loft(low,stripe,pin)
 loft(stripe,lower,body)
 loft(lower,sill,graphite)
 loft(sill,brow,glass,'glass')
 loft(brow,top,body)
 // Air fairing rises to the body roof without floating above the cab.
 const peak=row(h-.073,.132,cab*.652,.171)
 loft(top,peak,body)
 pad.cap(peak.slice(0,-1).map(([x,y,z])=>[x,z]),h-.073,body)
 pad.commit(p)
 p.box(0,.787,Z,W-.739,.87,cab-.145,trim,'metal')
 p.box(0,.779,-.352,W+.033,.783,.685,body,'paint')
 p.box(0,.453,-.154,W+.084,.277,.376,trim,'metal')
 p.box(0,.685,-.037,W-.225,.28,.179,graphite,'grate')
 p.box(0,.931,-.026,W-.066,.118,.154,trim,'paint')
 p.box(0,.915,.07,W-.215,.056,.048,light,'lit')
 p.box(0,belt-.213,-.007,.492,.121,.102,trim,'paint')
 p.box(0,.486,.054,.519,.147,.041,0x1e6bc2,'metal')
 p.box(0,roof-.073,-.33,1.246,.179,.212,trim,'paint')
 if(!lod){
    p.box(0,roof-.095,-.223,1.013,.062,.029,pin,'lit')
    p.box(0,roof-.087,-.414,W-.614,.197,.293,ink,'rubber')
    p.box(0,1.067,-.017,.971,.065,.11,steel,'metal')
    p.box(0,.459,.087,.347,.025,.017,frost,'paint')
    p.rod(0,belt-.202,.079,.091,.037,sea,'metal',PI/2)
    for(const s of [-1,1]){
       p.line([.08*s,belt+.062,-.011],[.658*s,belt+.216,-.05],.024,ink,'rubber')
       p.line([.274*s,belt+.128,-.027],[.819*s,belt+.332,-.121],.021,ink,'rubber')
    }
 }
 for(const s of [-1,1]){
    p.box(s*(W/2-.192),.736,.059,.262,.176,.041,frost,'lit')
    p.box(s*(W/2-.112),.547,.02,.103,.121,.085,pin,'lit')
    p.box(s*(W/2-.059),1.374,-cab+.442,.114,.529,.751,body,'paint')
    p.box(s*(W/2-.059),1.955,-cab+.431,.108,1.629,.649,body,'paint')
    p.box(s*(W/2-.009),Y+.083,-cab+.208,.081,.44,.52,trim,'paint')
    p.line([s*(W/2-.116),belt,-.316],[s*(W/2-.143),roof-.104,-.766],.058,body,'paint',true)
    const q=p.at(s*(W/2-.027),0,-cab*.586,PI/2*s)
    q.box(-.364*s,belt-.221,.024,.209,.048,.066,ink,'rubber')
    p.box(s*(W/2-.107),Y-.023,-1.278,.444,.189,1.363,body,'paint')
    p.box(s*(W/2-.227),.629,-cab+.418,.498,.401,.718,trim,'grate')
    if(!lod){
       p.box(s*(W/2-.196),.406,-cab+.434,.572,.109,.738,mist,'grate')
       const x=s*(W*.5+.145)
       p.line([s*(W*.5-.129),belt+.782,-.817],[x,belt+.767,-.424],.041,graphite,'metal')
       p.box(x,belt+.534,-.424,.164,.445,.142,trim,'paint',s*.251)
       p.box(x,belt+.534,-.503,.128,.397,.024,steel,'glass',s*.251)
       p.box(s*.72,roof+.029,-.509,.167,.071,.121,pin,'lit')
       q.box(-.681*s,belt+.441,.057,.075,.923,.084,mist,'metal')
    }
 }
}

function crate(p,lod,size,label,id){
 const {w,h,l,cab}=size
 const d=l-cab-.337,y=size===short?1.071:1.216
 const span=h-y
 if(label==='container'){
   unit(p.at(0,y,-l*.5+3.262,PI/2),lod,6.096,2.436,0x099ca3,false,id)
   p.box(0,y-.171,-.482,w-.113,.305,7.133,blue,'metal')
   return
 }
 const q=p.at(0,0,-l*.5+d*.5+.094)
 const tint=label==='cross'?0xf4b62d:label==='cell'?sea:label==='scan'?azure:0x096cdb
 q.box(0,y+span*.5,0,w,span,d,ivory,'paint')
 q.box(0,h-.088,0,w+.028,.169,d+.019,tint,'coat')
 for(const s of [-1,1]){
    const side=q.at(s*w*.5,0,0,s*PI/2)
    side.box(0,y+.112,0,d,.224,.061,tint,'paint')
    const width=Math.min(d*.747,4.319)
    if(label==='scan'){
       sign(side,'freight',-1.461*s,y+.527*span,.042,2.477,1.074)
       if(lod<2){
          sign(side,'marine',.757*s,y+.512*span,.045,1.834,.472)
          side.box(s*2.644,y+.548*span,.032,.243,1.553,.049,sea,'paint',0,-.451*s)
       }
    }else freightTag(side,label,0,y+.571*span,.037,width,.232*width)
    if(lod===2)continue
    side.box(-s*(d*.5-.13),y+.5*span,.014,.233,span,.047,mist,'metal')
    side.box(s*(d*.5-.04),y+.5*span,.012,.072,span,.039,steel,'metal')
    if(!lod){
       side.box(0,y+.327,.026,d-.206,.058,.03,blue,'metal')
       for(const k of [-1,1])side.box(k*(d*.5-.461),y+.122,.045,.399,.067,.041,sun,'lit')
       for(let i=0;i<3;i++)side.box((i-1)*.251,y+.407,.047,.147,.149,.038,tint,'paint',0,-.397)
       const back=q.at(0,0,-d*.5,PI)
       back.box(s*w*.243,y+span*.5,.018,w*.47,span-.237,.109,frost,'paint')
       for(const t of [-1,1]){
          back.rod(s*w*.243+t*.377,y+span*.5,.087,.032,span-.216,steel,'metal')
          back.box(s*w*.243+t*.363,y+.491,.131,.249,.061,.073,blue,'metal')
       }
       back.box(s*w*.381,y+.263,.107,.216,.118,.063,coral,'lit')
    }
 }
}
function lorry(p,lod,size,label,id){
 const {w,l,r,cab:depth}=size
 const van=size===short
 p.box(0,r+.231,0,w-.798,.563,l-.756,graphite,'metal')
 p.box(0,2*r+.037,-depth*.5,w-.091,.198,l-depth-.079,steel,'metal')
 p.box(0,.499,-l*.5+.147,w-.065,.164,.314,mist,'metal')
 cab(p.at(0,0,l*.5),lod,size,label)
 crate(p,lod,size,label,id)
 for(const s of [-1,1]){
    const locations=van?[l*.5-1.236,-l*.5+1.549]:[l*.5-1.282,-l*.5+1.648,-l*.5+2.867]
    for(const z of locations){
       if(lod===2)p.box(s*(w*.5-.182),r,z,.363,r*1.985,1.896*r,graphite,'rubber')
       else wheel(p.at(s*(w*.5-.195),r,z,s*PI/2),lod,r,.364,azure)
    }
    if(lod===2)continue
    const z=van?-.042:.263
    p.box(s*(w*.5-.446),.672,z,.626,.568,van?1.865:2.911,steel,'ribs')
    for(let k=0;k<2;k++)p.box(s*(w*.5-.071),.452+k*.279,z,.098,.093,van?1.842:2.911,mist,'metal')
    p.box(s*(w*.5-.248),.529,-l*.5+.052,.266,.166,.11,coral,'lit')
    if(!lod){
       for(const t of [-1,1])p.box(s*(w*.5-.051),.699,z+t*(van?.653:1.139),.093,.679,.092,blue,'metal')
       const side=p.at(s*(w*.5-.042),0,z,PI/2*s)
       side.box(0,.733,.056,van?1.697:2.689,.061,.036,sun,'lit')
       for(const j of [-1,1])side.box(j*(van?.788:1.219),.439,.047,.131,.059,.041,sea,'lit')
    }
 }
}
export function trucks(b,name,lod){
 for(const [x,z,yaw,size,label,id]of lots[name]||[])lorry(b.at(x,0,z,yaw),lod,size,label,id)
}
export function freightContacts(t){
 for(const group of Object.values(lots))for(const [x,z,yaw,{w,l,h},label,id]of group){
   t.contacts.push({x,z,w:w+.047,d:l+.112,h:h+.053,y:0,yaw,id:'yard.truck.'+id})
 }
}
