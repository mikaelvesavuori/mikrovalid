import { describe, expect, it, test } from 'vitest';

import { MikroValid } from '../src/domain/MikroValid.js';
import type { ValidationTypes } from '../src/interfaces/MikroValid.js';

const mikrovalid = new MikroValid(true);

/**
 * POSITIVE TESTS
 */
describe('Settings', () => {
  test('It should set silent mode', () => {
    let warnCalled = false;
    const originalWarn = console.warn;

    try {
      console.warn = () => (warnCalled = true);

      new MikroValid(true).test(
        {
          properties: {
            field: {
              type: 'unknownType'
            }
          }
        } as any,
        {
          field: 'something'
        }
      );

      expect(warnCalled).toBe(false);
    } finally {
      console.warn = originalWarn;
    }
  });

  test('It should emit warning messages', () => {
    let warnCalled = true;
    const originalWarn = console.warn;

    try {
      console.warn = () => (warnCalled = false);

      new MikroValid(false).test(
        {
          properties: {
            field: {
              type: 'unknownType'
            }
          }
        } as any,
        {
          field: 'something'
        }
      );

      expect(warnCalled).toBe(false);
    } finally {
      console.warn = originalWarn;
    }
  });
});

describe('String validation', () => {
  test('It should validate a string', () => {
    const expected = true;
    const { success } = mikrovalid.test(
      {
        properties: {
          username: {
            type: 'string'
          }
        }
      },
      {
        username: 'Sam Person'
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should invalidate a string that is too long', () => {
    const expected = false;
    const { success } = mikrovalid.test(
      {
        properties: {
          username: {
            type: 'string',
            maxLength: 2
          }
        }
      },
      {
        username: 'SamPerson'
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should invalidate a string that is too short', () => {
    const expected = false;
    const { success } = mikrovalid.test(
      {
        properties: {
          username: {
            type: 'string',
            minLength: 20
          }
        }
      },
      {
        username: 'SamPerson'
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should not validate an empty string when using matchesPattern', () => {
    const expected = false;
    const { success } = mikrovalid.test(
      {
        properties: {
          thing: {
            type: 'string',
            matchesPattern: /^(something)$/
          }
        }
      },
      {
        thing: ''
      }
    );

    expect(success).toMatchObject(expected);
  });
});

describe('Numeric validation', () => {
  test('It should validate a number', () => {
    const expected = true;
    const { success } = mikrovalid.test(
      {
        properties: {
          phone: {
            type: 'number'
          }
        }
      },
      {
        phone: 7012312300
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should validate a number that is too small', () => {
    const expected = false;
    const { success } = mikrovalid.test(
      {
        properties: {
          phone: {
            type: 'number',
            minValue: 1000
          }
        }
      },
      {
        phone: 999
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should validate a number that is too big', () => {
    const expected = false;
    const { success } = mikrovalid.test(
      {
        properties: {
          phone: {
            type: 'number',
            maxValue: 10
          }
        }
      },
      {
        phone: 999
      }
    );

    expect(success).toMatchObject(expected);
  });
});

describe('Array validation', () => {
  test('It should validate an array', () => {
    const expected = true;
    const { success } = mikrovalid.test(
      {
        properties: {
          fruits: {
            type: 'array'
          }
        }
      },
      {
        fruits: ['banana', 'apple', 'orange']
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should validate an array containing numbers', () => {
    const expected = true;
    const { success } = mikrovalid.test(
      {
        properties: {
          payments: {
            type: 'array',
            items: {
              type: 'number'
            }
          }
        }
      },
      {
        payments: [1000, 700, 540]
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should validate an array containing objects', () => {
    const expected = true;
    const { success } = mikrovalid.test(
      {
        properties: {
          books: {
            type: 'array',
            items: {
              type: 'object'
            }
          }
        }
      },
      {
        books: [{ author: 'Cormac McCarthy' }, { author: 'William Blake' }]
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should invalidate an array that should only contain numbers', () => {
    const expected = false;
    const { success } = mikrovalid.test(
      {
        properties: {
          payments: {
            type: 'array',
            items: {
              type: 'number'
            }
          }
        }
      },
      {
        payments: ['1000', 700, 540]
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should invalidate an array that is too long', () => {
    const expected = false;
    const { success } = mikrovalid.test(
      {
        properties: {
          fruits: {
            type: 'array',
            maxLength: 2
          }
        }
      },
      {
        fruits: ['banana', 'apple', 'orange']
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should invalidate an array that is too short', () => {
    const expected = false;
    const { success } = mikrovalid.test(
      {
        properties: {
          fruits: {
            type: 'array',
            minLength: 4
          }
        }
      },
      {
        fruits: ['banana', 'apple', 'orange']
      }
    );

    expect(success).toMatchObject(expected);
  });
});

describe('Object validation', () => {
  test('It should validate an object', () => {
    const expected = true;
    const { success } = mikrovalid.test(
      {
        properties: {
          boxes: {
            type: 'object'
          }
        }
      },
      {
        boxes: {}
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should validate a nested object', () => {
    const expected = true;
    const { success } = mikrovalid.test(
      {
        properties: {
          boxes: {
            type: 'object',
            box: {
              type: 'string'
            }
          },
          required: ['boxes']
        }
      },
      {
        boxes: { box: 'stuff' }
      }
    );

    expect(success).toMatchObject(expected);
  });
});

describe('Optional handling', () => {
  test('It should skip checking for required properties nested in non-existing optional properties', () => {
    const expected = true;
    const { success } = mikrovalid.test(
      {
        properties: {
          id: { type: 'string' },
          contextId: { type: 'string' },
          coordinates: {
            x: { type: 'number' },
            y: { type: 'number' },
            type: 'object',
            required: ['x', 'y']
          },
          required: ['id', 'contextId']
        }
      },
      {
        id: 'some_id',
        contextId: 'some_id'
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should validate an input that only uses required (not optional) properties', () => {
    const expected = true;

    const schema: any = {
      properties: {
        url: {
          type: 'string'
        },
        requestMethod: {
          type: 'string',
          matchesPattern: /^(GET|POST|PUT|PATCH|DELETE)$/
        },
        authentication: {
          type: 'object',
          authType: {
            type: 'string',
            matchesPattern: /^(header|queryparam|oauth)$/
          },
          additionalProperties: false
        },
        headers: {
          type: 'object'
        },
        queryParams: {
          type: 'object'
        },
        required: ['url', 'requestMethod'],
        additionalProperties: false
      }
    };

    const input = {
      url: 'https://ajwh82hd.asdf.xyz',
      requestMethod: 'POST'
    };

    const { success } = mikrovalid.test(schema, input);

    expect(success).toMatchObject(expected);
  });

  test('It should invalidate a partial failure (invalid optional property)', () => {
    const expected = false;

    const schema: any = {
      properties: {
        url: {
          type: 'string'
        },
        requestMethod: {
          type: 'string',
          matchesPattern: /^(GET|POST|PUT|PATCH|DELETE)$/
        },
        queryParams: {
          type: 'object'
        },
        required: ['url'],
        additionalProperties: false
      }
    };

    const input = {
      url: 'https://ajwh82hd.asdf.xyz',
      requestMethod: 'POST',
      queryParams: 'not an object'
    };

    const { success } = mikrovalid.test(schema, input);

    expect(success).toMatchObject(expected);
  });

  test('It should validate an input with additional properties that are allowed', () => {
    const expected = true;
    const { success } = mikrovalid.test(
      {
        properties: {
          first: {
            type: 'string'
          },
          second: {
            type: 'string'
          },
          third: {
            type: 'string'
          },
          additionalProperties: true
        }
      },
      {
        first: 'the first',
        second: 'the first',
        third: 'the third',
        fourth: 'the fourth'
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should invalidate an input with additional properties that are disallowed', () => {
    const expected = false;
    const { success } = mikrovalid.test(
      {
        properties: {
          first: {
            type: 'string'
          },
          second: {
            type: 'string'
          },
          third: {
            type: 'string'
          },
          additionalProperties: false
        }
      },
      {
        first: 'the first',
        second: 'the first',
        third: 'the third',
        fourth: 'the fourth'
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should invalidate an input with additional properties that are disallowed in a nested object', () => {
    const expected = false;
    const { success } = mikrovalid.test(
      {
        properties: {
          blip: {
            type: 'string'
          },
          inside: {
            type: 'object',
            thing: {
              type: 'string'
            },
            additionalProperties: false
          }
        }
      },
      {
        blip: 123,
        inside: {
          thing: 'scary monster',
          somethingElse: '...?'
        }
      }
    );

    expect(success).toMatchObject(expected);
  });
});

describe('Multiple invalidation', () => {
  test('It should invalidate multiple errors separately', () => {
    const expected = [
      {
        key: '',
        value: { first: 1, third: 3 },
        success: false,
        error: "Missing the required key: 'second'!"
      },
      { key: 'box.first', value: 1, success: false, error: 'Invalid type' },
      { key: 'box.third', value: 3, success: false, error: 'Invalid type' }
    ];

    const { errors } = mikrovalid.test(
      {
        properties: {
          box: {
            type: 'object',
            first: {
              type: 'string'
            },
            second: {
              type: 'string'
            },
            third: {
              type: 'string'
            },
            required: ['first', 'second', 'third']
          },
          required: ['box']
        }
      },
      { box: { first: 1, third: 3 } }
    );

    expect(errors).toMatchObject(expected);
  });

  test('It should output individual validation errors for each failure, even if they are at the same key', () => {
    const expected = [
      {
        key: 'details.name.fullName',
        value: 'Sam',
        success: false,
        error: 'Length too short'
      },
      {
        key: 'details.name.fullName',
        value: 'Sam',
        success: false,
        error: 'Pattern does not match'
      }
    ];

    const mikrovalid = new MikroValid(false);
    const { success, errors } = mikrovalid.test(
      {
        properties: {
          details: {
            type: 'object',
            name: {
              type: 'object',
              fullName: {
                type: 'string',
                minLength: 10,
                matchesPattern: /^(Harry Mason)$/
              },
              required: ['fullName']
            }
          }
        }
      },
      {
        details: {
          name: {
            fullName: 'Sam'
          }
        }
      }
    );

    expect(success).toBe(false);
    expect(errors).toMatchObject(expected);
  });
});

describe('Other handling', () => {
  test('It should correctly output the full property path of errors', () => {
    const expected = [
      { key: 'age', value: '26', success: false, error: 'Invalid type' },
      { key: 'preferences.doodad', value: {}, success: false, error: 'Invalid type' },
      {
        key: 'preferences.things',
        value: [1, '2', 3],
        success: false,
        error: 'Length too short'
      },
      { key: 'preferences.things', value: 1, success: false, error: 'Invalid type' },
      { key: 'preferences.things', value: 3, success: false, error: 'Invalid type' },
      {
        key: 'details.name.fullName',
        value: 'Sam',
        success: false,
        error: 'Length too short'
      },
      {
        key: 'address.street',
        value: 123,
        success: false,
        error: 'Invalid type'
      },
      {
        key: 'address.city',
        value: 123,
        success: false,
        error: 'Invalid type'
      }
    ];

    const mikrovalid = new MikroValid(false);
    const { success, errors } = mikrovalid.test(
      {
        properties: {
          age: {
            type: 'number'
          },
          preferences: {
            type: 'object',
            doodad: {
              type: 'string'
            },
            things: {
              type: 'array',
              minLength: 5,
              items: {
                type: 'string'
              }
            }
          },
          details: {
            type: 'object',
            name: {
              type: 'object',
              fullName: {
                type: 'string',
                minLength: 10
              },
              required: ['fullName']
            }
          },
          address: {
            type: 'object',
            street: {
              type: 'string'
            },
            city: {
              type: 'string'
            }
          }
        }
      },
      {
        age: '26',
        preferences: { doodad: {}, things: [1, '2', 3] },
        details: {
          name: {
            fullName: 'Sam'
          }
        },
        address: {
          street: 123,
          city: 123
        }
      }
    );

    expect(success).toBe(false);
    expect(errors).toMatchObject(expected);
  });

  test('It should handle undefined values for required keys', () => {
    const schema = {
      properties: {
        domain: { type: 'string' },
        system: { type: 'string' },
        service: { type: 'string' },
        tags: { type: 'array' },
        custom: { type: 'object' },
        required: [
          'eventName',
          'domain',
          'system',
          'service',
          'version',
          'id',
          'timestamp',
          'timestampHuman',
          'region',
          'runtime',
          'functionName',
          'functionMemorySize'
        ],
        additionalProperties: false,
        version: { type: 'number' },
        correlationId: { type: 'string' },
        error: { type: 'boolean' },
        id: { type: 'string' },
        timestamp: { type: 'string' },
        timestampHuman: { type: 'string' },
        region: { type: 'string' },
        runtime: { type: 'string' },
        functionName: { type: 'string' },
        functionMemorySize: { type: 'string' },
        eventName: {
          type: 'string',
          matchesPattern:
            /^(AccountCreated|AccountDeleted|AppCreated|AppDeployed|AppPublished|AppUpdated|AppUnpublished|AppDeleted|ContextCreated|ContextDeleted|DatasetCreated|DatasetDeleted|DatasetHeadersUpdated|DatasetItemCreated|DatasetItemDeleted|DatasetItemUpdated|FacetCreated|FacetDeleted|FacetUpdated|FlowCreated|FlowDeployed|FlowPublished|FlowUpdated|FlowUnpublished|FlowDeleted|StatusUpdated)$/
        }
      }
    };

    const inputItem = {
      custom: {},
      domain: undefined,
      error: false,
      eventName: 'DatasetCreated',
      functionMemorySize: '1024',
      functionName: 'MyFunction',
      id: '9256d93c-8974-4815-be20-45f9f06f0f4f',
      region: 'eu-north-1',
      runtime: 'nodejs20.x',
      service: undefined,
      system: undefined,
      tags: [],
      timestamp: '1720609599756',
      timestampHuman: '2024-07-10T11:06:39.756Z',
      version: undefined
    };

    const { success, errors } = mikrovalid.test(schema as any, inputItem);

    expect(success).toBe(false);
    expect(errors[0].error).toBe("Missing the required key: 'domain, system, service, version'!");
  });

  test('It should not treat 0 (zero) as an undefined value for a required key', () => {
    const { success } = mikrovalid.test(
      {
        properties: {
          position: { type: 'number' },
          required: ['position']
        }
      } as any,
      {
        position: 0
      }
    );

    expect(success).toBe(true);
  });
});

/**
 * TYPES
 */

describe('Multiple type validation tests', () => {
  const inputs = ['Hello world', true, false, 128973.212, 42, 2, {}, []];

  inputs.forEach((input) => {
    it(`It should validate an input that has the correct type for input: ${input} `, () => {
      const type: ValidationTypes = ['string', 'boolean', 'number', 'object', 'array'];
      const expected = true;
      const { success } = mikrovalid.test(
        {
          properties: {
            property: {
              type: type
            }
          }
        },
        {
          property: input
        }
      );
      expect(success).toBe(expected);
    });
  });
});

describe('Unknown type handling', () => {
  test('It should invalidate an input with an unknown type', () => {
    const { success } = mikrovalid.test(
      {
        properties: {
          field: {
            type: 'unknownType' as any
          }
        }
      } as any,
      { field: 'something' }
    );
    expect(success).toBe(false);
  });

  test('It should handle a property with a non-object schema value and defined input', () => {
    const { success } = mikrovalid.test(
      {
        properties: {
          something: 'number' as any
        }
      } as any,
      { something: 42 }
    );
    expect(success).toBe(true);
  });

  test('It should invalidate inner array items with an unknown type', () => {
    const { success } = mikrovalid.test(
      {
        properties: {
          data: {
            type: 'object',
            items: {
              type: 'array',
              items: { type: 'unknownType' as any }
            }
          }
        }
      } as any,
      { data: { items: [[1], [2]] } }
    );
    expect(success).toBe(false);
  });

  test('It should validate inner array items with a single (non-array) type via fallback path', () => {
    const { success } = mikrovalid.test(
      {
        properties: {
          data: {
            type: 'object',
            values: {
              type: 'array',
              items: { type: 'number' }
            }
          }
        }
      } as any,
      { data: { values: [1, 2, 3] } }
    );
    expect(success).toBe(true);
  });
});

describe('Multiple type invalidation tests', () => {
  const inputs = ['Hello world', `Yo hi wazzap`, true, false, {}, []];

  inputs.forEach((input) => {
    it(`It should invalidate an input that has an incorrect type for input: ${input} `, () => {
      const type: ValidationTypes = ['number'];
      const expected = false;
      const { success } = mikrovalid.test(
        {
          properties: {
            property: {
              type: type
            }
          }
        },
        {
          property: input
        }
      );
      expect(success).toBe(expected);
    });
  });
});

describe('String validation tests', () => {
  const inputs = [
    '',
    'string',
    String('boxed'),
    `template`,
    '😄',
    '\uD801\uDC00',
    String.raw`C: \Folder\folder\file.html`
  ];

  inputs.forEach((input) => {
    it(`It should validate a string that has the correct type for input: ${input} `, () => {
      const type = 'string';
      const expected = true;
      const { success } = mikrovalid.test(
        {
          properties: {
            property: {
              type: type
            }
          }
        },
        {
          property: input
        }
      );
      expect(success).toBe(expected);
    });
  });
});

describe('String invalidation tests', () => {
  const inputs = [
    -1,
    1,
    new Date(),
    Infinity,
    new Set(),
    new Map(),
    () => {},
    { [Symbol.toStringTag]: 'Empty Object' },
    { [Symbol.toStringTag]: 'Object with value', property: 'value' }
  ];

  inputs.forEach((input) => {
    it(`It should invalidate a string that has the incorrect type for input: ${input} `, () => {
      const type = 'string';
      const expected = false;
      const { success } = mikrovalid.test(
        {
          properties: {
            property: {
              type: type
            }
          }
        },
        {
          property: input
        }
      );
      expect(success).toBe(expected);
    });
  });
});

describe('Number validation tests', () => {
  const inputs = [
    -1,
    1,
    Infinity,
    -Infinity,
    0.1,
    2.0,
    Number.MAX_SAFE_INTEGER,
    Number.MAX_VALUE,
    Number.MIN_VALUE,
    Number(3)
  ];

  inputs.forEach((input) => {
    it(`It should validate a number that has the correct type for input: ${input} `, () => {
      const type = 'number';
      const expected = true;
      const { success } = mikrovalid.test(
        {
          properties: {
            property: {
              type: type
            }
          }
        },
        {
          property: input
        }
      );
      expect(success).toBe(expected);
    });
  });
});

describe('Number invalidation tests', () => {
  const inputs = [
    'string',
    new Date(),
    new Set(),
    new Map(),
    () => {},
    { [Symbol.toStringTag]: 'Empty Object' },
    { [Symbol.toStringTag]: 'Object with value', property: 'value' }
  ];

  inputs.forEach((input) => {
    it(`It should invalidate a number that has the incorrect type for input: ${input} `, () => {
      const type = 'number';
      const expected = false;
      const { success } = mikrovalid.test(
        {
          properties: {
            property: {
              type: type
            }
          }
        },
        {
          property: input
        }
      );
      expect(success).toBe(expected);
    });
  });
});

describe('Boolean validation tests', () => {
  const inputs = [true, false];

  inputs.forEach((input) => {
    it(`It should validate a boolean that has the correct type for input: ${input} `, () => {
      const type = 'boolean';
      const expected = true;
      const { success } = mikrovalid.test(
        {
          properties: {
            property: {
              type: type
            }
          }
        },
        {
          property: input
        }
      );
      expect(success).toBe(expected);
    });
  });
});

describe('Boolean invalidation tests', () => {
  const inputs = [
    `"false"`,
    { [Symbol.toStringTag]: 'Empty Object' },
    { [Symbol.toStringTag]: 'Object with value', property: 'value' }
  ];

  inputs.forEach((input) => {
    it(`It should invalidate a boolean that has the incorrect type for input: ${input} `, () => {
      const type = 'boolean';
      const expected = false;
      const { success } = mikrovalid.test(
        {
          properties: {
            property: {
              type: type
            }
          }
        },
        {
          property: input
        }
      );
      expect(success).toBe(expected);
    });
  });
});

describe('Object validation tests', () => {
  const inputs = [{ something: 'Object with value', property: 'value' }];

  inputs.forEach((input) => {
    it(`It should validate an object that has the correct type for input: ${input} `, () => {
      const type = 'object';
      const expected = true;
      const { success } = mikrovalid.test(
        {
          properties: {
            property: {
              type: type
            }
          }
        },
        {
          property: input
        }
      );
      expect(success).toBe(expected);
    });
  });
});

describe('Object invalidation tests', () => {
  const inputs = ['string', Infinity, new Date(), new Map(), new Set(), [], function noop() {}];

  inputs.forEach((input) => {
    it(`It should invalidate an object that has the incorrect type for input: ${input} `, () => {
      const type = 'object';
      const expected = false;
      const { success } = mikrovalid.test(
        {
          properties: {
            property: {
              type: type
            }
          }
        },
        {
          property: input
        }
      );
      expect(success).toBe(expected);
    });
  });
});

describe('Array validation tests', () => {
  const inputs = [[{ property: 'value' }], [], [''], Array({ length: undefined })];

  inputs.forEach((input) => {
    it(`It should validate an object that has the correct type for input: ${input} `, () => {
      const type = 'array';
      const expected = true;
      const { success } = mikrovalid.test(
        {
          properties: {
            property: {
              type: type
            }
          }
        },
        {
          property: input
        }
      );
      expect(success).toBe(expected);
    });
  });
});

describe('Array invalidation tests', () => {
  const inputs = ['[]', {}, { length: 1 }, [].keys(), new Set(), new Map()];

  inputs.forEach((input) => {
    it(`It should invalidate an object that has the incorrect type for input: ${input} `, () => {
      const type = 'array';
      const expected = false;
      const { success } = mikrovalid.test(
        {
          properties: {
            property: {
              type: type
            }
          }
        },
        {
          property: input
        }
      );
      expect(success).toBe(expected);
    });
  });
});

/**
 * FORMATS
 */

describe('Format handling', () => {
  test('It should validate a string that has an alphanumeric format', () => {
    const expected = true;
    const { success } = mikrovalid.test(
      {
        properties: {
          username: {
            type: 'string',
            format: 'alphanumeric'
          }
        }
      },
      {
        username: 'SamPerson'
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should invalidate a string that does not have an alphanumeric format', () => {
    const expected = false;
    const { success } = mikrovalid.test(
      {
        properties: {
          username: {
            type: 'string',
            format: 'alphanumeric'
          }
        }
      },
      {
        username: 'aslkjd92 10820918'
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should validate a string that has a numeric format', () => {
    const expected = true;
    const { success } = mikrovalid.test(
      {
        properties: {
          phone: {
            type: 'string',
            format: 'numeric'
          }
        }
      },
      {
        phone: '123'
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should invalidate a string that does not have a numeric format', () => {
    const expected = false;
    const { success } = mikrovalid.test(
      {
        properties: {
          phone: {
            type: 'string',
            format: 'numeric'
          }
        }
      },
      {
        phone: '123x'
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should validate a string that has an email format', () => {
    const expected = true;
    const { success } = mikrovalid.test(
      {
        properties: {
          email: {
            type: 'string',
            format: 'email'
          }
        }
      },
      {
        email: 'asdf@asdf.xyz'
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should invalidate a string that does not have an email format', () => {
    const expected = false;
    const { success } = mikrovalid.test(
      {
        properties: {
          email: {
            type: 'string',
            format: 'email'
          }
        }
      },
      {
        email: 'asdf@'
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should validate a string that has a date format', () => {
    const expected = true;
    const { success } = mikrovalid.test(
      {
        properties: {
          date: {
            type: 'string',
            format: 'date'
          }
        }
      },
      {
        date: '2024-01-01'
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should invalidate a string that does not have a date format', () => {
    const expected = false;
    const { success } = mikrovalid.test(
      {
        properties: {
          date: {
            type: 'string',
            format: 'date'
          }
        }
      },
      {
        date: '20240101'
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should validate a string that has a URL format', () => {
    const expected = true;
    const { success } = mikrovalid.test(
      {
        properties: {
          website: {
            type: 'string',
            format: 'url'
          }
        }
      },
      {
        website: 'https://asdf.xyz'
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should invalidate a string that does not have a URL format', () => {
    const expected = false;
    const { success } = mikrovalid.test(
      {
        properties: {
          website: {
            type: 'string',
            format: 'url'
          }
        }
      },
      {
        website: 'asdf.xyz'
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should validate a string that has a hex color format', () => {
    const expected = true;
    const { success } = mikrovalid.test(
      {
        properties: {
          hex: {
            type: 'string',
            format: 'hexColor'
          }
        }
      },
      {
        hex: '#ff00ff'
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should invalidate a string that does not have a hex color format', () => {
    const expected = false;
    const { success } = mikrovalid.test(
      {
        properties: {
          hex: {
            type: 'string',
            format: 'hexColor'
          }
        }
      },
      {
        hex: '255, 255, 255'
      }
    );

    expect(success).toMatchObject(expected);
  });
});

/**
 * COMPONENTS AND MORE COMPLEX OBJECTS
 */

describe('Complex objects', () => {
  test('It should validate a Flow Component', () => {
    const expected = true;
    const { success } = mikrovalid.test(
      {
        properties: {
          component: {
            type: 'string',
            matchesPattern: /^(function|queue|storage|event)$/
          },
          memory: {
            type: 'number',
            minValue: 128,
            maxValue: 3008
          },
          architecture: {
            type: 'string',
            matchesPattern: /^(arm|x86)$/
          },
          runtime: {
            type: 'string',
            matchesPattern: /^(nodejs20|python3\.7)$/
          },
          code: {
            type: 'string'
          },
          required: ['component', 'memory', 'architecture', 'runtime', 'code']
        }
      },
      {
        component: 'function',
        memory: 512,
        architecture: 'arm',
        runtime: 'nodejs20',
        code: "export async function handler(event, context) { return { statusCode: 200, body: JSON.stringify('Hello world!') } }"
      }
    );

    expect(success).toMatchObject(expected);
  });

  test('It should validate an App Component', () => {
    const expected = true;
    const { success } = mikrovalid.test(
      {
        properties: {
          component: {
            type: 'string',
            matchesPattern: /^(list|button|text|image|dropdown)$/
          },
          name: {
            type: 'string',
            minLength: 3,
            maxLength: 50
          },
          imageSource: {
            type: 'string',
            matchesPattern: /^(online|local)$/
          },
          url: {
            type: 'string',
            minLength: 5,
            maxLength: 120
          },
          altText: {
            type: 'string',
            minLength: 1,
            maxLength: 200
          },
          required: ['component', 'name', 'imageSource', 'url', 'altText']
        }
      },
      {
        component: 'image',
        name: 'My image',
        imageSource: 'online',
        url: 'https://something.online.com/alkfjo3iu3.jpg',
        altText: 'A picture of something'
      }
    );

    expect(success).toMatchObject(expected);
  });
});

describe('Demo', () => {
  test('It should work with the demo example', () => {
    const { success } = mikrovalid.test(
      {
        properties: {
          personal: {
            type: 'object',
            name: { type: 'string' },
            required: ['name']
          },
          work: {
            type: 'object',
            office: { type: 'string' },
            currency: { type: 'string' },
            salary: { type: 'number' },
            required: ['office']
          },
          required: ['personal', 'work']
        }
      },
      {
        personal: {
          name: 'Sam Person'
        },
        work: {
          office: 'London',
          currency: 'GBP',
          salary: 10000
        }
      }
    );

    expect(success).toBe(true);
  });

  test('It should cache schema metadata across calls with the same schema object', () => {
    const schema = {
      properties: {
        name: { type: 'string' },
        age: { type: 'number' },
        required: ['name']
      }
    };
    const input = { name: 'Sam', age: 30 };

    const result1 = mikrovalid.test(schema as any, input);
    const result2 = mikrovalid.test(schema as any, input);

    expect(result1.success).toBe(true);
    expect(result2.success).toBe(true);
  });

  test('It should validate inner array items of various types within nested objects', () => {
    const { success } = mikrovalid.test(
      {
        properties: {
          data: {
            type: 'object',
            booleans: {
              type: 'array',
              items: { type: 'boolean' }
            },
            objects: {
              type: 'array',
              items: { type: 'object' }
            },
            emails: {
              type: 'array',
              items: { type: 'string', format: 'email' }
            },
            alphanumerics: {
              type: 'array',
              items: { type: 'string', format: 'alphanumeric' }
            },
            numerics: {
              type: 'array',
              items: { type: 'string', format: 'numeric' }
            },
            dates: {
              type: 'array',
              items: { type: 'string', format: 'date' }
            },
            urls: {
              type: 'array',
              items: { type: 'string', format: 'url' }
            },
            hexColors: {
              type: 'array',
              items: { type: 'string', format: 'hexColor' }
            },
            numbers: {
              type: 'array',
              items: { type: 'number' }
            },
            arrays: {
              type: 'array',
              items: { type: 'array' }
            }
          }
        }
      } as any,
      {
        data: {
          booleans: [true, false],
          objects: [{ a: 1 }, { b: 2 }],
          emails: ['x@y.zz', 'a@b.cc'],
          alphanumerics: ['abc123', 'xyz'],
          numerics: ['123', '-45.6'],
          dates: ['2024-01-01', '2024-12-31'],
          urls: ['https://example.com', 'http://foo.org'],
          hexColors: ['#ff00ff', '#abc'],
          numbers: [1, 2.5],
          arrays: [
            [1, 2],
            [3, 4]
          ]
        }
      }
    );

    expect(success).toBe(true);
  });

  test('It should invalidate inner array items of wrong types within nested objects', () => {
    const { success, errors } = mikrovalid.test(
      {
        properties: {
          data: {
            type: 'object',
            booleans: {
              type: 'array',
              items: { type: 'boolean' }
            },
            emails: {
              type: 'array',
              items: { type: 'string', format: 'email' }
            }
          }
        }
      } as any,
      {
        data: {
          booleans: [true, 'not a boolean'],
          emails: ['valid@email.com', 'not-an-email']
        }
      }
    );

    expect(success).toBe(false);
    expect(errors.length).toBeGreaterThan(0);
  });

  test('It should validate and invalidate inner array items with constraints within nested objects', () => {
    const { success, errors } = mikrovalid.test(
      {
        properties: {
          data: {
            type: 'object',
            names: {
              type: 'array',
              items: { type: 'string', minLength: 3, maxLength: 5, matchesPattern: /^[a-z]+$/ }
            },
            values: {
              type: 'array',
              items: { type: 'number', minValue: 10, maxValue: 100 }
            }
          }
        }
      } as any,
      {
        data: {
          names: ['abc', 'toolongname', 'ab', '123'],
          values: [50, 5, 200]
        }
      }
    );

    expect(success).toBe(false);
    expect(errors.some((e: any) => e.error === 'Length too short')).toBe(true);
    expect(errors.some((e: any) => e.error === 'Length too long')).toBe(true);
    expect(errors.some((e: any) => e.error === 'Pattern does not match')).toBe(true);
    expect(errors.some((e: any) => e.error === 'Value too small')).toBe(true);
    expect(errors.some((e: any) => e.error === 'Value too large')).toBe(true);
  });

  test('It should create a validation schema from the demo example', () => {
    const expected = {
      properties: {
        personal: {
          type: 'object',
          additionalProperties: false,
          required: ['name'],
          name: { type: 'string', minLength: 1 }
        },
        work: {
          type: 'object',
          additionalProperties: false,
          required: ['office', 'currency', 'salary'],
          office: { type: 'string', minLength: 1 },
          currency: { type: 'string', minLength: 1 },
          salary: { type: 'number' }
        },
        additionalProperties: false,
        required: ['personal', 'work']
      }
    };

    const input = {
      personal: {
        name: 'Sam Person'
      },
      work: {
        office: 'London',
        currency: 'GBP',
        salary: 10000
      }
    };

    const validationSchema = mikrovalid.schemaFrom(input);
    const { success } = mikrovalid.test(validationSchema as any, input);

    expect(validationSchema).toMatchObject(expected);
    expect(success).toBe(true);
  });
});

describe('Validation schema creation', () => {
  test('It should create a validation schema from a simple JSON object input which does not pass due to null input values', () => {
    const expected: Record<string, any> = {
      properties: {
        time: { type: 'string', minLength: 1 },
        cancelled: { type: 'boolean' },
        fruits: {
          type: 'array',
          items: {
            type: 'string',
            minLength: 1
          }
        },
        additionalProperties: false,
        required: ['time', 'cancelled', 'fruits']
      }
    };

    const input = {
      time: '20240301',
      cancelled: true,
      fruits: [null, 'orange']
    };

    const validationSchema = mikrovalid.schemaFrom(input);
    const { success } = mikrovalid.test(validationSchema as any, input);

    expect(validationSchema).toMatchObject(expected);
    expect(success).toBe(false);
  });

  test('It should create a validation schema from a complex JSON object input which passes', () => {
    const expected: Record<string, any> = {
      properties: {
        identity: {
          type: 'object',
          additionalProperties: false,
          required: ['name', 'age', 'address'],
          name: { type: 'string', minLength: 1 },
          age: { type: 'number' },
          address: {
            type: 'object',
            additionalProperties: false,
            street: {
              type: 'string',
              minLength: 1
            },
            number: {
              type: 'number'
            },
            required: ['street', 'number']
          }
        },
        time: { type: 'string', minLength: 1 },
        cancelled: { type: 'boolean' },
        fruits: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['name'],
            name: { type: 'string', minLength: 1 }
          }
        },
        additionalProperties: false,
        required: ['identity', 'time', 'cancelled', 'fruits']
      }
    };

    const input = {
      identity: {
        name: 'Some text here',
        age: 123,
        address: { street: 'Main Street', number: 123 }
      },
      time: '20240301',
      cancelled: true,
      fruits: [{ name: 'orange' }, { name: 'banana' }]
    };

    const validationSchema = mikrovalid.schemaFrom(input);
    const { success } = mikrovalid.test(validationSchema as any, input);

    expect(validationSchema).toMatchObject(expected);
    expect(success).toBe(true);
  });
});

describe('Generated schema round-trips', () => {
  const roundTripInputs: Record<string, any>[] = [
    { user: { tags: ['a', 'b'] } },
    { matrix: [[1, 2]] },
    { matrix: [[[1]]] },
    { name: '' },
    { values: [0, 'a'] },
    { empty: [] },
    { zeros: [0, 0] },
    { flags: [false, true] },
    { blanks: ['a', ''] },
    { user: { type: 'admin' } },
    { user: { type: { deep: 1 } } },
    { required: true },
    { additionalProperties: false },
    { type: 'admin' },
    { items: [1, 2] },
    { box: { minLength: 5 } },
    { user: { required: 5 } },
    { user: { additionalProperties: 'nope' } }
  ];

  for (const input of roundTripInputs) {
    it(`It should validate its own generated schema for input: ${JSON.stringify(input)}`, () => {
      const schema = mikrovalid.schemaFrom(input);
      const { success, errors } = mikrovalid.test(schema as any, input);

      expect(errors).toEqual([]);
      expect(success).toBe(true);
    });
  }

  test('It should generate an array schema for nested arrays in objects', () => {
    const schema = mikrovalid.schemaFrom({ user: { tags: ['a', 'b'] } }) as any;

    expect(schema.properties.user).toEqual({
      type: 'object',
      additionalProperties: false,
      required: ['tags'],
      tags: { type: 'array', items: { type: 'string', minLength: 1 } }
    });
  });

  test('It should generate an array schema for nested array items', () => {
    const schema = mikrovalid.schemaFrom({ matrix: [[1, 2]] }) as any;

    expect(schema.properties.matrix).toEqual({
      type: 'array',
      items: { type: 'array', items: { type: 'number' } }
    });
  });

  test('It should not add minLength for empty strings', () => {
    const schema = mikrovalid.schemaFrom({ name: '' }) as any;

    expect(schema.properties.name).toEqual({ type: 'string' });
  });

  test('It should not drop falsy elements when checking item types', () => {
    const schema = mikrovalid.schemaFrom({ values: [0, 'a'] }) as any;

    expect(schema.properties.values).toEqual({ type: 'array' });
  });

  test('It should relax the item minLength when an array contains empty strings', () => {
    const schema = mikrovalid.schemaFrom({ blanks: ['a', ''] }) as any;

    expect(schema.properties.blanks).toEqual({ type: 'array', items: { type: 'string' } });
  });

  test("It should preserve metadata when a nested input key is named 'type'", () => {
    const schema = mikrovalid.schemaFrom({ user: { type: 'admin' } }) as any;

    expect(schema.properties.user).toEqual({
      type: 'object',
      additionalProperties: false,
      required: ['type']
    });
  });

  test("It should preserve metadata when the input key is named 'required'", () => {
    const schema = mikrovalid.schemaFrom({ required: true }) as any;

    expect(schema.properties).toEqual({
      additionalProperties: false,
      required: ['required']
    });
  });

  test("It should still constrain input keys named 'type' at the root level", () => {
    const schema = mikrovalid.schemaFrom({ type: 'admin' }) as any;

    expect(schema.properties.type).toEqual({ type: 'string', minLength: 1 });
  });

  test('It should emit a warning for mixed-type arrays unless silent', () => {
    let warnCalled = false;
    const originalWarn = console.warn;

    try {
      console.warn = () => (warnCalled = true);

      new MikroValid(false).schemaFrom({ values: [0, 'a'] });

      expect(warnCalled).toBe(true);
    } finally {
      console.warn = originalWarn;
    }
  });

  test('It should emit a warning for input keys colliding with schema keywords unless silent', () => {
    const warnings: string[] = [];
    const originalWarn = console.warn;

    try {
      console.warn = (message: string) => warnings.push(message);

      new MikroValid(false).schemaFrom({ user: { type: 'admin' } });

      expect(warnings.length).toBe(1);
      expect(warnings[0]).toContain("Property 'type' collides");
    } finally {
      console.warn = originalWarn;
    }
  });
});

describe('Schema keyword collisions', () => {
  test("It should not throw when a nested 'type' key has an object value", () => {
    const input = { user: { type: { deep: 1 } } };
    const schema = mikrovalid.schemaFrom(input);

    expect(() => mikrovalid.test(schema as any, input)).not.toThrow();
  });

  test('It should treat properties named like constraints as properties in nested schemas', () => {
    const { success, errors } = mikrovalid.test(
      {
        properties: {
          box: {
            type: 'object',
            additionalProperties: false,
            required: ['minLength'],
            minLength: { type: 'number' }
          },
          required: ['box']
        }
      } as any,
      { box: { minLength: 5 } }
    );

    expect(errors).toEqual([]);
    expect(success).toBe(true);
  });

  test('It should invalidate wrong types for properties named like constraints', () => {
    const { success } = mikrovalid.test(
      {
        properties: {
          box: {
            type: 'object',
            additionalProperties: false,
            required: ['minLength'],
            minLength: { type: 'number' }
          },
          required: ['box']
        }
      } as any,
      { box: { minLength: 'oops' } }
    );

    expect(success).toBe(false);
  });
});

/**
 * NEGATIVE TESTS
 */
describe('Error handling', () => {
  test('It should not create array item data when arrays contain mixed types', () => {
    const expected: Record<string, any> = {
      properties: {
        fruits: { type: 'array' },
        additionalProperties: false,
        required: ['fruits']
      }
    };

    const input = {
      fruits: ['banana', 'orange', ['apple', 'pear']]
    };

    const validationSchema = mikrovalid.schemaFrom(input);
    const { success } = mikrovalid.test(validationSchema as any, input);

    expect(validationSchema).toMatchObject(expected);
    expect(success).toBe(true);
  });

  test('It should fail when missing a required key in the base', () => {
    const expected = {
      error: "Missing the required key: 'thing'!",
      key: '',
      success: false,
      value: {
        something: 123
      }
    };

    const result = mikrovalid.test(
      {
        properties: {
          thing: {
            type: 'string'
          },
          required: ['thing']
        }
      },
      { something: 123 }
    );

    expect(result.errors[0]).toMatchObject(expected);
  });

  test('It should fail when missing a required key in the root of a nested object', () => {
    const expected = {
      error: "Missing the required key: 'things'!",
      key: '',
      success: false,
      value: {
        dings: {}
      }
    };

    const result = mikrovalid.test(
      {
        properties: {
          things: {
            type: 'object',
            required: ['nestedThings'],
            nestedThings: {
              type: 'string'
            }
          },
          required: ['things']
        }
      },
      {
        dings: {}
      }
    );

    expect(result.errors[0]).toMatchObject(expected);
  });

  test('It should fail when missing a required key in the child of a nested object', () => {
    const expected = {
      error: "Missing the required key: 'deeperThings'!",
      key: '',
      success: false,
      value: {}
    };

    const result = mikrovalid.test(
      {
        properties: {
          things: {
            type: 'object',
            required: ['nestedThings'],
            nestedThings: {
              type: 'object',
              required: ['deeperThings'],
              deeperThings: {
                type: 'object',
                required: ['something'],
                something: { type: 'number' }
              }
            }
          },
          required: ['things']
        }
      },
      {
        things: {
          nestedThings: {}
        }
      }
    );

    expect(result.errors[0]).toMatchObject(expected);
  });

  test('It should throw an error if there is no input', () => {
    expect(() => {
      mikrovalid.test(
        {
          properties: {
            money: { type: 'number' }
          }
        },
        undefined as any
      );
    }).toThrow();
  });
});

/**
 * REGRESSION TESTS
 */
describe('Regression tests', () => {
  test('It should not leak the property path of an object key into a following scalar key', () => {
    const { errors } = mikrovalid.test(
      {
        properties: {
          inside: {
            type: 'object',
            thing: {
              type: 'string'
            }
          },
          work: {
            type: 'number'
          }
        }
      },
      {
        inside: {
          thing: 123
        },
        work: 'not-a-number'
      }
    );

    expect(errors).toMatchObject([
      { key: 'inside.thing', value: 123, success: false, error: 'Invalid type' },
      { key: 'work', value: 'not-a-number', success: false, error: 'Invalid type' }
    ]);
  });

  test('It should check the required keys of a non-required nested object with an empty value', () => {
    const { success, errors } = mikrovalid.test(
      {
        properties: {
          inside: {
            type: 'object',
            required: ['thing'],
            thing: {
              type: 'string'
            }
          }
        }
      },
      {
        inside: {}
      }
    );

    expect(success).toBe(false);
    expect(errors[0].error).toBe("Missing the required key: 'thing'!");
  });

  test('It should not report a missing key when the nested object provides it', () => {
    const { success } = mikrovalid.test(
      {
        properties: {
          inside: {
            type: 'object',
            required: ['thing'],
            thing: {
              type: 'string'
            }
          }
        }
      },
      {
        inside: {
          thing: 'scary monster'
        }
      }
    );

    expect(success).toBe(true);
  });

  test('It should not crash when a required object-typed key has a non-object value', () => {
    const { success, errors } = mikrovalid.test(
      {
        properties: {
          personal: {
            type: 'object',
            required: ['name'],
            name: {
              type: 'string'
            }
          },
          required: ['personal']
        }
      },
      {
        personal: 42
      }
    );

    expect(success).toBe(false);
    expect(errors.length).toBeGreaterThan(0);
  });

  test('It should not crash when a property schema is null and should warn', () => {
    let warnCalled = false;
    const originalWarn = console.warn;

    try {
      console.warn = () => (warnCalled = true);

      const { success } = new MikroValid(false).test(
        {
          properties: {
            a: null
          }
        } as any,
        {
          a: 'x'
        }
      );

      expect(success).toBe(true);
      expect(warnCalled).toBe(true);
    } finally {
      console.warn = originalWarn;
    }
  });

  test('It should enforce minLength of 0 and maxValue of 0 when set explicitly', () => {
    const ok = mikrovalid.test(
      {
        properties: {
          value: {
            type: 'string',
            minLength: 0
          }
        }
      },
      {
        value: ''
      }
    );
    expect(ok.success).toBe(true);

    const tooLarge = mikrovalid.test(
      {
        properties: {
          value: {
            type: 'number',
            maxValue: 0
          }
        }
      },
      {
        value: 5
      }
    );
    expect(tooLarge.success).toBe(false);

    const exact = mikrovalid.test(
      {
        properties: {
          value: {
            type: 'number',
            maxValue: 0
          }
        }
      },
      {
        value: 0
      }
    );
    expect(exact.success).toBe(true);
  });

  test('It should be deterministic when using a matchesPattern with the global flag', () => {
    const schema = {
      properties: {
        field: {
          type: 'string',
          matchesPattern: /^abc$/g
        }
      }
    };

    for (let i = 0; i < 5; i++) {
      expect(mikrovalid.test(schema, { field: 'abc' }).success).toBe(true);
    }
  });

  test('It should reject calendar-invalid dates but accept valid ones', () => {
    const testDate = (date: string) =>
      mikrovalid.test(
        {
          properties: {
            date: {
              type: 'string',
              format: 'date'
            }
          }
        },
        {
          date
        }
      ).success;

    expect(testDate('2024-02-29')).toBe(true);
    expect(testDate('2024-01-01')).toBe(true);
    expect(testDate('2023-02-29')).toBe(false);
    expect(testDate('2024-02-30')).toBe(false);
    expect(testDate('2024-13-01')).toBe(false);
    expect(testDate('9999-99-99')).toBe(false);
  });

  test('It should accept email addresses with TLDs longer than 4 characters', () => {
    const { success } = mikrovalid.test(
      {
        properties: {
          email: {
            type: 'string',
            format: 'email'
          }
        }
      },
      {
        email: 'sam@example.technology'
      }
    );

    expect(success).toBe(true);
  });

  test('It should support the shorthand string schema syntax', () => {
    const failing = mikrovalid.test(
      {
        properties: {
          something: 'number'
        }
      } as any,
      {
        something: 'not a number'
      }
    );
    expect(failing.success).toBe(false);

    const passing = mikrovalid.test(
      {
        properties: {
          something: 'number'
        }
      } as any,
      {
        something: 42
      }
    );
    expect(passing.success).toBe(true);
  });

  test('It should enforce constraints on nested arrays', () => {
    const { errors } = mikrovalid.test(
      {
        properties: {
          data: {
            type: 'object',
            things: {
              type: 'array',
              minLength: 5,
              items: {
                type: 'string'
              }
            }
          }
        }
      },
      {
        data: {
          things: ['a', 'b']
        }
      }
    );

    expect(errors.some((error) => error.error === 'Length too short')).toBe(true);
  });

  test('It should not let __proto__ keys pollute the generated schema object', () => {
    const input = JSON.parse('{"__proto__": {"deep": 1}, "own": "value"}');
    const schema = mikrovalid.schemaFrom(input) as any;

    expect(Object.getPrototypeOf(schema.properties)).toBe(Object.prototype);
    expect(schema.properties.own).toEqual({ type: 'string', minLength: 1 });
    expect(({} as any).deep).toBeUndefined();
  });

  test('It should skip null and undefined values when generating a schema', () => {
    const schema = mikrovalid.schemaFrom({ a: undefined, b: null, c: 'value' }) as any;

    expect(schema.properties.required).toEqual(['c']);
    expect(schema.properties.a).toBeUndefined();
    expect(schema.properties.b).toBeUndefined();

    const { success } = mikrovalid.test(schema, { a: undefined, b: null, c: 'value' } as any);
    expect(success).toBe(true);
  });

  test('It should keep unsupported property types unconstrained when generating a schema', () => {
    const originalWarn = console.warn;
    let warnCalled = false;

    try {
      console.warn = () => (warnCalled = true);

      const input = { big: BigInt(123) };
      const schema = new MikroValid(true).schemaFrom(input as any) as any;

      expect(schema.properties.required).toEqual(['big']);
      expect(schema.properties.big).toEqual({});

      const silent = new MikroValid(true);
      expect(silent.test(schema, input as any).success).toBe(true);
    } finally {
      console.warn = originalWarn;
    }
  });

  test('It should warn about unsupported property types when generating a schema', () => {
    const originalWarn = console.warn;
    let warnCalled = false;

    try {
      console.warn = () => (warnCalled = true);
      new MikroValid(false).schemaFrom({ big: BigInt(123) } as any);
      expect(warnCalled).toBe(true);
    } finally {
      console.warn = originalWarn;
    }
  });

  test('It should throw when schemaFrom is given a non-object input', () => {
    expect(() => mikrovalid.schemaFrom(null)).toThrow(TypeError);
    expect(() => mikrovalid.schemaFrom([1, 2, 3] as any)).toThrow(TypeError);
    expect(() => mikrovalid.schemaFrom('a string' as any)).toThrow(TypeError);
  });

  test('It should treat nullish values as absent for additionalProperties checks', () => {
    const { success } = mikrovalid.test(
      {
        properties: {
          first: {
            type: 'string'
          },
          additionalProperties: false
        }
      },
      {
        first: 'the first',
        something: null
      } as any
    );

    expect(success).toBe(true);
  });

  test('It should warn about an unknown type and reject the input', () => {
    const originalWarn = console.warn;
    let warnCalled = false;

    try {
      console.warn = () => (warnCalled = true);

      const { success } = new MikroValid(false).test(
        {
          properties: {
            field: {
              type: 'strnig'
            }
          }
        } as any,
        {
          field: 'something'
        }
      );

      expect(success).toBe(false);
      expect(warnCalled).toBe(true);
    } finally {
      console.warn = originalWarn;
    }
  });

  test('It should warn about an unknown format and ignore it', () => {
    const originalWarn = console.warn;
    let warnCalled = false;

    try {
      console.warn = () => (warnCalled = true);

      const { success } = new MikroValid(false).test(
        {
          properties: {
            field: {
              type: 'string',
              format: 'notAFormat'
            }
          }
        } as any,
        {
          field: 'something'
        }
      );

      expect(success).toBe(true);
      expect(warnCalled).toBe(true);
    } finally {
      console.warn = originalWarn;
    }
  });

  test('It should warn about an invalid matchesPattern and ignore it', () => {
    const originalWarn = console.warn;
    let warnCalled = false;

    try {
      console.warn = () => (warnCalled = true);

      new MikroValid(false).test(
        {
          properties: {
            field: {
              type: 'string',
              matchesPattern: 'abc'
            }
          }
        } as any,
        {
          field: 'abc'
        }
      );

      expect(warnCalled).toBe(true);
    } finally {
      console.warn = originalWarn;
    }
  });

  test('It should warn about an invalid required declaration and ignore it', () => {
    const originalWarn = console.warn;
    let warnCalled = false;

    try {
      console.warn = () => (warnCalled = true);

      const { success } = new MikroValid(false).test(
        {
          properties: {
            field: {
              type: 'string'
            },
            required: 'field'
          }
        } as any,
        {
          field: 'abc'
        }
      );

      expect(success).toBe(true);
      expect(warnCalled).toBe(true);
    } finally {
      console.warn = originalWarn;
    }
  });

  test('It should warn about non-string entries in required and ignore them', () => {
    const originalWarn = console.warn;
    let warnCalled = false;

    try {
      console.warn = () => (warnCalled = true);

      const { success } = new MikroValid(false).test(
        {
          properties: {
            field: {
              type: 'string'
            },
            required: ['field', 123]
          }
        } as any,
        {
          field: 'abc'
        }
      );

      expect(success).toBe(true);
      expect(warnCalled).toBe(true);
    } finally {
      console.warn = originalWarn;
    }
  });

  test('It should warn about an invalid additionalProperties declaration and ignore it', () => {
    const originalWarn = console.warn;
    let warnCalled = false;

    try {
      console.warn = () => (warnCalled = true);

      const { success } = new MikroValid(false).test(
        {
          properties: {
            field: {
              type: 'string'
            },
            additionalProperties: 'no'
          }
        } as any,
        {
          field: 'abc',
          extra: 'allowed'
        }
      );

      expect(success).toBe(true);
      expect(warnCalled).toBe(true);
    } finally {
      console.warn = originalWarn;
    }
  });

  test('It should warn about an unsupported schema node and skip it', () => {
    const originalWarn = console.warn;
    let warnCalled = false;

    try {
      console.warn = () => (warnCalled = true);

      const { success } = new MikroValid(false).test(
        {
          properties: {
            field: 42
          }
        } as any,
        {
          field: 'abc'
        }
      );

      expect(success).toBe(true);
      expect(warnCalled).toBe(true);
    } finally {
      console.warn = originalWarn;
    }
  });
});

describe('Regression tests coverage', () => {
  test('It should warn about an unknown type in array items and reject the input', () => {
    const originalWarn = console.warn;
    let warnCalled = false;

    try {
      console.warn = () => (warnCalled = true);

      const { success } = new MikroValid(false).test(
        {
          properties: {
            things: {
              type: 'array',
              items: {
                type: 'strnig'
              }
            }
          }
        } as any,
        {
          things: ['abc']
        }
      );

      expect(success).toBe(false);
      expect(warnCalled).toBe(true);
    } finally {
      console.warn = originalWarn;
    }
  });

  test('It should warn about an invalid array items schema and skip it', () => {
    const originalWarn = console.warn;
    let warnCalled = false;

    try {
      console.warn = () => (warnCalled = true);

      const { success } = new MikroValid(false).test(
        {
          properties: {
            things: {
              type: 'array',
              items: null
            }
          }
        } as any,
        {
          things: ['abc']
        }
      );

      expect(success).toBe(true);
      expect(warnCalled).toBe(true);
    } finally {
      console.warn = originalWarn;
    }
  });

  test('It should skip null and undefined values in nested objects when generating a schema', () => {
    const originalWarn = console.warn;
    let warnCalled = false;

    try {
      console.warn = () => (warnCalled = true);

      const schema = new MikroValid(false).schemaFrom({
        user: { a: null, b: undefined, c: 'value' }
      }) as any;

      expect(schema.properties.user.required).toEqual(['c']);
      expect(schema.properties.user.a).toBeUndefined();
      expect(schema.properties.user.b).toBeUndefined();
      expect(warnCalled).toBe(true);
    } finally {
      console.warn = originalWarn;
    }
  });
});

describe('Regression tests (continued)', () => {
  test('It should treat NaN values as absent', () => {
    const { success, errors } = mikrovalid.test(
      {
        properties: {
          field: {
            type: 'number'
          },
          required: ['field']
        }
      },
      {
        field: Number.NaN
      }
    );

    expect(success).toBe(false);
    expect(errors[0].error).toBe("Missing the required key: 'field'!");
  });

  test('It should warn about an undefined property schema and skip it', () => {
    const originalWarn = console.warn;
    let warnCalled = false;

    try {
      console.warn = () => (warnCalled = true);

      const { success } = new MikroValid(false).test(
        {
          properties: {
            field: undefined
          }
        } as any,
        {
          field: 'abc'
        }
      );

      expect(success).toBe(true);
      expect(warnCalled).toBe(true);
    } finally {
      console.warn = originalWarn;
    }
  });

  test('It should warn and pass when the properties node itself is not a valid schema', () => {
    const originalWarn = console.warn;
    let warnCalled = false;

    try {
      console.warn = () => (warnCalled = true);

      const { success } = new MikroValid(false).test(
        {
          properties: null
        } as any,
        {
          field: 'abc'
        }
      );

      expect(success).toBe(true);
      expect(warnCalled).toBe(true);
    } finally {
      console.warn = originalWarn;
    }
  });
});
