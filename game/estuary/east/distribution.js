// North-bank distribution buildings. Actual dock centre-lines clear every
// staged container and leave an independent pedestrian entrance between bays.
import {PI,turn,Pad,rounded,edge,boundary,entryEdge,offset,seq,mix,pipe,blue,steel,mist,ink,sea,azure,frost,shell,light,sun,coral} from './skin.js'
import {portal,roofPlant} from './lobby.js'
import {freightTag} from './freight-labels.js'

const shale=0x263d58,wind=0xc6d4de,glass=0x28567b,ivory=0xf6f2e8,reef=0x0c889f,saffron=0xfda821
const types={
 '云港应急检修库':{code:'shop',trim:0x1a3e57,mark:0xef6141,bays:[-14.676,-7.841,7.841,14.676],w:39,d:23,eave:6.974,depth:2.319},
 '港机零担中转库':{code:'cross',trim:0x1665a9,mark:saffron,bays:[-27.5,-8.5,6.54,23.5,42],w:100,d:22,eave:9.011,depth:3.492},
 '同城快运分拣中心':{code:'parcel',trim:azure,mark:sea,bays:[-23,-15,-7.5,8.5,15.8],w:71,d:24,eave:9.671,depth:3.71},
 '北埠电池周转库':{code:'cell',trim:0x08647d,mark:0x14cfb7,bays:[-15,-8,8,15],w:45,d:17,eave:8.968,depth:3.32},
 '快检一线库':{code:'scan',trim:0x133e6f,mark:sea,bays:[-20,-9.5,6.7,15.3,23],w:63,d:28,eave:8.646,depth:3.047}
}
export const bayPlan=h=>types[h.name]
function dock(p,lod,k,id){
 const w=4.486,h=4.541
 p.box(0,2.346,.068,w+.45,h+.151,.24,shale,'metal')
 p.box(0,2.303,.217,w-.112,h-.087,.131,k.code==='scan'?0x8194a9:wind,'ribs')
 p.box(0,2.562,.302,w-.16,.731,.079,glass,'glass')
 p.box(0,4.624,.241,w+.706,.327,.52,k.trim,'paint')
 if(lod===2)return
 p.box(0,4.814,.352,w+.491,.105,.388,k.mark,'paint')
 p.box(0,.221,.321,w-.118,.35,.233,ink,'rubber')
 p.box(0,4.438,.388,2.95,.067,.153,light,'lit')
 p.box(0,3.641,.331,1.047,1.068,.081,blue,'metal')
 freightTag(p,id,0,3.642,.387,.964,.966)
 for(const s of [-1,1]){
    p.box(s*(w*.5+.068),2.326,.35,.227,h+.067,.41,mist,'metal')
    p.box(s*(w*.5+.061),.646,.44,.369,1.269,.457,sun,'paint')
    p.box(s*w*.249,2.543,.359,.087,.736,.076,shale,'metal')
    if(lod===0){
       for(let j=0;j<3;j++)p.box(s*(w*.5+.063),.268+j*.347,.669,.306,.133,.042,ink,'paint',0,-.364*s)
       p.box(s*2.575,1.621,.23,.301,.564,.251,blue,'metal')
       p.box(s*2.575,1.717,.376,.202,.163,.061,id%2===1?light:coral,'lit')
       p.box(s*2.57,1.492,.375,.11,.079,.036,sun,'paint')
       p.box(s*1.477,.466,.436,.451,.579,.212,ink,'rubber')
       p.box(s*1.477,.498,.553,.295,.08,.039,chalk,'paint')
    }
 }
 if(lod===0){
    for(let j=0;j<14;j++){
       const y=.521+j*.279
       if(y<2.16||y>2.966)p.box(0,y,.275,w-.146,.027,.046,steel,'metal')
    }
    p.box(0,2.542,.367,.074,.739,.079,shale,'metal')
    for(let j=0;j<5;j++)p.box(j*.815-1.612,.219,.438,.428,.147,.049,k.mark,'paint')
 }
}
const chalk=0xfffce6
function canopy(q,lod,k){
 const left=k.code==='parcel'?-28:-k.w*.5+1.7
 const right=k.code==='cross'?44.88:k.w*.5-1.63
 const w=right-left,span=k.depth,dockY=5.43
 const b=q.at((right+left)*.5,0,0)
 b.box(0,dockY-.118,span*.458,w,.282,span,steel,'metal',0,0,-.046)
 b.box(0,dockY+.102,span*.5,w+.226,.171,span+.1,ivory,'coat',0,0,-.046)
 b.box(0,dockY-.013,span,w+.247,.438,.226,k.trim,'paint')
 b.box(0,dockY+.241,span,w+.278,.129,.244,k.mark,'paint')
 if(lod===2)return
 b.box(0,dockY-.167,span+.124,w-.187,.055,.057,light,'lit')
 const n=Math.ceil(w/4.663)
 for(let j=0;j<=n;j++){
    const x=w*(j/n-.5)
    b.line([x,6.819,.117],[x,5.653,span-.36],.044,shale,'metal',true)
    if(lod)continue
    b.box(x,dockY+.218,span*.5,.048,.094,span+.131,mist,'metal',0,0,-.046)
    b.box(x,6.809,.11,.193,.24,.412,k.trim,'metal')
    b.box(x,5.707,span-.421,.167,.143,.273,steel,'metal')
    if(j<n)b.box(x+w/(2*n),5.144,span*.429,2.373,.103,.53,0xfff0c5,'lit')
 }
}
function office(q,lod,k){
 q.box(0,2.643,.167,7.746,5.174,.397,k.trim,'metal')
 q.box(0,2.23,.367,7.352,4.293,.234,0x10719b,'glass')
 portal(q.at(0,0,.492),lod,3.814,null,k.mark,{h:3.16,canopy:0})
 q.box(0,4.288,.51,6.291,1.219,.257,blue,'metal')
 freightTag(q,k.code==='scan'?'gate':'control',0,4.306,.653,5.585,1.272)
 q.box(0,7.268,.392,k.w>60?13.495:11.2,2.809,.678,k.trim,'metal')
 freightTag(q,k.code,0,7.303,.747,k.w>60?12.199:10.951,2.602)
 if(lod===2)return
 for(const s of [-1,1]){
    q.box(s*3.337,2.291,.51,.156,4.641,.251,ivory,'metal')
    q.box(s*2.834,1.551,.483,.571,.994,.256,k.mark,'paint')
    q.box(s*2.831,1.683,.64,.438,.432,.061,blue,'glass')
    q.box(s*2.832,1.341,.61,.319,.061,.102,light,'lit')
    if(!lod){
       const X=s*(k.w>60?6.762:5.628)
       q.box(X,7.264,.388,.213,3.183,.834,shell,'metal')
       q.box(X,7.307,.816,.11,2.418,.063,light,'lit')
    }
 }
}

