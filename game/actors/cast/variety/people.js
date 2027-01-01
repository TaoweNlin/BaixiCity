import {racks} from '../catalog.js'
import {population} from './population.js'
export const wardrobe=population(racks)
export const createCitizen=wardrobe.make
