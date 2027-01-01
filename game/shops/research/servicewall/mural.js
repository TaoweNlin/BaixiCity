import {C,bolt,bolts,tube,spine,louvre} from './kit.js';

const posters=[
 ['cinema',-2.588,1.319,.702,1.073,-.032,.064,0xece3c4],
 ['band',-2.023,1.487,.482,.731,.057,.068,0xf0ece4],
 ['note',-1.832,.934,.42,.606,-.083,.072,0xe9dbca],
 ['flea',-3.177,1.189,.638,.996,.058,.076,0xfff8ed],
 ['patch',-2.206,.752,.268,.31,-.246,.081,0xffffff],
];
export function mural(f){
 const lod=f.lod;
 // Leave most of the painted brick uninterrupted. The rounded return
 // tube, relay, exhaust and flyers collect at the corners.
 louvre(f,2.479,.826,.237,1.361,.901,C.petrol,true,.094);
 spine(f,3.549,.154,5.069,.211,.093,C.pine,4);
 f.box(2.479,.204,.169,1.53,.401,.226,C.granite,'stone');
 if(lod===2){
   for(const [key,x,y,w,h,a,z,tone] of posters.slice(0,4))f.label(key,x,y,z,w,h,a,tone);
   for(const k of [-1,1])f.face(k*2.119,4.7,.424,.814,.093,C.light,'lit');
   return;
 }
 f.box(2.483,.384,.195,1.611,.093,.287,C.stone,'stone');
 for(const [key,x,y,w,h,a,z,tone] of posters){
   f.label(key,x,y,z,w,h,a,tone,1);
   if(lod)continue;
   // Unpainted edging, slivers of torn paper and translucent-looking tape.
   f.box(x,y,z-.004,w-.033,h-.014,.005,C.tan,'textile',0,a);
   f.box(x-a*h*.5,y+h*.482,z+.006,w*.393,.051,.004,0xc8b287,'textile',0,a-.038);
   f.box(x+w*.258,y-h*.457,z+.007,w*.224,.036,.007,0xd4be9a,'textile',0,.155+a);
   bolt(f,x-a*h*.5,y+h*.472,z+.014,.011,C.iron);
 }
 for(const k of [-1,1]){
   const x=2.119*k;
   f.box(x,4.818,.098,.22,.326,.082,C.iron,'metal');
   f.box(x,4.826,.269,.059,.074,.346,C.iron,'metal');
   f.box(x,4.751,.437,.947,.11,.182,C.petrol,'paint',0,0,-.169);
   f.box(x,4.709,.404,.814,.061,.143,C.light,'lit');
   if(!lod){
     f.box(x,4.688,.517,.946,.074,.03,C.dark,'metal');
     f.box(x,4.641,.41,.76,.018,.072,C.warm,'lit');
     for(const j of [-1,1]){
       f.box(x+j*.455,4.731,.431,.028,.147,.192,C.iron,'metal');
       f.beam([x,4.828,.177],[x+j*.373,4.792,.406],.016,C.edge,'metal',true);
       bolt(f,x+j*.432,4.713,.526);
     }
     bolts(f,x,4.818,.142,.159,.253);
   }
 }
 tube(f,[[-3.596,5.064,.113],[-3.596,4.811,.113],[-2.119,4.811,.113],[2.119,4.811,.113]],.023,C.iron);
 f.box(3.274,1.847,.123,.377,.425,.14,C.deep,'metal');
 f.label('volts',3.274,1.847,.195,.261,.127);
 if(lod)return;
 f.box(1.821,1.703,.084,.67,.354,.071,C.dark,'paint');
 // Raised enamel tide marker. Use the same brass fixings as the plinth.
 const plate=f.at(1.821,1.703,.127);
 plate.face(0,0,.001,.613,.296,C.petrol,'paint');
 plate.disc(-.14,.052,.014,.056,.017,C.amber,'paint',18);
 for(let i=0;i<3;i++)plate.box(-.139+i*.009,-.013-i*.031,.015,.207-.037*i,.014,.014,C.cream,'paint');
 for(const side of [-1,1]){
   plate.box(.068+side*.047,0,.018,.018,.172,.019,C.cream);
   plate.box(.068,side*.082,.018,.086,.018,.019,C.cream);
 }
 plate.box(.194,.083,.018,.11,.019,.019,C.cream);
 plate.beam([.237,.076,.018],[.176,-.086,.018],.011,C.cream,'paint');
 bolts(f,1.821,1.703,.125,.608,.297,.011,C.metal);
 f.label('patch',3.052,1.551,.058,.222,.241,.157,0xffffff,1);
 tube(f,[[3.274,1.974,.164],[3.274,2.22,.164],[3.546,2.22,.166]],.027,C.edge);
 tube(f,[[3.274,1.643,.151],[3.274,1.434,.151],[2.453,1.434,.151],[2.453,1.246,.151]],.021,C.iron);
 for(const k of [-1,1])for(let j=0;j<3;j++){
   const x=k*(3.759-.321*j),y=.554+.263*(j%2);
   if(k>0)continue;
   f.box(x,y,.053,.142,.037,.006,j?C.stone:C.cream,'textile',0,j*.081);
   f.box(x+.067,y+.038,.054,.082,.066,.005,C.cream,'textile',0,-.293);
 }
 for(let j=-3;j<=3;j++)if(j)f.box(.811*j,4.811,.111,.043,.09,.071,C.iron,'metal');
 f.box(3.549,.251,.213,.256,.496,.24,C.deep,'metal');
 f.box(3.549,.519,.213,.293,.059,.244,C.iron,'metal');
}

