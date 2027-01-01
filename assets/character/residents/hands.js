import {V,Q,pm,TAU,blend,ramp,ease,gauss,ink,metal,lens,cream,navy,dark,gold,leather,rubber,shell,stretch,face,resin} from './tailor.js'
// Palm faces the inner thigh in the neutral pose. Each finger is one
// continuous skin across MCP, PIP and DIP; the thumb has a separate axis.
export const digitLengths=[.069,.074,.068,.055]
// The four proximal rings close into one continuous palm. Adjacent
// fingers share the vertex in each web and the same skin weights there.
// The rest map has +Z at the index side and the dorsal plate outboard.
function connect(b,a,c){
 for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length
    b.index.push(a[i],a[j],c[i],a[j],c[j],c[i])
 }
}
const phalanx=[
 [1.,.072],[.979,.488],[.921,.767],[.827,.82],[.708,.793],
 [.61,.837],[.492,.941],[.357,.956],[.216,.916],[.118,.997]
]
const quick=[[1.,.18],[.898,.793],[.667,.854],[.409,.951],[.121,.976]]
const knuckle=[.038,.0198,.0007,-.01855,-.0357]
function shellHand(b,t,s,x,work,size,material,dye,shade){
 const p=b.p,k='hand'+s,n=b.full?10:4,half=n/2
 const joints=i=>'kn'+s+'_'+i
 const skin=work?dye:blend(p.skin,p.flush,.091)
 const upper=[]
 for(let i=0;i<4;i++){
   const a=joints(i),bend='ph'+s+'_'+i,end='dip'+s+'_'+i
   const span=digitLengths[i]*(p.feminine?.97:1.024)
   const z=.029-i*.019,d=.00914*size*(i===3?.889:1.)
   const color=work&&i?blend(shade,dye,.436):dye
   const nodes=f=>f<.165?[k,a,ramp(-.111,.174,f)]:f<.577?[a,bend,ramp(.28,.567,f)]:[bend,end,ramp(.602,.816,f)]
   const cx=f=>x-s*(.00048+.00314*f*f+.00048*i)
   const cz=f=>z-.00088+(1.5-i)*.00124*f
   const cy=f=>.759-f*span
   let prev
   for(const [f,r] of b.full?phalanx:quick){
     const row=[],node=nodes(f)
     const tone=f>.83&&!work?blend(color,p.flush,.21):color
     for(let j=0;j<n;j++){
       const arc=TAU*j/n,cos=Math.cos(arc),sin=Math.sin(arc)
       const pad=Math.max(0,-s*sin)*gauss(f-.854,.168)
       const extensor=s*sin>.37&&f<.489
       row.push(b.vert(cx(f)+d*r*sin*(1.+.079*pad),cy(f),cz(f)+.976*d*r*cos,
         extensor?skin:tone,node,material,.014,b.full?.593:.53))
     }
     if(prev)connect(b,prev,row)
     else{
       const center=b.vert(cx(f),cy(f)-.00019,cz(f),tone,node,material,0,.496)
       for(let j=0;j<n;j++)b.index.push(center,row[(j+1)%n],row[j])
     }
     prev=row
   }
   const ring=[]
   for(let j=0;j<n;j++){
      if(i&&j===0){
         ring.push(upper[i-1][half])
         continue
      }
      const arc=TAU*j/n,cos=Math.cos(arc),sin=Math.sin(arc)
      const join=j===half&&i<3
      const chain=join?[k,a,.143,joints(i+1),.143]:[k,a,.34]
      const y=.7568+.0027*(j===0||j===half)+.00038*i
      const thick=(i===3?.0102:.01113)*size
      const rz=ease(knuckle[i+1],knuckle[i],.5+.5*cos)
      const rx=x-(.0004+.00063*i)*s+thick*sin
      const tint=join?blend(shade,dye,.752):skin
      ring.push(b.vert(rx,y,rz,tint,chain,material,.0,.597))
   }
   connect(b,prev,ring)
   upper.push(ring)
   if(!b.full)continue
   if(work){
     const pos=[cx(.246)+s*d*.857,cy(.246),cz(.246)]
     b.box(a,0x374057,pos,[.00255,.0096,.0065],Q(0,0,s*.054),rubber,.525,7,4)
     b.oval([k,a,.208],0x3a485f,[x+s*.0113,.766,cz(.031)],[d*.429,d*.738,d*.786],null,material,.84,8,4)
   }else{
     const y=cy(.852)
     t.oval(end,blend(p.skin,0xe78381,.246),[cx(.85)+d*.763*s,y,cz(.85)],
       [.00131,.00547,.00449],Q(0,.029,s*.108),face,.684,8,4,0)
     t.oval(end,blend(p.skin,cream,.598),[cx(.878)+d*.856*s,cy(.891),cz(.883)],
       [.00075,.00104,.00306],Q(0,0,s*.154),ink,.73,6,3,0)
   }
 }
 let prev=upper.flatMap(r=>r.slice(0,half)).concat(upper.reverse().flatMap(r=>r.slice(half)))
 const rows=[
  [.764,.0137,.039,.0008],[.772,.0151,.0396,.0004],[.782,.0166,.0383,.0016],
  [.797,.0181,.035,.0024],[.814,.0183,.03,.0019],[.827,.0185,.0262,.0007],
  [.84,.0191,.0241,.00046],[.859,.0171,.0222,.0001]
 ]
 for(const [y,w,d,z] of rows){
    if(!b.full&&(y===.772||y===.797||y===.827))continue
    const row=[]
    for(let j=0;j<prev.length;j++){
      const v=j<=2*n?j/(2*n):2.-j/(2*n)
      const c=ease(1.-2.*v,Math.cos(v*Math.PI),ramp(.758,.797,y))
      const side=j<2*n?1:-1
      const f=(1.-c*c)**ease(.281,.503,ramp(.776,.832,y))
      const pad=Math.max(0,-s*side)*f,back=Math.max(0,s*side)*f
      const rz=z+c*d*size
      const thenar=gauss(rz-.02,.0186)*gauss(y-.793,.026)
      const heel=gauss(rz+.021,.021)*gauss(y-.783,.034)
      const tendon=.5+.5*Math.cos(8*v*Math.PI)
      const swell=gauss(y-.769,.019)*(1.-tendon)
      const rx=x+w*size*side*f-s*pad*(.00769*thenar+.00321*heel)+s*back*.00094*swell
      const ry=y+.00113*swell
      const finger=Math.min(3,Math.max(0,Math.floor(v*4)))
      const bone=y>.816?[k,'wristRoll'+s,ramp(.816,.842,y)]:
        y<.779?[k,joints(finger),.126*ramp(.779,.759,y)]:k
      const tone=work?dye:blend(dye,shade,.093*pad+.219*thenar+.121*heel+.031*back*tendon)
      row.push(b.vert(rx,ry,rz,tone,bone,material,.0,.609))
    }
    connect(b,prev,row)
    prev=row
 }
}
export function hand({body:b,trim:t},s){
 const p=b.p,k='hand'+s,thumb='thumb'+s,tip='thumbTip'+s
 const x=p.shoulder*s,work=p.courier&&!p.runner
 const dye=work?0x273047:p.skin
 const shade=work?0x171e33:blend(dye,p.lip,.193)
 const material=work?leather:face
 const size=(p.feminine?.941:1.041)*(work?1.071:1)
 shellHand(b,t,s,x,work,size,material,dye,shade)
 const row=[
   [x-.004*s,.81,.017,.012,k],[x-.006*s,.798,.028,.0145,[k,thumb,.41]],
   [x-.009*s,.786,.036,.0124,thumb],[x-.014*s,.776,.043,.01,[thumb,tip,.34]],
   [x-.017*s,.763,.048,.0092,tip],[x-.018*s,.754,.049,.008,tip],
   [x-.0187*s,.748,.048,.0052,tip],[x-.019*s,.746,.047,.00012,tip]
 ]
 b.tube(thumb,dye,row.map(([x,y,z,r,j])=>[x,y,z,r*size,r*size,j]),b.size(11,6,4),material)
 if(!b.full)return
 if(work){
   b.box(k,dark,[x+s*.0171,.787,.003],[.005,.024,.029],null,rubber,.493,10,6)
   b.box(k,p.accent,[x+s*.022,.79,.004],[.0018,.004,.019],null,resin,.417,9,4)
   b.loft(k,0x151c2b,[[.811,.021,.033,x,.002],[.828,.021,.031,x,.001]],18,rubber)
 }else{
   t.oval(tip,blend(p.skin,0xfdb5a9,.33),[x-.014*s,.756,.055],[.0059,.0062,.0009],Q(.081,.39*s),face,.764,8,4,0)
   const line=blend(p.skin,p.lip,.234)
   t.path(k,line,[[x-.017*s,.792,-.017],[x-.019*s,.783,.001],[x-.023*s,.781,.013]],.00053,ink,6,4,.689)
 }
}
