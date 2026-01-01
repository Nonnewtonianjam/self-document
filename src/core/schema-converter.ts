import { z } from 'zod';
import { zodToJsonSchema as zodToJsonSchemaLib } from 'zod-to-json-schema';
import { zodToTs, printNode } from 'zod-to-ts';
import type { JSONSchema } from '../types';

/**
 * Converts a Zod schema to JSON Schema format for OpenAPI compatibility
 * 
 * @param schema - The Zod schema to convert
 * @param name - Optional name for the schema (used for $ref generation)
 * @returns JSON Schema object compatible with OpenAPI 3.0
 */
export function zodToJsonSchema(schema: z.ZodSchema, name?: string): JSONSchema {
  try {
    // Use zod-to-json-schema library with OpenAPI-compatible options
    const jsonSchema = zodToJsonSchemaLib(schema, {
      name,
      target: 'openApi3',
      $refStrategy: 'none', // Inline schemas by default
    });

    // Remove $schema property as it's not needed in OpenAPI
    const { $schema, ...rest } = jsonSchema as any;
    
    return rest as JSONSchema;
  } catch (error) {
    throw new Error(
      `Failed to convert Zod schema to JSON Schema: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

/**
 * Converts a Zod schema to TypeScript type definition string
 * 
 * @param schema - The Zod schema to convert
 * @param identifier - The name/identifier for the generated type
 * @returns TypeScript type definition as a string
 */
export function zodToTypeScript(schema: z.ZodSchema, identifier: string): string {
  try {
    // Use zod-to-ts to generate TypeScript AST node
    const { node } = zodToTs(schema, identifier);
    
    // Convert AST node to string
    const typeDefinition = printNode(node);
    
    return typeDefinition;
  } catch (error) {
    throw new Error(
      `Failed to convert Zod schema to TypeScript: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

/**
 * Extracts the TypeScript type name from a Zod schema
 * Useful for generating type references in SDK code
 * 
 * @param schema - The Zod schema to analyze
 * @returns A string representing the TypeScript type
 */
export function extractZodType(schema: z.ZodSchema): string {
  const zodType = (schema._def as any).typeName as string;

  // Handle common Zod types
  switch (zodType) {
    case 'ZodString':
      return 'string';
    case 'ZodNumber':
      return 'number';
    case 'ZodBoolean':
      return 'boolean';
    case 'ZodDate':
      return 'Date';
    case 'ZodNull':
      return 'null';
    case 'ZodUndefined':
      return 'undefined';
    case 'ZodVoid':
      return 'void';
    case 'ZodAny':
      return 'any';
    case 'ZodUnknown':
      return 'unknown';
    case 'ZodNever':
      return 'never';
    case 'ZodBigInt':
      return 'bigint';
    
    // Handle array types
    case 'ZodArray':
      const arraySchema = schema as z.ZodArray<any>;
      const elementType = extractZodType(arraySchema.element);
      return `${elementType}[]`;
    
    // Handle object types
    case 'ZodObject':
      return 'object';
    
    // Handle optional types
    case 'ZodOptional':
      const optionalSchema = schema as z.ZodOptional<any>;
      const innerType = extractZodType(optionalSchema.unwrap());
      return `${innerType} | undefined`;
    
    // Handle nullable types
    case 'ZodNullable':
      const nullableSchema = schema as z.ZodNullable<any>;
      const nullableInnerType = extractZodType(nullableSchema.unwrap());
      return `${nullableInnerType} | null`;
    
    // Handle union types
    case 'ZodUnion':
      const unionSchema = schema as z.ZodUnion<any>;
      const unionTypes = unionSchema._def.options.map((option: z.ZodSchema) => 
        extractZodType(option)
      );
      return unionTypes.join(' | ');
    
    // Handle intersection types
    case 'ZodIntersection':
      const intersectionSchema = schema as z.ZodIntersection<any, any>;
      const leftType = extractZodType(intersectionSchema._def.left);
      const rightType = extractZodType(intersectionSchema._def.right);
      return `${leftType} & ${rightType}`;
    
    // Handle tuple types
    case 'ZodTuple':
      const tupleSchema = schema as z.ZodTuple<any>;
      const tupleTypes = tupleSchema._def.items.map((item: z.ZodSchema) => 
        extractZodType(item)
      );
      return `[${tupleTypes.join(', ')}]`;
    
    // Handle record types
    case 'ZodRecord':
      const recordSchema = schema as z.ZodRecord<any>;
      const valueType = extractZodType(recordSchema._def.valueType);
      return `Record<string, ${valueType}>`;
    
    // Handle enum types
    case 'ZodEnum':
      const enumSchema = schema as z.ZodEnum<any>;
      const enumValues = enumSchema._def.values.map((v: string) => `"${v}"`);
      return enumValues.join(' | ');
    
    // Handle literal types
    case 'ZodLiteral':
      const literalSchema = schema as z.ZodLiteral<any>;
      const literalValue = literalSchema._def.value;
      if (typeof literalValue === 'string') {
        return `"${literalValue}"`;
      }
      return String(literalValue);
    
    // Handle promise types
    case 'ZodPromise':
      const promiseSchema = schema as z.ZodPromise<any>;
      const promiseType = extractZodType(promiseSchema.unwrap());
      return `Promise<${promiseType}>`;
    
    // Handle refinement types (return the underlying type)
    case 'ZodEffects':
      const effectsSchema = schema as z.ZodEffects<any>;
      return extractZodType(effectsSchema._def.schema);
    
    // Handle branded types (return the underlying type)
    case 'ZodBranded':
      const brandedSchema = schema as z.ZodBranded<any, any>;
      return extractZodType(brandedSchema.unwrap());
    
    // Handle default types (return the underlying type)
    case 'ZodDefault':
      const defaultSchema = schema as z.ZodDefault<any>;
      return extractZodType(defaultSchema._def.innerType);
    
    // Handle lazy types
    case 'ZodLazy':
      return 'any'; // Lazy types are difficult to resolve statically
    
    // Handle discriminated union types
    case 'ZodDiscriminatedUnion':
      return 'object'; // Return generic object for discriminated unions
    
    // Fallback for unknown types
    default:
      return 'unknown';
  }
}

/**
 * Helper function to check if a Zod schema is optional
 * 
 * @param schema - The Zod schema to check
 * @returns true if the schema is optional, false otherwise
 */
export function isOptionalSchema(schema: z.ZodSchema): boolean {
  return schema instanceof z.ZodOptional || 
         (schema._def as any).typeName === 'ZodOptional';
}

/**
 * Helper function to check if a Zod schema is nullable
 * 
 * @param schema - The Zod schema to check
 * @returns true if the schema is nullable, false otherwise
 */
export function isNullableSchema(schema: z.ZodSchema): boolean {
  return schema instanceof z.ZodNullable || 
         (schema._def as any).typeName === 'ZodNullable';
}

/**
 * Helper function to unwrap optional/nullable schemas to get the inner type
 * 
 * @param schema - The Zod schema to unwrap
 * @returns The unwrapped schema
 */
export function unwrapSchema(schema: z.ZodSchema): z.ZodSchema {
  if (schema instanceof z.ZodOptional || schema instanceof z.ZodNullable) {
    return unwrapSchema(schema.unwrap());
  }
  if (schema instanceof z.ZodDefault) {
    return unwrapSchema(schema._def.innerType);
  }
  if (schema instanceof z.ZodEffects) {
    return unwrapSchema(schema._def.schema);
  }
  return schema;
}
