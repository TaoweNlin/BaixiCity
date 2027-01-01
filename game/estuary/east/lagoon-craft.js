// White Twin 072. The drafting origin is the undisturbed waterline at
// midships. +Z faces the bow and +X is port. The two waterline splines are
// also the emitters for the breaking foam in lagoon-wash.js.
import {Group} from 'three'
import {Build,disposeBuilt} from '../../library/kit.js'
import {PI,Pad,seq,mix,lerp,rounded,offset,blue,ink,frost,mist,steel,sea,light,coral,sun} from './skin.js'
import {tube} from './harbour-water.js'
import {sheet} from './gallery.js'
import {sign} from './livery.js'
const both=[-1,1],snow=0xf9fbff,porcelain=0xe2edf2,deep=0x123358,cyan=0x0dcac6
const coast=0x0768c4,smoke=0x113a55,ice=0xb2d5e4,teak=0xd4a466,milk=0xfff1d9
const tangerine=0xff6f28,safety=0xffbb22,tint=0x417b99,leather=0x286299
const repeat=p=>[...p,p[0]]
const loop=half=>[...half,...half.slice(1,-1).reverse().map(([x,z])=>[-x,z])]
const transform=(path,k,h=1,d=0)=>path.map(([x,z])=>[k*x,h*z+d])
const at=(path,y)=>path.map(([x,z])=>[x,typeof y==='function'?y(z):y,z])
const sat=t=>Math.max(0,Math.min(1,t))

// A fine wave-piercing forefoot, lifting chine and flared rubbing strake.
// The wet beam is evaluated from the same parameters as the hull shell.
function section(z){
 const u=sat((z-.71)/4.59),v=sat(-z/5.192)**3
 const center=1.273-.167*u*u+.031*v
 const half=.591*(1-.126*v)*(.066+.934*Math.pow(1-Math.pow(u,2.312),.651))
 const sheer=.643+.252*u*u+.047*v
 const keel=-.48+.297*u*u+.102*v
 return {center,half,sheer,keel}
}
export function beamAt(z){
 const f=section(z)
 return f.center+f.half*.851
}
function ordinates(z){
 const {sheer:y,keel:k}=section(z)
 return [[.064,k],[.436,.793*k],[.717,.453*k],[.812,-.022],[.851,.077],[.894,.144],
   [.949,.338],[.992,y-.181],[1,y-.091],[.957,y-.014],[.863,y]]
}
function catamaran(b,pad,mid,detail){
 const z=seq(24,t=>mix(-5.192,5.3,.5-.5*Math.cos(PI*t)))
 for(const s of both){
    const point=(u,wing,j)=>{
       const q=section(u),[a,y]=ordinates(u)[j]
       return [s*q.center+wing*q.half*a,y,u]
    }
    const rail=(wing,j)=>z.map(u=>point(u,wing,j))
    const port=seq(10,(_,j)=>rail(1,j)),star=seq(10,(_,j)=>rail(-1,j))
    for(const g of [star,port]){
       const flip=g===port
       pad.grid(g.slice(0,4),deep,'coat',{flip})
       pad.grid(g.slice(3,5),coast,'coat',{flip})
       pad.grid(g.slice(4,6),cyan,'paint',{flip})
       if((s>0)===flip){
          // Split the wetted planking in the actual hull grid. A decal
          // chord between unrelated stations would cross the flare.
          const rail=t=>g[5].map((p,i)=>{
             const u=(p[2]+5.192)/10.492
             return lerp(p,g[6][i],.157+.353*u+.153*u**6+t*(.284-.056*u))
          })
          const lo=rail(0),hi=rail(1)
          pad.strip(g[5],lo,snow,'coat',flip)
          pad.strip(lo,hi,coast,'paint',flip)
          pad.grid([hi,g[6],g[7]],snow,'coat',{flip})
       }else pad.grid(g.slice(5,8),snow,'coat',{flip})
       pad.grid(g.slice(7,9),deep,'rubber',{flip})
       pad.grid(g.slice(8,11),snow,'coat',{flip})
    }
    pad.strip(star[0],port[0],deep,'coat',true)
    pad.strip(star[10],port[10],snow,'coat')
    for(const i of [0,z.length-1]){
       const section=seq(10,(_,k)=>[star[k][i],port[k][i]])
       pad.grid(section.slice(0,5),deep,'paint',{flip:i===0})
       pad.grid(section.slice(4),snow,'coat',{flip:i===0})
    }
    const outer=s>0?port:star
    const ridge=outer[7].map(([x,y,z])=>[x+s*.014,y+.038,z])
    tube(mid,ridge,.023,mist,'metal',5)
    for(const d of [-1,1]){
       const p=b.at(s*1.301,0,-5.175,PI)
       p.box(.183*d,.359,.042,.234,.095,.094,d===s?0xff6748:ice,'lit')
    }
    for(const u of [-3.641,-2.352,.627,2.233,3.963]){
       const q=section(u),X=s*(q.center+.947*q.half+.012)
       detail.rod(X,q.sheer-.229,u,.056,.043,mist,'metal',0,PI/2)
       detail.rod(X+s*.027,q.sheer-.229,u,.034,.026,deep,'rubber',0,PI/2)
    }
 }
}
const deck=loop([[0,4.341],[.557,4.423],[1.11,4.689],[1.272,4.547],[1.446,4.165],
 [1.644,3.424],[1.747,2.547],[1.777,.212],[1.755,-3.073],[1.702,-4.282],
 [1.595,-4.958],[1.279,-5.211],[.912,-5.252],[0,-5.258]])
