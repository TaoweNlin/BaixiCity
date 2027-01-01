import {ClothShell} from '@arcforge2/physics';

// The lining, all seven silk panels and every border share the Hips bind
// space. Sample the actual lining after the body cage has deformed it.
export function layeredSilk(dynamic,panels){
 const inner=dynamic.find(o=>!o.soft),outer=dynamic.find(o=>o.soft);
 const count=panels[0].linked[0].from;
 const a=inner.g.attributes.position,b=outer.g.attributes.position;
 const shell=new ClothShell(inner.g.index.array,count,{cz:.019,bottom:.62,step:.009});
 function constrain(){
   shell.push(b.array,0,b.count,.0095);
   shell.push(a.array,count,a.count,.011);
   a.needsUpdate=b.needsUpdate=true;
 }
 const prepare=()=>{shell.update(a.array);constrain()};
 prepare();
 inner.rest.set(a.array);outer.rest.set(b.array);
 const finish=()=>{
   constrain();
   shell.bridge(b.array,outer.g.index.array,0,.004);
   shell.bridge(a.array,inner.g.index.array,count,.004);
 };
 return {prepare,finish};
}
