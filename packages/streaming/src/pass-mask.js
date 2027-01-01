// CPU upper bounds for *command bundles*. Per-instance visibility, LOD
// and slot ownership are still exclusively evaluated by WebGPU. These
// bounds enclose the actual float32 cull spheres, not a visual proxy.
export function cullBounds(stream, count) {
  if (!(stream instanceof Float32Array) || stream.length < count * 20 || !count) return null
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
  for (let i=16;i<20*count;i+=20) {
    const x=stream[i],y=stream[i+1],z=stream[i+2],r=Math.max(.0002,stream[i+3])
    x0=Math.min(x0,x-r);y0=Math.min(y0,y-r);z0=Math.min(z0,z-r)
    x1=Math.max(x1,x+r);y1=Math.max(y1,y+r);z1=Math.max(z1,z+r)
  }
  if (!Number.isFinite(x0+y0+z0+x1+y1+z1)) return null
  return [x0,y0,z0,x1,y1,z1]
}

export function pageBounds(members) {
  let x=Infinity,y=Infinity,z=Infinity,u=-Infinity,v=-Infinity,w=-Infinity
  for (const m of members) {
    const a=m.r.drawBounds
    if (!a) return null
    x=Math.min(x,a[0]);y=Math.min(y,a[1]);z=Math.min(z,a[2])
    u=Math.max(u,a[3]);v=Math.max(v,a[4]);w=Math.max(w,a[5])
  }
  return [x,y,z,u,v,w]
}

function intersects(a,p) {
  if (!p || p.length<24) return true
  for (let i=0;i<24;i+=4) {
    const x=p[i],y=p[i+1],z=p[i+2]
    const v=x*a[x<0?0:3],w=y*a[y<0?1:4],u=z*a[z<0?2:5]
    const d=v+w+u+p[i+3]
    // Outward rounding for f32 plane storage and chained dot products.
    const pad=.005+2e-6*(Math.abs(v)+Math.abs(w)+Math.abs(u)+Math.abs(p[i+3]))
    if(d < -pad) return false
  }
  return true
}

// Degenerate, non-unit or missing planes can occur in tools, custom
// projections and tests. A small normal never excludes a GPU sphere.
export function safePlanes(planes) {
  if (!planes || planes.length<24) return null
  for(let i=0;i<24;i+=4){
    const k=planes[i]*planes[i]+planes[i+1]*planes[i+1]+planes[i+2]*planes[i+2]
    if(!(k>=.999998))return null
  }
  return planes
}

export function packetMask(a,planes) {
  if (!a) return 31
  let bits=0
  for(let i=0;i<5;i++) if (intersects(a,planes[i])) bits|=1<<i
  return bits
}

// The stream is in stable material order. Keep the precise order and
// submit only runs with a potential consumer. A run containing any
// mobile instance survives all coarse tests.
export function submitRuns(bank, pass, bit, stats) {
  const out=bank.used
  let used=0, skipped=0
  const packets=bank.runs
  for (let i=0;i<packets.length;i++) {
    const record=packets[i]
    const a=record.groups
    let j=0
    for (;j<a.length;j++) {
      const b=a[j]
      if (b.n && (b.n!==b.fixedCount || b.mask & bit)) break
    }
    if (j<a.length) out[used++]=record.bundle
    else skipped+=a.length
  }
  out.length=used
  stats.omittedDraws+=skipped
  stats.omittedBundles+=packets.length-used
  if(used)pass.executeBundles(out)
}