const cabin=loop([[0,3.558],[.686,3.506],[1.122,3.292],[1.412,2.94],[1.581,2.334],
 [1.671,1.555],[1.708,.73],[1.719,-.377],[1.699,-1.483],[1.632,-2.328],
 [1.467,-2.981],[1.234,-3.234],[.753,-3.317],[0,-3.318]])
const glassBase=transform(cabin,.972,.976,.019)
const glassTop=transform(cabin,.829,.784,-.204)
const sill=z=>1.073-.109*Math.exp(-(((z+.614)/2.042)**2))+.021*z
const lintel=z=>2.182+.039*Math.cos(z*.892)
function deckShell(b,pad,trim,mid,close){
 pad.slab(deck,.268,.254,porcelain,'coat')
 pad.ledge(deck,.308,.119,.032,coast,'paint')
 pad.slab(offset(deck,-.178),.522,.033,teak,'wood')
 const rim=at(transform(cabin,1.031,1.014),.687)
 const lower=at(cabin,.491)
 const upper=at(glassBase,sill)
 pad.grid([repeat(lower),repeat(rim),repeat(upper)],snow,'coat',{wrap:true})
 const inner=at(transform(glassBase,.94,.951),sill)
 pad.grid([repeat(upper),repeat(inner)],ice,'paint',{wrap:true})
 pad.grid([repeat(at(transform(cabin,.921,.917),.536)),repeat(inner)],deep,'paint',{flip:true,wrap:true})
 // The rounded forward coaming covers the gap over the tunnel.
 const bow=loop([[0,4.284],[.566,4.391],[1.115,4.563],[1.302,4.052],[1.383,3.572],[1.269,2.923],[0,2.913]])
 const high=z=>.784+.004*(z-3.3)
 pad.grid([repeat(at(bow,.428)),repeat(at(transform(bow,.979,.969,.109),high))],snow,'coat',{wrap:true})
 pad.cap(transform(bow,.979,.969,.109),(x,z)=>high(z),snow,'coat')
 // The rear deck is open. Forward of it, the white sidewalls turn up
 // into the rear pillars without a separate hovering sign support.
 const accent=h=>repeat(upper.map(([x,y,z],i)=>{
    const a=lerp([x,y,z],rim[i],Math.min(1,-h/(y-rim[i][1])))
    return [a[0]*1.008,a[1],a[2]*1.005]
 }))
 pad.strip(accent(-.123),accent(-.038),coast,'paint')
 const cap=upper.map(([x,y,z])=>[x*1.009,y+.013,z*1.006])
 tube(trim,repeat(cap),.044,deep,'rubber',6)
 for(const s of both){
    const side=b.at(1.756*s,0,-.357,PI*s/2)
    side.box(0,.79,0,1.494,.332,.061,deep,'metal')
    sign(side,'cat',0,.79,.041,1.462,.316)
    const m=mid.at(s*1.696,0,.871,PI*s/2)
    for(let k=0;k<3;k++)m.box(-s*(.148*k),.771,.018,.083,.229,.063,k===2?safety:coast,'paint',0,-s*.415)
    for(const k of [-1,1]){
       close.box(1.331*s,.556,-3.556+.244*k,.479,.044,.051,deep,'rubber')
       close.rod(s*(1.641+k*.056),.76,1.441,.057,.054,mist,'metal',0,PI/2)
       const guard=mid.at(s*1.889,.547,k>0?1.025:-2.139,PI*s/2)
       guard.box(0,0,0,.614,.164,.076,deep,'rubber')
       guard.box(0,0,-.072,.516,.107,.144,steel,'metal')
    }
 }
 for(let j=-7;j<=7;j++){
    const x=j*.17
    mid.box(x,.56,-4.142,.014,.012,2.069,0x9e704c,'wood')
 }
 mid.box(0,.567,-4.943,2.579,.036,.156,paleWood,'wood')
 mid.box(0,.588,-5.131,2.043,.064,.138,ice,'metal')
}
const paleWood=0xf3d5a6

