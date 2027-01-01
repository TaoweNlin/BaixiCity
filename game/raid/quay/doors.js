import {Build,PI,P} from './finish.js'
import {soft,stripe,lampshade,grille,railing,bolts} from './finish.js'
import {plate} from './plates.js'

// In local facade coordinates u spans the opening. The protected side is +z.
export function bulkhead(b,g,index){
 const code=index?'dock':'hall',tone=index?P.blue:0xc6372d
 const p=b.at(g.s,0,g.r,-PI/2)
 const bands=[[-16-g.r,-4],[4,16-g.r]]
 for(const [from,to] of bands){
   const mid=(from+to)*.5,L=to-from
   p.box(mid,3.58,0,L,7.16,1.001,tone,'ribs')
   p.box(mid,1.134,0,L,2.268,1.147,P.navy,'paint')
   p.box(mid,.249,0,L,.498,1.293,P.grey,'concrete')
   for(const side of [-1,1]){
     const front=p.at(0,0,0,side===1?0:PI),x=side*mid
     front.box(x,2.28,.581,L,.264,.088,P.iron,'metal')
     front.box(x,2.463,.553,L-.13,.164,.057,P.white,'paint')
     const n=Math.max(2,Math.round(L/3.36))
     for(let k=0;k<n;k++){
       const u=x+L*((k+.5)/n-.5)
       front.box(u,4.32,.519,L/n-.253,1.42,.139,P.iron,'paint')
       front.box(u,4.363,.591,L/n-.43,1.108,.06,0x2f6285,'glass')
       for(const s of [-1,1])front.box(u+s*L/n*.154,4.336,.631,.049,1.136,.043,P.grey,'metal')
       front.box(u,4.945,.661,L/n-.265,.129,.149,P.trim,'metal')
       front.box(u,4.021,.649,L/n-.38,.068,.046,P.trim,'metal')
       front.box(u,3.685,.592,L/n-.166,.097,.109,P.slate,'metal')
       if(k%2===0)front.box(u,4.686,.628,L/n-.608,.036,.022,P.mint,'lit')
     }
     for(let k=0;k<=n;k++){
       const u=x+L*(k/n-.5)
       front.box(u,3.61,.561,.157,7.004,.191,P.slate,'metal')
       front.box(u,.984,.65,.266,1.403,.088,P.iron,'metal')
       stripe(front,u,1.352,.695,.212,.257,P.amber,P.ink,1)
     }
     for(const y of [3.13,5.63,6.12])front.box(x,y,.564,L,.107,.138,P.iron,'metal')
     if(L>6){
        front.box(x,1.338,.626,2.238,1.048,.066,P.black,'rubber')
        plate(front,index&&side===1?'rule':code,x,1.339,.663,2.136,.934)
     }
     for(const s of [-1,1])lampshade(front,x+s*L*.305,5.462,.792,1.18)
   }
 }
 p.box(-g.r,7.112,0,32,.318,1.34,P.navy,'paint')
 p.box(-g.r,7.27,0,32.112,.081,1.534,P.trim,'metal')
 p.box(0,6.174,0,8.152,2.122,1.138,P.iron,'paint')
 for(const f of [-1,1]){
  const q=p.at(0,0,0,f===1?0:PI)
  q.box(0,5.379,.641,7.972,.328,.238,tone,'coat')
  stripe(q,0,5.334,.797,7.74,.191,P.amber,P.ink,18)
  q.box(0,6.389,.613,4.106,1.441,.208,P.navy,'paint')
  plate(q,f===1?code:'berth',0,6.362,.725,3.974,1.304)
  for(const s of [-1,1]){
   const x=s*4.214
   soft(q,x,2.527,.522,.431,5.01,.362,P.slate,'metal',.061)
   q.box(x,1.153,.608,.483,2.3,.319,P.amber,'paint')
   for(let j=0;j<4;j++)q.box(x,.361+.491*j,.788,.428,.166,.051,P.navy,'paint',0,.229*s)
   q.box(x,3.752,.721,.303,1.93,.054,P.navy,'metal')
   q.box(s*3.011,6.327,.691,1.685,1.059,.153,tone,'paint')
   for(let k=0;k<4;k++)q.box(s*(2.527+.313*k),6.323,.783,.173,.603,.079,P.white,'coat',0,s*.32)
   lampshade(q,s*2.577,5.037,.628,1.341)
   for(let j=0;j<4;j++)q.box(x,2.848+j*.52,.827,.074,.074,.06,P.amber,'metal')
   bolts(q,s*4.207,1.064,.801,.331,1.635)
  }
 }
 // Steel runners and rubber buffers outside the recessed shutter.
 for(const s of [-1,1]){
   p.box(s*4.051,3.497,0,.107,6.99,.637,P.black,'rubber')
   p.rod(s*4.451,3.522,.318,.13,6.893,P.trim,'metal')
   p.box(s*4.448,.482,.008,.71,.939,1.324,P.navy,'paint')
 }
}
function leaf(g,index){
 const b=Build.buffered(),tone=index?0x1e4c6a:0x952739
 const p=b.at(0,0,0,-PI/2)
 p.box(0,2.61,0,7.997,5.211,.259,P.navy,'ribs')
 for(const f of [-1,1]){
   const q=p.at(0,0,0,f===1?0:PI)
   for(let j=0;j<17;j++){
     q.box(0,.271+j*.293,.132,7.923,.267,.05,j===0||j===16?P.grey:tone,'paint')
     q.box(0,.179+j*.293,.16,7.837,.033,.019,P.iron,'metal')
   }
   for(const s of [-1,1]){
     q.box(s*3.739,2.544,.148,.337,4.574,.069,P.iron,'metal')
     for(let j=0;j<9;j++)q.box(s*3.747,.455+j*.51,.187,.17,.171,.04,P.grey,'metal')
     q.box(s*2.594,2.676,.174,1.352,1.301,.042,P.iron,'grate')
     for(let u=0;u<3;u++)q.box(s*2.59,2.266+.39*u,.212,1.154,.103,.046,P.slate,'metal')
   }
   q.box(0,2.645,.189,3.663,1.569,.056,P.navy,'paint')
   plate(q,'noentry',0,2.645,.223,3.515,1.43)
   stripe(q,0,.554,.174,7.13,.21,P.amber,P.navy,17)
 }
 p.box(0,.066,0,7.986,.131,.373,P.black,'rubber')
 return b.finish({name:'quay/升降门 '+(index+1)}).root
}
export function gateRig(parent,o,index){
 const door=leaf(o,index);door.position.set(o.s,0,o.r);parent.add(door)
 const lamps=[]
 for(const light of [P.coral,P.mint]){
   const b=Build.buffered()
   const s=b.at(o.s,0,o.r,-PI/2)
   for(const side of [-1,1]){
     const f=s.at(0,0,0,side===1?0:PI)
     for(const k of [-1,1])f.box(k*4.214,3.712,.777,.153,1.71,.058,light,'neon')
     f.box(0,5.07,.843,2.42,.075,.048,light,'neon')
   }
   const lightRig=b.finish({name:'quay/通行信标'}).root
   parent.add(lightRig);lamps.push(lightRig)
 }
 let open=0,t=0
 const update=()=>{
    const v=t*t*(3-2*t)
    door.position.y=v*5.162
    // Tuck the telescoping sections into the header in the last half.
    door.scale.y=1-Math.max(0,v-.29)*.907
    o.active=door.position.y<1.926
    o.open=!!open;o.lift=door.position.y
    lamps[0].visible=!!o.active;lamps[1].visible=!o.active
 }
 update()
 function set(v,instant=false){
   open=+!!v
   if(instant)t=open
   update()
 }
 function tick(dt){
   if(open===t)return
   t=Math.max(0,Math.min(1,t+(open?1:-1)*dt/1.064))
   update()
 }
 return {set,tick}
}
