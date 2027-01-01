import {profile,soft,bell,mix,tint,join,list,pedal,tau} from './cut.js'

// A shared last in sheet units. z is the sampling coordinate of the
// sole; front, side and rear patches all evaluate the same section.
// z, nominal half-width, bottom, top of rubber, top of moulded foam.
const soles=[
 profile([
  [-54,28,7,11.6,34.4],[-53,28,4.9,12,34.4],[-50,27,2.5,11,34.5],[-47,26.7,.9,10.4,34.6],
  [-43,26.3,.2,8.7,35.7],[-37,25.9,0,7.2,34.6],[-24,25.8,0,5.6,33.3],[-16,25.9,0,5.4,33.6],
  [-13,25,.03,10.3,33.7],[-7,24.4,0,14.3,33.2],[-2,24,.8,15,32.6],[2,23.8,5.05,14.1,31.4],
  [7,24.1,4.7,10.8,29.7],[14,25,2.2,6.5,27.6],[18,25.8,0,4.1,26.4],[27,27.6,0,4,23.7],
  [39,30.1,0,4.1,22.1],[52,32.8,0,4.3,21.6],[62,33.3,.05,5.7,22.6],
  [71,33.5,.5,7.6,24.1],[78,33.5,2,10.6,26],[85,33.5,4.9,14.1,28.1],
  [89,33.5,7.5,16.9,27.8],[92,33.5,10.6,18.5,27.1]
 ]),
 profile([
  [-54,29,8.6,14.7,35.4],[-52,29.1,5.82,14.2,35.4],[-47,29,3.4,12.2,35.3],
  [-43,28.8,1.7,9.8,35.2],[-36,28.5,.2,5.8,34.8],[-30,28.3,0,4.2,33.6],
  [-18,28.1,0,4.1,30.8],[-13.5,27.9,0,4,31.3],[-11,27.5,0,9.8,32.4],
  [-4,26.8,1,12.5,33.1],[5,26,1.4,11.5,31.3],[15,26.6,.27,8.1,28.8],
  [18,27.1,0,4,27.5],[24,28.3,0,3.9,25.9],[34,30.9,0,3.8,22.4],
  [48,34.2,0,3.8,19.4],[61,35.4,.05,4.4,18.8],[70,35.6,1.3,5.2,19.7],
  [80,35.7,4.7,8.9,21.5],[86,35.7,8.1,13,24.2],[90,35.7,10.5,18,25.4],[92,35.7,14.1,20,25.1]
 ])
]
const lasts=[
 profile([
  [-45.5,.8,39.3],[-44,9.6,52.3],[-40,15.7,62.6],[-34,19.1,66.9],
  [-23,21.3,63.5],[-10,22,60.4],[.5,22.4,63.1],[9,22.3,71.5],
  [16,22.5,74.4],[23,22.4,69.5],[32,22.1,61.6],[43,23.6,54],[54,25.8,46.7],
  [66,28.5,41.3],[74,26.6,38.6],[83,19.6,35.8],[87,11,33.6],[89,.64,30.4]
 ]),
 profile([
  [-45.5,.8,39],[-44,9,51.6],[-40,17,62.9],[-34,20,68.6],[-24,21.8,65.2],
  [-13,23.6,61],[-4,24.1,64.1],[7,24.3,69],[14,24.6,77.6],[19,24,79.7],
  [25,23.6,76.4],[32,23.5,66.9],[41,24.8,57.2],[49,26.4,50.3],
  [61,28.1,43.8],[71,28.5,39.1],[78,26.9,35.8],[85,17.2,31.6],[89,6.3,28.3],[90,.66,26.4]
 ])
]
const colors=[
 {base:0xffeee0,upper:0xfce9db,side:0x4c5077,toe:0xb94554,heel:0xac4052,tire:0x363655,
   dark:0x40354b,welt:0xceb1a6,rim:0xffebdd,lace:0xfff5e8,tag:0x44466a,tab:0x414365},
 {base:0xfff8f2,upper:0xfff9f8,side:0x285e72,toe:0x275b6e,heel:0x255a6f,tire:0x1b4053,
   dark:0x3b364f,welt:0xd4c7d0,rim:0xfffbf5,lace:0xfffaff,tag:0xffc445,tab:0xffbe39}
]