// A single rounded upholstery mould is scaled for each cushion, shell
// and locker. Its upper bevel is kept separate from the horizontal lid.
function mould(owned,w,d,h,r,roll){
 const pad=new Pad(),loop=rounded(0,0,w,d,r,3)
 const rim=offset(loop,-roll)
 const band=offset(loop,-roll*.293)
 const rows=[[rim,-h*.5],[band,-h*.5+roll*.293],[loop,-h*.5+roll],
    [loop,h*.5-roll],[band,h*.5-roll*.293],[rim,h*.5]]
 pad.grid(rows.map(([l,y])=>repeat(at(l,y))),0xffffff,'paint',{wrap:true})
 pad.cap(rim,h*.5,0xffffff,'paint')
 pad.cap(rim,-h*.5,0xffffff,'paint',true)
 let form
 pad.commit({put:g=>{form=g;owned.push(g)}})
 return form
}

function canopy(b,pad,trim,mid,detail){
 const A=at(glassBase,sill),C=at(glassTop,lintel)
 // Continuous wraparound glass reveals the real seats and helm.
 pad.grid([repeat(A),repeat(C)],frost,sheet,{wrap:true})
 const lip=at(transform(glassTop,1.037,1.025,-.066),z=>lintel(z)+.032)
 const top=at(transform(glassTop,1.097,1.099,-.024),z=>lintel(z)+.163)
 const lid=at(transform(glassTop,1.021,1.016,-.024),z=>lintel(z)+.262)
 pad.grid([repeat(C),repeat(lip)],ice,'metal',{wrap:true})
 pad.grid([repeat(lip),repeat(top),repeat(lid)],snow,'coat',{wrap:true})
 const lidLoop=lid.map(([x,y,z])=>[x,z])
 pad.cap(lidLoop,(x,z)=>lintel(z)+.262,snow,'coat')
 pad.cap(lip.map(([x,y,z])=>[x,z]),(x,z)=>lintel(z)+.032,milk,'paint',true)
 tube(trim,repeat(top),.03,coast,'paint',5)
 const line=C.map(([x,y,z])=>[x*1.012,y-.061,z*1.014])
 tube(trim,repeat(line),.058,deep,'metal',6)
 for(let j=0;j<A.length;j++){
    const k=Math.min(j,A.length-j)
    const a=A[j],c=C[j]
    if(![0,2,4,6,8,10,11,12,13].includes(k))continue
    const pillar=k===4||k===10||k===12
    const w=pillar?.083:k===0?.041:.029
    const bar=pillar?b:mid
    bar.line(a,c,w,deep,'metal',true)
    if(pillar){
       const shift=([x,y,z])=>[x*(k===12?1:1.046),y,z*(k===12?1.028:1.007)]
       bar.line(shift(a),shift(c),w*.83,snow,'coat',true)
    }
    if(k!==4&&k!==10)continue
    const right=j<=A.length/2
    const peer=j+(right?1:-1)*(k===4?-1:1)
    const near=(q,r,u)=>lerp(q,r,u).map((v,j)=>j===0?v*1.029:j===2?v*1.013:v)
    const inner=[near(a,A[peer],.038),near(c,C[peer],.034)]
    const outer=[near(a,A[peer],.416),near(c,C[peer],.917)]
    const flip=(k===4)===right
    pad.strip(inner,outer,snow,'coat',flip)
    pad.strip([inner[0],outer[0]],[inner[1],outer[1]],ice,'paint',flip)
 }
 // A dark spine, bevelled roof hatch and two blue photovoltaic rafts.
 const spine=rounded(0,-.161,2.298,3.614,.351,4)
 pad.slab(spine,2.391,.12,deep,'metal')
 for(const s of both){
    pad.slab(rounded(s*.551,-.154,.989,3.349,.138,3),2.506,.032,0x15517b,'glass')
    for(let j=-4;j<=4;j++)mid.box(s*.548,2.547,-.161+.371*j,.964,.018,.018,steel,'metal')
    for(let j=-1;j<=1;j++)detail.box(.549*s+j*.231,2.549,-.165,.012,.015,3.282,ice,'metal')
    const lamp=b.at(1.461*s,0,1.246,PI*s/2)
    lamp.box(0,2.269,0,.453,.121,.158,deep,'rubber')
    lamp.box(0,2.27,.083,.319,.078,.054,s>0?0xff3e38:0x00d495,'lit')
    mid.box(s*1.093,2.201,-.261,.093,.102,4.122,deep,'metal')
    mid.box(s*1.093,2.151,-.261,.067,.031,4.122,0xffe7ba,'lit')
 }
 pad.slab(rounded(0,2.011,1.566,.626,.156,3),2.427,.087,snow,'coat')
 mid.box(0,2.49,2.314,1.071,.069,.074,steel,'grate')
 mid.rod(0,2.509,-2.276,.232,.199,snow,'coat',0,0,true)
 mid.rod(0,2.605,-2.276,.194,.059,milk,'lit',0,0,true)
 // Twin pantograph wipers sit just outside the raked forward screen.
 for(const s of both){
    const a=lerp(A[0],A[s===1?1:25],.708),c=lerp(C[0],C[s===1?1:25],.705)
    const low=lerp(a,c,.018),high=lerp(a,c,.829)
    low[2]+=.034;high[2]+=.037;high[0]+=.029*s
    detail.line(low,high,.016,ink,'metal',true)
    const foot=lerp(low,high,.283),tip=lerp(low,high,.977)
    detail.line([foot[0]-.037*s,foot[1],foot[2]],[tip[0]-.037*s,tip[1],tip[2]],.022,ink,'rubber',true)
 }
}

