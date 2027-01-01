import {tau,mix,soft,bell,profile,steps,join,tint,hip,limb} from './cut.js'

// The pattern is a pair of mirrored panels. At the saddle, the last
// eight columns form a shared gusset instead of overlapping leg tubes.
// Entries are sheet y, exterior and interior x, back and front depth.
const wide=profile([
 [346,49.5,0,-41,68],[354,49.9,0,-41,68],[362,50.7,0,-42,68.5],[369,53.7,0,-43,69.3],
 [378,59.9,0,-44.3,72.5],[392,66.8,0,-45.6,75],[413,76.5,0,-48.7,77.3],
 [432,83.9,0,-50.9,77.5],[449,89.4,0,-53.6,78.4],[470,95.3,.75,-54.3,81.5],
 [487,99.6,1.54,-56.8,84.2],[505,104.8,2,-60.1,87],[524,109.1,2.4,-64.6,90.2],
 [537,111.6,3.1,-67.5,92.3],[552,113.8,3.6,-68.9,93.4]
])
const cargo=profile([
 [431,72.8,0,-40,66],[440,73.7,0,-41,67],[447,74.5,0,-41,67],
 [453,78,0,-39.1,72.4],[464,79.7,0,-35.2,75.4],[478,81.9,0,-32,74.5],
 [490,82,1.35,-28.6,72],[505,82.8,2,-28,70.4],[523,83.5,4.6,-27.7,69.7],
 [543,84.7,6.6,-27,67.7],[570,84.2,10.1,-27.7,64.1],[589,82.6,12.9,-26.8,61.8],
 [606,82,15.5,-26.6,59.7],[625,82.7,19.7,-27.3,56.9],[637,82.8,18.9,-25.7,54.5],
 [645,83.7,20,-30,53.2],[656,81.5,21,-33,51.9],[672,82.6,23.4,-34,48],
 [691,88.8,26.7,-37.6,42.7],[709,90,28.2,-43,37],[728,89.1,27.8,-45.7,33],
 [756,89.1,29,-43.1,29.7],[778,88.7,28.1,-40.8,28.4],[792,91,26.2,-39.2,31.1],
 [800,92.6,26.6,-41.4,29.2],[813,89.4,31,-44.3,23.4],[820,86.4,33.7,-43.6,22.2],
 [828,84.1,33.8,-39.3,19.7],[834,80,37.2,-34.3,14.6],[837,79.5,39.5,-33.4,14.1],
 [853,78.7,40.2,-32.1,13.4],[856,77.6,41.7,-29.7,11.7]
])
// Pelvis-to-thigh transfers are fitted to the two rise lengths. Blend on
// the finished garment height so that gather and gusset follow the same
// deformation field as the lap and the pocket when the wearer sits.
const drapeF=profile([[346,0],[371,0],[380,.041],[395,.14],[422,.308],[440,.421],[454,.509],[466,.588],[479,.688],[491,.801],[501,.918],[512,1],[553,1]])
const drapeM=profile([[431,0],[447,0],[454,.045],[469,.159],[485,.267],[500,.365],[515,.464],[527,.559],[539,.682],[551,.841],[564,.97],[572,1],[590,1]])
const pleats=[7.05,12.45,27.1,33.85]
const femaleCuts=[
 [346,351,354,365,368,370,372,377,383,390,398,406,414,421,427,432,436,440,444,
  448,452,456,459,462,465,467,469,471,473,476,480,486,494,504,514,523,530,
  533,534,535,536,538,544,548.5,550,551,552],
 [346,354,367,370,378,394,410,426,438,448,456,462,467,471,476,484,501,519,533,535,537,546,551,552],
 [346,369,400,435,455,471,480,516,552]
]
const maleCuts=[
 [431,439,446,450,454,461,467,472,476,480,484,487,489,491,493,496,500,506,514,
  523,533,544,556,568,580,592,597,602,608,614,620,625,629,633,637,641,645,649,653,
  657,661,665,670,675,681,687,693,700,708,716,724,734,744,754,762,770,776,781,
  785,789,793,796,799,802,805,808,811,814,817,820,823,826,829,831,832,833,834,
  835,836,837,840,846,852,853,854,855,856],
 [431,447,455,468,479,486,491,496,507,522,545,566,591,604,617,628,635,642,649,
  656,665,676,688,701,720,744,764,780,788,796,802,808,815,822,827,831,834,836,844,853,856],
 [431,450,471,484,491,502,514,523,533,548,567,599,626,646,664,691,719,758,786,800,816,832,835,854]
]
const pieces=(F,lod)=>{
 if(lod===2)return [...steps(0,40,8),44]
 if(!F)return lod===0?[...steps(0,40,40),...steps(41,47,6)]:[...steps(0,40,20),42,44,46]
 const step=lod===0?1.35:2.33
 const order=steps(0,40,Math.ceil(40/step)).filter(x=>!pleats.some(p=>Math.abs(x-p)<(lod===0?1.03:1.35)))
 for(const p of pleats){
   const sign=p<20?1:-1
   for(const d of lod===0?[-.84,-.27,-.08,.18,.48,.91]:[-.39,.18,.95])order.push(p+d*sign)
 }
 order.sort((a,b)=>a-b)
 return [...order,...(lod===0?steps(41,47,6):[42,44,46])]
}
function gather(s,y,u,f,v){
 const tilt=Math.max(-1,Math.min(1,u))
 const outward=soft(.3,.9,u)
 const a=s<0?1:-1
 const stack=y-799+6.7*tilt*a-3*f
 const crease=(h,span)=>bell((stack-h)/span)
 const ridge=(h,span)=>bell((y-h)/span)
 const creaseA=.91*crease(-6,8)-.72*crease(4,5)+.43*crease(13,5.8)
 const creaseB=bell((y-818+10*a*tilt+3*f)/4.2)
 const creaseC=bell((y-829-6*tilt*a)/3.4)
 const angleA=bell((y-651-26*a*tilt+12*f)/8.1)*ridge(648,31)
 const angleB=bell((y-669+26*a*tilt+8*f)/9.7)*ridge(667,38)
 const knee=bell((y-637+24*tilt*a)/7.2)*ridge(634,41)
 const drape=(.68*Math.cos(3*v+.6*a+.009*y)+.4*Math.sin(5*v-.004*y))*soft(481,542,y)
 const stackMask=soft(837,828,y)
 const cloth=stackMask*(1.36*drape+2.59*creaseA-1.84*creaseB-1.68*creaseC-
    1.82*angleA+1.78*angleB+1.46*knee+outward*.86*ridge(794,19))
 const shade=1+stackMask*(.131*drape+.23*creaseA-.36*creaseB-.4*creaseC-
    .28*angleA-.24*angleB+.136*knee-.24*ridge(832,2.6))
 return [cloth,shade]
}

