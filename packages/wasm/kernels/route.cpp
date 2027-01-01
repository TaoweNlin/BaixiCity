// Bounded A* for the independent map worker. No imports, no allocator.
// The byte field stores traversal classes, not a second copy of the scene.
// A node stores 28 bits of accumulated cost, three bits of incoming edge and
// one closed bit. Repeated searches reuse one heap and one predecessor field.
using u32=unsigned;
using byte=unsigned char;
extern "C" byte __heap_base;
extern "C" u32 base(){return ((u32)&__heap_base+31u)&~31u;}
constexpr u32 infinity=0x0fffffffu, closed=0x80000000u;
static u32 popped=0;
extern "C" u32 expansions(){return popped;}
struct Candidate {u32 id,score;};
constexpr int widthLimit=8192;
constexpr u32 openCap=393216,routeCap=8192;
struct Queue{
 Candidate* a;u32 count;
 inline bool push(u32 v,u32 score){
   if(count>=openCap)return false;
   u32 j=count++;
   while(j){
     u32 above=(j-1)>>1;
     const auto parent=a[above];
     if(parent.score<=score)break;
     a[j]=parent;
     j=above;
   }
   a[j]={v,score};return true;
 }
 inline Candidate pop(){
    const auto top=a[0],last=a[--count];
    u32 k=0;
    for(u32 next=1;next<count;next=(k<<1)+1){
       if(next+1<count && a[next+1].score<a[next].score)++next;
       if(a[next].score>=last.score)break;
       a[k]=a[next];k=next;
    }
    a[k]=last;
    return top;
 }
};
static u32 octile(int x,int y,int weight){
 u32 a=x<0?-x:x,b=y<0?-y:y;
 u32 hi=a>b?a:b,lo=a>b?b:a;
 return (hi*10+lo*4)*weight;
}
static u32 padded(u32 n){return (n+31u)&~31u;}
extern "C" u32 required(u32 n){
 return base()+padded(n)*5+openCap*sizeof(Candidate)+(routeCap+32)*4;
}
// [0,15] classifications and matching 16 entry costs live below the route.
// Pad the outermost ring with zeroes. Bounds are also checked per expansion.
extern "C" u32 result(u32 n){return base()+padded(n)*5+openCap*sizeof(Candidate)+32;}
extern "C" int solve(int w,int h,u32 start,u32 end,u32 weight){
 popped=0;
 if(w<=2||h<=2||w>widthLimit||h>widthLimit||w*h>12000000)return -2;
 u32 n=w*h;
 if(required(n)>__builtin_wasm_memory_size(0)*65536u||start>=n||end>=n)return -2;
 auto map=(const byte*)base();
 auto path=(u32*)result(n);
 auto costs=(const byte*)(result(n)-32);
 auto state=(u32*)(base()+padded(n));
 auto entries=(Candidate*)(base()+padded(n)*5);
 if(!map[start]||!map[end])return 0;
 for(u32 k=0;k<n;k++)state[k]=infinity;
 const int step[8]={1,-1,w,-w,1+w,-1+w,1-w,-1-w};
 const int gx=end%w,gy=end/w;
 Queue heap{entries,0};
 state[start]=0;heap.push(start,0);
 while(heap.count){
   auto q=heap.pop();u32 i=q.id;
   const u32 old=state[i];
   if(old&closed)continue;
   state[i]=old|closed;
   ++popped;
   if(i==end){
      int k=0;
      while(i!=start){
        if(k>=int(routeCap-1))return -3;
        path[k++]=i;
        i-=step[(state[i]>>28)&7];
      }
      path[k++]=start;return k;
   }
   int x=i%w,y=i/w;
   if(!x||x>=w-1||!y||y>=h-1)continue;
   for(int j=0;j<8;j++){
      const auto dst=i+step[j];
      if((state[dst]&closed)||!map[dst])continue;
      u32 cost=costs[map[dst]&15];
      if(!cost)continue;
      if(j>=4){
         if(!map[i+step[j&1]]||!map[i+step[j<6?2:3]])continue;
      }
      const u32 total=(old&infinity)+cost*(j>=4?14:10);
      if(total>=(state[dst]&infinity))continue;
      const int vx=(j==2||j==3)?0:(j&1)?-1:1;
      const int vy=(j<2)?0:(j==3||j>=6)?-1:1;
      const u32 score=total+octile(gx-x-vx,gy-y-vy,weight);
      if(!heap.push(dst,score))return -1;
      state[dst]=total|(u32(j)<<28);
   }
 }
 return 0;
}
