// The two shore gates open onto separate sail wings. A raised, untwisted
// landside canopy spans the bus transfer axis. All deck curves are metric,
// including the lowest-detail form, so the roof never changes profile.
import {outline,boundary,offset,edge,seq,unitPath,PI,Pad,mix,norm,add,pipe,step,
        blue,ink,mist,steel,light,frost,pane,sea,azure,sun,coral,shell} from './skin.js'
import {portal} from './lobby.js'
import {gallery} from './gallery.js'
import {sign,signs,chart} from './livery.js'

const {abs,cos,sin}=Math
const roofW=v=>51.55-5.3*v+1.6*sin(PI*v)
function wave(u,v){
 const front=-20.43+14.03*u*u
 const back=18.11-1.12*u*u+1.37*sin(PI*u)**2
 const y=11.85+3.52*u*u+1.56*cos(PI*2*u)+1.32*sin(PI*v)*cos(3*PI*u)+.49*sin(PI*(u+v))
 return [u*roofW(v),y,mix(front,back,v)]
}
// Intersection of a vertical survey edge and the ruled double-curved roof.
function soffit(x,z){
 let lo=0,hi=1
 for(let i=0;i<13;i++){
   const v=(lo+hi)*.5,u=x/roofW(v)
   if(wave(u,v)[2]<z)lo=v
   else hi=v
 }
 const v=(lo+hi)/2
 return wave(x/roofW(v),v)[1]-.37
}
const edgeAlong=(v,u,lift=0)=>add(wave(u,v),[0,lift,0])
function sail(b,lod,s){
 const cuts=lod===0?60:lod===1?36:16,span=lod===0?12:lod===1?6:3
 // Crown, warm soffit, a slit clerestory and a two-colour end reveal.
 const paneRows=seq(span,v=>seq(cuts,t=>wave(2*t-1,v)))
 s.grid(paneRows,frost,'paint',{flip:true,uv:(i,j,q)=>[q[0],q[2]]})
 const underside=paneRows.map(row=>row.map(([x,y,z])=>[x,y-.65,z]))
 s.grid(underside,lod>1?mist:0xcbd6de,'metal')
 const fascia=(rail,back)=>{
   const q=rail.length
   const top=t=>rail.map(([x,y,z])=>[x,y+t,z])
   for(const [low,high,c,m]of lod>1?[[-.65,0,sea,'paint']]:
      [[-.65,-.47,blue,'metal'],[-.47,-.362,light,'lit'],[-.362,0,frost,'paint']])
     s.strip(top(low),top(high),c,m,!back)
 }
 fascia(paneRows[0],false)
 fascia(paneRows[span],true)
 const end=(i)=>paneRows.map(r=>r[i])
 fascia(end(0),true)
 fascia(end(cuts),false)
 // The long narrow skylights follow the profile rather than intersecting it.
 if(lod===2){
    for(const [u,v]of [[-.53,-.355],[.355,.53]]){
      const rows=seq(3,k=>[edgeAlong(k,u,.099),edgeAlong(k,v,.099)])
      s.grid(rows,pane,'glass',{flip:true})
    }
    return
 }
 for(const side of [-1,1]){
   const centre=.45*side
   const spanU=(v,t)=>centre+side*(2*t-1)*(.078+.025*sin(PI*v))
   const cap=(v,t)=>edgeAlong(v,spanU(v,t),.24+.52*sin(PI*t))
   const panes=lod===0?12:6
   const cover=seq(panes,k=>seq(6,t=>cap(.114+.798*k,t)))
   s.grid(cover,pane,'glass',{flip:side===1})
   for(const key of [0,6]){
      const rail=cover.map(r=>r[key]),foot=rail.map(([x,y,z])=>[x,y-.41,z])
      s.strip(foot,rail,mist,'metal',key?side===1:side<0)
      if(!lod)pipe(b,rail,.064,steel,'metal',true)
   }
   for(const j of [0,panes]){
     const rail=cover[j]
     const foot=rail.map(([x,y,z])=>[x,soffit(x,z),z])
     s.strip(foot,rail,steel,'paint',side===1?j===0:j!==0)
   }
   if(!lod){
     for(const r of cover)pipe(b,r,.067,frost,'metal',true)
     pipe(b,cover.map(r=>r[3]),.095,mist,'metal',true)
   }
   // A tapered primary spar projects at the tips of each wing.
   const a=seq(span,t=>edgeAlong(t,side*.955,-.61))
   const q=seq(span,t=>edgeAlong(t,side*(.899-.042*sin(PI*t)),-.965-.36*sin(PI*t)))
   s.strip(a,q,sun,'paint',side<0)
   s.strip(q,q.map(([x,y,z])=>[x,y+.85,z]),blue,'metal',side>0)
 }
 if(lod===0){
   for(let j=1;j<30;j++){
      const u=j/15-1
      if(Math.abs(Math.abs(u)-.45)<.115)continue
      const ridge=seq(span,k=>edgeAlong(k,u,.024))
      pipe(b,ridge,.024,0xaec5cc,'metal',true)
   }
   // Five parallel shadow lines read as a slatted soffit from street level.
   for(const v of [.015,.031,.055,.084,.107]){
     const rail=seq(cuts,k=>edgeAlong(v,2*k-1,-.72))
     pipe(b,rail,.065,0xd49a57,'wood',true)
   }
 }
}

