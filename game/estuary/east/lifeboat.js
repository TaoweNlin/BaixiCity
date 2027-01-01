// Academy rescue tender. Its soft collar sweeps through a full bow turn,
// leaving room for the open working deck, outboard and boarding ladder.
import {PI,turn,Pad,seq,arc,rounded,offset,pipe,ink,blue,azure,frost,sea,mist,steel,sun,light,coral} from './skin.js'
import {tube} from './harbour-water.js'
import {sign} from './livery.js'
const orange=0xff641d,shade=0x18365a,navy=0x104274,ice=0xd6eef1
const toss=z=>Math.max(0,(z-.813)/2.791)**1.5
const level=z=>.717+.248*toss(z)
function collar(b,pad,path,lod){
 const q=path.map(([x,z])=>[x,level(z),z])
 tube(pad,q,.235,orange,'rubber',lod?6:11)
 const rails=offset(path,.219).map(([x,z])=>[x,level(z)+.034,z])
 tube(pad,rails,.044,ink,'rubber',5)
 for(const s of [-1,1]){
    b.rod(s*1.08,.717,-3.428,.223,.104,blue,'rubber',PI/2,0,!lod)
    b.rod(s*1.08,.72,-3.512,.121,.082,sun,'rubber',PI/2)
    for(const z of [-2.782,-1.109,.832]){
       const x=(1.08+.041*(z+3.422)/4.584)*s
       b.rod(x,level(z),z,.247,.173,frost,'rubber',PI/2,0,!lod)
       if(lod)continue
       b.rod(x,level(z),z,.25,.066,shade,'rubber',PI/2,0,true)
       b.box(x,.984,z,.158,.068,.153,blue,'rubber')
    }
    if(!lod){
       for(const z of [-2.611,-1.018,.96]){
          const q=seq(6,u=>[(1.275+.082*Math.sin(u*PI))*s,.862-.095*Math.sin(u*PI),z+u*1.291])
          tube(pad,q,.013,0xf8e4ad,'rubber',5)
       }
       b.rod(s*1.075,.974,-3.148,.054,.094,steel,'metal')
       b.rod(s*1.075,1.011,-3.148,.049,.292,mist,'metal',PI/2)
    }
 }
}
function drive(b,pad,lod){
 const q=b.at(0,0,-3.422,PI)
 q.box(0,.494,.262,.31,.729,.352,steel,'metal')
 q.box(0,.772,.054,.583,.285,.368,ink,'rubber')
 if(lod===2){
    q.box(0,1.049,.424,.518,.527,.766,blue,'metal')
    return
 }
 pad.slab(rounded(0,-3.898,.641,.881,.221,3),.773,.561,shade,'paint')
 pad.slab(rounded(0,-3.896,.649,.886,.207,3),1.117,.098,sea,'paint')
 q.box(0,1.336,.532,.476,.066,.532,steel,'grate')
 q.rod(0,.271,.351,.129,.353,ink,'rubber',PI/2)
 if(!lod){
    for(const s of [-1,1]){
       q.line([s*.073,.932,.145],[s*.341,.759,-.218],.051,steel,'metal')
       q.rod(s*.357,.721,-.119,.073,.366,ink,'rubber')
       q.box(s*.312,1.091,.545,.057,.039,.489,sun,'lit')
    }
    sign(q,'logo',0,1.008,.924,.428,.211)
 }
}
function helm(b,pad,lod){
 pad.slab(rounded(0,-.089,1.016,.992,.154,lod?1:3),.567,.914,ice,'paint')
 b.box(0,1.127,.378,.945,.251,.161,orange,'paint')
 b.box(0,1.485,.045,.966,.152,.821,shade,'metal')
 b.box(0,1.751,.345,.964,.535,.057,0x23608b,'glass',0,0,-.147)
 sign(b,'marine',0,1.137,.471,.903,.209)
 for(const s of [-1,1]){
    b.line([s*.485,1.48,.397],[s*.485,2.051,.311],.037,mist,'metal',true)
    b.line([s*.486,1.47,-.285],[s*.486,1.96,.318],.039,mist,'metal',true)
    b.box(s*.298,.955,-1.059,.424,.131,.588,shade,'rubber')
    b.box(s*.298,1.184,-1.335,.461,.55,.103,blue,'rubber',0,0,.097)
    b.rod(s*.298,.773,-1.047,.086,.398,mist,'metal')
    if(lod)continue
    b.box(s*.294,1.351,-1.273,.441,.079,.059,orange,'rubber')
    b.rod(s*.426,.707,-.287,.033,.227,steel,'metal')
    b.line([s*.589,1.488,.31],[s*.696,1.72,.481],.017,mist,'metal')
    b.box(s*.694,1.732,.473,.118,.152,.067,blue,'metal')
 }
 b.box(0,2.051,.298,1.079,.081,.083,frost,'metal')
 if(!lod){
   b.put('ring',-.202,1.377,-.685,.298,.299,.596,ink,'rubber',-.419)
   b.line([-.202,1.299,-.489],[-.202,1.377,-.685],.043,steel,'metal')
   b.box(.22,1.566,-.311,.367,.268,.092,blue,'metal',0,0,.311)
   b.box(.22,1.573,-.367,.314,.224,.033,light,'lit',0,0,.311)
   b.line([.434,1.293,-.516],[.453,1.45,-.65],.027,steel,'metal')
   b.rod(.46,1.456,-.684,.047,.111,coral,'rubber',PI/2)
 }
}