// The cross-dock admits north light through three folded roof monitors.
// The evening shift can be seen through the same blue vertical glazing.
function saw(b,lod,pad,k,h){
 const n=k.code==='cross'?3:2,span=k.d-3.311
 const w=k.w-8.143,depth=span/n
 for(let i=0;i<n;i++){
    const z=-span*.5+i*depth,Z=z+depth
    const M=(y,v)=>[[-w*.5,y,v],[w*.5,y,v]]
    const low=k.eave+.102,top=h-.281
    const rows=[M(low,z),M(top,z+.628),M(top+.032,z+.838),M(low,Z-.087)]
    pad.strip(rows[0],rows[1],glass,'glass',true)
    pad.strip(rows[1],rows[2],k.mark,'paint',true)
    pad.strip(rows[2],rows[3],i%2?mist:frost,'metal',true)
    for(const j of [0,1]){
       if(j===1)pad.face(rows[0][j],rows[1][j],rows[2][j],rows[3][j],k.trim,'paint')
       if(j===0)pad.face(rows[3][j],rows[2][j],rows[1][j],rows[0][j],k.trim,'paint')
    }
    if(lod===2)continue
    const bands=Math.ceil(w/4.251)
    b.box(0,top+.098,z+.69,w+.123,.164,.461,frost,'metal')
    b.box(0,low,z,w+.13,.201,.266,steel,'metal')
    for(let j=0;j<=bands;j++){
       const x=w*(j/bands-.5)
       b.line([x,low,z-.033],[x,top,z+.592],.062,frost,'metal',true)
       if(lod===0)b.line([x,top+.078,z+.824],[x,low+.056,Z-.077],.032,steel,'metal',true)
    }
 }
}