function interiors(mid,detail,owned){
 const cushion=mould(owned,.707,.549,.162,.091,.048)
 const back=mould(owned,.712,.773,.151,.114,.039)
 const pillow=mould(owned,.657,.218,.166,.076,.042)
 for(const z of [1.558,.361,-.797,-1.944])for(const s of both){
    const x=.737*s,p=mid.at(x,.555,z),q=detail.at(x,.555,z)
    const c=z>1?leather:s>0?coast:tint
    p.put(cushion,0,.347,0,1,1,1,c,'paint')
    p.put(back,0,.733,-.255,1,1,1,c,'paint',PI*.5-.137)
    p.put(pillow,0,1.087,-.294,1,1,1,milk,'paint',PI*.5-.137)
    p.box(0,.152,0,.52,.298,.456,deep,'metal')
    q.box(0,.462,-.363,.467,.079,.093,frost,'metal')
    for(const t of both){
       q.box(.346*t,.568,-.042,.061,.356,.066,mist,'metal')
       q.box(.346*t,.751,-.049,.087,.088,.484,deep,'rubber')
    }
 }
 const helm=mid.at(-.736,.555,2.402,PI)
 helm.box(0,.383,0,1.143,.727,.558,deep,'paint')
 helm.box(0,.796,0,1.203,.214,.618,porcelain,'metal',0,0,.132)
 helm.box(0,.929,.134,.871,.331,.113,ink,'metal',0,0,-.363)
 helm.box(0,.936,.193,.757,.269,.071,0x2368a3,'glass',0,0,-.363)
 helm.put('ring',0,.758,.431,.391,.391,.847,ink,'rubber',-.437)
 helm.line([0,.713,.215],[0,.758,.431],.059,steel,'metal')
 const q=detail.at(-.736,.555,2.402,PI)
 for(let i=0;i<3;i++){
    const a=i*PI*2/3
    q.line([0,.758,.431],[.179*Math.cos(a),.758+.159*Math.sin(a),.431-.075*Math.sin(a)],.016,steel,'metal',true)
    q.box(-.201+i*.197,.947,.249,.133,.054,.031,i===1?sun:light,'lit')
 }
 q.line([-.474,.877,-.018],[-.47,1.05,.183],.021,steel,'metal')
 q.rod(-.471,1.064,.201,.042,.137,coral,'rubber',0,PI/2)
 mid.box(.759,1.163,2.497,1.247,.237,.531,deep,'paint')
 mid.box(.763,1.309,2.511,1.251,.104,.542,paleWood,'wood')
 for(const s of both)q.rod(-1.46+s*.17,.911,.096,.068,.183,s===1?milk:cyan,'paint')
}

