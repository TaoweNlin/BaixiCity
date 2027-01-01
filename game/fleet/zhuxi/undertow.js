import {C,V,seed,rgb} from './rays.js'
import {sat,soft,lerp} from './forge.js'
// Two separate contact patches: the on-road afterglow leaves the upper
// split blades, the hydrojet leaves the louvres at the water line.
const entry=()=>({origin:V(),wing:[V(),V()],pump:[V(),V()],X:V(),Y:V(),Z:V(),t:0,v:0,sea:0,bike:0})
export function undertow(L,P,studio=false){
 const count=53,cache=Array.from({length:count},entry)
 const path=Array.from({length:43},()=>({p:V(),N:V(),w:0,fade:0,jet:0,s:0}))
 let cur=0,len=0,clock=0,last=-10
 const read=i=>cache[(cur+count-i)%count]
 const a=V(),b=V(),u=V(),d=V(),old=V(),beam=rgb(0,0,0),sheen=rgb(.022,.336,2.016),currentBlue=rgb(.019,.654,1.893),glacier=rgb(.104,1.123,2.079),cobalt=rgb(.008,.062,.467)
 function clear(){cur=len=clock=0;last=-10}
 function step(f,q,F,dt){
   if(studio||dt<=0)return
   clock+=dt
   const contact=1-soft(.011,.301,q.height)
   const v=Math.max(0,q.speed),sea=soft(.392,.852,q.water)*(q.onSea?contact:1-soft(.22,.488,q.height)),road=(1-soft(.001,.426,q.water+q.air))*(1-soft(.106,.497,q.height))
   if(v>.851&&(road>.002||sea>.002))last=clock
   if(clock-last>.832){len=0;return}
   if(len&&read(0).origin.distanceToSquared(f.o)>Math.max(9,dt*dt*11449))len=0
   cur=(cur+1)%count
   const m=cache[cur]
   m.v=v;m.sea=sea;m.bike=road;m.t=clock
   m.X.copy(f.X);m.Y.copy(f.Y);m.Z.copy(f.Z);m.origin.copy(f.o)
   for(let i=0;i<2;i++){
      m.wing[i].copy(f.side[i].fin)
      m.pump[i].copy(f.side[i].pump)
      if(q.onSea)m.pump[i].y=Math.min(-.637,m.pump[i].y)
   }
   len=Math.min(count,len+1)
 }
 function draw(f,q,F){
    const v=Math.max(q.speed,0),B=F.burn,time=F.time
    if(studio?v<.15:len<2)return
    if(!studio&&clock-last>.756)return
    const load=soft(.96,17,v),motion=soft(.85,7,v)
    for(let wet=0;wet<2;wet++){
       const current=studio?(wet?soft(.392,.852,q.water):1-soft(.001,.426,q.water+q.air)):(wet?read(0).sea:read(0).bike)
       const w=wet?'sea':'bike',k=wet?'pump':'wing'
       if(current<.001&&(studio||read(Math.min(len-1,7))[w]<.004&&read(Math.min(len-1,17))[w]<.004))continue
       const frames=wet?37:29,N=frames-1
       const maximum=studio?(wet?2.73+1.25*B:1.27+1.25*B):
          wet?1.74+4.28*load+9.25*B:.553+1.737*load+4.96*B
       const drift=wet?1.07:1.77
       const life=studio?1:Math.min(wet?.71:.396,maximum/(v+drift))
       for(let i=0;i<2;i++){
         const l=f.side[i],sg=l.sign
         if(current>.015&&motion>.008){
           const r=wet?l.pump:l.fin
           const tint=wet?C.ice:sheen
           const glow=(.417+.67*B)*current*motion
           L.star(r,(wet?.203:.138)+.128*B,glow,tint,-.2*q.roll)
           L.spot(r,.17+.066*B,.115+.053*B,glow,tint)
           if(!wet){
              const press=.142+.141*load+.466*B
              L.begin(3)
              for(let j=0;j<=13;j++){
                const u=j/13
                a.copy(l.jet).addScaledVector(l.aft,press*u).addScaledVector(f.Y,.058*u*u*B)
                const k=glow*(1-soft(.159,.974,u))
                L.section(a,L.face(a,l.aft),(.074+.023*B)*(1-.472*u),k*.54,currentBlue,u*2.14-time*.68)
              }
              L.spot(l.jet,.092,.102,glow*.97,C.ice)
           }
         }
         old.set(0,0,0)
         for(let j=0;j<frames;j++){
            const s=j/N,age=s*life
            let m,n,fr
            if(!studio){
               let t=age*60
               const j0=Math.min(len-1,Math.floor(t))
               m=read(j0);n=read(Math.min(len-1,j0+1))
               fr=sat(t-j0)
            }
            const node=path[j],p=node.p
            const port=wet?l.pump:l.fin
            if(studio)p.copy(port).addScaledVector(f.Z,-s*maximum)
            else p.lerpVectors(m[k][i],n[k][i],fr).addScaledVector(m.Z,-age*drift)
            const sideways=studio?f.X:m.X
            const dist=studio?s*maximum:wet?Math.hypot(p.x-port.x,p.z-port.z):p.distanceTo(port)
            const mix=soft(0,wet?1.781:1.15,dist)
            const phase=dist*(wet?2.06:3.154)-time*(wet?7.63:8.65)
            if(wet){
               // Flatten and split the water jets on contact with the bay.
               const y=q.onSea&&!studio?-.753:studio?.127:f.o.y+.172
               p.y=lerp(p.y,y+.028*Math.sin(phase+sg)+.039*s*Math.sin(phase*1.621),soft(.061,1.04,dist))
               p.addScaledVector(sideways,sg*((.179+.084*B)*Math.sqrt(Math.max(.0,dist))+.085*dist+.042*Math.sin(phase*.55)*mix))
            }else{
               p.addScaledVector(sideways,sg*(.032*dist+.032*mix*Math.sin(phase+sg)+.092*mix*B))
               p.addScaledVector(studio?f.Y:m.Y,-.076*dist-.034*mix+.023*mix*Math.cos(phase*.791))
            }
            const hist=studio?1:1-soft(len-1.84,len-.122,age*60)
            const intensity=studio?current*motion:lerp(m[w]*soft(.65,6,m.v),n[w]*soft(.65,6,n.v),fr)
            node.fade=hist*intensity*(1-soft(.141,1,s))*(.856+.133*Math.sin(phase*1.631))
            node.jet=mix;node.s=dist
            node.w=(.182+.818*soft(.0,.181,dist))*(wet?.139:.073)*(wet?.714+.472*load:.722+.349*load)*(1+(wet?.47:.49)*B)*(.641+.421*mix)*(1-.519*s*s)
         }
         for(let j=0;j<frames;j++){
           const p=path[j]
           d.subVectors(path[Math.min(N,j+1)].p,path[Math.max(0,j-1)].p)
           if(wet&&q.onSea&&!studio){
              // Use a ribbon tangent to the water. A vertical billboard
              // would poke through the water and leave a straight cut.
              p.N.set(-d.z,0,d.x).normalize()
              if(!p.N.lengthSq())p.N.copy(f.X)
              if(old.dot(p.N)<0)p.N.negate()
           }else p.N.copy(L.face(p.p,d,old))
           old.copy(p.N)
         }
         const streak=(ink,style,width,alpha,shift,palette,flutter=0)=>{
           ink.begin(style)
           for(let j=0;j<frames;j++){
             const r=j/N,e=path[j],m=e.jet,phase=e.s*1.959-time*6.21+sg
             a.copy(e.p).addScaledVector(e.N,sg*e.w*m*(shift+flutter*Math.sin(phase)))
             const col=beam.copy(palette[0]).lerp(palette[1],soft(.018,.317,r)).lerp(palette[2],soft(.157,.826,r))
             ink.section(a,e.N,width*e.w,e.fade*alpha,col,e.s*.817-time*2.67)
           }
         }
         streak(P,11,wet?2.26:1.697,(wet?.829:.671)+.138*B,0,[cobalt,C.ink,cobalt])
         streak(L,2,1.073,(wet?.814:.922)+.079*B,0,[glacier,currentBlue,sheen])
         streak(L,0,2.236,.355+.123*B,0,[currentBlue,sheen,C.blue])
         streak(L,1,.207,.312+.423*B,.872,[glacier,currentBlue,C.blue],.353)
         if(B>.016)streak(L,1,.175,.746*B,-1.016,[C.ice,sheen,currentBlue],.511)
         if(B>.03||wet){
            for(let j=0;j<(wet?44:27);j++){
               const h=127.263*sg+j*16.469
               let r=(seed(h)+time*(.89+.733*seed(h+.23)))%1
               const ii=Math.floor(r*(N-1)),node=path[ii]
               const h1=(seed(h+1)-.5)*node.w*(2.9+1.84*B)
               a.lerpVectors(node.p,path[ii+1].p,r*(N-1)-ii).addScaledVector(node.N,h1)
               a.addScaledVector(f.X,node.w*(seed(h+3)-.5)*2.9)
               if(wet)a.y+=.103*seed(h+5)
               const power=node.fade*(wet?.396+.703*B:B)*soft(.018,.205,r)
               const size=(.004+.009*seed(h+2))
               b.copy(a).addScaledVector(f.Z,.065+.214*seed(h+7))
               const col=j%4?C.ice:wet?C.white:C.gold
               L.laser(a,b,size,power*1.212,col,6)
               if(j%6===1)L.spot(a,size*3.23,size*3.1,power*.91,col,5,r*3.64)
            }
         }
       }
    }
 }
 return {step,draw,clear}
}