function concourse(b,lod,s,loop){
 s.ledge(loop,.06,.395,.22,mist,'stone')
 s.ledge(loop,4.464,.492,.43,frost,'paint')
 if(lod<2){
    s.ledge(loop,4.29,.178,.371,blue,'metal')
    s.ledge(loop,4.93,.095,.51,sea,'coat')
    s.ledge(loop,5.025,.063,.48,light,'lit')
 }
 const lengths=boundary(loop),inset=offset(loop,-3.18)
 let origin=0
 for(let i=0;i<lengths.length;i++){
    const {a,c,l,u,v,yaw}=lengths[i]
    const a0=[a[0],0,a[1]],a1=[c[0],0,c[1]]
    const p=b.at(a[0],0,a[1],yaw)
    const span=lod===2?1:Math.max(1,Math.ceil(l/3.3))
    const inner=seq(span,t=>[mix(a[0],c[0],t),mix(a[1],c[1],t)])
    const top=inner.map(([x,z])=>[x,soffit(x,z),z])
    const hall=gallery(s,p,lengths,inset,i,lod)
    const bottom=inner.map(([x,z])=>[x,hall?4.453:0,z])
    // The window shader sees metric bay coordinates, including along the rear fold.
    s.grid([bottom,top],0x92c7de,windowGlassForPier(),{
      uv:(j,k)=>[origin+j/span*Math.max(1,Math.round(l/2.6)),k?top[j][1]/4.69:0]
    })
    origin+=Math.max(1,Math.round(l/2.6))
    const trace=top.map(([x,y,z])=>[x-v*.13,y-.35,z+u*.13])
    const low=trace.map(([x,y,z])=>[x,y-.41,z])
    s.strip(low,trace,blue,'ribs')
    if(lod===2)continue
    // West and east wavebreak fins shelter the boarding galleries.
    // Their continuous highlights are visible when approaching by water.
    const faceSouth=(a[1]+c[1])*.5>3
    const endWall=faceSouth&&Math.abs(a[0]+c[0])>72.3
    if(endWall){
       const sign=(a[0]+c[0])>0?1:-1
       const n=lod?3:5
       for(let j=0;j<n;j++){
          const t=j/(n-1),height=7.171+2.76*t
          const lift=.28*Math.sin((a[0]+c[0])*.14+t*.67)
          const depth=.684+.426*Math.sin(t*PI)
          p.box(l*.5,height+lift,.5*depth,l+.014,.122,depth,frost,'paint',0,0,-.139)
          p.box(l*.5,height+lift+.059,depth,l+.003,.121,.077,t<.1?(sign>0?sea:sun):mist,'metal')
       }
       if(!lod)for(let j=0;j<Math.ceil(l/4.5);j++){
          const x=j*l/Math.ceil(l/4.5)
          p.line([x,5.065,.176],[x,7.037,.724],.061,steel,'metal',true)
          p.box(x,8.456,.313,.111,3.265,.147,steel,'metal')
       }
    }
    const curtain=l>7?Math.ceil(l/3.2):1
    for(let j=0;j<curtain;j++){
       const t=l*j/curtain,q=[a[0]+u*t,a[1]+v*t]
       const height=soffit(...q)-.27
       if(q[1]<-13&&abs(q[0])<10.7||q[1]>15&&(abs(q[0]-31.5)<5||abs(q[0]+26)<5))continue
       const width=j===0?.21:.107
       p.box(t,height*.5,.084,width,height,.214,frost,'paint')
       if(!lod){
          p.box(t+.022,height*.51,.211,width*.22,height*.96,.043,sea,'metal')
          p.box(t,1.021,.145,width+.16,1.99,.32,mist,'stone')
          if(q[1]<-4&&!j&&abs(q[0])>41){
             const top=soffit(q[0]-v*2.21+u*.19,q[1]+u*2.21+v*.19)
             p.line([t,6.38,.113],[t+.19,top-.65,2.2],.085,steel,'metal',true)
             p.line([t,6.44,.17],[t+.19,top,2.21],.145,frost,'paint',true)
             p.box(t+.11,6.72,.357,.33,.527,.426,blue,'metal')
          }
       }
    }
    if(lod===0){
       for(const v of [hall?3.593:2.79,7.94]){
         p.box(l*.5,v,.027,l,.046,.091,blue,'metal')
       }
       if(curtain>1||a[1]<-4){
         for(let j=0;j<curtain;j++)p.box((j+.5)*l/curtain,4.19,.23,.62,.06,.124,light,'lit')
       }
    }
 }
}
// The office glazing in 17 has a native per-window interior and night lighting.
import {windowGlass as windowGlassForPier} from './skin.js'

