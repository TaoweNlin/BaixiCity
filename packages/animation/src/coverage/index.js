// Static character visibility decisions. No scene, device or DOM dependency.
export function resolveCoverageMode(mode,positionStream=true){
 if(mode===false||mode===0||mode==='0')return 0
 if(mode===2||mode==='2'||!positionStream)return 2
 return 3
}

// Only decide whether to prime depth. Never cull a colour draw. The lens
// value corresponds to a vertical perspective projection in column order.
export function depthRangeSquared(frame,pixels=360,height=1.7){
 const focal=.5*(frame.height||0)*(frame.proj?.elements?.[5]||0)
 if(!frame.eye||!Number.isFinite(focal)||!focal||!(pixels>0))return 0
 return (focal*height/pixels)**2
}

// Generate two entry points with one common shading body. Add ownership
// tests only to the original after this step. A dynamic branch around a
// discard would still disable early depth writes on some devices.
export function splitOpaqueEntries(code,names){
 const entries=[],pending=new Set(names)
 if(pending.size!==names.length)throw Error('Duplicate opaque entry point')
 code=code.replace(/@fragment fn (\w+)\((\w+):Vertex\)->@location\(0\) vec4f\{/g,
   (entry,name,p)=>{
     if(!pending.delete(name))return entry
     const tail=`return surface_${name}(${p});}`
     entries.push(entry+tail,entry.replace('fn '+name+'(','fn opaque_'+name+'(')+tail)
     return `fn surface_${name}(${p}:Vertex)->vec4f{`
   })
 if(pending.size)throw Error('Missing opaque entry point '+[...pending].join(', '))
 return entries.length?code+'\n'+entries.join('\n'):code
}

// Frame-local pose records occupy exactly N rows, even after a cut or LOD
// change. Keeping an existing binding in the same slot lets later commands
// survive a change to a preceding actor. No pose or visibility is cached.
export function stablePoseRows(){
  let busy=new Uint8Array(0)
  return function assign(draws) {
    const n=draws.length
    if(n>busy.length)busy=new Uint8Array(n*2)
    else busy.fill(0,0,n)
    for(let i=0;i<n;i++){
      const p=draws[i],j=p.entry?.row
      if(j>=0&&j<n&&!busy[j]){
        p.addr=j
        busy[j]=1
      }else p.addr=-1
    }
    let cursor=0
    for(let i=0;i<n;i++){
      const p=draws[i]
      if(p.addr>=0)continue
      while(busy[cursor])cursor++
      p.addr=cursor++
      if(p.entry)p.entry.row=p.addr
    }
  }
}

