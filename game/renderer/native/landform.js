import {createSurveySlopeWGSL,createUplandLightWGSL} from '@arcforge2/lighting'
import {reliefBounds} from './sky-view.js'
export const surveySlope=createSurveySlopeWGSL(reliefBounds)
export const uplandLight=createUplandLightWGSL(reliefBounds)
