import type {
  PropertySchema,
  Result,
  RootDefinition,
  ValidationError,
  ValidationFormat,
  ValidationSchema,
  ValidationValue
} from '../interfaces/MikroValid.js';

const RE_ALPHANUMERIC = /^[a-zA-Z0-9]+$/;
const RE_NUMERIC = /^[-+]?\d+(\.\d+)?$/;
const RE_EMAIL = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,63}$/;
const RE_DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const RE_URL = /^(https?):\/\/[^\s$.?#].[^\s]*$/i;
const RE_HEXCOLOR = /^#?([a-f0-9]{6}|[a-f0-9]{3})$/i;

const VALID_TYPES = new Set(['string', 'number', 'boolean', 'object', 'array']);

interface SchemaMeta {
  propKeys: string[];
  requiredKeys: string[];
  hasRequired: boolean;
  additionalProperties: boolean;
  schemaKeySet: Set<string>;
  propValidators: PropValidator[];
  propItems: (Record<string, any> | null)[];
  propItemsValidators: (PropValidator | null)[];
  propSchemas: (Record<string, any> | null)[];
}

type PropValidator = (path: string, value: ValidationValue, results: Result[]) => void;
type Warn = (message: string) => void;

const EMPTY_ERRORS = Object.freeze([]) as unknown as ValidationError[];

/** Keys reserved for metadata in the root properties of generated schemas. */
const ROOT_RESERVED_KEYS = new Set<string>(['required', 'additionalProperties', '__proto__']);

/** Keys reserved for metadata in generated, nested object schemas. */
const NODE_RESERVED_KEYS = new Set<string>([
  'type',
  'required',
  'additionalProperties',
  '__proto__'
]);

function isPlainObject(input: any): input is Record<string, any> {
  return (
    input !== null &&
    typeof input === 'object' &&
    !Array.isArray(input) &&
    Object.getPrototypeOf(input) === Object.prototype
  );
}

function isDefined(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'number' && Number.isNaN(value)) return false;
  return true;
}

