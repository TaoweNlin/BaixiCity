/**
 * Procedural PBR metric recipes.
 * Full tile width, height and relief in metres. Warp is a fraction of the
 * repeat; zero preserves aligned joints, ribs and weave directions.
 */
export const recipes = Object.freeze([
  ['asphalt', 0.73, 0.73, 0.0092, 0.122],
  ['tile', 1.44, 1.44, 0.0084, 0],
  ['concrete', 1.73, 1.73, 0.0141, 0.083],
  ['cladding', 2.4, 2.4, 0.018, 0],
  ['metal', 0.38, 0.31, 0.0011, 0.021],
  ['bark', 0.61, 1.26, 0.0315, 0.062],
  ['leaf', 0.128, 0.22, 0.0019, 0],
  ['cloth', 0.064, 0.064, 0.00084, 0],
  ['leather', 0.182, 0.182, 0.0027, 0.096],
  ['rubber', 0.45, 0.45, 0.0051, 0.023],
  // 11+ are overlays, keeping the original ten material IDs stable.
  ['inclusions', 0.276, 0.276, 0.0022, 0],
  ['patina', 3.71, 3.71, 0.0072, 0],
].map(([name, x, y, h, warp], i) => Object.freeze({ id: i + 1, name, x, y, h, warp })));

/**
 * Look up the 1-based recipe ID for a named procedural surface recipe.
 * Returns 0 if the recipe name is unknown.
 * @param {string} name
 * @returns {number}
 */
export const recipeId = (name) => recipes.findIndex((r) => r.name === name) + 1;

export const metricWGSL =
  'const afPbrMetric = array<vec4f, ' + recipes.length + '>(\n' +
  recipes.map(({ x, y, h, warp }) =>
    '  vec4f(' + [x, y, h, warp].map((v) => v.toFixed(6)).join(', ') + ')'
  ).join(',\n') +
  '\n);\n';
