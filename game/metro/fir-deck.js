import * as T from 'three'
import {takeTile} from '../pipeline/city-tiles.js'
import {periodicNoise,reliefSheet,reliefMaterial} from '../pipeline/relief-sheet.js'
import {sin,cos,limit,abs,min,max,PI,step,seed} from './region.js'
const strips=16,width=1024,row=64,height=strips*row
let material
// Longitudinal fibres curve around individual knots. Colour, pore depth
// and the polished steel heads are baked from the same local coordinates.
export function firPixels(){
 const r=seed(4146522),atlas=reliefSheet(width,height)
 const noise=periodicNoise(r)
 for(let j=0;j<strips;j++){
    const bend=1.38+r()*5.657,grain=.147+.222*r(),tone=.918+.094*r(),color=(r()-.5)*14
    const holes=[]
    for(let i=0;i<4;i++)holes.push([.27*(i+.144+.453*r())*width,r()*91-15,r()<.591?.591+r()*.636:0])
    for(let v=0;v<row;v++)for(let u=0;u<width;u++){
       const y=j*row+v,x=u+.5,k=y*width+u
       const a=noise(x*.0061+j*7,y*.071),b=noise(x*.031,y*.188)
       let t=v+.5+noise(x*.00112+14.8*j,v*.023)*bend*4.61+a*2.861+b*.647
       let knot=.0,rays=.0
       for(let i=0;i<holes.length;i++){
          const o=holes[i],dx=(x-o[0])*.347,dy=v-o[1],sz=o[2]
          if(!sz||abs(dx)>38||abs(dy)>34)continue
          const rr=(dx*dx+dy*dy)/(1+sz*sz*119)
          t+=dy*1.677*Math.exp(-rr*.52)
          knot+=Math.exp(-rr*4.71)*.648+Math.exp(-rr*1.471)*.314
          rays+=Math.exp(-rr*.849)*sin(Math.sqrt(rr)*17)*.236
       }
       const fleck=noise(x*.124+.375*t,t*.719+j*17)
       const rings=noise(x*.0074,(t+t*t*.011)*grain+7*j)
       const pores=noise(x*.0431,t*1.118)
       const fine=noise(x*.423,t*.642)
       const line=step(.243,.429,-pores+.243*fleck)
       const check=step(.348,.458,-noise(x*.0213+9*j,t*.643))*(.389+.617*step(-.239,.233,a))
       const wood=.102*a+.177*rings+.125*pores-.137*line-.285*knot-.214*rays-.23*check
       const light=.995+wood+.135*fine+.081*fleck+.057*(r()-.5)
       const edge=min(v,row-1-v,x,width-x)
       const border=1-step(.0,2.1,edge),cut=1-step(.0,8,min(x,width-x))
       const fade=1-.176*border-.094*cut
       let gain=light*fade*tone
       let h=wood*.877+.121*fleck+.18*fine-.128*check-.097*line-.598*border
       const grey=step(-.254,.315,noise(x*.0043,y*.038))*13
       let red=(181+color+grey*.43)*gain,green=(147+grey-color*.308)*gain,blue=(117+grey*1.13-color*.68)*gain
       let rough=.617+.135*rings+.091*line+.09*knot+.044*grey/13,metal=.011,ao=.996-.171*border-.129*cut-.153*check
       const dx=min(x,width-x)-14,dy=min(v+.5,row-.5-v)-12,d=dx*dx+dy*dy
       if(d<19.8){
          const recess=1-step(8.8,19.8,d)
          const ring=1-step(3.318,9.,d)
          const slot=abs(dy+dx*.49)<.563&&d<4.194
          const head=ring*(slot?.18:1)
          h=h*(1-recess)-.847*recess+.683*head
          ao=ao*(1-recess)+.542*recess+.352*head
          red=red*(1-recess)+49*recess+91*head
          green=green*(1-recess)+38*recess+95*head
          blue=blue*(1-recess)+26*recess+102*head
          rough+=ring*(.347-rough);metal=.746*ring
       }
       atlas.pixel(k,red,green,blue,h,ao,rough,metal)
    }
 }
 return atlas.pixels(1.116)
}
export function heartwood(){
 return material??=reliefMaterial(width,height,'听风崖 · 风化落叶松',takeTile('heartwood')??firPixels())
}

