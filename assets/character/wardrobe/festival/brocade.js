// Vector plates in a 4-by-4 weaving chart. The same paint stays attached to
// the curved bias cuts in frontal, profile and moving views. Never read URLs.
export function brocade(){
 const sheet=document.createElement('canvas');sheet.width=sheet.height=1536;
 const ctx=sheet.getContext('2d');
 ctx.lineJoin='round';ctx.lineCap='round';
 function cell(i,draw){
   ctx.save();ctx.translate(i%4*384+4,Math.floor(i/4)*384+4);
   ctx.scale(3.76,3.76);
   ctx.beginPath();ctx.rect(0,0,100,100);ctx.clip();draw();ctx.restore();
 }
 function place(x,y,w,h,turn,draw){
   ctx.save();ctx.translate(x,y);ctx.rotate(turn);ctx.scale(w,h);draw();ctx.restore();
 }
 function ink(d,color,weight){
   const p=new Path2D(d);
   if(weight){ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke(p)}
   else{ctx.fillStyle=color;ctx.fill(p)}
 }
 function gem(x,y,r,color){
   ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
 }
 function wire(d,w=1,faint=false){
   ink(d,faint?'#ae68233b':'#9b4318b8',w*1.55);
   ink(d,faint?'#e5a44e7a':'#f4b455',w*1.08);
   ink(d,faint?'#ffebb885':'#ffe698',w*.58);
 }
 function sprig(x,y,scale,angle){
   place(x,y,scale,scale,angle,()=>{
     for(let k=0;k<5;k++){
       ctx.rotate(1.256637);
       ink('M0 -1Q-5 -5 -3 -8Q-2 -10 0 -8Q3 -10 3 -7Q4 -4 0 -1','#fcd16cce');
       ink('M0 -2L0 -6','#b0521dbe',.7);
     }
     gem(0,0,1.85,'#ffeda5');gem(0,0,.8,'#ce803e');
   });
 }
 function ruyi(x,y,sx,sy,angle=0,faint=false){
   place(x,y,sx,sy,angle,()=>{
     wire('M-4 3 C-19 6 -19 -9 -10 -9 C-9 -19 4 -19 7 -13 C20 -17 22 -4 16 -2 C17 3 11 6 6 5 C-2 4 -2 -4 4 -5 C10 -6 11 -1 8 1 C6 2 5 1 5 0',1.7,faint);
     wire('M-10 -4 C-9 -10 0 -13 3 -10 C5 -7 -1 -6 -3 -4 Q-9 5 5 10 C-6 8 -11 2 -5 -5',1.1,faint);
     wire('M16 -3 Q10 -4 12 -8 Q14 -10 16 -8',.9,faint);
     wire('M-16 -1 Q-8 3 -11 -5 Q-12 -7 -14 -5',.9,faint);
   });
 }
 function damask(pale=false){
   ctx.save();ctx.globalAlpha=pale?.28:.37;
   for(let i=-1;i<=6;i++)for(let j=-1;j<=6;j++){
     place(21*i+(j%2)*10.5,20*j,1,1,0,()=>{
       const thread=pale?'#de8c2f4b':'#ffda6980';
       ink('M0 -10C0 -4 5 0 10.5 0Q1 2 0 10Q-2 2 -10.5 0Q-1 -2 0 -10Z',thread,.5);
       for(let q=0;q<4;q++){
         ctx.rotate(Math.PI*.5);
         ink('M0 0Q-2 -4 0 -5Q2 -4 0 0',thread);
       }
     })
   }
   ctx.restore();
 }
 cell(0,()=>{
   damask(true);
   // Clouds emerge from underneath the slanted robe lapel.
   wire('M22 89 Q34 75 46 79 C59 83 66 57 75 62 S91 72 104 58',1.6,true);
   wire('M23 93C39 78 46 93 59 78 Q68 65 76 69',1,true);
   ruyi(61,79,.83,.92,-.26,true);
   ruyi(85,58,.71,.78,.16,true);
   ruyi(47,97,.52,.52,.2,true);
   wire('M79 74 C84 74 86 80 83 83 Q77 85 79 81 Q80 80 81 81',1,true);
 });
 cell(1,()=>{
   damask(true);
   wire('M-4 64C13 63 22 74 37 78 Q48 82 58 76 C75 63 81 65 103 68',1.7,true);
   wire('M8 71 Q21 80 37 83 C55 86 66 64 81 72',1,true);
   ruyi(23,74,.83,1,.29,true);ruyi(48,94,.86,.76,-.14,true);ruyi(77,66,.77,.85,.32,true);
 });
 cell(2,()=>{
   damask();
   wire('M23 -3 C0 10 28 22 53 20 C93 17 90 36 34 37 C-4 38 15 52 48 50 C81 48 83 43 49 43 C3 42 24 66 64 61 C111 55 79 73 40 74 C3 74 14 89 71 84',2);
   ruyi(52,31,1.18,.49,-.15);ruyi(54,65,1.64,.69,-.16);
   sprig(56,9,1.26,.5);sprig(59,89,1.2,.3);
 });
 cell(3,()=>{
   damask();
   wire('M-4 78Q21 45 30 60Q56 87 79 71T101 67',1.5,true);
   ruyi(18,70,.76,1.6,-.3,true);ruyi(69,57,.8,2,.31,true);
 });
 cell(4,()=>{
   damask(true);
   wire('M-5 72 Q11 65 22 60 C41 53 53 68 69 61 Q83 54 103 53',1.54,true);
   ruyi(52,67,1.41,.88,-.29,true);ruyi(81,49,.94,.69,.24,true);
   ruyi(16,58,.76,.63,.3,true);ruyi(42,83,.82,.57,.09,true);
   wire('M25 93C46 92 66 76 89 81Q104 84 102 88',1.41,true);
   for(let k=0;k<9;k++)gem(8+10*k,87-6*Math.sin(k*.7),.69,'#c68832aa');
 });
 cell(5,()=>{
   damask();
   wire('M1 85C35 69 33 49 54 45S93 44 103 16',1.75,true);
   wire('M12 73Q43 39 55 46 C73 61 68 83 88 78',1,true);
   ruyi(51,39,.94,.84,-.3,true);sprig(72,55,.98,.65);sprig(38,78,.62,.21);
   ruyi(88,24,.61,.69,.29,true);
 });
 cell(6,()=>{
   damask();wire('M-5 14C26 17 20 54 42 54C62 54 70 28 55 23C42 16 32 29 42 34C46 36 51 31 48 29',4.25);
   wire('M17 102 C9 81 24 61 52 66 C70 69 71 84 61 86 C55 88 54 78 59 80',5.8);
   wire('M3 16C15 16 26 41 36 34M44 66Q72 58 79 75T102 88',1.4);
   wire('M76 41C62 41 68 7 97 9Q115 17 93 32Q80 43 77 24Q78 17 87 20Q91 25 85 26',3.3);
   for(let k=0;k<3;k++)gem(58+4*k,48+2*Math.cos(k),1.4-.29*k,'#ffdb85');
 });
 cell(7,()=>{
   wire('M1 91Q21 47 60 63C90 75 94 39 71 36 C57 36 57 50 65 52Q74 54 73 47',3.9);
   wire('M15 67C17 51 23 40 38 43 C23 31 34 10 51 13 C63 13 65 21 61 26Q51 32 47 25',4);
   wire('M32 49C28 53 41 58 50 48 Q57 36 44 36Q38 38 41 44M63 35Q61 20 77 20Q96 16 104 3',2.7);
 });
 cell(8,()=>{
   wire('M0 53L27 49Q39 36 48 19Q63 40 74 49L100 53L72 58L49 79L25 57Z',3.6);
   ink('M32 50L49 26L67 49L48 72Z','#ffe6aa');
   wire('M8 53L26 51Q44 41 50 47Q60 52 49 59Q35 56 45 51M52 47Q61 42 75 53L93 53',2.7);
 });
 cell(9,()=>{damask();sprig(50,64,2.3,.31);ruyi(48,46,1.68,1.16,-.11)});
 cell(10,()=>{
   wire('M12 -6Q35 32 26 45Q17 65 42 91Q55 101 60 84Q62 68 47 71Q42 72 47 79',3.86);
   wire('M21 -7Q48 17 33 53T80 74Q99 59 108 22',2.64);
 });
 cell(11,()=>{damask();ruyi(37,68,2.05,.91,.3);sprig(75,24,1.14,.65);ruyi(39,38,1.18,.64,-.13)});
 cell(12,()=>{damask();wire('M7 57Q16 2 63 17Q97 31 74 61Q47 88 37 54Q32 42 48 40Q63 43 53 53',5);ruyi(64,78,1.26,.88,.16)});
 cell(13,()=>{damask();sprig(48,43,2,.24);sprig(71,79,1.57,.45);ruyi(34,69,1.04,.98,.23)});
 cell(14,()=>{damask();ruyi(34,55,1.87,.97,-.18);ruyi(81,78,1.12,.74,.37);sprig(52,36,1.39,.24)});
 cell(15,()=>{damask();sprig(51,47,4.35,.63)});
 return sheet;
}
