import {drawOnce,decalText} from '../../library/kit.js'
const colors=[
 ['#113152','#75f7fc','#fff9ea'],['#732a42','#ffc663','#fff4dd'],
 ['#164562','#ff9e41','#fef5fb'],['#213674','#43f2ce','#f4f6ed'],
 ['#14645e','#fae887','#fbf4e4'],['#402776','#ff9ea3','#fefcec']
]
export function waypanel(q,title,subtitle,width,height,y,z,key=0,code=''){
 if(typeof document==='undefined'&&!q.root?.afWorld)return
 const mat=wayplate(title,subtitle,key,code)
 q.root?.afWorld?.defer?.(mat,['wayplate',title,subtitle,key,code])
 q.plane(0,y,z,width,height,0xffffff,mat)
}
export function wayplate(title,subtitle,key,code){
 const [dark,accent,fg]=colors[key%colors.length]
 return drawOnce('bx.civic.'+title+subtitle+key+code,512,120,(g,W,H)=>{
    g.fillStyle=dark;g.fillRect(0,0,W,H)
    g.fillStyle=accent;g.fillRect(0,0,11,H)
    g.save();g.translate(65,60)
    if(code){
       decalText(g,code,0,1,41,accent,83,850,'Arial')
    }else{
       g.strokeStyle=accent;g.lineWidth=5.4;g.lineCap='round'
       for(const s of [-1,1]){
          g.beginPath();g.moveTo(-17,13*s);g.lineTo(0,31*s);g.lineTo(17,13*s);g.stroke()
       }
    }
    g.restore()
    g.fillStyle=accent;g.fillRect(119,23,2,74)
    const n=title.length,l=145,R=335
    decalText(g,title,l,46,Math.min(57,R/n),fg,R,850,'Microsoft YaHei','left')
    decalText(g,subtitle,l+1,91,19,accent,R,730,'Arial','left')
    g.beginPath();g.arc(490,91,6.1,0,Math.PI*2);g.fill()
 },{bright:1.13})
}
