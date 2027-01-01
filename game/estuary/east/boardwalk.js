// Three Bell Surf stalls. Deck graphics are built on the curved board
// surfaces, so the wax stripe and traction pad follow the actual rocker.
import {PI,seq,Pad,pipe,blue,ink,steel,frost,mist,sea,azure,light,sun,coral} from './skin.js'
import {badge} from './quay-signs.js'
const ash=0xda995a,birch=0xf3c180,ivory=0xfff6de,dark=0x20324d,teal=0x087c81,berry=0xf45466
const palettes=[
 [0xfa5c35,0xffc934,ivory],[0x1776c6,0x32d8d1,ivory],[0x116a75,0xc6dc4e,ivory],
 [0xffeace,0xe95d82,0x1b6596],[0x274375,0xf78421,0x58e9d8]
]
export function board(pad,lod,type,origin,length,span,mode='stand',roll=0){
 const [body,accent,mark]=palettes[type],fish=type===2,long=type===0||type===4
 const cos=Math.cos(roll),sin=Math.sin(roll)
 const lean=.189,s=Math.sin(lean),c=Math.cos(lean)
 const n=lod===2?6:lod?13:26,m=lod===2?2:lod?4:8
 const project=(x,y,z)=>{
    const [u,v,w]=origin
    if(mode==='wall')return [u+y,v-x,w+z]
    if(mode==='repair')return [u+y,v-z,w-x]
    const r=c*y+s*z
    return [u+x*cos-r*sin,v+x*sin+r*cos,w+c*z-s*y]
 }
 const at=(v,t,face=1,dy=0)=>{
    const nose=(long?.296:.114)+.021*type
    const tail=fish?.753:long?.388:.529
    const width=t<.417?tail+(1-tail)*(1-(1-t/.417)**3)**.51:
       nose+(1-nose)*(1-((t-.417)/.583)**(long?3.9:1.94))**.651
    const x=span*.5*width*v
    const tip=(long?.036:.063)*t**7*v*v
    const notch=fish?.052*(1-t)**9*(1-Math.abs(v)):.027*(1-t)**8*v*v
    const y=length*(t-.5-tip+notch)
    const rocker=.127*t**5+.068*(1-t)**3-.051
    const camber=.019+.026*(1-v*v)+.009*Math.sin(PI*t)
    return project(x,y,rocker+face*(camber+dy))
 }
 const shell=side=>seq(n,t=>seq(m,k=>at(2*k-1,t,side)))
 const front=shell(1),back=shell(-1)
 pad.grid(front,body,'coat')
 pad.grid(back,mode==='repair'?accent:mark,'coat',{flip:true})
 pad.strip(front[n],back[n],accent,'coat')
 pad.strip(front[0],back[0],accent,'coat',true)
 pad.strip(front.map(p=>p[0]),back.map(p=>p[0]),accent,'coat')
 pad.strip(front.map(p=>p[m]),back.map(p=>p[m]),accent,'coat',true)
 if(lod===2)return
 const cut=lod?5:13
 if(mode==='repair'){
    // Three swept skegs, each set into its own fin box.
    for(const offset of [-.53,0,.53]){
       const t=offset?.219:.114
       const line=(w,base)=>seq(7,k=>{
          const u=offset+w*(1-.746*k)
          const d=t+.127*base*(1-.897*k)-.057*k
          return at(u,d,-1,.007+(.264-.092*!!offset)*k+.026*Math.sin(PI*k))
       })
       const A=line(-.076,0),B=line(-.076,1),C=line(.076,1),D=line(.076,0)
       pad.strip(A,B,dark,'metal',true)
       pad.strip(B,C,body,'paint',true)
       pad.strip(C,D,teal,'metal',true)
       pad.strip(D,A,mark,'paint',true)
       pad.face(A.at(-1),B.at(-1),C.at(-1),D.at(-1),frost)
    }
    for(const t of [.444,.769])pad.grid(seq(3,v=>seq(cut,k=>at(k*1.975-.987,t+.064*v,-1,.008))),body,'coat',{flip:true})
    return
 }
 // The deck has a diagonal wave block, a tapered nose flash, a moulded
 // heel pad, and a fine longitudinal stringer on the upper laminate.
 const ribbon=(start,width,bend,col)=>pad.grid(seq(3,j=>seq(cut,k=>{
    const r=1.958*k-.979
    return at(r,start+width*j+.064*r*bend+.026*Math.sin((2*k-.2)*PI+type),1,.007)
 })),col,'coat')
 const dir=type%2?1:-1
 ribbon(.475,.102,dir,accent)
 ribbon(.599,.031,dir,mark)
 ribbon(.795,.059,-dir*.4,accent)
 const padline=(t,side)=>at(side*(.629-.092*Math.cos(PI*t)),.107+.192*t-.023*Math.abs(side),1,.009)
 pad.grid(seq(5,t=>seq(6,k=>padline(t,k*2-1))),dark,'rubber')
 if(!lod){
    for(const w of [-.076,.076]){
       const strip=seq(12,t=>[at(w-.019,.31+t*.643,1,.012),at(w+.019,.31+t*.643,1,.012)])
       pad.grid(strip,mark,'paint')
    }
    for(let j=0;j<4;j++){
       const t=.143+j*.038
       pad.grid(seq(1,u=>seq(4,k=>at(k-.5,t+.008*u-.023*Math.abs(k-.5),1,.016))),accent,'rubber')
    }
 }
}