function banners(b,lod,s){
 // A continuous curved mural at ticket-hall level; texture does not restart at mullions.
 const front=(x)=>-16.25+14.5*((x-.25)/49.5)**2
 function ribbon(id,lo,hi,y,h,depth,n){
   const strip=(a,d)=>seq(n,t=>{const x=mix(hi,lo,t);return [x,a,front(x)-d]})
   s.grid([strip(y,depth),strip(y+h,depth)],0xe6e6e6,signs(),{uv:(j,k)=>chart(id,j/n,k)})
   if(lod===2)return
   s.strip(strip(y-.13,depth-.057),strip(y+h+.13,depth-.057),blue,'coat')
   for(const row of [y-.09,y+h+.09]){
      const u=strip(row,depth+.05)
      pipe(b,u,lod?.088:.095,row>y?frost:steel,'metal',true)
      if(!lod)for(let j=0;j<=n;j+=2){
         const [x,h0,z]=u[j]
         b.box(x,h0,z+depth*.49,.149,.15,depth+.2,mist,'metal')
      }
   }
   if(!lod)for(const x of [lo,hi]){
      b.box(x,y+h*.5,front(x)-depth+.08,.166,h+.28,.42,frost,'paint')
   }
 }
 ribbon('sky',-40.86,-15.6,5.32,4.18,.725,lod?5:10)
 ribbon('terminal',-10.8,10.8,6.02,4.16,.84,lod?5:12)
 // Motorised coloured baffles form a breaking wave across the east wing.
 // Their backs stay behind the screen on the opposite wing.
 if(lod===2){
    s.strip(seq(5,t=>[41-25*t,5.31,front(41-25*t)-.46]),seq(5,t=>[41-25*t,7.31+1.11*sin(t*6.4),front(41-25*t)-.46]),sea,'paint')
    return
 }
 const n=lod?15:32
 for(let j=0;j<n;j++){
    const t=(j+.5)/n,x=mix(15.83,41.05,t),z=front(x)
    const yaw=PI-Math.atan(.01184*(x-.25))
    const p=b.at(x,0,z,yaw),w=.413*32/n
    const cutoff=7.39+1.07*sin(6.6*t-.82)-.572*cos(13*t)
    const tip=9.41+.939*Math.cos(6.41*t-.4)
    p.box(0,(tip+5.28)*.5,.177,w,tip-5.28,.345,steel,'metal')
    const shade=t<.12?azure:t<.5?sea:t<.76?0x1bd8d3:sun
    p.box(0,(cutoff+5.29)*.5,.43,w*.972,cutoff-5.29,.25,shade,'paint')
    p.box(0,(tip+cutoff)*.5,.43,w*.972,tip-cutoff,.25,frost,'paint')
    if(!lod)p.box(0,cutoff,.58,w*.986,.137,.091,light,'lit')
 }
}
function arrivals(b,lod){
 const front=b.at(0,0,-16.26,PI)
 const y=4.86
 front.box(0,1.905,-.391,20.68,3.806,.82,blue,'ribs')
 for(const s of [-1,1]){
    const x=s<0?-3.8:5.13
    portal(front.at(x,0,.018),lod,7.81,s===1?'depart':'arrive',s===1?sea:sun,{h:3.24,canopy:0})
 }
 front.box(0,y,.959,23.46,.399,3.218,shell,'metal')
 front.box(0,y+.244,2.5,23.07,.096,.211,azure,'coat')
 if(lod<2){
    front.box(0,y-.099,2.594,23.2,.092,.139,light,'lit')
    for(const s of [-1,1]){
      const fork=front.at(s*13.52,0,-.96)
      fork.box(0,2.61,.039,.45,5.22,.40,frost,'metal')
      for(const tip of [-1,1]){
         const top=soffit(-(s*13.52+tip*1.141),-17.496)
         fork.line([0,4.8,.112],[tip*.94,top-1.11,2.046],.126,steel,'metal',true)
         fork.line([0,4.8,.185],[tip*1.141,top,2.196],.109,frost,'paint',true)
         fork.line([tip*.94,top-1.11,2.046],[tip*1.141,top,2.196],.149,azure,'metal',true)
      }
      const a=front.at(s*10.31,0,0)
      a.box(0,2.33,-.251,.46,4.68,.77,frost,'paint')
      a.box(0,.725,.041,.51,1.39,.264,steel,'metal')
      a.line([0,3.44,.065],[-s*1.86,4.68,2.252],.142,blue,'paint',true)
      a.line([0,3.44,.155],[s*.93,4.73,1.861],.117,sea,'paint',true)
      a.box(0,1.98,.227,.51,.69,.11,blue,'coat')
      sign(a,'logo',0,1.98,.289,.47,.236)
    }
 }
 if(lod===0){
    for(let j=0;j<16;j++){
       const x=(j-7.5)*1.4
       front.box(x,y-.238,1.475,.063,.088,1.66,mist,'metal')
       front.box(x,y-.274,1.591,.031,.053,1.52,0xffffd8,'lit')
    }
    front.box(0,3.953,.1,19.65,.34,.81,steel,'ribs')
 }
 for(const s of [-1,1]){
    const x=s<0?-26.5:31.5
    const p=b.at(x,0,16.25)
    portal(p,lod,7.08,s<0?'pierA':'pierB',s<0?sea:coral,{h:3.05,canopy:1.44})
    if(lod<2){
       p.box(0,7.34,.34,9.1,2.55,.71,blue,'coat')
       sign(p,s<0?'pierA':'pierB',0,7.34,.709,8.95,2.233)
    }
 }
 const rear=b.at(-1,0,10.25)
 if(lod<2){
   rear.box(0,6.9,.28,17.35,4.11,.61,blue,'paint')
   sign(rear,'terminal',0,6.9,.603,17.17,3.87)
 }
 if(!lod)for(const side of [-1,1]){
   for(let j=0;j<3;j++){
     const p=rear.at(side*(1.36+j*2.8),0,0)
     p.box(0,3.32,.621,2.26,.134,1.464,sea,'paint')
     p.box(0,3.224,1.339,2.26,.117,.085,mist,'metal')
     p.line([0,3.36,1.293],[0,4.16,.17],.031,blue,'metal')
   }
 }
}
export function terminal(b,h,lod){
 const loop=outline(h),pad=new Pad()
 sail(b,lod,pad)
 concourse(b,lod,pad,loop)
 banners(b,lod,pad)
 arrivals(b,lod)
 pad.commit(b)
}
