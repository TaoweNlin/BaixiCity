import { createIssue } from './envelope.js';
import { canonicalJson } from './hash.js';

export class SchemaValidationError extends Error {
  /**
   * @param {string} message
   * @param {Array<ReturnType<typeof createIssue>>} issues
   */
  constructor(message, issues) {
    super(message);
    this.name = 'SchemaValidationError';
    this.code = 'SCHEMA_VALIDATION_ERROR';
    this.issues = issues;
  }
}

function unescapePointerToken(token) {
  return token.replace(/~1/g, '/').replace(/~0/g, '~');
}

function escapePointerToken(token) {
  return String(token).replace(/~/g, '~0').replace(/\//g, '~1');
}

function joinPath(base, segment) {
  return `${base}/${escapePointerToken(segment)}`;
}

function resolveRef(ref, rootSchema) {
  if (typeof ref !== 'string' || !ref.startsWith('#')) {
    return { found: false, schema: undefined };
  }
  if (ref === '#' || ref === '#/') return { found: true, schema: rootSchema };
  const parts = ref.slice(2).split('/').map(unescapePointerToken);
  let cur = rootSchema;
  for (const part of parts) {
    if (cur && typeof cur === 'object' && Object.prototype.hasOwnProperty.call(cur, part)) {
      cur = cur[part];
    } else {
      return { found: false, schema: undefined };
    }
  }
  return { found: true, schema: cur };
}

function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== typeof b) return false;
  if (typeof a !== 'object') return false;
  return canonicalJson(a) === canonicalJson(b);
}

function matchesType(value, type) {
  switch (type) {
    case 'null':
      return value === null;
    case 'boolean':
      return typeof value === 'boolean';
    case 'string':
      return typeof value === 'string';
    case 'number':
      return typeof value === 'number' && Number.isFinite(value);
    case 'integer':
      return typeof value === 'number' && Number.isInteger(value);
    case 'array':
      return Array.isArray(value);
    case 'object':
      return value !== null && typeof value === 'object' && !Array.isArray(value);
    default:
      return false;
  }
}

function checkFormat(value, format) {
  if (typeof value !== 'string') return true;
  switch (format) {
    case 'slug':
      return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
    case 'id':
      return /^[a-zA-Z][a-zA-Z0-9._-]{0,63}$/.test(value);
    case 'date-time':
      return !Number.isNaN(Date.parse(value));
    case 'uri':
      try {
        new URL(value);
        return true;
      } catch {
        return false;
      }
    default:
      return true;
  }
}

