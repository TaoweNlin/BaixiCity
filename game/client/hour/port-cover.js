// A small view of B-07 for the guide, including the same blue truss,
// yellow floor markings and warm warning lamps as the live port.
export function portCover(){
 const tiles=(x,y,n,w,h,fill)=>Array.from({length:n},(_,i)=>{
   const tx=x+i*(w+4)
   return `<g transform="translate(${tx} ${y})"><path fill="${fill[i%fill.length]}" d="M0 0h${w}v${h}H0Z"/><path fill="url(#b07-slat)" d="M0 0h${w}v${h}H0Z"/><path fill="#ffebbb" d="M0 0h${w}v2H0zm3 5h11v3H3z"/></g>`
 }).join('')
 const crane=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})">
  <g stroke="#2e415c" fill="none" stroke-width="2.2">
    <path d="M-223 5 2-72 93 3M-119 6 2-72M50 8 2-72"/>
    <path d="M-171 11V73M-151 11V73M-156 11V73M-166 11V73" stroke-width="1.15"/>
  </g>
  <g fill="#102944"><path d="M-25-62h10l2 84h-9zM10-78h11L16 22H7zM-18-66 13-80l4 10-36 14Z"/>
    <path d="M-38 18h22l-22 131h-18zm46 0h15l38 129H43zM-49 90l2-13h91l5 13zM-48 132l4-10h98l5 10z"/>
    <path d="M-228 4h334v18h-334zM-190-3h61v11h-61zm56-8h13V7h-13zM48-21h48V9H48Z"/>
  </g>
  <path fill="#5083b0" d="M9-78h6v85H9zm-30 95h9l-19 132h-8zm43-1h5l39 127-5 5zM-228 4h334v7h-334z"/>
  <path fill="#ffd485" d="M-228 4h335v2h-335zM-16-65h3v72h-3zM9-77h4V6H9zm45 65h37v-3H54zM-41 79h83v4h-83z"/>
  <path fill="#ef754d" d="M-229 0h13v13h-13zM-175 73h30v7h-30zM-192-4h70v4h-70z"/>
  <path fill="#16334c" d="M-184 80h48v18h-48zm4-58h20v13h-20zM8-85h6v9H8z"/>
  <path fill="#ffeabb" d="M-177 24h13v5h-13zM-181 81h42v3h-42zM51-10h18v7H51z"/>
  <path d="M-225 2${'l9-9 9 9'.repeat(18)}" fill="none" stroke="#1e3756" stroke-width="1.8"/>
  <g fill="#ff7256"><circle cx="11" cy="-84" r="3"/><circle cx="-224" cy="-7" r="3.5"/></g>
 </g>`
 return `<svg class="portCover" viewBox="0 0 600 248" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
   <linearGradient id="b07-haze" x2="0" y2="1"><stop stop-color="#2686bd"/><stop offset=".31" stop-color="#7ed2da"/><stop offset=".55" stop-color="#ffd5a0"/><stop offset=".69" stop-color="#fe8f62"/><stop offset="1" stop-color="#284874"/></linearGradient>
   <radialGradient id="b07-sun"><stop stop-color="#fff4ac"/><stop offset=".5" stop-color="#ffb25e" stop-opacity=".77"/><stop offset="1" stop-color="#ffc897" stop-opacity="0"/></radialGradient>
   <pattern id="b07-slat" width="7" height="32" patternUnits="userSpaceOnUse"><rect width="2" height="32" fill="#0d162f" opacity=".34"/></pattern>
   <linearGradient id="b07-bay" x2=".17" y2="1"><stop stop-color="#77c5cd"/><stop offset="1" stop-color="#172f59"/></linearGradient>
  </defs>
  <path fill="url(#b07-haze)" d="M0 0h600v248H0Z"/>
  <circle cx="322" cy="134" r="170" fill="url(#b07-sun)"/><circle cx="322" cy="134" r="52" fill="#fff4c5"/>
  <path d="m-4 64 68-5 21-11 38 1 39 9-61 6 127 1-40 7-148 3zm155 21 82-8 73 6-58 3 17 5-105 2zm171 29 121-8 28 4-145 6zm178-49 100-23v17Z" fill="#fff4d5" opacity=".75"/>
  <path fill="#496889" opacity=".65" d="M0 151h110v-10h18v-9h7v12h18v-21h19v41h29v-13h7v-7h5v12h31v6h136v-14h30v-6h22v18h25v-34h7v-5h12v27h28v-17h15v-17h15v29h46v8h32v50H0Z"/>
  <g opacity=".62">${crane(202,118,.48)}${crane(88,131,.36)}</g>
  <path fill="url(#b07-bay)" d="M0 169h600v79H0z"/>
  <path fill="#ffd593" d="M181 170h233l-125 5 80 2-74 3 92 2-130 3 67 1-77 6 120-2-48 6-48 3 68 3-167 2z"/>
  ${crane(433,81,1)}
  ${tiles(20,149,4,55,19,['#cb5c44','#f5a749','#42639a'])}
  <path fill="#133454" d="M0 164h89l15 10h187l-31 17-260 8z"/>
  ${tiles(476,141,3,68,28,['#c75246','#167493'])}
  ${tiles(381,173,5,67,28,['#2d7198','#d37549','#23526d'])}
  <path fill="#142744" d="M280 209h320v39H196zm-280-6h198l50 45H0Z"/>
  <path stroke="#ffbf66" stroke-width="5" d="M291 211h309M302 217h298" stroke-dasharray="18 6"/>
  <path stroke="#244168" fill="none" stroke-width="2.5" d="M137 92q11-4 20 3 6-9 18-9m-21 21q8-2 12 3 4-8 12-7m-70-24q9-3 17 2 4-8 14-9"/>
 </svg>`
}
