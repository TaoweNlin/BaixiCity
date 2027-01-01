// Procedural WebGPU shell + shared AF2 dynamics. Game-specific routes,
// collisions, rider controls, waterline, HUD and sound live in the host.
export {createTransformVehicle} from './model.js'
export {barCentre,handPoint,pegPoint,gripAt} from './cockpit.js'
export {D as toVehicleMetres,U as drawingUnit} from './forge.js'
export {ModeSequence,modeAxes,VEHICLE_MODES,GroundDrive,AeroWing,forwardSpeed,
 carryFraction,flarePath,computeTurnRate,computeLeanAndPitch,computeContactOffsets} from '@arcforge2/vehicles'
