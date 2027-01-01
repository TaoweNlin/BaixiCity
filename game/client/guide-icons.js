// A shared set of small monoline pictograms for the city rail, map pins,
// travel list and touch controls. Each shape fits a 24 x 24 optical square.
export const marks={
 expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M9 12h6m-3-3v6',
 trail:'M3 20l6-12 3.5 7 3.5-5 5 10H3ZM15 5h3m-1.5-1.5v3',
 fountain:'M4 15h16l-3 4H7l-3-4Zm8-2c0-10-7-11-9-4m9 4c0-10 7-11 9-4M8 5l4-3 4 3M7 20h10',
 flower:'M12 8C3-2 21-2 12 8C22-2 27 12 16 11C29 14 18 26 14 16C16 28 5 24 10 15C1 25-4 10 8 11C-2 6 8-1 12 8M12 11a1 1 0 1 0 .01 0',
 shop:'M4 11v10h16V11M2 9l2-6h16l2 6a3.3 3.3 0 0 1-6.6 0 3.4 3.4 0 0 1-6.8 0A3.3 3.3 0 0 1 2 9ZM9 21v-6h6v6M9 3 8.5 9M15 3l.5 6',
 street:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6 2V5',
 drink:'M6 9h12l-2 12H8L6 9ZM4 6h16m-8 0 2-4 4-1M9 14h6',
 marker:'M12 22S4 15 4 9a8 8 0 1 1 16 0c0 6-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 wheel:'M21 10a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-14 12 5-12 5 12M12 1v9m-9 0h18m-15-6 12 12m0-12L6 16',
 car:'M3 10l3-6h12l3 6M2 9h2m16 0h2M3 10h18v8H3Zm2 8v3m14-3v3M6 14h2m8 0h2',
 bus:'M5 18V5q0-3 7-3t7 3v13zM5 6h14m-14 6h14M7 15h1m8 0h1M7 18v3m10-3v3',
 sea:'M4 17l-2-6 10-4 10 4-2 6M7 9V4h10v5m-5-5V1m0 6v8M1 20q3-3 5 0t5 0 6 0 6 0',
 clock:'M4 21h16m-13 0V7h10v14M5 7l7-5 7 5ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM12 10v2h1',
 compass:'M12 1v4m0 14v4M1 12h4m14 0h4M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 15l2-4 4-2-2 4Z',
 place:'M19 3l2 2-7 9-5 7-1-7-6-1Z',
 zoomIn:'M4 12h16M12 4v16',zoomOut:'M4 12h16',
 bridge:'M2 19V8h3v11M19 19V8h3v11M2 17h20M2 5q10 11 20 0M8 10v6m4-5v5m4-6v6',
 town:'M3 21V10h7v11M10 21V3h8v18M2 21h20M6 13v1m0 3v1M14 6v1m0 3v1m0 3v1',
 rail:'M5 16V5q0-3 3-3h8q3 0 3 3v11q0 2-2 2H7q-2 0-2-2Zm0-10h14M5 12h14M12 6v6m-4 3h1m6 0h1M5 22l4-4m6 0 4 4',
 ticket:'M2 5h20v5q-4 2 0 4v5H2v-5q4-2 0-4V5Zm13 3v1m0 3v1m0 3v1',
 music:'M8 17V5l12-2v12M8 9l12-2M8 18a3 3 0 1 1-6-.01A3 3 0 1 1 8 18m12-2a3 3 0 1 1-6-.01A3 3 0 1 1 20 16',
 food:'M4 3v6a3 3 0 0 0 6 0V3M7 3v18m11 0V3c-4 1-5 5-4 11h4',
 tree:'M12 2l-7 9h3l-5 7h18l-5-7h3L12 2ZM12 18v4',
 cycle:'M5 11a5 5 0 0 1 0 10A5 5 0 0 1 5 11Zm14 0a5 5 0 0 1 0 10 5 5 0 0 1 0-10M4 16l5-9 5 9 4-9H9m5 9H4m5-9L7 4H5m13 3 1-3h3',
 close:'M6 6l12 12M6 18L18 6',x:'M5 5l14 14M19 5 5 19',left:'M15 4l-8 8 8 8',right:'M9 4l8 8-8 8',
 next:'M4 12h16m-7-7 7 7-7 7',pin:'M5 4h14M8 4v5l-4 6h16l-4-6V4m-4 11v7',
 list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11'
}
export const icon=(kind,w=21)=>'<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+(marks[kind]||marks.marker)+'"/></svg>'
const bank=new Map()
export function pinIcon(g,kind,x,y,size,c){
 if(!bank.has(kind))bank.set(kind,new Path2D(marks[kind]||marks.marker))
 g.save();g.translate(x-size*.5,y-size*.5);g.scale(size/24,size/24)
 g.strokeStyle=c;g.lineWidth=2.16;g.lineCap='round';g.lineJoin='round'
 g.stroke(bank.get(kind));g.restore()
}
