import {skySail} from './north/bridge.js'
import {skateway} from './civic/skateway.js'
import {finishSpan} from './civic/sky-ports.js'
import {Build,PI,TAU} from '../library/kit.js'
import {frame,drawing,ground,deckLevel,dimension,overInlet} from './plan.js'
import {deck} from './frontage.js'
import {trace,balustrade,join,beam,barrier,railProfile} from './ribbon.js'
import {festivalPole} from './pennant.js'
const pearl=0xf3f9ff,shade=0x82b7d1,iron=0x354968,blue=0x0fa6d9,trim=0x77f3ff,sole=0x244677
const sides=[-1,1],sand=0xffe9c3
function arch(t,b,w,detail){
 const z=w.points[0][1],a=w.points[0][0],l=w.points[1][0]-a,echo=z>0
 const k=echo?0xfe9946:0x2ac4ea,lip=echo?0xffdb65:trim
 const y=x=>deckLevel(w.name,x,z)
 const n=detail===2?44:detail?78:128
 const rows=trace(Array.from({length:n+1},(_,i)=>{
    const x=a+l*i/n
    return [x,y(x),z]
 }))
 const group=join(b)
 // Two waist tapers reveal the forked legs from the lower quays.
 group.strip(rows,[[3.05,0],[-3.05,0],[-3.03,-.26],[-2.54,-.52],[2.54,-.52],[3.03,-.26]],0xe8e3da,'stone')
 group.rail(rows,0,-.576,4.8,.339,shade,'coat',.109)
 for(const sign of sides){
   const outer=sign*2.998
   group.rail(rows,outer,-.38,.321,.51,pearl,'coat',.07)
   group.rail(rows,sign*3.167,-.218,.045,.156,k,'coat',.015)
   group.rail(rows,outer,1.143,.132,.105,0x244064,'metal',.031)
   group.rail(rows,outer,1.215,.18,.066,pearl,'paint',.026)
   group.rail(rows,outer,.12,.037,1.076,detail===2?0x46cedf:0x75daff,detail===2?'glass':balustrade())
   group.rail(rows,outer,.149,.15,.088,lip,'lit')
   if(detail<2){
      group.rail(rows,sign*3.076,.863,.026,.026,0xf7fbff,'sign')
      group.rail(rows,sign*2.791,.856,.068,.075,iron,'metal',.027)
      group.rail(rows,sign*2.831,.016,.066,.023,k,'paint')
      group.rail(rows,sign*2.39,.008,.083,.015,pearl,'paint')
      group.rail(rows,sign*2.26,.008,.026,.015,pearl,'paint')
      if(!detail){
         group.rail(rows,sign*2.219,-.71,.146,.277,pearl,'coat')
         group.rail(rows,sign*.19,.007,.038,.012,0xbec9d2,'paint')
      }
   }
   const count=echo?44:42
   for(let i=0;i<=count;i+=detail===2?4:1){
     const x=a+l*i/count,h=y(x)
     b.box(x,h+.633,z+outer,.076,1.319,.122,detail===2?0xb5e3fb:0x7793b5,'metal')
     if(detail<2){
       b.box(x,h+.829,z+sign*2.89,.069,.085,.208,0xb7c9d4,'metal')
       b.box(x,h+.21,z+sign*3.077,.183,.564,.18,pearl,'coat')
       b.box(x,h+.245,z+sign*3.176,.091,.304,.038,lip,'neon')
       if(!detail&&sign>0&&i>0&&i<count){
          b.box(x,h+.006,z,.026,.019,5.882,0x96afbe,'paint',0,Math.atan((y(x+.5)-y(x-.5))))
       }
     }
     if(i%4===1){
       b.rod(x,h+1.528,z+outer,.075,1.063,iron,'metal')
       b.rod(x,h+1.967,z+outer,.114,.605,sand,'neon')
       b.rod(x,h+2.302,z+outer,.139,.08,pearl,'coat')
     }
   }
   const crook=(x0,x1,h0,h1,bow,width=.525)=>{
     const m=detail===2?7:21
     const p=trace(Array.from({length:m+1},(_,i)=>{
       const u=i/m
       return [x0+(x1-x0)*u,h0+(h1-h0)*u+bow*u*(1-u)*4,z+sign*(2.218+.451*u)]
     }))
     group.strip(p,(_,i)=>railProfile(0,-width*(1.52-.91*i/m),.47,width*(1.54-.77*i/m),.071),pearl,'coat')
     if(detail<2)group.strip(p,(_,i)=>railProfile(sign*.243,-width*(1.52-.91*i/m)*.72,.036,.074),k,'metal')
   }
   for(const dir of sides){
      const X=a+l*.5+dir*l*.288
      const base=y(X)-.315
      b.rod(X,-1.01,z+sign*2.18,1.019,2.298,sole,'concrete',0,0,true)
      b.rod(X,.058,z+sign*2.18,.953,.24,shade,'metal',0,0,true)
      b.rod(X,.223,z+sign*2.18,.718,.153,k,'paint',0,0,true)
      b.box(X,(.23+base)*.5,z+sign*2.18,1.065,Math.max(.115,base-.17),.86,pearl,'coat')
      crook(X,X+dir*l*.128,.341,y(X+dir*l*.128)-.24,.586,.646)
      crook(X,X-dir*l*.193,.311,y(X-dir*l*.193)-.343,echo?.847:.611,.908)
      if(t)t.contacts.push({x:X,y:-1.9,z:z+sign*2.18,w:1.7,h:2.13,d:1.68,id:'jetty',yaw:0})
   }
 }
 group.finish()
 if(!t)return
 for(let j=1;j<rows.length;j++){
   const p=rows[j-1],q=rows[j]
   for(const s of sides)barrier(t,{...p,y:p.y-.092},{...q,y:q.y-.092},.126,1.366,'fence',s*2.994)
   // The underside blocks flight but has no wall in the ship channel.
   if(Math.min(p.y,q.y)>.62){
      const soffit=Math.min(p.y,q.y)-.551
      barrier(t,{...p,y:soffit},{...q,y:soffit},5.98,.297,'deck.ceiling',0,6)
   }
 }
 for(let j=0;j<5;j++){
   const x=a+(j+.5)*l/5
   t.anchors.push({name:'light',fixture:'street',x,y:y(x)+2.357,z:z+(j%2?1:-1)*2.712,power:8.44,reach:6.18,color:echo?0xffcb9a:0x78eaff})
 }
}
function simple(t,b,w,detail,already){
 const f=frame(w.points),beamWidth=w.w,cargo=w.name==='船台观景廊'
 const sky=w.name==='云帆天廊'
 const above=sky||cargo||already||/飞轮|坡道/.test(w.name)
 const dark=cargo?0x1e3c55:0x476779,deckC=cargo?0xcadfea:above?0xe4eef5:0xce9662
 const Y=p=>deckLevel(w.name,p.x,p.z,p.s,f.length)
 for(const r of f.lines){
   const n=Math.max(1,Math.ceil(r.len/(above?3.4:5.4))),width=beamWidth/2
   const at=i=>{const p=f.at(r.s+r.len*i/n);p.y=Y(p);return p}
   let a=at(0)
   for(let i=1;i<=n;i++){
     const c=at(i),mid=(a.y+c.y)*.5
     const deep=mid>.308?.284:.138
     if(!already){
       beam(b,a.x,a.y-deep*.5,a.z,c.x,c.y-deep*.5,c.z,beamWidth,deep,deckC,above?'coat':'wood')
       if((cargo||sky)&&i%5===1&&r.len>7.61&&!sky){
          if(!(a.x>654&&a.x<762&&a.z<46)&&!(a.x>628&&a.x<632&&a.z>62)){
             b.rod(a.x,a.y*.5-.16,a.z,.295,a.y-.23,dark,'metal')
             if(t)b.solid(a.x,a.z,.53,.53,a.y-.13,0,'column')
             if(detail<2)b.rod(a.x,a.y-.651,a.z,.454,.46,0xff9743,'paint')
          }
       }
       if(above&&t&&mid>.758){
          const soffit=Math.min(a.y,c.y)-deep-.108
          barrier(t,{...a,y:soffit},{...c,y:soffit},beamWidth,deep-.082,'deck.ceiling',0,6)
       }
     }
     if(!above&&!already&&detail<2){
        b.box(a.x,a.y+.005,a.z,.037,.011,beamWidth*.984,0x936442,'wood',Math.atan2(-r.v,r.u))
     }
     const rail=mid>.31||already
     if(rail)for(const side of sides){
        const u=side*(width-.109)
        const A={x:a.x-u*r.v,y:a.y,z:a.z+u*r.u}
        const B={x:c.x-u*r.v,y:c.y,z:c.z+u*r.u}
        const open=cargo&&((A.x<634&&A.x>631&&Math.abs((A.z+B.z)*.5-69)<2.55)||(A.x>781&&A.x<784&&Math.abs((A.z+B.z)*.5-73)<2.56))
        const corner=cargo&&(r.u>.95?side===1&&(A.x<633.05||B.x>781.9):A.x>630&&A.x<785&&Math.min(A.z,B.z)<45.11)
        if(open||corner)continue
        if(t)barrier(t,A,B,.088,1.185)
        if(already)continue
        b.rod(A.x,A.y+.514,A.z,.059,1.267,dark,'metal')
        beam(b,A.x,A.y+1.105,A.z,B.x,B.y+1.105,B.z,.107,.097,sky?trim:pearl,'metal')
        if(detail!==2)beam(b,A.x,A.y+.542,A.z,B.x,B.y+.542,B.z,.045,.951,sky?0x41c4ee:0x6698b2,balustrade())
        beam(b,A.x,A.y-.068,A.z,B.x,B.y-.068,B.z,.281,.226,cargo?0xffa434:blue,'paint')
     }
     a=c
   }
   if(!already&&r.s>0){
      const p=at(0)
      b.rod(p.x,p.y-.109,p.z,width,.215,deckC,above?'coat':'wood',0,0,true)
   }
 }
 if(cargo){
   for(const [x,z,L]of [[633.22,69,.934],[782.907,73,.617]]){
     b.box(x,8.23,z,L,.34,3.63,0xcadfea,'coat')
     for(const j of sides){
       b.box(x,9.46,z+1.814*j,L,.106,.123,pearl,'metal')
       b.box(x,8.911,z+1.814*j,L,1.019,.061,0xb2def1,balustrade())
       if(t)b.solid(x,z+1.814*j,L,.102,1.159,8.393,'fence')
     }
   }
 }
 if(already&&t){
   for(const r of f.lines)barrier(t,{x:r.x,z:r.z,y:4.942},{x:r.x+r.u*r.len,z:r.z+r.v*r.len,y:4.942},beamWidth,.593,'deck.ceiling',0,6)
 }
 if(w.name==='白光廊桥'){
   b.box(37.927,5.41,-75,9.654,.48,6.01,pearl,'coat')
   b.box(37.927,5.145,-75,9.374,.117,5.846,iron,'metal')
   if(t)barrier(t,{x:33.112,z:-75,y:5.134},{x:42.734,z:-75,y:5.134},6,.459,'deck.ceiling',0,6)
   for(const [x,z,X,Z]of [[33.14,-77.94,42.711,-77.94],[42.701,-77.94,42.701,-72],[33.14,-72.07,37.324,-72.07],[33.18,-77.93,33.18,-76.342],[33.18,-73.658,33.18,-72.077]]){
      if(t)barrier(t,{x,z,y:5.65},{x:X,z:Z,y:5.65},.105,1.19)
      const n=Math.ceil(Math.hypot(x-X,z-Z)/1.791)
      for(let j=0;j<=n;j++)b.rod(x+(X-x)*j/n,6.211,z+(Z-z)*j/n,.044,1.124,iron,'metal')
      beam(b,x,6.78,z,X,6.78,Z,.112,.099,pearl,'metal')
      beam(b,x,5.603,z,X,5.603,Z,.142,.144,blue,'coat')
      if(detail<2)beam(b,x,6.178,z,X,6.178,Z,.042,1.116,0x89cdec,balustrade())
   }
   b.rod(40.988,2.62,-76.7,.216,5.254,iron,'metal')
   if(t)b.solid(40.988,-76.7,.41,.41,5.254,0,'column')
 }
}
function quay(t){
 const channel=[drawing.inlet.at(-1),...drawing.inlet.slice(0,-1)]
 for(let i=1;i<channel.length;i++){
    const [x,z]=channel[i-1],[X,Z]=channel[i]
    const length=Math.hypot(X-x,Z-z),yaw=Math.atan2(z-Z,X-x),n=Math.ceil(length/24.1)
    for(let j=0;j<n;j++){
       const w=length/n,u=(j+.5)/n,C=x+(X-x)*u,D=z+(Z-z)*u
       // Local +Z faces the back of this wall; the basin occupies -Z.
       const make=lod=>{
          const line=new Build(),p=line.at(C,0,D,yaw)
          p.box(0,-1.762,.46,w+.036,3.497,.967,0x54798e,'concrete')
          p.box(0,-.516,-.024,w+.014,.294,.103,0x74afbf,'stone')
          p.box(0,-.205,-.041,w+.026,.349,.227,pearl,'stone')
          p.box(0,-.372,-.158,w+.031,.072,.043,0x376282,'metal')
          if(lod!==2){
             p.box(0,.016,.041,w+.017,.045,.766,0xe2dfd6,'stone')
             p.box(0,.011,.665,w+.002,.039,.095,0xd6974a,'paint')
          }
          const m=Math.ceil(w/2.683),step=w/m
          for(let k=0;k<m;k++){
             const s=(k+.5)*step-w*.5
             const world=(u)=>[C+Math.cos(yaw)*u+Math.sin(yaw)*.152,D-Math.sin(yaw)*u+Math.cos(yaw)*.152]
             const A=world(s-step*.5),B=world(s+step*.5)
             p.box(s,-1.24,.05,.39,2.35,.682,0x78959c,'concrete')
             if(overInlet(...A,.441)||overInlet(...B,.441))continue
             if(lod<2){
               p.box(s-step*.5,.586,.152,.113,1.146,.121,iron,'metal')
               p.box(s-step*.5,.123,.152,.25,.229,.25,pearl,'stone')
               p.box(s-step*.5,1.159,.152,.16,.082,.16,trim,'lit')
               for(const k of [.28,.59,.89])p.box(s,k,.152,step+.01,.034,.034,shade,'metal')
               if(!lod&&k%6===2){
                  p.put('ring',s,.71,.288,.637,.638,1.72,0xff672d,'paint')
                  p.put('ring',s,.71,.282,.744,.744,1.36,0xf8e8c8,'coat')
                  for(const a of [0,1,2,3])p.box(s+.327*Math.cos(a*PI/2),.71+.327*Math.sin(a*PI/2),.285,.122,.131,.142,pearl,'coat')
               }
             }
             p.box(s,1.076,.152,step+.026,.087,.121,iron,'metal')
             if(lod===2)p.solid(s,.152,step+.024,.113,1.083,0,'fence')
          }
          if(lod<2){
            const dx=Math.sin(yaw),dz=Math.cos(yaw)
            if(!overInlet(C+dx,D+dz,3.044))festivalPole(p.at(0,0,1.091),{lod,seed:i*71+j})
          }
          return line.finish({name:'内湾 · 岸灯 '+i+'/'+j})
       }
       t.store(t.cells.add({id:'harborWall.'+i+'.'+j,x:C,y:1,z:D,radius:w*.5+4,high:67,mid:218,base:2,make,reach:777}))
       if(!overInlet(C,D,3.05))t.anchors.push({name:'light',fixture:'street',x:C+Math.sin(yaw)*1.171,y:4.873,z:D+Math.cos(yaw)*1.171,power:19.4,reach:9,color:0xffeba5})
    }
 }
}
export function landings(t){
 const spur=finishSpan(drawing.ways.find(w=>w.id==='W278'))
 for(const way of drawing.ways){
    const w=finishSpan(way)
    if(w.k!=='deck')continue
    const inlet=w.name==='映潮桥'||w.name==='回声桥'
    const box=dimension(w.points),{x,z}=box
    const make=lod=>{
       const b=new Build(),store=lod===2?t:null
       if(inlet)arch(store,b,w,lod)
       else if(w.name==='云帆天廊')skySail(store,b,w,lod)
       else if(w.id==='W277'||w.id==='W278')skateway(store,b,w,lod,spur)
       else simple(store,b,w,lod,deck(b,w,lod))
       return b.finish({name:w.name+' / '+lod})
    }
    t.store(t.cells.add({id:'estuary.deck.'+w.id,x,z,y:ground(x,z)+4.6,radius:Math.hypot(box.w,box.d)*.5+11,
      high:65,mid:237,reach:inlet?1230:701,base:2,skyline:true,make}))
 }
 quay(t)
}
