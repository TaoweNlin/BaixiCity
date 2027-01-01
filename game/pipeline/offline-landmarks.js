// Keep the original material objects, not just their display names. E.g.
// three glass shaders share a label but differ in winding, uniforms or maps.
import {pearl,satin,stone,lit,leaf,tube,curtain,clearPane,membrane} from '../estuary/heart/form.js'
import {sheet} from '../estuary/heart/distant.js'
import {score} from '../estuary/heart/programme.js'
import {coastalWindows,faceplate} from '../estuary/heart/collective.js'
import {foliageMat} from '../estuary/heart/bouquet.js'
import {tails} from '../estuary/heart/cascade.js'
import {shopSheet,shopSigns} from '../estuary/heart/retail.js'
import {concert} from '../estuary/heart/promenade.js'
import {posters} from '../estuary/heart/flags.js'
import {oceanScreen} from '../estuary/heart/mural.js'
import {dial,enamel} from '../estuary/heart/clock.js'
import {windowGlass as east} from '../estuary/east/skin.js'
import {sheet as maritime} from '../estuary/east/gallery.js'
import {signs} from '../estuary/east/livery.js'
import {quayAtlas} from '../estuary/east/quay-signs.js'
import {freightAtlas} from '../estuary/east/freight-labels.js'
import {printMap} from '../estuary/west/art.js'
import {fascia} from '../estuary/west/visitor.js'
import {clearGlass} from '../estuary/west/tea.js'
import {painted,windowGlass as west} from '../estuary/west/envelope.js'
import {waterMaterial} from '../shops/research/fountain/material.js'
import {brick,glazed} from '../estuary/north/fireclay.js'
import {panel} from '../estuary/north/azure.js'
import {projection} from '../estuary/north/trailer.js'
import {artwork,prints} from '../estuary/north/prints.js'
import {printCaption} from '../estuary/north/interior.js'
import {wayplate} from '../estuary/civic/stationery.js'

export const landmarkSurfaces={pearl,satin,stone,lit,leaf,tube,curtain,clearPane,
 membrane,foliageMat,tails,enamel,maritime,brick,glazed}
export const landmarkFactories={
 'Estuary / Type at distance':sheet,
 'Estuary / Recital season':score,
 'Estuary / Sea Glass Lane':coastalWindows,
 'Estuary / Galleries':shopSheet,
 'Estuary / Storefront bands':shopSigns,
 'Estuary / Waveform':concert,
 'Estuary / Festival pennants':posters,
 'Estuary / Wake':oceanScreen,
 'Estuary / Sea Glass Lane labels':faceplate,
 'Old Customs / hours':dial,
 'ESTUARY / BAILANG · port lettering':signs,
 'ESTUARY / NORTH QUAY':freightAtlas,
 'ESTUARY / QUAYSIDE':quayAtlas,
 'baixi.west.print':printMap,
 '潮轮 / 池底釉砖':()=>waterMaterial('bed'),
 '潮轮 / 折射水面':()=>waterMaterial('pool'),
 '潮轮 / 飞流':()=>waterMaterial('flow'),
 '帆下影城 · 弧面放映':projection,
 east,west,clearGlass,panel,painted,fascia,wayplate,artwork,
 caption:i=>printCaption(prints[i])
}
export function landmarkMaterial([name,...args]){
 if(Object.hasOwn(landmarkSurfaces,name))return landmarkSurfaces[name]
 if(Object.hasOwn(landmarkFactories,name))return landmarkFactories[name](...args)
 throw Error('Unknown landmark surface '+name)
}
