import {Vector3} from 'three'
const blue='#007eac',orange='#ed6124',ink='#1c4259'
export function createOverlay(layer,view){
 const ctx=layer.getContext('2d'),pos=view.project
 function line(a,b,c,width=2,dash=[]){
    ctx.lineWidth=width;ctx.setLineDash(dash);ctx.lineCap='round'
    ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()
    ctx.setLineDash([])
 }
 function dot(p,r,c,border,w=1.5){
    ctx.beginPath();ctx.arc(p[0],p[1],r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()
    if(border){ctx.strokeStyle=border;ctx.lineWidth=w;ctx.stroke()}
 }
 function tag(p,str,c,left=false){
    ctx.font='600 12px "Microsoft YaHei", sans-serif'
    const n=ctx.measureText(str).width+14
    const x=Math.max(4,Math.min(layer.clientWidth-4-n,p[0]+(left?-n-11:11))),y=p[1]-12
    ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,n,23,5);ctx.fill()
    ctx.fillStyle='#fff';ctx.fillText(str,x+7,y+15)
 }
 return function draw(live,s,opt){
   const scale=Math.min(2,Math.max(1,devicePixelRatio||1))
   const w=Math.round(layer.clientWidth*scale),h=Math.round(layer.clientHeight*scale)
   if(w!==layer.width||h!==layer.height){layer.width=w;layer.height=h}
   ctx.setTransform(scale,0,0,scale,0,0)
   ctx.clearRect(0,0,w/scale,h/scale)
   const k=live.body.rig
   if(opt.bones){
     const pts=[]
     for(const b of k.nodes){
        const color=b.id.endsWith('R')?orange:b.id.endsWith('L')?blue:ink
        const v=pos(b.pos)
        if(b.parent){
           const a=pos(b.parent.pos)
           line(a,v,'#fffffff2',5.7);line(a,v,color,2.75)
        }
        if(b.id.startsWith('foot')){
           const tip=pos(k.point(b,new Vector3(0,-.055,.188)))
           line(v,tip,'white',5);line(v,tip,color,2.5)
        }
        if(b.id.startsWith('hand')){
           const pad=pos(k.point(b,new Vector3(0,-.112,.013)))
           line(v,pad,'white',5);line(v,pad,color,2.5)
        }
        pts.push([v,color])
     }
     for(const [p,c]of pts)dot(p,4.1,c,'#fff',1.8)
   }
   if(opt.pressure){
      const ground=pos(s.com.clone().setY(.003)),top=pos(s.com)
      line(ground,top,'#213b50b8',1.4,[5,5])
      dot(top,6.6,'#fff',ink,2);dot(top,3.1,ink)
      dot(ground,5.3,'#fff',ink,1.3)
      tag(top,'重心',ink,s.weights.some(w=>w.mass>.1))
      for(const c of live.body.sim.contacts){
         if(c.other!=='ground'||c.lambda<.001)continue
         const p=pos(c.at),color=c.id.startsWith('R')?orange:blue
         const length=Math.min(.41,.086*c.lambda)
         const to=pos(c.at.clone().add(new Vector3(0,length,0)))
         line(p,to,'white',5.3);line(p,to,color,2.6);dot(p,3.6,color,'white',1)
         const x=to[0],y=to[1]
         if(length>.04){line([x-4,y+6],[x,y],color);line([x+4,y+6],[x,y],color)}
      }
      if(s.normal>9)dot(pos(s.pressure),4.5,'#f9c826',ink,1.55)
   }
   const together=s.weights[0].mass>.04&&s.weights[1].mass>.04&&Math.abs(pos(s.hands[0])[0]-pos(s.hands[1])[0])<84
   for(let i=0;i<2;i++){
      const weight=s.weights[i]
      if(weight.mass<.04)continue
      const c=i?orange:blue
      const start=s.hands[i],tip=start.clone();tip.y-=.055+.046*weight.mass
      const a=pos(start),b=pos(tip),text=weight.mass.toFixed(1)+' kg'
      line(a,b,'#fff',6.5);line(a,b,c,3.6)
      dot(a,5,c,'white',2)
      line([b[0]-6,b[1]-9],b,c,3);line([b[0]+6,b[1]-9],b,c,3)
      if(together){
         const offset=pos(s.hands[0])[0]>pos(s.hands[1])[0]?(i?-36:36):(i?36:-36)
         line([b[0],b[1]+4],[b[0]+offset,b[1]+23],c,1.4)
         tag([b[0]+offset-34,b[1]+37],text,c)
      }else tag([b[0]-34,b[1]+32],text,c)
   }
   if(s.target){
      const p=pos(s.target)
      const hand=pos(s.hands[s.side==='L'?0:1])
      const c=s.gap<.024?'#058976':orange
      if(s.gap>.027)line(hand,p,'#44627cbc',1.5,[4,5])
      dot(p,15,'#ffffff66','#ffffffd1',4)
      dot(p,14,'transparent',c,2);dot(p,6,c,'white',1.8)
   }
   if(s.kick&&s.clock-s.kick.when<.37){
      const p=k.byName.chest.pos,dir=new Vector3(s.kick.x,0,s.kick.z).normalize()
      const a=pos(p.clone().addScaledVector(dir,-.489)),b=pos(p.clone().addScaledVector(dir,-.153))
      const az=Math.atan2(a[1]-b[1],a[0]-b[0])
      line(a,b,'#fff',7);line(a,b,orange,3.7)
      for(const sign of [-1,1])line(b,[b[0]+12*Math.cos(az+sign*.62),b[1]+12*Math.sin(az+sign*.62)],orange,3.7)
   }
 }
}