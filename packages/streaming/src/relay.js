// Re-export the shared GPU compute CornerRelay from @arcforge2/compiler
// rather than duplicating the WGSL kernel and buffer lifecycle logic.
export { CornerRelay, relayWGSL } from '@arcforge2/compiler';