function shade(p,pad,lod,idx,theme){
 const n=lod===2?6:lod?10:20
 const crown=(v,lift=0)=>seq(n,t=>{
    const x=3.931*(t-.5)
    const arch=.261*Math.sin(PI*t)+.052*Math.cos(4*PI*t+idx*.713)
    return [x,2.946+arch+.119*v+lift,2.361*(v-.5)]
 })
 const top=seq(lod?2:4,t=>crown(t)),under=top.map(a=>a.map(([x,y,z])=>[x,y-.126,z]))
 pad.grid(top,theme,'paint',{flip:true})
 pad.grid(under,ivory,'paint')
 for(const k of [0,1]){
    const upper=crown(k),low=crown(k,-.131)
    pad.strip(low,upper,theme,'coat',k===0)
    if(k===1&&lod<2)pipe(p,crown(k,-.136),.026,light,'lit',true)
 }
 for(const j of [0,n]){
    pad.strip(under.map(a=>a[j]),top.map(a=>a[j]),blue,'metal',j===n)
 }
 p.box(0,2.838,1.071,2.781,.533,.154,blue,'metal')
 badge(p,['rack','hire','bench'][idx],0,2.838,1.165,2.654,.464)
 for(const s of [-1,1]){
    p.box(1.141*s,3.102,1.064,.083,.294,.095,mist,'metal')
    p.box(1.837*s,1.542,-.976,.128,2.978,.136,teal,'metal')
    p.box(1.833*s,1.523,.86,.109,2.957,.115,ivory,'metal')
    if(lod===2)continue
    p.line([s*1.834,2.139,.852],[s*1.834,2.885,.169],.052,steel,'metal',true)
    p.line([s*1.829,2.127,-.966],[s*1.829,2.879,-.401],.049,steel,'metal',true)
    for(const z of [-.976,.868]){
       p.box(s*1.833,.168,z,.194,.292,.194,steel,'metal')
       p.box(s*1.833,2.361,z,.147,.211,.163,theme,'metal')
    }
 }
 if(!lod){
    for(const j of [1,4,7,10,13,16,19]){
       const from=crown(0,.011)[j],to=crown(1,.011)[j]
       p.line(from,to,.027,ivory,'metal',true)
    }
    const banner=crown(1,-.172)
    for(let i=0;i<banner.length;i+=2){
       const [x,y,z]=banner[i]
       p.box(x,y-.017,z-.103,.047,.205,.049,blue,'metal')
    }
    p.box(0,2.865,-.664,2.913,.058,.184,0xffebbf,'lit')
 }
}

function stand(p,pad,lod){
 p.box(0,.242,.109,3.398,.197,1.202,blue,'metal')
 p.box(0,.371,.107,3.393,.106,1.136,ash,'wood')
 p.box(0,1.938,-.497,3.628,.128,.157,birch,'wood')
 p.box(0,.658,.641,3.433,.096,.109,birch,'wood')
 for(let k=0;k<5;k++){
    const x=(k-2)*.661,h=[2.119,1.848,1.952,2.071,2.248][k]
    board(pad,lod,[1,3,2,4,0][k],[x,.429+h*.5,.053],h,.524,'stand',(2-k)*.017)
    if(lod===2)continue
    for(const s of [-1,1]){
       p.box(x+s*.282,.488,.354,.042,.182,.541,steel,'metal')
       p.box(x+s*.301,1.947,-.322,.04,.091,.284,blue,'rubber')
    }
    if(!lod){
       p.box(x,.603,.722,.386,.149,.077,ivory,'paint')
       for(let j=0;j<=k;j++)p.box(x+.06*(j-k*.5),.601,.766,.033,.071,.013,azure,'paint')
    }
 }
 for(const s of [-1,1]){
    p.box(s*1.686,.513,.648,.108,.526,.192,blue,'metal')
    p.box(s*1.688,1.131,-.483,.107,1.696,.145,steel,'metal')
 }
}

