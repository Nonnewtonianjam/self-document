import { z } from 'zod';
import { faker } from '@faker-js/faker';
import type { RouteMap, MockEndpointMap, SkeletonConfig, FakerMethod } from '../types';
import { unwrapSchema } from './schema-converter';

/**
 * Generates mock endpoint handlers from route definitions
 * 
 * @param routes - Map of route definitions
 * @param config - Skeleton configuration
 * @returns Map of mock endpoint handlers
 */
export function generate(routes: RouteMap, config: SkeletonConfig): MockEndpointMap {
  const mockEndpoints: MockEndpointMap = {};
  const mockDataCount = config.mockDataCount || 10;

  // Optional seeding for consistent mock data
  if (config.enableHotReload) {
    // Use a fixed seed in development for consistency
    faker.seed(12345);
  }

  for (const [routeKey, definition] of Object.entries(routes)) {
    const [method, path] = routeKey.split(' ');
    
    if (!mockEndpoints[path]) {
      mockEndpoints[path] = {};
    }

    // Create mock handler that generates data from response schema
    mockEndpoints[path][method] = () => {
      return generateMockData(definition.response, path, mockDataCount);
    };
  }

  return mockEndpoints;
}

/**
 * Generates mock data that conforms to a Zod schema
 * 
 * @param schema - The Zod schema to generate data for
 * @param path - The route path (used for context in generation)
 * @param arraySize - Default size for array generation
 * @returns Mock data conforming to the schema
 */
export function generateMockData(
  schema: z.ZodSchema,
  path: string = '',
  arraySize: number = 10
): any {
  // Unwrap optional/nullable/default schemas
  const unwrapped = unwrapSchema(schema);
  const zodType = (unwrapped._def as any).typeName as string;

  switch (zodType) {
    case 'ZodString':
      return generateStringData(unwrapped as z.ZodString, '');

    case 'ZodNumber':
      return generateNumberData(unwrapped as z.ZodNumber);

    case 'ZodBoolean':
      return faker.datatype.boolean();

    case 'ZodDate':
      return faker.date.recent().toISOString();

    case 'ZodNull':
      return null;

    case 'ZodUndefined':
      return undefined;

    case 'ZodArray':
      const arraySchema = unwrapped as z.ZodArray<any>;
      const arrayLength = arraySchema._def.minLength?.value || arraySize;
      return Array.from({ length: arrayLength }, () =>
        generateMockData(arraySchema.element, path, arraySize)
      );

    case 'ZodObject':
      const objectSchema = unwrapped as z.ZodObject<any>;
      const shape = objectSchema.shape;
      const mockObject: any = {};

      for (const [key, fieldSchema] of Object.entries(shape)) {
        mockObject[key] = generateMockData(
          fieldSchema as z.ZodSchema,
          key,
          arraySize
        );
      }

      return mockObject;

    case 'ZodUnion':
      const unionSchema = unwrapped as z.ZodUnion<any>;
      const options = unionSchema._def.options;
      // Pick the first non-null/undefined option
      const validOption = options.find((opt: z.ZodSchema) => {
        const typeName = (opt._def as any).typeName;
        return typeName !== 'ZodNull' && typeName !== 'ZodUndefined';
      }) || options[0];
      return generateMockData(validOption, path, arraySize);

    case 'ZodIntersection':
      const intersectionSchema = unwrapped as z.ZodIntersection<any, any>;
      const leftData = generateMockData(intersectionSchema._def.left, path, arraySize);
      const rightData = generateMockData(intersectionSchema._def.right, path, arraySize);
      return { ...leftData, ...rightData };

    case 'ZodTuple':
      const tupleSchema = unwrapped as z.ZodTuple<any>;
      return tupleSchema._def.items.map((item: z.ZodSchema) =>
        generateMockData(item, path, arraySize)
      );

    case 'ZodRecord':
      const recordSchema = unwrapped as z.ZodRecord<any>;
      const recordData: any = {};
      // Generate a few sample keys
      for (let i = 0; i < 3; i++) {
        const key = faker.string.alphanumeric(8);
        recordData[key] = generateMockData(recordSchema._def.valueType, path, arraySize);
      }
      return recordData;

    case 'ZodEnum':
      const enumSchema = unwrapped as z.ZodEnum<any>;
      const enumValues = enumSchema._def.values;
      return faker.helpers.arrayElement(enumValues);

    case 'ZodLiteral':
      const literalSchema = unwrapped as z.ZodLiteral<any>;
      return literalSchema._def.value;

    case 'ZodAny':
    case 'ZodUnknown':
      return faker.string.sample();

    case 'ZodBigInt':
      return BigInt(faker.number.int({ min: 0, max: 1000000 }));

    case 'ZodDiscriminatedUnion':
      const discriminatedUnion = unwrapped as z.ZodDiscriminatedUnion<any, any>;
      const unionOptions = Array.from(discriminatedUnion._def.optionsMap.values());
      const selectedOption = faker.helpers.arrayElement(unionOptions);
      return generateMockData(selectedOption, path, arraySize);

    default:
      // Fallback for unknown types
      return faker.string.sample();
  }
}

/**
 * Generates mock string data based on field name heuristics and Zod constraints
 * 
 * @param schema - The Zod string schema
 * @param fieldName - The field name (used for heuristics)
 * @returns Generated string data
 */
