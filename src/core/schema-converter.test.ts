import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import {
  zodToJsonSchema,
  zodToTypeScript,
  extractZodType,
  isOptionalSchema,
  isNullableSchema,
  unwrapSchema,
} from './schema-converter';

describe('schema-converter', () => {
  describe('zodToJsonSchema', () => {
    it('should convert simple string schema', () => {
      const schema = z.string();
      const jsonSchema = zodToJsonSchema(schema);
      
      expect(jsonSchema.type).toBe('string');
    });

    it('should convert object schema', () => {
      const schema = z.object({
        name: z.string(),
        age: z.number(),
      });
      const jsonSchema = zodToJsonSchema(schema);
      
      expect(jsonSchema.type).toBe('object');
      expect(jsonSchema.properties).toBeDefined();
      expect(jsonSchema.properties?.name).toEqual({ type: 'string' });
      expect(jsonSchema.properties?.age).toEqual({ type: 'number' });
    });

    it('should handle optional fields', () => {
      const schema = z.object({
        required: z.string(),
        optional: z.string().optional(),
      });
      const jsonSchema = zodToJsonSchema(schema);
      
      expect(jsonSchema.required).toContain('required');
      expect(jsonSchema.required).not.toContain('optional');
    });

    it('should convert array schema', () => {
      const schema = z.array(z.string());
      const jsonSchema = zodToJsonSchema(schema);
      
      expect(jsonSchema.type).toBe('array');
      expect((jsonSchema as any).items).toEqual({ type: 'string' });
    });

    it('should handle union types', () => {
      const schema = z.union([z.string(), z.number()]);
      const jsonSchema = zodToJsonSchema(schema);
      
      expect((jsonSchema as any).anyOf).toBeDefined();
      expect((jsonSchema as any).anyOf).toHaveLength(2);
    });
  });

  describe('zodToTypeScript', () => {
    it('should convert simple schema to TypeScript', () => {
      const schema = z.string();
      const tsType = zodToTypeScript(schema, 'MyString');
      
      expect(tsType).toContain('string');
    });

    it('should convert object schema to TypeScript interface', () => {
      const schema = z.object({
        name: z.string(),
        age: z.number(),
      });
      const tsType = zodToTypeScript(schema, 'User');
      
      expect(tsType).toContain('name');
      expect(tsType).toContain('age');
    });
  });

  describe('extractZodType', () => {
    it('should extract primitive types', () => {
      expect(extractZodType(z.string())).toBe('string');
      expect(extractZodType(z.number())).toBe('number');
      expect(extractZodType(z.boolean())).toBe('boolean');
    });

    it('should extract array types', () => {
      expect(extractZodType(z.array(z.string()))).toBe('string[]');
      expect(extractZodType(z.array(z.number()))).toBe('number[]');
    });

    it('should extract optional types', () => {
      expect(extractZodType(z.string().optional())).toBe('string | undefined');
    });

    it('should extract nullable types', () => {
      expect(extractZodType(z.string().nullable())).toBe('string | null');
    });

    it('should extract union types', () => {
      const result = extractZodType(z.union([z.string(), z.number()]));
      expect(result).toContain('string');
      expect(result).toContain('number');
      expect(result).toContain('|');
    });

    it('should extract object type', () => {
      const schema = z.object({ name: z.string() });
      expect(extractZodType(schema)).toBe('object');
    });

    it('should handle refinements', () => {
      const schema = z.string().refine((val) => val.length > 0);
      expect(extractZodType(schema)).toBe('string');
    });
  });

  describe('isOptionalSchema', () => {
    it('should detect optional schemas', () => {
      expect(isOptionalSchema(z.string().optional())).toBe(true);
      expect(isOptionalSchema(z.string())).toBe(false);
    });
  });

  describe('isNullableSchema', () => {
    it('should detect nullable schemas', () => {
      expect(isNullableSchema(z.string().nullable())).toBe(true);
      expect(isNullableSchema(z.string())).toBe(false);
    });
  });

  describe('unwrapSchema', () => {
    it('should unwrap optional schemas', () => {
      const wrapped = z.string().optional();
      const unwrapped = unwrapSchema(wrapped);
      expect(extractZodType(unwrapped)).toBe('string');
    });

    it('should unwrap nullable schemas', () => {
      const wrapped = z.string().nullable();
      const unwrapped = unwrapSchema(wrapped);
      expect(extractZodType(unwrapped)).toBe('string');
    });

    it('should unwrap default schemas', () => {
      const wrapped = z.string().default('test');
      const unwrapped = unwrapSchema(wrapped);
      expect(extractZodType(unwrapped)).toBe('string');
    });

    it('should unwrap refinement schemas', () => {
      const wrapped = z.string().refine((val) => val.length > 0);
      const unwrapped = unwrapSchema(wrapped);
      expect(extractZodType(unwrapped)).toBe('string');
    });
  });
});