function counter(p,pad,lod){
 p.box(0,.611,.546,3.29,.967,.815,azure,'paint')
 p.box(0,1.125,.533,3.511,.143,1.011,birch,'wood')
 p.box(0,.281,.973,3.325,.144,.103,blue,'metal')
 p.box(0,.697,.974,2.448,.474,.058,blue,'metal')
 badge(p,'hire',0,.693,1.016,2.365,.406)
 p.box(0,1.413,-.932,3.361,2.496,.176,teal,'paint')
 board(pad,lod,3,[-.121,2.051,-.669],2.669,.601,'wall')
 if(lod===2)return
 p.box(0,1.463,-.599,3.332,.125,.537,ash,'wood')
 for(let j=0;j<5;j++){
    const x=.563*(j-2)
    p.box(x,.995,-.644,.45,.751,.428,j%2?ivory:sea,'metal')
    p.box(x,1.162,-.427,.287,.071,.052,blue,'paint')
 }
 p.box(-1.084,1.239,.516,.531,.119,.369,steel,'metal')
 p.box(-1.082,1.493,.583,.607,.389,.111,blue,'metal',0,0,-.278)
 p.box(-1.082,1.507,.641,.521,.31,.034,light,'lit',0,0,-.278)
 p.rod(.889,1.287,.663,.271,.171,ivory,'rubber')
 p.rod(.89,1.385,.663,.262,.045,berry,'paint')
 if(!lod){
    p.box(-.541,1.251,.753,.207,.091,.317,ink,'rubber',0,0,-.129)
    p.box(-.541,1.308,.782,.158,.027,.211,light,'lit',0,0,-.129)
    p.box(-1.081,1.543,.656,.369,.064,.062,blue,'paint',0,0,-.278)
    for(let i=0;i<7;i++){
       const x=.416*(i-3)
       p.rod(x,1.648,-.522,.097,.271,[sea,berry,sun][i%3],'paint')
       p.rod(x,1.809,-.522,.074,.078,frost,'rubber')
    }
    for(const x of [-.69,.495])p.box(x,1.958,-.819,.066,.467,.18,steel,'metal')
 }
}
function bench(p,pad,lod){
 const theme=palettes[2][0]
 p.box(0,1.581,-.919,3.17,1.521,.145,theme,'grate')
 p.box(0,.946,-.728,3.42,.115,.633,birch,'wood')
 for(const s of [-1,1]){
    for(const t of [-1,1])p.line([s*.774,.184,.219+t*.523],[s*.774,1.031,.216-t*.332],.052,ash,'wood',true)
    p.box(s*.774,1.064,.231,.219,.14,.892,ink,'rubber')
    if(lod!==2)p.box(s*.774,.447,.21,.113,.099,.695,steel,'metal')
 }
 p.box(0,.427,.239,1.692,.111,.137,theme,'metal')
 board(pad,lod,2,[.062,1.186,.246],2.719,.668,'repair')
 if(lod===2)return
 p.box(-1.276,.558,-.743,.623,.736,.563,azure,'metal')
 for(let j=0;j<3;j++)p.box(-1.271,.359+j*.18,-.423,.414,.074,.035,ivory,'metal')
 for(let j=0;j<4;j++){
    const x=.421*(j-1.49)
    p.rod(x,2.151,-.824,.083,.149,steel,'metal',PI/2)
    p.rod(x,1.844,-.691,.028,.577,mist,'metal')
    p.rod(x,1.557,-.687,.073,.178,j%2?sun:coral,'rubber')
 }
 if(!lod){
    for(let j=0;j<4;j++){
       p.box(1.187,1.071+.119*j,-.739,.628,.112,.392,[ivory,sun,sea,ivory][j],'rubber')
       p.box(1.349,1.079+.119*j,-.531,.039,.091,.043,blue,'metal')
    }
    p.put('ring',-1.157,1.798,-.731,.646,.646,1.74,berry,'rubber')
    p.box(-1.151,2.131,-.793,.121,.226,.177,steel,'metal')
 }
}
export function surfStall(root,item,lod){
 const i=Number(item.name.at(-1))-1,b=root.at(item.x,0,item.z)
 const theme=[0xff673e,azure,0x039891][i]
 const pad=new Pad()
 b.solid(0,-.022,3.819,2.176,2.887,0,'vendor.surf')
 b.box(0,.076,0,3.923,.137,2.355,blue,'metal')
 b.box(0,.149,0,3.891,.079,2.31,birch,'wood')
 if(!lod)for(let j=-5;j<=5;j++)b.box(0,.196,j*.2,3.853,.018,.022,ash,'wood')
 shade(b,pad,lod,i,theme)
 if(i===0)stand(b,pad,lod)
 if(i===1)counter(b,pad,lod)
 if(i===2)bench(b,pad,lod)
 pad.commit(b)
}