function generateStringData(schema: z.ZodString, fieldName: string): string {
  const lowerFieldName = fieldName.toLowerCase();
  
  // Check for specific string formats from Zod
  const checks = (schema._def as any).checks || [];
  
  for (const check of checks) {
    switch (check.kind) {
      case 'email':
        return faker.internet.email();
      case 'url':
        return faker.internet.url();
      case 'uuid':
        return faker.string.uuid();
      case 'cuid':
        return faker.string.alphanumeric(25);
      case 'datetime':
        return faker.date.recent().toISOString();
    }
  }

  // Use field name heuristics
  const fakerMethod = inferFakerMethod(lowerFieldName);
  
  try {
    // Navigate to the faker method dynamically
    const category = (faker as any)[fakerMethod.category];
    if (category && typeof category[fakerMethod.method] === 'function') {
      const result = category[fakerMethod.method]();
      
      // Apply length constraints if present
      const minLength = checks.find((c: any) => c.kind === 'min')?.value;
      const maxLength = checks.find((c: any) => c.kind === 'max')?.value;
      
      if (typeof result === 'string') {
        if (maxLength && result.length > maxLength) {
          return result.substring(0, maxLength);
        }
        if (minLength && result.length < minLength) {
          return result.padEnd(minLength, 'x');
        }
      }
      
      return result;
    }
  } catch (error) {
    // Fallback if faker method fails
  }

  // Default fallback
  return faker.lorem.word();
}

/**
 * Generates mock number data based on Zod constraints
 * 
 * @param schema - The Zod number schema
 * @returns Generated number data
 */
function generateNumberData(schema: z.ZodNumber): number {
  const checks = (schema._def as any).checks || [];
  
  let min = 0;
  let max = 1000;
  let isInt = false;

  for (const check of checks) {
    switch (check.kind) {
      case 'min':
        min = check.value;
        break;
      case 'max':
        max = check.value;
        break;
      case 'int':
        isInt = true;
        break;
    }
  }

  if (isInt) {
    return faker.number.int({ min, max });
  } else {
    return faker.number.float({ min, max, fractionDigits: 2 });
  }
}

/**
 * Infers the appropriate Faker.js method based on field name heuristics
 * 
 * @param fieldName - The field name to analyze
 * @returns Faker method reference with category and method name
 */
export function inferFakerMethod(fieldName: string): FakerMethod {
  const lower = fieldName.toLowerCase();

  // Email patterns
  if (lower.includes('email')) {
    return { category: 'internet', method: 'email' };
  }

  // Name patterns
  if (lower.includes('firstname') || lower === 'first') {
    return { category: 'person', method: 'firstName' };
  }
  if (lower.includes('lastname') || lower === 'last') {
    return { category: 'person', method: 'lastName' };
  }
  if (lower.includes('fullname') || lower === 'name') {
    return { category: 'person', method: 'fullName' };
  }

  // ID patterns
  if (lower === 'id' || lower.endsWith('id')) {
    return { category: 'string', method: 'uuid' };
  }
  if (lower.includes('uuid')) {
    return { category: 'string', method: 'uuid' };
  }

  // Price/Money patterns
  if (lower.includes('price') || lower.includes('amount') || lower.includes('cost')) {
    return { category: 'commerce', method: 'price' };
  }

  // Description/Text patterns
  if (lower.includes('description') || lower.includes('bio') || lower.includes('about')) {
    return { category: 'lorem', method: 'paragraph' };
  }
  if (lower.includes('title') || lower.includes('heading')) {
    return { category: 'lorem', method: 'sentence' };
  }

  // Address patterns
  if (lower.includes('address')) {
    return { category: 'location', method: 'streetAddress' };
  }
  if (lower.includes('city')) {
    return { category: 'location', method: 'city' };
  }
  if (lower.includes('country')) {
    return { category: 'location', method: 'country' };
  }
  if (lower.includes('zip') || lower.includes('postal')) {
    return { category: 'location', method: 'zipCode' };
  }

  // Phone patterns
  if (lower.includes('phone') || lower.includes('mobile') || lower.includes('tel')) {
    return { category: 'phone', method: 'number' };
  }

  // URL patterns
  if (lower.includes('url') || lower.includes('website') || lower.includes('link')) {
    return { category: 'internet', method: 'url' };
  }

  // Username patterns
  if (lower.includes('username') || lower === 'user') {
    return { category: 'internet', method: 'userName' };
  }

  // Company patterns
  if (lower.includes('company') || lower.includes('organization')) {
    return { category: 'company', method: 'name' };
  }

  // Product patterns
  if (lower.includes('product')) {
    return { category: 'commerce', method: 'productName' };
  }

  // Date patterns
  if (lower.includes('date') || lower.includes('createdat') || lower.includes('updatedat')) {
    return { category: 'date', method: 'recent' };
  }

  // Image patterns
  if (lower.includes('image') || lower.includes('avatar') || lower.includes('photo')) {
    return { category: 'image', method: 'url' };
  }

  // Color patterns
  if (lower.includes('color') || lower.includes('colour')) {
    return { category: 'color', method: 'human' };
  }

  // Status patterns
  if (lower.includes('status')) {
    return { category: 'helpers', method: 'arrayElement' };
  }

  // Default fallback
  return { category: 'lorem', method: 'word' };
}
