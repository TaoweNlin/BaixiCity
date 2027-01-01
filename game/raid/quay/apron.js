import {P,PI,railing} from './finish.js'
import {drawOnce} from '../../library/kit.js'
import {plate} from './plates.js'
import {Mark} from '../../estuary/east/marking.js'
import {apronPlan} from './plan.js'

// Fork at the first fence. These are painted service lanes, so the way to
// the charging point can still be read with the HUD off, or from cover.
function apronFork(b,m){
 const a=apronPlan.relay,p=apronPlan.supply
 const cold=[[8.47,-1.17],[9.88,-1.17],[13.61,-5.25],[17.87,-5.25],[19.32,-3.8]]
 const load=[[8.47,1.85],[10.91,1.85],[13.38,4.22],[16.03,4.22],[17.33,3.14],[20.59,3.14]]
 for(const [path,paint] of [[cold,P.teal],[load,P.amber]]){
   m.band(path,.125,paint,.022)
   m.band(path,.034,P.light,.023,.137)
 }
 for(const [s,r,c] of [[14.34,-5.69,P.teal],[18.75,-2.68,P.teal],[14.22,4.75,P.amber],[18.72,3.71,P.amber]]){
   for(const d of [0,.415])m.vee(s+d,r,.7,.482,PI/2,c,.024)
 }
 m.rim(p.s,p.r,.501,.102,P.teal,.023)
 m.block(p.s,p.r,.631,.18,P.light,.024)
 m.block(p.s,p.r,.18,.631,P.light,.024)
 // From the open apron the diverging stripes follow actual service
 // clearances. A second chevron beyond the sill aims into the lift bay.
 for(const [points,color] of [
   [[[4.12,-1.08],[5.38,-2.5],[5.38,-6.67],[6.75,-8.04],[8.42,-8.04]],P.sea],
   [[[4.08,1.08],[5.24,2.24],[5.24,5.83],[6.39,6.97],[7.16,6.97]],P.amber],
   [[[5.24,5.83],[5.24,8.73],[6.41,9.9],[10.81,9.9],[12.65,8.06],[22.8,8.06]],P.amber]
 ]){
   m.band(points,.104,color,.024);m.band(points,.036,P.white,.025,.139)
 }
 for(const [s,r,c] of [[6.69,-8.04,P.sea],[6.06,6.97,P.amber],[12.47,8.06,P.amber],
      [15.73,8.06,P.amber],[20.41,8.06,P.amber]]){
   for(const d of [0,.34])m.vee(s+d,r,.73,.47,PI/2,c,.027)
 }
 for(const [p,c] of [[apronPlan.link,P.sea],[apronPlan.winch,P.amber]]){
   m.rim(p.s-.736,p.r,.487,.079,c,.026)
 }
 for(const d of [-1,1]){
   m.block(18.1,7.58+3.16*d,3.26,.109,P.amber,.022)
   for(let i=0;i<6;i++)m.block(18.1+1.572*d,4.88+i*1.07,.093,.56,P.white,.025)
 }
 const q=b.at(a.s,0,a.r,-PI/2)
 // A flush rescue cabinet. Stay inside the bumper's contact profile.
 q.box(0,.61,.445,1.126,.546,.118,P.navy,'metal')
 q.box(0,.61,.506,1.063,.493,.019,P.teal,'paint')
 q.box(-.276,.61,.518,.314,.095,.012,P.mint,'neon')
 q.box(-.276,.61,.518,.095,.314,.012,P.mint,'neon')
 for(let n=0;n<4;n++)q.box(.021+n*.117,.61,.518,.075,.243,.012,P.mint,'lit')
 for(const d of [-1,1])q.box(.517*d,.61,.51,.036,.501,.027,P.trim,'metal')
}

