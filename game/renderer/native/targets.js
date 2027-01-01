// The engine allocates full-resolution linear HDR, depth and velocity surfaces.
// The graph imports these same targets; it never creates duplicate attachments.
export {Targets} from '@arcforge2/gpu'
