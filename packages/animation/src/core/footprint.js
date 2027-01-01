import {V,clamp,D} from './motion.js';

// Display the rig's actual forefoot or heel support, plus a short path on the floor.
// The two colours are anatomical sides and remain unchanged as the camera orbits.
export function footprint(ctx,project,clip,f,origin,level=1){
 const current=clip.channels(f),mark=current.turn||current.stride;
 if(!mark||mark.weight<.2)return;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 const screen=(v)=>project(v.clone().add(origin));
 for(let i=0;i<2;i++){
   const tint=i?'#5ffcf2':'#ff923d',pin=mark.feet[i];
   const locate=(a,w,p)=>{
     const rear=p.value[4]<0;
     const yaw=p.value[3]*D;
     return V(.01*(p.px-w.x+a[30]-current[30]-(rear?21.4*Math.sin(yaw):0)),.02,.01*(p.pz-w.z+a[29]-current[29]-(rear?21.4*Math.cos(yaw):0)));
   };
   const cur=locate(current,mark,pin),pt=screen(cur);
   const draw=(path,width,color,opacity,dash=[])=>{
     ctx.lineWidth=width;ctx.globalAlpha=opacity;ctx.strokeStyle=color;ctx.setLineDash(dash);
     ctx.beginPath();for(const [x,y] of path)ctx.lineTo(x,y);ctx.stroke();
   };
   const makePath=(a,b)=>{
     const p=[];
     for(let u=Math.max(0,a);u<=Math.min(b,clip.dur-1)+.001;u+=.125){
       const v=clip.channels(u);
       const step=v.turn||v.stride;
       if(!step||step.weight<.98)continue;
       p.push(screen(locate(v,step,step.feet[i])));
     }return p;
   };
   const path=makePath(f-3.1,f);
   draw(path,4.5*level,'#101829',.72);draw(path,2.4*level,tint,.94);
   draw(makePath(f,f+2.34),2*level,tint,.53,[3*level,4*level]);
   if(pin.contact){
      const points=[];
      for(let k=0;k<=36;k++){
         const t=k*Math.PI/18;
         points.push(screen(cur.clone().add(V(.146*Math.cos(t),0,.146*Math.sin(t)))))
      }
      draw(points,5*level,'#151b25',.86);draw(points,2.8*level,tint,.96);
   }
   ctx.globalAlpha=1;ctx.setLineDash([]);
   ctx.beginPath();ctx.arc(pt[0],pt[1],(pin.contact?5.5:3.1)*level,0,Math.PI*2);
   ctx.fillStyle=tint;ctx.fill();ctx.strokeStyle='#142034';ctx.lineWidth=1.6*level;ctx.stroke()
 }
 ctx.restore();
}