// Irregular contact patches left by double-tyred reach stackers. Fade at
// either end so the same tread can follow the hand-planned turning lanes.
function tracks(b){
 const track=drawOnce('quay/stacker wheels',768,128,g=>{
   let seed=471
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
   for(const lane of [19,91]){
     for(let j=0;j<167;j++){
       const x=j*4.61,t=x/768,y=lane+7.1*Math.sin(t*4.16-.36)+.45*rand()
       const strength=.161*Math.sin(t*PI)*(.55+.45*Math.sin(t*33))+.027*rand()
       g.fillStyle='rgba(15,24,35,'+strength+')'
       for(const d of [-1,1]){
         g.save();g.translate(x,y+d*4.621);g.rotate(d*-.314)
         g.fillRect(-1.5,-3.49,3.65,6.983);g.restore()
       }
       for(let i=0;i<4;i++)g.fillRect(x-2.411,y+(rand()-.5)*19,3+rand()*6,.29+rand()*.713)
     }
   }
 },{transparent:true})
 for(const [x,z,w,h,yaw] of [[7.38,.311,13.706,2.817,-.034],[17.71,-.545,12.567,2.927,.278],
    [31.28,-2.642,15.574,3.303,.18],[40.84,-3.339,13.113,2.817,-.045],[54.602,.505,16.281,3.208,-.28],
    [72.211,4.046,13.762,2.761,.029],[85.911,3.155,15.53,3.279,.226],[102.47,.05,18.319,3.432,.027]]){
   b.plane(x,.03,z,w,h,0xffffff,track,yaw,-PI/2)
 }
}
// Steel pontoons, modular slab joints and shore access. Marking heights are
// kept below the shoe contact bias. The open quay and the shed share a sill.
export function apron(b,list){
 const m=new Mark(0)
 b.box(61,-.781,0,122.18,1.272,32.04,0x374559,'metal')
 b.box(61,-.155,0,122,.113,32,P.iron,'concrete')
 const columns=24,bays=8
 for(let j=0;j<columns;j++){
   const w=122/columns,s=(j+.5)*w
   for(let n=0;n<bays;n++){
     const d=32/bays,r=(n+.5)*d-16
     const shade=!!(j%3===1&&n%2)
     const color=s>38&&s<80?(shade?0x8192a1:0x889aa9):(shade?0xa0adbc:0xa8b4c1)
     b.box(s,-.071,r,w-.017,.142,d-.017,color,'concrete')
     if((j+n)%3===0)for(const k of [-1,1])m.block(s+k*(w*.5-.21),r-d*.5+.149,.2,.062,P.slate,.004)
   }
 }
 for(const side of [-1,1]){
   for(const n of [0,1]){
     const z=side*(13.182+n*1.754)
     b.box(61,.004,z,121.904,.028,n?.163:.302,n?P.grey:P.iron,n?'metal':'grate')
     for(let j=0;j<39;j++){
        const s=(j+.5)*122/39
        m.line(s-1.524,z+.174*side,s+1.524,z+.174*side,n?.033:.064,P.white,.018)
        if(!n){
          m.line(s-1.526,z-.206*side,s+1.526,z-.206*side,.143,P.amber,.019)
          b.box(s,.019,z,.102,.021,.283,P.slate,'metal')
        }
     }
   }
   for(let j=0;j<67;j++){
     const s=(j+.5)*122/67,t=j%6===0
     b.box(s,.041,side*15.592,122/67-.025,.089,.262,j%2?P.navy:P.amber,'paint')
     if(t)b.box(s,.085,side*15.411,.455,.067,.154,P.mint,'lit')
   }
   for(let j=0;j<19;j++){
     const s=(j+.5)*122/19
     b.box(s,-.722,side*16.05,.703,1.345,.23,P.slate,'metal')
     if(side===1||s>7)b.box(s,-.712,side*16.146,.335,1.329,.284,P.black,'rubber')
   }
 }
 const rails=[
   [1.5,-15.87,2.78],[21.23,-15.87,32.27],[18.86,15.87,37.32],
   [101.22,-15.87,41.1],[101.22,15.87,41.1]
 ]
 for(const [s,z,w] of rails)railing(b.at(s,.078,z),w,1.03)
 for(const x of [.118,121.88])railing(b.at(x,.078,0,PI*.5),31.67,1.03,P.iron,2.7,true)
 const bridge=b.at(3,0,-17.154)
 bridge.box(0,-.175,0,3.779,.249,3.083,P.slate,'grate',0,0,-.071)
 for(const s of [-1,1]){
   bridge.box(s*1.747,-.064,0,.127,.164,3.086,P.amber,'paint',0,0,-.071)
   for(const x of [-1.268,0,1.351])bridge.box(s*1.696,.38,x,.067,1.036,.064,P.blue,'paint')
   bridge.box(s*1.699,.91,.021,.075,.079,2.833,P.amber,'paint')
 }
 bridge.box(-.19,.467,1.268,3.75,.779,.111,P.iron,'grate')
 bridge.box(-.19,.978,1.268,3.75,.088,.143,P.amber,'paint')
 plate(bridge,'ramp',-.198,.585,1.335,1.357,.646)
 for(let j=0;j<12;j++){
   const x=5.6+j*10.22
   for(const side of [-1,1]){
     m.vee(x,14.059*side,1.01,.724,PI/2,P.white,.022)
     m.vee(x+.492,14.059*side,1.01,.724,PI/2,P.white,.022)
   }
 }
 for(const c of list){
    if(c.kind==='barrel'){
      m.rim(c.s,c.r,.453,.044,P.fuel,.012)
      m.rim(c.s,c.r,.495,.018,P.gold,.014)
    }else if(c.cover||c.style==='recorder'){
      const fixed=c.kind==='high'
      m.corners(c.s,c.r,c.w+.452,c.d+.452,fixed?.517:.322,fixed?.075:.052,fixed?P.white:P.amber,.015)
      if(c.style==='container'||c.style==='machine'){
        m.frame(c.s,c.r,c.w+.918,c.d+.918,.047,P.grey,.008)
        for(const side of [-1,1])m.bar(c.s,c.r+side*(c.d*.5+.532),c.w+.238,.251,.214,P.trim,.014,0,side===1)
      }
    }
 }
 m.band([[2,-15],[2,-6],[4.4,-4],[4.4,3.9],[10,4],[13,1.035],[20.1,1.035],[23,-1.27],[28.22,-1.27],[29.68,-3.98],[37.72,-3.98]],.079,P.white,.017)
 m.band([[38,-3.98],[41,-3.98],[42.95,-1.09],[47.2,-1.09],[50.39,2.57],[57.21,2.57],[60.84,.48],[63.43,2.59],[66.434,2.59],[68.53,1.741],[71.9,1.741],[73.426,3.016],[75.81,2.314],[78.793,4.015],[81.8,4.015]],.074,P.amber,.018)
 for(const [s,r] of [[4.827,.05],[11.791,.048],[26.984,-1.377],[35.39,-3.46],[41.365,-3.45],[60.222,1.652],[68.941,1.41],[78.005,4.21],[84.048,4.058],[91,.638]]){
    m.arrow(s,r,1.665,2.048,PI*.5,P.white,.021)
 }
 for(const [s,r] of [[38,-3.5],[80,4]]){
    for(const a of [-1,1]){
      m.block(s+a*.793,r,.519,7.974,P.iron,.019)
      m.bar(s+a*.791,r,7.884,.478,.247,P.amber,.027,PI/2)
      m.block(s+a*1.282,r,.094,7.991,P.white,.021)
    }
 }
 for(const [s,r,text] of [[10.55,-3.57,'A 01'],[35.1,4.434,'A'],[46.491,-5.968,'B'],[60.153,9.138,'B 02'],[86.693,-4.682,'C'],[113.725,4.289,'C 03']]){
   m.stencil(text,s,r,1.752,PI*.5,P.white,.021)
 }
 for(const [s,r] of [[73,4],[118,-5]]){
   m.rim(s,r,.712,.021,P.white,.019)
   for(let j=0;j<4;j++)m.rim(s,r,.898,.113,P.gold,.02,j*PI/2+.089,(j+1)*PI*.5-.092)
   m.vee(s-1.324,r,1.129,.632,PI/2,P.amber,.019)
 }
 const cx=102.04,cz=-.293
 for(const r of [3.97,4.32,6.1])m.rim(cx,cz,r,r===4.32?.221:.047,r===6.1?P.amber:P.white,.021)
 m.stencil('B07',cx,cz,2.151,PI/2,P.white,.019)
 for(let j=0;j<48;j++){
    const phi=j*PI/24,d=4.82
    m.block(cx+d*Math.cos(phi),cz+d*Math.sin(phi),j%3===0?.65:.24,.093,P.white,.023,-phi)
 }
 for(const side of [-1,1]){
   const z=side*10.62
   for(const off of [-.702,.702]){
     m.block(103.91,z+off,31,.143,P.iron,.009)
     b.box(103.91,.012,z+off,31.076,.026,.065,P.grey,'metal')
   }
 }
 apronFork(b,m)
 m.commit(b)
 tracks(b)
}