function stern(b,mid,detail,trim,owned){
 const aft=b.at(0,0,-3.364,PI)
 aft.box(0,.799,0,2.185,.519,.213,deep,'metal')
 sign(aft,'cat',0,.805,.118,1.942,.449)
 mid.box(0,1.106,-3.278,1.419,.083,.226,mist,'metal')
 const box=mould(owned,.73,.972,.422,.127,.054)
 const pad=mould(owned,.746,.953,.173,.119,.051)
 const back=mould(owned,.657,1.038,.134,.138,.044)
 mid.box(0,.437,-5.258,2.338,.154,.069,deep,'rubber')
 mid.box(0,.477,-5.289,2.132,.041,.021,mist,'metal')
 mid.box(0,.353,-5.261,1.697,.048,.073,coast,'paint')
 detail.box(0,.582,-5.221,.796,.043,.111,steel,'grate')
 for(let j=-4;j<=4;j++)detail.box(.082*j,.608,-5.218,.033,.014,.083,mist,'metal')
 for(const s of both){
    const x=s*1.278
    const drive=mid.at(x,0,-5.157,PI)
    drive.rod(0,.065,0,.187,.141,deep,'metal',PI/2,0,true)
    drive.rod(0,.067,.064,.146,.053,ink,'rubber',PI/2,0,true)
    drive.rod(0,.072,.109,.066,.054,steel,'metal',PI/2)
    mid.box(s*.946,1.619,-3.123,.063,1.184,.092,deep,'rubber',0,0,.364)
    mid.box(s*.659,1.572,-3.096,.034,.43,.064,steel,'metal',0,0,.384)
    const p=mid.at(x,.55,-4.014)
    p.put(box,0,.199,0,1,1,1,porcelain,'coat')
    p.put(pad,-s*.041,.465,0,1,1,1,leather,'paint')
    p.put(back,s*.296,.763,0,1,1,1,snow,'coat',0,0,-s*1.493)
    p.put(back,s*.198,.777,0,.83,1,.917,leather,'coat',0,0,-s*1.493)
    p.box(s*.362,.796,0,.054,.129,.642,deep,'rubber')
    p.box(s*.391,.812,0,.017,.045,.487,cyan,'paint')
    p.box(0,.227,-.477,.412,.231,.043,mist,'metal')
    p.box(0,.263,-.512,.17,.049,.037,deep,'rubber')
    for(const t of both){
       p.box(s*.296,.485,t*.292,.103,.479,.113,porcelain,'metal')
       p.box(-s*.069,.638,t*.458,.529,.093,.073,paleWood,'wood')
       p.rod(-s*.265,.537,t*.458,.027,.183,mist,'metal')
    }
    for(const z of [-4.628,-3.455,-3.124])mid.line([s*1.628,.61,z],[s*1.617,1.496,z],.026,steel,'metal')
    const points=[[s*1.002,.76,-4.851],[s*1.002,1.379,-4.862],[s*1.079,1.472,-4.857],
        [s*1.493,1.483,-4.828],[s*1.614,1.47,-4.709],[s*1.617,1.47,-3.276],[s*1.436,1.457,-2.934]]
    tube(trim,points,.032,ice,'metal',7)
    tube(trim,points.slice(2).map(([x,y,z])=>[x,y-.251,z]),.022,steel,'metal',6)
    for(const [u,z] of [[1.389,-4.648],[1.512,3.707]]){
       const p=detail.at(u*s,.654,z)
       p.box(0,.066,0,.164,.119,.423,ice,'metal')
       for(const k of both)p.rod(0,.157,k*.116,.034,.151,steel,'metal')
       p.box(0,.236,0,.094,.066,.479,mist,'metal')
    }
    // Tallest elements are below the upper navigation light, so even
    // the inboard edge of a turn passes the forked bridge girders.
    const rail=seq(14,t=>{
       const x=1.696-.577*t**1.341
       return [s*x,1.152+.204*t+.011*Math.sin(t*PI),2.296+2.316*t]
    })
    tube(trim,rail,.023,mist,'metal',6)
    for(const j of [0,5,10,14]){
       const [x,y,z]=rail[j],f=section(z)
       mid.line([s*(f.center+.422*f.half),f.sheer-.046,z],[x,y,z],.024,mist,'metal')
    }
    detail.box(s*.48,.803,4.011,.067,.047,.391,indigo,'rubber')
    const q=mid.at(1.112*s,0,4.783)
    q.rod(0,.853,0,.091,.102,steel,'metal')
    q.rod(0,.917,0,.078,.038,milk,'lit')
    detail.line([s*1.124,.895,4.783],[s*1.123,.834,4.524],.024,mist,'metal')
 }
 mid.box(0,.831,3.977,.679,.091,.467,steel,'metal')
 mid.box(0,.887,3.977,.583,.046,.381,ice,'metal')
 for(const s of both)detail.box(s*.242,.917,4.105,.084,.059,.064,ink,'rubber')
 const buoy=mid.at(.584,0,-3.526,PI)
 buoy.put('ring',0,1.481,0,.658,.658,2.341,tangerine,'paint')
 detail.box(.584,1.459,-3.311,.067,.101,.449,steel,'metal')
 for(let i=0;i<4;i++){
    const a=PI*(.25+.5*i)
    buoy.box(.309*Math.cos(a),1.481+.309*Math.sin(a),0,.11,.093,.097,milk,'paint',0,a)
 }
}
const indigo=0x103964

export function lagoonCraft(){
 const root=new Group(),b=new Build(),mid=new Build(),close=new Build()
 const pad=new Pad(),trim=new Pad(),owned=[]
 catamaran(b,pad,trim,close)
 deckShell(b,pad,trim,mid,close)
 canopy(b,pad,trim,mid,close)
 interiors(mid,close,owned)
 stern(b,mid,close,trim,owned)
 function compile(pad,b){
    pad.commit({put:(g,...p)=>{owned.push(g);b.put(g,...p)}})
 }
 compile(pad,b);compile(trim,mid)
 const shape=b.finish({name:'白汐 072 · 双体船身'})
 const outfitting=mid.finish({name:'白汐 072 · 甲板舾装'})
 const fittings=close.finish({name:'白汐 072 · 驾控细节',shadows:false})
 root.add(shape.root,outfitting.root,fittings.root)
 root.name='白汐 072 · 轻航观景艇'
 return {root,update(distance){
    outfitting.root.visible=distance<(outfitting.root.visible?226:207)
    fittings.root.visible=distance<(fittings.root.visible?78:67)
 },dispose(){disposeBuilt(root);for(const g of owned)g.dispose()}}
}