// Angular stations run from the front crotch seam to the back seam,
// then along the inside of the leg. u=8 faces front, u=20 faces out.
export function sample(F,s,y,u,offset=0){
 const fork=F?471:491
 const [wideX,gap,z0,z1]=(F?wide:cargo)(y)
 const a=(u-8)*Math.PI/24,t=u*Math.PI/40
 const l=Math.sin(a),f=Math.cos(a),inside=u>40||u===0||u===40
 const centre=.5*(z0+z1),depth=.5*(z1-z0)
 const joint=soft(F?365:450,fork,y),rise=soft(fork-51,fork,y)
 const leg=soft(fork,fork+12,y)
 const h=(1+Math.sin(a))/2
 const waist=Math.max(0,Math.sin(t))
 const crotch=inside?0:h-.0669872981077807*bell(Math.min(u,40-u)/4.17)
 const q=mix(waist,crotch,joint)
 const x0=mix(wideX*q,gap+(wideX-gap)*h,leg)
 const zAxis=Math.cos(mix(t,a,rise))
 let X=x0,Z=centre+depth*zAxis,Y=y
 const front=soft(.21,.97,f),back=soft(.35,.94,-f)
 const outside=soft(.5,.97,l)
 const shadeIn=soft(.27,.89,-l)
 const normalX=mix(Math.sin(t),l,joint)
 const normalZ=mix(Math.cos(t),f,joint)
 const saddle=soft(fork-30,fork,y)*(1-soft(fork+1,fork+15,y))
 const under=soft(.58,.91,-l)
 Y-=saddle*under*(.7+10*f*f)
 if(y>fork&&y-fork<28){
   // The warp threads roll under the gusset before the inside seams
   // descend. This keeps the two surfaces tangent where they separate.
   const step=y-fork
   const bend=under*soft(28,10,step)
   Y-=bend*step*.886*soft(19,0,step)
   X+=bend*Math.sqrt(step)*.71
 }
 let relief=0,shade=1
 if(F){
   const fall=soft(369,527,y)
   for(const m of pleats){
     const distance=(u-m)*(m<20?1:-1)
     const cut=bell((distance-.19)/.253)
     const lip=bell((distance+.17)/.37)
     const tuck=bell((distance-.58)/.55)
     const gain=soft(369,421,y)*(.52+.48*fall)
     relief+=gain*(1.84*lip-4.93*cut-2.45*tuck)
     shade*=1+gain*(.14*lip-.57*cut-.29*tuck)
   }
   const hang=soft(471,552,y)
   const edge=soft(.09,1,l)
   const bias=.42+.58*front
   Y-=hang*(13.6*edge+1.25*(1-front)+1.22*bell((u-8)/.69))
   relief+=bias*bell((u-11)/9)*.62*Math.cos(1.88*u)*hang
   shade*=1-.17*outside-.39*shadeIn*soft(434,482,y)-.07*soft(492,550,y)
   shade*=1-.32*bell((y-534.5)/.92)+.09*bell((y-535.9)/.91)-.18*soft(549,552,y)
   shade*=1-.29*soft(378,368,y)
 }else{
   const [fold,dim]=gather(s,y,l,f,a)
   relief+=fold
   shade*=dim*(1-.09*outside-.31*shadeIn*soft(463,501,y))
   const rib=soft(833,836,y)
   shade*=1-rib*(.21+.095*Math.cos(a*24)+.14*soft(851,855,y))
   relief+=rib*(.26*Math.cos(a*24)+.47*bell((y-836)/1.5))
   Y+=soft(705,774,y)*soft(836,825,y)*(Math.sin(2*a+.095*y)*1.26+2.11*l*s)
   X-=s*2.62*bell((y-(s>0?808:796))/13)*l
 }
 const folds=soft(fork-55,fork-18,y)*(1-soft(fork-1,fork+31,y))
 const seam=soft(41,2,x0)*folds
 const line=y-(fork-5)+.53*x0
 const diagonal=(bell(line/3.6)-.6*bell((line-4.6)/4.5))*(.28+.72*front)
 relief-=diagonal*seam*2.27
 shade*=1-seam*(.076+diagonal*.29)
 shade+=.137*bell((y-fork+4)/18)*bell(x0/23)
 const medial=soft(.5,10,x0)*soft(0,4,x0)
 const amp=offset+relief*medial
 X=Math.max(.04,X+normalX*amp)
 Z+=normalZ*amp
 if(y<=fork&&inside)X=0
 let weights
 const base=F?'thigh'+s:limb(false,s,y,Z)
 if(y<(F?556:579)){
   const [hang]=(F?drapeF:drapeM)(Y)
   const w=hang*(F?1-.083*soft(4,80,Z-10)*soft(432,494,Y):1)
   const near=soft(5.74,0,Math.min(u,40-u))*soft(fork+42,fork-1,y)
   const across=w*near*.5
   weights=across>.00001?{hip:1-w,['thigh'+s]:w-across,['thigh'+(-s)]:across}:hip(s,w)
   if(typeof base!=='string'){
      const amt=base['patella'+s]*w
      weights={hip:1-w,['thigh'+s]:w-amt-across,['thigh'+(-s)]:across,['patella'+s]:amt}
   }
 }else weights=base
 const dye=F?0x55516f:0x46455f
 return {p:[s*X,Y,Z],weights,color:tint(dye,shade)}
}