function solar(b,lod,k,h){
 const n=k.code==='cell'?3:4
 const width=k.w-11.9,d=k.d/n-.48
 const count=Math.ceil(width/4)
 for(let j=0;j<n;j++){
    const z=(j-(n-1)/2)*k.d/n
    const q=b.at(1.96,0,z)
    const y=k.eave+.873,angle=-.166
    q.box(0,y,0,width,.167,d,blue,'metal',0,0,angle)
    q.box(0,y+.093,0,width-.16,.076,d-.144,0x196098,'glass',0,0,angle)
    if(lod===2)continue
    q.box(0,y-.538,.854,width,.83,.258,mist,'metal')
    for(let i=0;i<=count;i++){
       const x=width*(i/count-.5)
       q.box(x,y+.138,0,.068,.084,d+.134,mist,'metal',0,0,angle)
       if(lod)continue
       q.box(x,y-.328,.991,.083,.904,.083,steel,'metal')
       q.box(x,y-.497,-.752,.083,.687,.083,steel,'metal')
    }
 }
 for(const z of [-.276,.276]){
    const q=b.at(-k.w*.5+3.657,k.eave,k.d*z)
    q.box(0,.524,0,3.277,1.092,3.274,wind,'ribs')
    if(lod===2)continue
    q.rod(0,1.139,0,1.253,.176,ink,'grate',0,0,!lod)
    q.rod(0,1.227,0,.346,.114,mist,'metal',0,0,!lod)
    if(!lod)for(let j=0;j<4;j++)q.box(0,1.231,0,2.612,.051,.063,steel,'metal',j*PI/4)
 }
}

// The inspection road is only six metres beyond the roller shutters.
// Exhaust plant is on the roof, with all controls, hoses and strobes on
// the recessed jambs; nothing occupies the narrow vehicle apron.
function emergency(b,front,lod,k){
 for(const s of [-1,1]){
    front.line([s*4.392,k.eave+.114,-1.42],[s*4.392,8.413,.08],.109,steel,'metal',true)
    front.box(s*11.332,5.408,k.depth+.146,10.781,.316,.082,k.mark,'paint')
    if(lod===2)continue
    for(const j of [-1,1]){
       const p=b.at(s*17.371,k.eave+.103,j*5.791,PI*.5)
       roofPlant(p,lod,4.772,2.113,1.019)
       p.box(0,.498,-1.243,3.707,.712,.454,k.mark,'paint')
    }
    for(let j=0;j<12;j++){
       const x=s*(6.429+j*.883)
       front.box(x,5.418,k.depth+.193,.348,.286,.041,ivory,'paint',0,-.469*s)
    }
    const panel=front.at(s*11.224,0,0)
    panel.box(0,2.423,.104,1.219,3.847,.282,k.trim,'metal')
    panel.box(0,3.07,.271,1.027,1.792,.231,k.mark,'paint')
    panel.box(0,4.186,.323,1.113,.166,.379,mist,'metal')
    panel.box(0,4.323,.331,.676,.13,.198,coral,'lit')
    panel.rod(0,1.289,.344,.464,.27,steel,'metal',PI*.5)
    panel.rod(0,1.289,.525,.327,.142,k.mark,'paint',PI*.5)
    if(lod)continue
    panel.box(0,3.264,.416,.811,.581,.137,ink,'rubber')
    panel.box(0,3.289,.496,.758,.419,.045,glass,'glass')
    panel.box(0,3.333,.524,.451,.043,.019,light,'lit')
    panel.box(0,2.522,.41,.712,.195,.066,shale,'metal')
    for(let j=-1;j<=1;j++)panel.rod(j*.221,2.509,.461,.064,.032,[light,sun,coral][j+1],'lit',PI*.5)
    for(const r of [.803,.684,.558])panel.put('ring',0,1.286,.63,r,r,1.674,ink,'rubber')
    panel.line([-.277,.942,.622],[-.393,.611,.627],.042,ink,'rubber')
    panel.line([-.393,.611,.627],[.297,.624,.64],.051,ink,'rubber')
    panel.box(.318,.717,.575,.163,.342,.263,ivory,'metal')
    panel.rod(0,1.289,.655,.137,.147,mist,'metal',PI*.5)
 }
}