function validateNode(value, schema, rootSchema, path, issues, activeRefs) {
  if (schema === true) return;
  if (schema === false) {
    issues.push(createIssue('SCHEMA_FALSE', 'Value is disallowed by schema', { path }));
    return;
  }
  if (!schema || typeof schema !== 'object') return;

  if (typeof schema.$ref === 'string') {
    const refKey = `${path}|${schema.$ref}`;
    if (activeRefs.has(refKey)) {
      issues.push(createIssue('SCHEMA_REF_CYCLE', `Circular $ref detected: ${schema.$ref}`, { path }));
      return;
    }
    const resolved = resolveRef(schema.$ref, rootSchema);
    if (!resolved.found) {
      issues.push(createIssue('SCHEMA_REF_MISSING', `Unresolvable $ref: ${schema.$ref}`, { path }));
      return;
    }
    activeRefs.add(refKey);
    validateNode(value, resolved.schema, rootSchema, path, issues, activeRefs);
    activeRefs.delete(refKey);
    // Draft 2020-12 allows sibling keywords alongside $ref
  }

  if (Array.isArray(schema.allOf)) {
    for (const sub of schema.allOf) {
      validateNode(value, sub, rootSchema, path, issues, activeRefs);
    }
  }

  if (Array.isArray(schema.anyOf)) {
    const matched = schema.anyOf.some((sub) => {
      const subIssues = [];
      validateNode(value, sub, rootSchema, path, subIssues, new Set(activeRefs));
      return subIssues.length === 0;
    });
    if (!matched) {
      issues.push(createIssue('SCHEMA_ANY_OF', 'Value does not match any schema in anyOf', { path }));
    }
  }

  if (Array.isArray(schema.oneOf)) {
    let matches = 0;
    for (const sub of schema.oneOf) {
      const subIssues = [];
      validateNode(value, sub, rootSchema, path, subIssues, new Set(activeRefs));
      if (subIssues.length === 0) matches++;
    }
    if (matches !== 1) {
      issues.push(
        createIssue('SCHEMA_ONE_OF', `Value must match exactly 1 schema in oneOf (matched ${matches})`, { path }),
      );
    }
  }

  if (schema.not !== undefined) {
    const subIssues = [];
    validateNode(value, schema.not, rootSchema, path, subIssues, new Set(activeRefs));
    if (subIssues.length === 0) {
      issues.push(createIssue('SCHEMA_NOT', 'Value must not match schema in "not"', { path }));
    }
  }

  if (schema.if !== undefined) {
    const ifIssues = [];
    validateNode(value, schema.if, rootSchema, path, ifIssues, new Set(activeRefs));
    if (ifIssues.length === 0 && schema.then !== undefined) {
      validateNode(value, schema.then, rootSchema, path, issues, activeRefs);
    } else if (ifIssues.length > 0 && schema.else !== undefined) {
      validateNode(value, schema.else, rootSchema, path, issues, activeRefs);
    }
  }

  if (schema.const !== undefined && !deepEqual(value, schema.const)) {
    issues.push(
      createIssue('SCHEMA_CONST', `Expected constant value ${JSON.stringify(schema.const)}`, { path }),
    );
  }

  if (Array.isArray(schema.enum)) {
    if (!schema.enum.some((entry) => deepEqual(value, entry))) {
      issues.push(
        createIssue('SCHEMA_ENUM', `Value must be one of: ${schema.enum.map((e) => JSON.stringify(e)).join(', ')}`, {
          path,
        }),
      );
    }
  }

  if (schema.type !== undefined) {
    const expectedTypes = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!expectedTypes.some((t) => matchesType(value, t))) {
      issues.push(
        createIssue(
          'SCHEMA_TYPE',
          `Expected type ${expectedTypes.join(' | ')}, got ${value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value}`,
          { path },
        ),
      );
      return;
    }
  }

  if (typeof value === 'string') {
    if (typeof schema.minLength === 'number' && value.length < schema.minLength) {
      issues.push(
        createIssue('SCHEMA_MIN_LENGTH', `String length ${value.length} is less than minimum ${schema.minLength}`, {
          path,
        }),
      );
    }
    if (typeof schema.maxLength === 'number' && value.length > schema.maxLength) {
      issues.push(
        createIssue('SCHEMA_MAX_LENGTH', `String length ${value.length} exceeds maximum ${schema.maxLength}`, {
          path,
        }),
      );
    }
    if (typeof schema.pattern === 'string') {
      const re = new RegExp(schema.pattern);
      if (!re.test(value)) {
        issues.push(
          createIssue('SCHEMA_PATTERN', `String "${value}" does not match pattern /${schema.pattern}/`, { path }),
        );
      }
    }
    if (typeof schema.format === 'string' && !checkFormat(value, schema.format)) {
      issues.push(createIssue('SCHEMA_FORMAT', `String "${value}" fails format "${schema.format}"`, { path }));
    }
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      issues.push(createIssue('SCHEMA_NUMBER_FINITE', 'Number must be finite', { path }));
      return;
    }
    if (typeof schema.minimum === 'number' && value < schema.minimum) {
      issues.push(createIssue('SCHEMA_MINIMUM', `Value ${value} is less than minimum ${schema.minimum}`, { path }));
    }
    if (typeof schema.exclusiveMinimum === 'number' && value <= schema.exclusiveMinimum) {
      issues.push(
        createIssue('SCHEMA_EXCLUSIVE_MINIMUM', `Value ${value} must be > ${schema.exclusiveMinimum}`, { path }),
      );
    }
    if (typeof schema.maximum === 'number' && value > schema.maximum) {
      issues.push(createIssue('SCHEMA_MAXIMUM', `Value ${value} exceeds maximum ${schema.maximum}`, { path }));
    }
    if (typeof schema.exclusiveMaximum === 'number' && value >= schema.exclusiveMaximum) {
      issues.push(
        createIssue('SCHEMA_EXCLUSIVE_MAXIMUM', `Value ${value} must be < ${schema.exclusiveMaximum}`, { path }),
      );
    }
    if (typeof schema.multipleOf === 'number' && schema.multipleOf > 0) {
      const ratio = value / schema.multipleOf;
      if (Math.abs(ratio - Math.round(ratio)) > 1e-9) {
        issues.push(
          createIssue('SCHEMA_MULTIPLE_OF', `Value ${value} must be a multiple of ${schema.multipleOf}`, { path }),
        );
      }
    }
  }

  if (Array.isArray(value)) {
    if (typeof schema.minItems === 'number' && value.length < schema.minItems) {
      issues.push(
        createIssue('SCHEMA_MIN_ITEMS', `Array length ${value.length} is less than minItems ${schema.minItems}`, {
          path,
        }),
      );
    }
    if (typeof schema.maxItems === 'number' && value.length > schema.maxItems) {
      issues.push(
        createIssue('SCHEMA_MAX_ITEMS', `Array length ${value.length} exceeds maxItems ${schema.maxItems}`, { path }),
      );
    }
    if (schema.uniqueItems === true) {
      const seen = new Set();
      for (let i = 0; i < value.length; i++) {
        const key = canonicalJson(value[i]);
        if (seen.has(key)) {
          issues.push(createIssue('SCHEMA_UNIQUE_ITEMS', `Duplicate item at index ${i}`, { path: joinPath(path, i) }));
        }
        seen.add(key);
      }
    }
    let prefixLen = 0;
    if (Array.isArray(schema.prefixItems)) {
      prefixLen = schema.prefixItems.length;
      for (let i = 0; i < Math.min(value.length, prefixLen); i++) {
        validateNode(value[i], schema.prefixItems[i], rootSchema, joinPath(path, i), issues, activeRefs);
      }
    }
    if (schema.items !== undefined) {
      if (Array.isArray(schema.items)) {
        for (let i = 0; i < Math.min(value.length, schema.items.length); i++) {
          validateNode(value[i], schema.items[i], rootSchema, joinPath(path, i), issues, activeRefs);
        }
      } else {
        for (let i = prefixLen; i < value.length; i++) {
          validateNode(value[i], schema.items, rootSchema, joinPath(path, i), issues, activeRefs);
        }
      }
    }
  }

  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    const keys = Object.keys(value);
    if (typeof schema.minProperties === 'number' && keys.length < schema.minProperties) {
      issues.push(
        createIssue('SCHEMA_MIN_PROPERTIES', `Object has ${keys.length} properties, minimum is ${schema.minProperties}`, {
          path,
        }),
      );
    }
    if (typeof schema.maxProperties === 'number' && keys.length > schema.maxProperties) {
      issues.push(
        createIssue('SCHEMA_MAX_PROPERTIES', `Object has ${keys.length} properties, maximum is ${schema.maxProperties}`, {
          path,
        }),
      );
    }
    if (Array.isArray(schema.required)) {
      for (const reqKey of schema.required) {
        if (!Object.prototype.hasOwnProperty.call(value, reqKey) || value[reqKey] === undefined) {
          issues.push(
            createIssue('SCHEMA_REQUIRED', `Missing required property "${reqKey}"`, {
              path: joinPath(path, reqKey),
              hint: `Add "${reqKey}" to this object`,
            }),
          );
        }
      }
    }

    const props = schema.properties && typeof schema.properties === 'object' ? schema.properties : {};
    const patternProps = schema.patternProperties && typeof schema.patternProperties === 'object'
      ? Object.entries(schema.patternProperties).map(([pat, sub]) => [new RegExp(pat), sub])
      : [];

    for (const key of keys) {
      const childPath = joinPath(path, key);
      const childVal = value[key];
      let handled = false;
      if (Object.prototype.hasOwnProperty.call(props, key)) {
        handled = true;
        validateNode(childVal, props[key], rootSchema, childPath, issues, activeRefs);
      }
      for (const [re, sub] of patternProps) {
        if (re.test(key)) {
          handled = true;
          validateNode(childVal, sub, rootSchema, childPath, issues, activeRefs);
        }
      }
      if (!handled && schema.additionalProperties !== undefined) {
        if (schema.additionalProperties === false) {
          issues.push(
            createIssue('SCHEMA_ADDITIONAL_PROPERTY', `Unexpected property "${key}"`, {
              path: childPath,
              hint: `Remove "${key}" or check schema spelling`,
            }),
          );
        } else if (typeof schema.additionalProperties === 'object') {
          validateNode(childVal, schema.additionalProperties, rootSchema, childPath, issues, activeRefs);
        }
      }
    }
  }
}

/**
 * Validate a JSON value against a JSON Schema Draft 2020-12 schema object.
 * @param {unknown} data
 * @param {object} schema
 * @param {{ basePath?: string; rootSchema?: object }} [opts]
 */
export function validateSchema(data, schema, opts = {}) {
  const issues = [];
  const rootSchema = opts.rootSchema ?? schema;
  const basePath = opts.basePath ?? '';
  validateNode(data, schema, rootSchema, basePath, issues, new Set());
  return {
    valid: issues.length === 0,
    issues,
    errors: issues.map((i) => `${i.path || '/'}: ${i.message}`),
  };
}

/**
 * Assert that a JSON value conforms to a schema, throwing SchemaValidationError otherwise.
 * @template T
 * @param {T} data
 * @param {object} schema
 * @param {string} [label='document']
 * @returns {T}
 */
export function assertValid(data, schema, label = 'document') {
  const res = validateSchema(data, schema);
  if (!res.valid) {
    const preview = res.issues.slice(0, 5).map((i) => `${i.path || '/'}: ${i.message}`).join('; ');
    throw new SchemaValidationError(`Invalid ${label}: ${preview}`, res.issues);
  }
  return data;
}
