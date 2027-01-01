import data from './offline-world.bin'
import manifest from './offline-world.json' with {type:'json'}
import {installStaticWorld} from './offline-world.js'

// The offline export is the only consumer of the archive. The workshop and
// every asset's original recipe can run without any prebuilt dependency.
installStaticWorld(data,manifest.source)