export function shoe(kit,s){
 const {F,lod,size,spec}=kit,id=+!F
 const key=s<0?'R':'L'
 const name=key+' trainer '
 const col=colors[id],sole=soles[id],last=lasts[id]
 const depth=z=>F?z:-53+(z+54)*1.034
 const pos=(x,h,z)=>{
   const q=depth(z)
   const axis=spec.foot[0]+(q-spec.foot[2])*(F?.004:.054)
   return [s*(axis+x),spec.floor-h,q]
 }
 function weights(h,z){
   const fore=soft(spec.toe[2]-15,spec.toe[2]+16,depth(z))
   const back=soft(44,76,h)*soft(38,5,z)
   return pedal(s,fore,.74*back)
 }
 const at=(b,x,h,z,c)=>b.v(...pos(x,h,z),c,weights(h,z))
 const section=z=>{
    const [w,peak]=last(z)
    const base=sole(z)[3]-mix(4.4,1.81,soft(67,77,z))
    return {w,peak,base,n:mix(2.34,2.82,soft(12,71,z))}
 }
 const surface=(x,z)=>{
    const {w,peak,base,n}=section(z)
    return base+(peak-base)*Math.max(0,1-Math.abs(x/w)**n)**(1/n)
 }
 const lateral=(h,z)=>{
    const {w,peak,base,n}=section(z)
    return w*Math.max(.00001,1-Math.abs((h-base)/(peak-base))**n)**(1/n)
 }
 const part=(suffix,style='cloth')=>kit.part(name+suffix,style)
 return {F,s,lod,size,part,col,sole,last,pos,at,section,surface,lateral,weights,tip:F?89:90}
}

export function soleMesh(o){
 const {F,s,lod,size,part,at,col,sole}=o
 const b=part('layered sole')
 const half=size(29,15,8)
 const stations=list(half+1,i=>19+73*Math.cos(Math.PI*i/half))
 if(lod===2)stations[6]=-28
 const sections=lod===0?[0,.4,1,1.23,1.68,2,2.04,2.35,2.57,2.62,2.7,2.89,2.97,3,3.09]:
    lod===1?[0,.8,1.89,2.1,2.53,2.69,3,3.09]:[0,1.77,2.25,3]
 const outsole=[],ring=[]
 for(const level of sections){
   const row=list(2*half,i=>{
      const j=i<=half?i:2*half-i,q=i<half?1:-1,z=stations[j]
      const [span,floor,tread,top]=sole(z)
      const edge=Math.max(0,(z-58)/34,(-z-26)/28)
      const w=span*Math.sqrt(Math.max(0,1-edge*edge))
      const front=soft(65,92,z),rear=soft(-27,-54,z)
      const groove=(bell((z-33)/1.45)+bell((z-57)/1.37))*(1-soft(1.2,2.4,level))
      const h0=floor+groove*.8
      let h,paint,inset
      if(level<=2){
        const r=level*.5
        h=mix(h0,tread,r)
        const accent=!F&&z>=-12.9&&z<17.6
        paint=tint(accent?0xffb42d:col.tire,.59+.46*soft(0,1.07,level)+.12*bell((level-1.7)/.28)-.27*groove)
        inset=2.45*(1-soft(0,1.03,level))+1.16*groove+.45*soft(1.8,2,level)
      }else{
        const u=Math.min(1,level-2)
        h=mix(tread,top,u)
        const groove=bell((level-2.61)/.059)
        const shade=1-.21*groove-.07*soft(2.5,2.08,level)-.09*soft(2.92,3,level)
        paint=tint(col.base,shade)
        inset=.19+1.58*groove+1.26*soft(2.88,3,level)
        if(!F&&rear>.859&&u>.64&&u<.975)paint=tint(0xffbe3e,.91+.13*soft(2.69,2.97,level))
        if(level>3){inset=5.1;h-=1.38;paint=tint(col.welt,.85)}
      }
      const cut=Math.min(.82,inset/Math.max(span,1))
      const x=q*w*(1-cut)
      const zz=z-(front-rear)*inset+rear*4.91*soft(1.76,2.94,level)
      const id=at(b,x,h,zz,paint)
      if(!level)outsole.push(id)
      return id
   })
   if(ring.length)join(b,ring.at(-1),row,s>0)
   ring.push(row)
 }
 // The underside is closed in longitudinal strips. Heel and ball touch
 // the floor at full width; the cutaway in the arch remains above it.
 for(const [surface,reverse] of [[outsole,s>0],[ring.at(-1),s<0]]){
   const cap=(...ids)=>{if(reverse)ids.reverse();ids.length===3?b.t(...ids):b.q(...ids)}
   cap(surface[0],surface[1],surface[2*half-1])
   for(let j=1;j<half-1;j++)cap(surface[j],surface[j+1],surface[2*half-1-j],surface[2*half-j])
   cap(surface[half-1],surface[half],surface[half+1])
 }
}