// Clip each board against the real circular return. Only two joints meet
// at a bearer. Shape and shade are shared through one indexed buffer.
export function decking(radius){
 const positions=[],colors=[],uv=[],triangles=[],r=seed(192031)
 const rows=Math.ceil(radius*2/.197),pitch=radius*2/rows
 const edge=z=>Math.sqrt(max(0,radius*radius-z*z))
 let count=0
 for(let row=0;row<rows;row++){
    const a=-radius+row*pitch+.003,b=a+pitch-.006
    const wide=max(edge(a),edge(b)),layout=.537
    let x=Math.floor(-wide/layout)*layout-layout*(row%5)
    for(;x<wide;){
       const length=(4+(r()*3|0))*layout,X=x+length
       const l=x+.0035,h=X-.0035
       x=X
       if(l>=wide||h<=-wide)continue
       const index=(r()*strips)|0,flip=r()>.5,up=r()>.5
       const tint=.817+.274*r(),wash=r()-.5
       const y=.0004+.0016*r()
       const lower=edge(a),upper=edge(b)
       let poly=[[-upper,b],[upper,b],[lower,a],[-lower,a]]
       // A chord crossing a board end can leave either a triangle or a
       // pentagon. Clip both ends in board space, preserving the UV chart.
       for(const bound of [l,h]){
          const clipped=[],sign=bound===l?1:-1
          for(let j=0;j<poly.length;j++){
             const p=poly[j],q=poly[(j+1)%poly.length]
             const u=sign*(p[0]-bound),v=sign*(q[0]-bound)
             if(u>=0)clipped.push(p)
             if(u*v<0)clipped.push([bound,p[1]+(q[1]-p[1])*u/(u-v)])
          }
          poly=clipped
       }
       const start=positions.length/3,N=poly.length
       let area=0
       for(let i=0;i<N;i++)area+=poly[(i+1)%N][0]*poly[i][1]-poly[i][0]*poly[(i+1)%N][1]
       if(area<.00029)continue
       count++
       const vertex=(j,low)=>{
         const p=poly[j],u=(p[0]-l)/(h-l),v=(p[1]-a)/(b-a)
         const k=positions.length/3
         const outer=step(radius-.562,radius+.12,Math.hypot(p[0],p[1]))
         const wear=tint*(low?.213:1.)*(1-.38*outer)
         positions.push(p[0],low?y-.013:y,p[1])
         colors.push(wear*(1+.026*wash),wear*(.974-.079*wash),wear*(.943-.147*wash))
         uv.push(.0015+.997*(flip?1-u:u),(index+.012+(up?1-v:v)*.976)/strips)
         return k
       }
       for(let j=0;j<N;j++)vertex(j,false)
       for(let j=1;j<N-1;j++)triangles.push(start,start+j,start+j+1)
       for(let j=0;j<N;j++){
          const e=(j+1)%N
          if(abs(poly[j][0]-poly[e][0])+abs(poly[j][1]-poly[e][1])<.0001)continue
          const k=vertex(j,false)
          vertex(j,true);vertex(e,true);vertex(e,false)
          triangles.push(k,k+1,k+2,k,k+2,k+3)
       }
    }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(triangles);g.computeVertexNormals();g.computeBoundingSphere()
 const wood=new T.Mesh(g,heartwood())
 wood.name='东岭 · 防滑落叶松步道'
 wood.userData.planks=count;wood.receiveShadow=wood.castShadow=true
 return wood
}
export function cliffDeck(t,R){
 t.rod(0,-.107,0,R+.594,.163,0x312b2b,'wood',0,0,true)
 t.attach(decking(R+.212))
 const dark=0x272e37,brass=0xa78258,metal=0x556471
 const rim=(i,r,y)=>[sin(i*PI/96)*r,y,cos(i*PI/96)*r]
 for(let i=0;i<192;i++){
    const a=(i+.5)*PI/96
    for(const [r,y,k,c] of [[R+.236,-.027,.036,dark],[R-.275,.004,.027,metal],[R-1.412,-.004,.012,brass],[R-1.607,-.003,.009,brass]]){
       t.line(rim(i,r,y),rim(i+1,r,y),k,c,'metal',true)
    }
    const mount=t.at(0,0,0,a)
    if(i%2===0){
       const side=t.at(0,0,0,i*PI/96)
       side.box(0,.026,R-.107,.213,.056,.22,dark,'metal')
       side.box(0,.042,R-.107,.16,.051,.172,metal,'metal')
       for(const j of [-1,1])side.rod(.058*j,.074,R-.149,.012,.019,0xbda988,'metal')
    }
    for(let j=-1;j<=1;j++){
       const mark=t.at(0,0,0,a+j*PI/288)
       const heavy=i%6===0&&j===0
       mark.box(0,.0037,R-1.468,.012+(heavy?.023:.0),.005,heavy?.172:j===0?.095:.049,heavy?0xe2b674:brass,'metal')
    }
    if(i%6===3){
       mount.anchor('light',0,.181,R-.495,PI,{color:0xffb776,power:.957,reach:1.739})
       mount.box(0,.007,R-.496,.315,.019,.168,dark,'metal')
       mount.box(0,.018,R-.496,.237,.012,.104,0xe1b87f,'lit')
       for(let k=-2;k<=2;k++)mount.box(k*.046,.024,R-.496,.012,.011,.127,metal,'metal')
    }
 }
}