function rescueArch(b,pad,lod){
 for(const s of [-1,1]){
    b.line([s*.824,.583,-2.792],[s*.698,2.261,-2.404],.078,frost,'metal',true)
    b.line([s*.809,.613,-2.116],[s*.698,2.261,-2.404],.054,mist,'metal',true)
    b.box(s*.728,2.42,-2.427,.153,.196,.224,s>0?0xf45141:0x1ecc89,'lit')
    if(lod)continue
    b.rod(s*.78,.818,-2.398,.088,.473,orange,'rubber')
    b.rod(s*.783,1.057,-2.407,.05,.062,steel,'metal')
 }
 b.box(0,2.268,-2.42,1.697,.196,.396,frost,'metal')
 b.box(0,2.291,-2.199,.918,.11,.078,blue,'metal')
 b.box(0,2.301,-2.153,.773,.082,.05,light,'lit')
 b.rod(0,2.463,-2.421,.179,.277,azure,'neon')
 if(!lod){
   b.rod(-.49,2.691,-2.421,.022,.766,ink,'metal')
   b.rod(-.49,3.124,-2.423,.048,.105,frost,'lit')
   b.rod(.494,2.481,-2.421,.094,.276,steel,'metal')
   b.rod(.494,2.63,-2.421,.121,.107,frost,'metal')
   b.put('ring',.323,1.519,-2.483,.66,.66,1.994,orange,'rubber')
   b.line([.12,1.806,-2.492],[.199,2.18,-2.434],.012,ink,'rubber')
   b.line([.473,1.811,-2.493],[.354,2.18,-2.434],.012,ink,'rubber')
 }
}

export function tender(root,lod){
 const b=root.at(-5.274,0,-.6,-.044)
 b.solid(0,-.322,2.64,7.862,2.563,.023,'school.tender')
 const pad=new Pad()
 const n=lod===2?5:lod?9:18
 const path=[[-1.08,-3.425],[-1.121,1.158],...arc(0,1.737,1.072,PI,0,n,1.867),[1.121,1.158],[1.08,-3.425]]
 const base=path.map(([x,z])=>[x*.573,.119+.519*toss(z),z*.95])
 const cap=path.map(([x,z])=>[x,level(z),z])
 const seam=path.map(([x,z])=>[x*.927,level(z)-.206,z*.988])
 const join=p=>[...p,p[0]]
 pad.strip(join(base),join(seam),shade,'paint')
 pad.strip(join(seam),join(cap),frost,'paint')
 pad.cap(path,.594,mist,'paint')
 drive(b,pad,lod)
 if(lod===2){
    pad.wall(path,.598,.28,orange,'paint')
    b.box(0,1.065,.25,1.113,1.056,1.313,frost,'paint')
    b.box(0,1.786,.311,.811,.565,.081,blue,'glass')
    b.box(0,1.821,-2.567,1.488,.146,.157,ice,'metal')
    for(const s of [-1,1])b.box(s*.71,1.271,-2.587,.106,1.073,.132,mist,'metal')
 }else{
    collar(b,pad,path,lod)
    helm(b,pad,lod)
    rescueArch(b,pad,lod)
    b.box(0,.738,1.682,1.821,.294,.953,ice,'paint')
    b.box(0,.909,1.682,1.754,.11,.863,shade,'rubber')
    b.box(0,.823,2.953,1.211,.242,.44,blue,'paint')
    b.rod(0,.999,3.037,.059,.211,mist,'metal')
    b.rod(0,1.093,3.037,.047,.389,steel,'metal',0,PI/2)
    if(!lod){
       for(const s of [-1,1]){
          const bow=seq(10,t=>[s*(.888-.433*t*t),.979+.343*Math.sin(PI*t*.7),1.147+1.927*t])
          tube(pad,bow,.026,mist,'metal',7)
          for(const j of [0,5,10]){
             const [x,y,z]=bow[j]
             b.line([x,.746,z],[x,y,z],.025,mist,'metal')
          }
       }
    }
 }
 pad.commit(b)
}