function isDateString(input: string): boolean {
  if (!RE_DATE.test(input)) return false;
  const [year, month, day] = input.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

const FORMAT_CHECKERS: Record<ValidationFormat, (input: string) => boolean> = {
  alphanumeric: (input) => RE_ALPHANUMERIC.test(input),
  numeric: (input) => RE_NUMERIC.test(input),
  email: (input) => RE_EMAIL.test(input),
  date: isDateString,
  url: (input) => RE_URL.test(input),
  hexColor: (input) => RE_HEXCOLOR.test(input)
};

function normalizeSchemaNode(node: unknown, key: string, warn: Warn): Record<string, any> | null {
  // Shorthand syntax: a bare string is treated as a `type` declaration (e.g. `something:
  // 'number'`). This is documented in the README as a convenience.
  if (typeof node === 'string') return { type: node };
  if (isPlainObject(node)) return node as Record<string, any>;
  if (node === null || node === undefined) {
    warn(
      `Property '${key}' is missing a schema (got ${node === null ? 'null' : 'nothing'}). Skipping its validation.`
    );
    return null;
  }
  warn(
    `Property '${key}' has an unsupported schema of type '${typeof node}'. Skipping its validation.`
  );
  return null;
}

function isLengthValid(min: number, input: ValidationValue, isMin: boolean): boolean {
  let length: number | undefined;
  if (Array.isArray(input)) length = input.length;
  else if (typeof input === 'string' || typeof input === 'number' || typeof input === 'boolean')
    length = String(input).length;

  if (length === undefined) return true;
  return isMin ? length >= min : length <= min;
}

function compilePropValidator(
  propSchema: Record<string, any>,
  key: string,
  warn: Warn
): PropValidator {
  const type = propSchema.type;
  const format =
    typeof propSchema.format === 'string' ? (propSchema.format as ValidationFormat) : null;
  const minLength =
    typeof propSchema.minLength === 'number' && !Number.isNaN(propSchema.minLength)
      ? propSchema.minLength
      : null;
  const maxLength =
    typeof propSchema.maxLength === 'number' && !Number.isNaN(propSchema.maxLength)
      ? propSchema.maxLength
      : null;
  const minValue =
    typeof propSchema.minValue === 'number' && !Number.isNaN(propSchema.minValue)
      ? propSchema.minValue
      : null;
  const maxValue =
    typeof propSchema.maxValue === 'number' && !Number.isNaN(propSchema.maxValue)
      ? propSchema.maxValue
      : null;
  const matchesPattern =
    propSchema.matchesPattern instanceof RegExp ? propSchema.matchesPattern : null;

  let typeChecker: ((input: ValidationValue) => boolean) | null = null;
  if (type !== undefined && type !== null) {
    const types: unknown[] = Array.isArray(type) ? type : [type];
    const checkers: ((input: ValidationValue) => boolean)[] = [];

    for (const t of types) {
      if (typeof t !== 'string' || !VALID_TYPES.has(t)) {
        warn(`Property '${key}' has unknown type '${String(t)}'. It will never match.`);
        checkers.push(() => false);
        continue;
      }
      switch (t) {
        case 'string':
          checkers.push((input) => typeof input === 'string');
          break;
        case 'number':
          checkers.push((input) => typeof input === 'number' && !Number.isNaN(input as number));
          break;
        case 'boolean':
          checkers.push((input) => typeof input === 'boolean');
          break;
        case 'object':
          checkers.push((input) => isPlainObject(input));
          break;
        case 'array':
          checkers.push((input) => Array.isArray(input));
          break;
      }
    }

    typeChecker = (input: ValidationValue) => checkers.some((c) => c(input));
  }

  let formatChecker: ((input: string) => boolean) | null = null;
  if (format) {
    if (Object.hasOwn(FORMAT_CHECKERS, format)) {
      formatChecker = FORMAT_CHECKERS[format];
    } else {
      warn(`Property '${key}' has unknown format '${format}'. It will be ignored.`);
    }
  }

  if (propSchema.matchesPattern !== undefined && !matchesPattern) {
    warn(
      `Property '${key}' has an invalid 'matchesPattern' (expected a RegExp). It will be ignored.`
    );
  }

  return (path: string, value: ValidationValue, results: Result[]) => {
    if (typeChecker && !typeChecker(value))
      results.push({ key: path, value, success: false, error: 'Invalid type' });

    if (formatChecker && !formatChecker(value as string))
      results.push({ key: path, value, success: false, error: 'Invalid format' });

    if (minLength !== null && !isLengthValid(minLength, value, true))
      results.push({ key: path, value, success: false, error: 'Length too short' });

    if (maxLength !== null && !isLengthValid(maxLength, value, false))
      results.push({ key: path, value, success: false, error: 'Length too long' });

    if (minValue !== null && !((value as number) >= minValue))
      results.push({ key: path, value, success: false, error: 'Value too small' });

    if (maxValue !== null && !((value as number) <= maxValue))
      results.push({ key: path, value, success: false, error: 'Value too large' });

    if (matchesPattern) {
      // A global or sticky regex is stateful; reset it so repeated validations are
      // deterministic regardless of how the caller constructed the RegExp.
      matchesPattern.lastIndex = 0;
      if (!matchesPattern.test(value as string))
        results.push({ key: path, value, success: false, error: 'Pattern does not match' });
    }
  };
}

export class MikroValid {
  /**
   * Toggle to silence (suppress) non-critical messages, such as warnings.
   */
  private readonly isSilent: boolean;

  private metaCache = new WeakMap<object, SchemaMeta>();

  constructor(isSilent = false) {
    this.isSilent = isSilent;
  }

  private warn(message: string) {
    if (!this.isSilent) console.warn(message);
  }

  private getMeta(schemaNode: Record<string, any>): SchemaMeta {
    const cached = this.metaCache.get(schemaNode);
    if (cached) return cached;

    const isObjectNode = typeof schemaNode.type === 'string' || Array.isArray(schemaNode.type);

    const schemaKeys = Object.keys(schemaNode);
    const propKeys = schemaKeys.filter((key) => {
      if (key === 'required' || key === 'additionalProperties') return false;
      // When the node declares a `type`, the `type` key is schema metadata, not a data
      // key. A root properties node has no own string `type`, so a data key called
      // `type` there is still treated as a regular property.
      if (key === 'type' && isObjectNode) return false;
      return true;
    });

    const rawRequired = schemaNode.required;
    const requiredKeys: string[] = [];
    if (rawRequired !== undefined) {
      if (Array.isArray(rawRequired)) {
        for (const entry of rawRequired) {
          if (typeof entry === 'string') requiredKeys.push(entry);
          else this.warn(`Ignoring non-string entry in 'required' (got ${JSON.stringify(entry)}).`);
        }
      } else {
        this.warn(
          `Ignoring invalid 'required' (expected an array of strings, got '${typeof rawRequired}').`
        );
      }
    }

    const rawAdditionalProperties = schemaNode.additionalProperties;
    let additionalProperties = true;
    if (typeof rawAdditionalProperties === 'boolean')
      additionalProperties = rawAdditionalProperties;
    else if (rawAdditionalProperties !== undefined)
      this.warn(
        `Ignoring invalid 'additionalProperties' (expected a boolean, got '${typeof rawAdditionalProperties}').`
      );

    const propValidators: PropValidator[] = [];
    const propItems: (Record<string, any> | null)[] = [];
    const propItemsValidators: (PropValidator | null)[] = [];
    const propSchemas: (Record<string, any> | null)[] = [];

    for (const key of propKeys) {
      const normalized = normalizeSchemaNode(schemaNode[key], key, (msg) => this.warn(msg));
      propSchemas.push(normalized);
      propValidators.push(
        normalized ? compilePropValidator(normalized, key, (msg) => this.warn(msg)) : () => {}
      );
      const items = normalized?.items;
      const normalizedItems =
        items !== undefined
          ? normalizeSchemaNode(items, `${key}.items`, (msg) => this.warn(msg))
          : null;
      propItems.push(normalizedItems);
      propItemsValidators.push(
        normalizedItems
          ? compilePropValidator(normalizedItems, `${key}.items`, (msg) => this.warn(msg))
          : null
      );
    }

    const meta: SchemaMeta = {
      propKeys,
      requiredKeys,
      hasRequired: requiredKeys.length > 0,
      additionalProperties,
      schemaKeySet: new Set(schemaKeys),
      propValidators,
      propItems,
      propItemsValidators,
      propSchemas
    };
    this.metaCache.set(schemaNode, meta);
    return meta;
  }

  /**
   * @description MikroValid is a lightweight validator
   * that works both on the client and server.
   *
   * Provide a JSON object schema and your input and MikroValid
   * takes care of the rest.
   *
   * @example
   * import { MikroValid } from 'mikrovalid';
   *
   * const mikrovalid = new MikroValid();
   *
   * const schema = {
   *   properties: {
   *     personal: {
   *       name: { type: 'string' },
   *       required: ['name']
   *     },
   *     work: {
   *       office: { type: 'string' },
   *       currency: { type: 'string' },
   *       salary: { type: 'number' },
   *       required: ['office']
   *     },
   *     required: ['personal', 'work']
   *   }
   * };
   *
   * const input = {
   *   personal: {
   *     name: 'Sam Person'
   *   },
   *   work: {
   *     office: 'London',
   *     currency: 'GBP',
   *     salary: 10000
   *   }
   * };
   *
   * const { success, errors } = mikrovalid.test(schema, input);
   *
   * console.log('Was the test successful?', success);
   */
  public test<Schema extends { properties: any }>(
    schema: Schema & RootDefinition<Schema>,
    input: Record<string, any>
  ) {
    if (!input) throw new Error('Missing input!');

    const results: Result[] = [];
    const errors: ValidationError[] = [];
    this.validate(schema.properties, input, results, errors, '');

    if (errors.length === 0) {
      const failed: Result[] = [];
      for (let i = 0; i < results.length; i++) {
        if (!results[i].success) failed.push(results[i]);
      }
      if (failed.length === 0) return { errors: EMPTY_ERRORS, success: true };
      return { errors: failed as ValidationError[], success: false };
    }

    const aggregatedErrors = this.compileErrors(results, errors);

    return {
      errors: aggregatedErrors,
      success: aggregatedErrors.length === 0
    };
  }

  /**
   * @description Aggregate errors into a flat array.
   */
  private compileErrors(results: Result[], errors: ValidationError[]): ValidationError[] {
    const resultErrors = results.filter((result: Result) => result.success === false);
    return errors.concat(resultErrors);
  }

  /**
   * @description This is the main recursive loop that checks
   * all fields/properties and any nested objects.
   */
  private validate(
    schema: unknown,
    input: Record<string, any>,
    results: Result[],
    errors: ValidationError[],
    path: string
  ) {
    const normalized = normalizeSchemaNode(schema, '(schema)', (msg) => this.warn(msg));
    if (!normalized) return { results, errors };

    const meta = this.getMeta(normalized);

    if (meta.hasRequired) {
      errors = this.checkForRequiredKeysErrors(meta.requiredKeys, input, errors);
    }
    if (!meta.additionalProperties) {
      errors = this.checkForDisallowedProperties(input, meta.schemaKeySet, errors, path);
    }

    const propKeys = meta.propKeys;
    const len = propKeys.length;

    for (let i = 0; i < len; i++) {
      const key = propKeys[i];
      const inputKey: ValidationValue = input[key];

      // Undefined or null values are treated as absent. The `required` check (above) is
      // responsible for reporting them when the property is required.
      if (!isDefined(inputKey)) continue;

      const childPath = path ? `${path}.${key}` : key;
      const validator = meta.propValidators[i];
      const childSchema = meta.propSchemas[i];

      validator(childPath, inputKey, results);

      if (Array.isArray(inputKey)) {
        const itemsValidator = meta.propItemsValidators[i];
        if (meta.propItems[i] && itemsValidator) {
          for (const arrayItem of inputKey as unknown[]) {
            itemsValidator(childPath, arrayItem as ValidationValue, results);
          }
        }
      } else if (isPlainObject(inputKey) && isPlainObject(childSchema)) {
        this.validate(
          childSchema as Record<string, any>,
          inputKey as Record<string, any>,
          results,
          errors,
          childPath
        );
      }
    }

    return { results, errors };
  }

  /**
   * @description Checks if there are required keys and adds errors if needed.
   */
  private checkForRequiredKeysErrors(
    requiredKeys: string[],
    input: Record<string, any>,
    errors: ValidationError[]
  ) {
    const missingKeys: string[] = [];
    for (const key of requiredKeys) {
      if (!Object.hasOwn(input, key) || !isDefined(input[key])) missingKeys.push(key);
    }

    if (missingKeys.length > 0) {
      errors.push({
        key: '',
        value: input,
        success: false,
        error: `Missing the required key: '${missingKeys.join(', ')}'!`
      });
    }

    return errors;
  }

  /**
   * @description Checks if there are disallowed properties and adds errors if needed.
   */
  private checkForDisallowedProperties(
    input: Record<string, any>,
    propertyKeys: Set<string>,
    errors: ValidationError[],
    path: string
  ) {
    const additionals: string[] = [];
    for (const key of Object.keys(input)) {
      // Nullish values are treated as absent, consistent with the rest of the validator.
      if (!isDefined(input[key])) continue;
      if (!propertyKeys.has(key)) additionals.push(key);
    }

    if (additionals.length > 0)
      errors.push({
        key: path,
        value: additionals,
        success: false,
        error: `Has additional (disallowed) properties: '${additionals.join(', ')}'!`
      });

    return errors;
  }

  /**
   * @description Generates a functional validation schema from the provided input.
   *
   * Supports plain objects and arrays only. `null` and `undefined` values are skipped
   * (they are indistinguishable from missing data to the validator). Values of types that
   * have no corresponding schema type (e.g. bigint, symbol, functions) are kept as
   * unconstrained properties and a warning is emitted.
   *
   * @example
   * import { MikroValid } from 'mikrovalid';
   *
   * const mikrovalid = new MikroValid();
   *
   * const input = {
   *   personal: {
   *     name: 'Sam Person'
   *   },
   *   work: {
   *     office: 'London',
   *     currency: 'GBP',
   *     salary: 10000
   *   }
   * };
   *
   * mikrovalid.schemaFrom(input);
   */
  public schemaFrom(input: any): ValidationSchema {
    if (!isPlainObject(input)) throw new TypeError('schemaFrom expects a plain object input.');

    const schema: ValidationSchema = {
      properties: {
        additionalProperties: false,
        required: []
      }
    };

    const properties = schema.properties as Record<string, any>;

    for (const key of Object.keys(input)) {
      const value = input[key];

      // Nullish values are treated as absent by the validator, so they are skipped here as
      // well to keep generated schemas round-trip safe.
      if (value === null || value === undefined) {
        this.warn(`Skipping '${key}' as it has a ${value === null ? 'null' : 'undefined'} value.`);
        continue;
      }

      properties.required.push(key);

      if (ROOT_RESERVED_KEYS.has(key)) {
        this.warnSkippedProperty(key);
        continue;
      }

      properties[key] = this.generateValueSchema(value, key);
    }

    return schema;
  }

  private generateValueSchema(value: unknown, key: string): ValidationSchema {
    if (Array.isArray(value)) return this.generateArraySchema(value);
    if (isPlainObject(value)) return this.generateNestedObjectSchema(value);
    return this.generatePropertySchema(value, key) as unknown as ValidationSchema;
  }

  private generateArraySchema(array: unknown[]): ValidationSchema {
    const schema: Record<string, any> = { type: 'array' };
    const cleanedArray = array.filter((element) => element != null);

    if (cleanedArray.length > 0) {
      const firstElement = cleanedArray[0];

      const allOfSameType = cleanedArray.every((element) => typeof element === typeof firstElement);

      if (allOfSameType) {
        if (Array.isArray(firstElement)) {
          schema.items = this.generateArraySchema(firstElement);
        } else if (isPlainObject(firstElement)) {
          schema.items = this.generateNestedObjectSchema(firstElement as Record<string, any>);
        } else {
          const items = this.generatePropertySchema(firstElement, '(array item)');
          if (items.type === 'string' && cleanedArray.some((element) => element === ''))
            delete items.minLength;
          schema.items = items;
        }
      } else if (!this.isSilent) {
        console.warn(
          'All elements in array are not of the same type. Unable to generate a schema for these elements.'
        );
      }
    }

    return schema as ValidationSchema;
  }

  private generateNestedObjectSchema(input: Record<string, any>): ValidationSchema {
    const schema: Record<string, any> = {
      type: 'object',
      additionalProperties: false,
      required: []
    };

    for (const key of Object.keys(input)) {
      const value = input[key];

      if (value === null || value === undefined) {
        this.warn(`Skipping '${key}' as it has a ${value === null ? 'null' : 'undefined'} value.`);
        continue;
      }

      schema.required.push(key);

      if (NODE_RESERVED_KEYS.has(key)) {
        this.warnSkippedProperty(key);
        continue;
      }

      schema[key] = this.generateValueSchema(value, key);
    }

    return schema as ValidationSchema;
  }

  private generatePropertySchema(value: unknown, key: string): PropertySchema {
    const type: string = typeof value;

    switch (type) {
      case 'string': {
        const schema: Record<string, any> = { type };
        if (value !== '') schema.minLength = 1;
        return schema as PropertySchema;
      }
      case 'number':
      case 'boolean':
        return { type };
      default:
        // No matching schema type exists for this value (e.g. bigint, symbol, function).
        // Keep the property unconstrained instead of generating a schema that can never
        // pass, and tell the caller about it.
        this.warn(
          `Property '${key}' has an unsupported type '${type}'. It will be unconstrained in the generated schema.`
        );
        return {} as PropertySchema;
    }
  }

  /**
   * @description The flat schema format only holds one value per key, so
   * input properties that collide with reserved schema keywords keep their
   * metadata meaning and cannot be type-constrained in generated schemas.
   */
  private warnSkippedProperty(key: string) {
    if (!this.isSilent)
      console.warn(
        `Property '${key}' collides with a reserved schema keyword and will not be type-constrained.`
      );
  }
}
