// Local axes x-left, y-up, z-forward. All contacts are relative to the vehicle frame.
const sides=(x,y,z)=>Object.freeze({left:Object.freeze([x,y,z]),right:Object.freeze([-x,y,z])});
export const riderAnchors=Object.freeze({
 seat:Object.freeze([0,.766,-.135]),
 pelvis:Object.freeze([0,.857,-.135]),
 grips:sides(.329,1.047,.421),
 feet:sides(.164,.224,.111),
 knees:sides(.19,.573,.215)
});
const pt=(x,y,z)=>Object.freeze([x,y,z]);
export const driverAnchors=Object.freeze({
 pelvis:pt(.407,.463,-.189),seat:pt(.407,.368,-.189),
 wheel:Object.freeze({center:pt(.407,.765,.325),axis:pt(0,.332,-.943),radius:.169,ratio:2.4,limit:1.03}),
 grips:Object.freeze({left:pt(.576,.765,.325),right:pt(.238,.765,.325)}),
 feet:Object.freeze({left:pt(.58,.215,.502),right:pt(.292,.221,.573)}),
 brake:pt(.434,.241,.532),
 door:Object.freeze({hinge:pt(.911,.716,.723),angle:-1.058,outer:pt(.969,.841,-.484),inner:pt(.715,.684,-.145),stand:pt(1.389,0,-.312)})
});
export const fleetSizes=Object.freeze({
 coupe:{w:1.948,h:1.372,l:4.612},suv:{w:1.97,h:1.985,l:4.86},mini:{w:1.676,h:1.485,l:3.57},
 scooter:{w:.796,h:1.195,l:1.99},hatch:{w:1.8,h:1.505,l:4.1},van:{w:2,h:2.415,l:5.1},
 taxi:{w:1.855,h:1.565,l:4.62},tram:{w:2.8,h:3.742,l:15.95},
 bus:{w:2.48,h:3.22,l:10.2},trike:{w:1.36,h:1.91,l:2.98},ebike:{w:.731,h:1.878,l:1.912}
});
for(const s of Object.values(fleetSizes))Object.freeze(s);