export function trousers(kit){
 const {F,lod}=kit,b=kit.part(F?'Pleated culottes':'Field trousers')
 const fork=F?471:491
 const columns=pieces(F,lod),id=columns.indexOf(40)
 const shared=new Map()
 for(const s of [-1,1]){
    let last
    const cuts=(F?femaleCuts:maleCuts)[lod]
    for(const y of cuts){
      const united=y<=fork
      const section=united&&y!==fork?columns.slice(0,id+1):columns
      const row=section.map((u,i)=>{
        const stitch=united&&(u===0||u>=40),key=y+'-'+u
        if(stitch&&shared.has(key))return shared.get(key)
        const {p,color,weights}=sample(F,s,y,u)
        const v=b.v(...p,color,weights)
        if(stitch)shared.set(key,v)
        return v
      })
      if(last)join(b,last,row,s<0,!united)
      last=row
    }
    if(F&&lod<2){
      for(const [h,inset,dye] of [[-.36,-1.55,0x322f44],[-8.8,-2.16,0x2e2b3f],[-16.3,-2.8,0x37344c]]){
        const row=columns.map(u=>{
           const {p,weights}=sample(true,s,552+h,u,inset)
           return b.v(...p,dye,weights)
        })
        join(b,last,row,s<0)
        last=row
      }
    }
 }
}
