// Horizontal street parcels are immutable between survey rebuilds. A
// camera turn changes the frustum bits, but never the footprint distance.
// All coefficients are binary64 so a boundary crossing occurs on exactly
// the same frame as the direct per-cell selector.
export class SectorWindow {
  constructor(cells, padding, evictionMargin=0) {
    const n=cells.length;
    this.count=n;
    this.padding=padding;
    this.cells=cells;
    this.xz=new Float64Array(n*3);
    this.edge=new Float64Array(n);
    this.range=new Float64Array(n);
    this.pad=new Float64Array(n);
    this.limit=new Float64Array(n);
    this.state=new Uint8Array(n);
    this.live=new Uint8Array(n);
    this.base=new Uint8Array(n);
    this.age=new Float64Array(n);
    this.variants=new Array(n);
    this.indices=new Int32Array(n);
    this.x=NaN;this.z=NaN;
    for(let i=0;i<n;i++){
      const c=cells[i];
      this.xz[i*3]=c.x;
      this.xz[i*3+1]=c.z;
      this.xz[i*3+2]=c.radius;
      this.live[i]=+!!c.active;
      this.base[i]=Math.min(c.base,3);
      this.age[i]=c.mid+evictionMargin;
      this.variants[i]=c.versions;
    }
  }
  update(x,z,horizon,guard,lod,street,skyline,density){
    const moved=x!==this.x||z!==this.z;
    const change=this.lod!==lod||this.street!==street||this.skyline!==skyline||this.density!==density;
    if(!change&&!moved&&horizon===this.horizon&&guard===this.guard)return false;
    this.x=x;this.z=z;this.horizon=horizon;this.guard=guard;
    const {cells,xz,edge,range,pad,limit,state,count}=this;
    if(change){
      this.lod=lod;this.street=street;this.skyline=skyline;this.density=density;
      for(let i=0;i<count;i++){
        const c=cells[i],r=c.reach*lod*(c.skyline?skyline:street)*density;
        range[i]=r;
        pad[i]=c.outer?this.padding(r,c.advance):0;
        limit[i]=c.skyline?Infinity:r+pad[i];
      }
    }
    for(let i=0,j=0;i<count;i++,j+=3){
      let d=edge[i];
      if(moved){
        const u=x-xz[j],v=z-xz[j+1];
        d=edge[i]=Math.max(0,Math.sqrt(u*u+v*v)-xz[j+2]);
      }
      const far=d>range[i];
      // Bit 0 is frustum eligibility, bit 1 the near-camera guard,
      // bit 2 the coverage transition beyond normal residence.
      state[i]=d>horizon||far&&d>=limit[i]?0:1+(d<=guard?2:0)+(far?4:0);
    }
    return moved;
  }
  // Positive indices preserve admission priority. Complemented indices
  // mean "retire the former resident or inspect its detail for eviction".
  // Versions are read from the original arrays so forecast and reserve
  // jobs can finish between calls without a second registration protocol.
  collect(masks,allowEviction){
    const {state,live,edge,indices,base,age,variants,count}=this;
    let n=0;
    for(let i=0;i<count;i++){
      const gate=state[i];
      if(gate&&((gate&2)||(masks[i>>2]&(1<<(i&3))))){
        live[i]=1;indices[n++]=i;
      }else if(live[i]){
        live[i]=0;indices[n++]=~i;
      }else if(allowEviction&&base[i]&&edge[i]>age[i]){
        const v=variants[i];
        if(v[0]||base[i]>1&&(v[1]||base[i]>2))indices[n++]=~i;
      }
    }
    return n;
  }
}

// Immutable AABBs, kept with their actual optional sphere. A frustum
// queries the same maximum-support point as THREE.Frustum.intersectsBox,
// without constructing intermediate vectors or converting to float32.
export class SectorBoxes {
  constructor(entries){
    const data=this.data=new Float64Array(entries.length*10);
    for(let i=0;i<entries.length;i++){
      const at=i*10,{bounds,sphere}=entries[i];
      const {min:a,max:b}=bounds;
      data[at]=a.x;data[at+1]=a.y;data[at+2]=a.z;
      data[at+3]=b.x;data[at+4]=b.y;data[at+5]=b.z;
      if(sphere){
        const c=sphere.center;
        data[at+6]=c.x;data[at+7]=c.y;data[at+8]=c.z;data[at+9]=sphere.radius;
      }
    }
  }
  distance(i,p){
    const a=this.data,b=i*10;
    const x=Math.max(a[b]-p.x,0,p.x-a[b+3]);
    const y=Math.max(a[b+1]-p.y,0,p.y-a[b+4]);
    const z=Math.max(a[b+2]-p.z,0,p.z-a[b+5]);
    return Math.sqrt(x*x+y*y+z*z);
  }
  farthest(i,p){
    const a=this.data,b=i*10;
    const x=a[b+6]-p.x,y=a[b+7]-p.y,z=a[b+8]-p.z;
    return Math.sqrt(x*x+y*y+z*z)+a[b+9];
  }
  intersects(i,planes){
    const a=this.data,b=i*10;
    for(let j=0;j<6;j++){
      const {normal:n,constant}=planes[j];
      if(n.x*a[b+(n.x>0?3:0)]+n.y*a[b+(n.y>0?4:1)]+n.z*a[b+(n.z>0?5:2)]+constant<0)return false;
    }
    return true;
  }
}