export function distribution(b,h,lod,loop){
 const k=types[h.name],pad=new Pad(),base=k.eave
 // Fold the entire plinth over the surveyed chamfer. None of the stack
 // buffers projects into the connecting streets or the front walk.
 pad.wall(loop,.016,5.793,wind,'ribs')
 pad.ledge(loop,.041,.642,.159,steel,'concrete')
 pad.ledge(loop,5.578,.383,.216,k.trim)
 pad.glazed(loop,5.951,base-6.281,0x99bfd1,2.823)
 pad.slab(loop,base-.352,.493,k.trim,'metal')
 pad.ledge(loop,base-.231,.319,.218,frost)
 if(lod<2){
    pad.ledge(loop,base-.453,.143,.216,k.mark)
    pad.ledge(loop,.766,.087,.136,k.trim)
 }
 const {q,yaw}=entryEdge(h,loop),front=b.at(q[0],0,q[1],yaw)
 for(const [i,x]of k.bays.entries())dock(front.at(x,0,0),lod,k,i+1)
 canopy(front,lod,k)
 office(front,lod,k)
 const lines=boundary(loop)
 for(const edge of lines){
    const {a,c,l,yaw:rot}=edge,local=b.at(a[0],0,a[1],rot)
    const faces=Math.cos(rot-yaw)>.991
    const n=Math.max(1,Math.ceil(l/4.674))
    if(lod<2)for(let j=0;j<n;j++){
       const x=l*j/n
       if(!faces){
          local.box(x,3.031,.081,.283,5.863,.266,ivory,'metal')
          if(!lod&&j%2===0){
             local.box(x,3.292,.233,.084,5.247,.074,k.trim,'paint')
             local.box(x,1.219,.212,.357,2.223,.285,steel,'concrete')
          }
       }
       local.box(x,(base+5.972)*.5,.121,.162,base-5.747,.281,frost,'metal')
       if(lod===0)local.box(x+.024,(base+5.972)*.5,.306,.067,base-5.932,.122,k.mark,'paint')
    }
    if(!faces&&l>14){
       const w=Math.min(l*.487,8.647)
       local.box(l*.5,3.299,.186,w+.57,2.434,.412,shale,'metal')
       freightTag(local,k.code,l*.5,3.319,.413,w,w*.237)
       if(lod===0){
          local.box(l*.5,4.487,.333,w+.701,.14,.733,frost,'metal')
          local.box(l*.5,4.413,.634,w*.698,.068,.084,light,'lit')
          for(const x of [l*.13,l*.87]){
             local.box(x,2.917,.112,2.236,1.65,.161,steel,'grate')
             for(let j=0;j<6;j++)local.box(x,2.301+.254*j,.223,2.07,.095,.106,mist,'metal')
          }
       }
    }
 }
 if(k.code==='cross'||k.code==='parcel'||k.code==='shop')saw(b,lod,pad,k,h.h)
 else solar(b,lod,k,h.h)
 if(k.code==='shop')emergency(b,front,lod,k)
 pad.commit(b)
}
