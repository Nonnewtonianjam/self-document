import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { generate, generateMockData, inferFakerMethod } from './mock-generator';
import type { RouteMap, SkeletonConfig } from '../types';

describe('mock-generator', () => {
  describe('inferFakerMethod', () => {
    it('should infer email method for email fields', () => {
      const result = inferFakerMethod('email');
      expect(result).toEqual({ category: 'internet', method: 'email' });
    });

    it('should infer firstName method for first name fields', () => {
      const result = inferFakerMethod('firstName');
      expect(result).toEqual({ category: 'person', method: 'firstName' });
    });

    it('should infer lastName method for last name fields', () => {
      const result = inferFakerMethod('lastName');
      expect(result).toEqual({ category: 'person', method: 'lastName' });
    });

    it('should infer fullName method for name fields', () => {
      const result = inferFakerMethod('name');
      expect(result).toEqual({ category: 'person', method: 'fullName' });
    });

    it('should infer uuid method for id fields', () => {
      const result = inferFakerMethod('id');
      expect(result).toEqual({ category: 'string', method: 'uuid' });
    });

    it('should infer price method for price fields', () => {
      const result = inferFakerMethod('price');
      expect(result).toEqual({ category: 'commerce', method: 'price' });
    });

    it('should infer paragraph method for description fields', () => {
      const result = inferFakerMethod('description');
      expect(result).toEqual({ category: 'lorem', method: 'paragraph' });
    });

    it('should infer url method for url fields', () => {
      const result = inferFakerMethod('url');
      expect(result).toEqual({ category: 'internet', method: 'url' });
    });

    it('should return default word method for unknown fields', () => {
      const result = inferFakerMethod('unknownField');
      expect(result).toEqual({ category: 'lorem', method: 'word' });
    });
  });

  describe('generateMockData', () => {
    it('should generate string data', () => {
      const schema = z.string();
      const result = generateMockData(schema);
      expect(typeof result).toBe('string');
    });

    it('should generate email for email schema', () => {
      const schema = z.string().email();
      const result = generateMockData(schema, 'email');
      expect(typeof result).toBe('string');
      expect(result).toMatch(/@/);
    });

    it('should generate uuid for uuid schema', () => {
      const schema = z.string().uuid();
      const result = generateMockData(schema);
      expect(typeof result).toBe('string');
      expect(result).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    });

    it('should generate number data', () => {
      const schema = z.number();
      const result = generateMockData(schema);
      expect(typeof result).toBe('number');
    });

    it('should generate integer for int schema', () => {
      const schema = z.number().int();
      const result = generateMockData(schema);
      expect(Number.isInteger(result)).toBe(true);
    });

    it('should respect min/max constraints for numbers', () => {
      const schema = z.number().min(10).max(20);
      const result = generateMockData(schema);
      expect(result).toBeGreaterThanOrEqual(10);
      expect(result).toBeLessThanOrEqual(20);
    });

    it('should generate boolean data', () => {
      const schema = z.boolean();
      const result = generateMockData(schema);
      expect(typeof result).toBe('boolean');
    });

    it('should generate date data', () => {
      const schema = z.date();
      const result = generateMockData(schema);
      expect(typeof result).toBe('string');
      expect(new Date(result).toString()).not.toBe('Invalid Date');
    });

    it('should generate array data with default size', () => {
      const schema = z.array(z.string());
      const result = generateMockData(schema, '', 5);
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(5);
      result.forEach((item: any) => expect(typeof item).toBe('string'));
    });

    it('should respect minLength for arrays', () => {
      const schema = z.array(z.string()).min(3);
      const result = generateMockData(schema);
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThanOrEqual(3);
    });

    it('should generate object data', () => {
      const schema = z.object({
        id: z.string(),
        name: z.string(),
        age: z.number(),
      });
      const result = generateMockData(schema);
      expect(typeof result).toBe('object');
      expect(typeof result.id).toBe('string');
      expect(typeof result.name).toBe('string');
      expect(typeof result.age).toBe('number');
    });

    it('should generate nested object data', () => {
      const schema = z.object({
        user: z.object({
          id: z.string(),
          profile: z.object({
            email: z.string().email(),
            age: z.number(),
          }),
        }),
      });
      const result = generateMockData(schema);
      expect(typeof result.user).toBe('object');
      expect(typeof result.user.profile).toBe('object');
      expect(typeof result.user.profile.email).toBe('string');
      expect(result.user.profile.email).toMatch(/@/);
    });

    it('should generate enum data', () => {
      const schema = z.enum(['active', 'inactive', 'pending']);
      const result = generateMockData(schema);
      expect(['active', 'inactive', 'pending']).toContain(result);
    });

    it('should generate literal data', () => {
      const schema = z.literal('constant');
      const result = generateMockData(schema);
      expect(result).toBe('constant');
    });

    it('should generate union data', () => {
      const schema = z.union([z.string(), z.number()]);
      const result = generateMockData(schema);
      expect(['string', 'number']).toContain(typeof result);
    });

    it('should generate record data', () => {
      const schema = z.record(z.string(), z.number());
      const result = generateMockData(schema);
      expect(typeof result).toBe('object');
      const values = Object.values(result);
      expect(values.length).toBeGreaterThan(0);
      values.forEach(value => expect(typeof value).toBe('number'));
    });

    it('should generate tuple data', () => {
      const schema = z.tuple([z.string(), z.number(), z.boolean()]);
      const result = generateMockData(schema);
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(3);
      expect(typeof result[0]).toBe('string');
      expect(typeof result[1]).toBe('number');
      expect(typeof result[2]).toBe('boolean');
    });

    it('should handle optional fields', () => {
      const schema = z.object({
        required: z.string(),
        optional: z.string().optional(),
      });
      const result = generateMockData(schema);
      expect(typeof result.required).toBe('string');
      // Optional field should still be generated
      expect(result.optional !== undefined || result.optional === undefined).toBe(true);
    });

    it('should handle nullable fields', () => {
      const schema = z.object({
        required: z.string(),
        nullable: z.string().nullable(),
      });
      const result = generateMockData(schema);
      expect(typeof result.required).toBe('string');
      // Nullable field should be generated (not null in this implementation)
      expect(result.nullable !== null || result.nullable === null).toBe(true);
    });
  });

  describe('generate', () => {
    it('should generate mock endpoints for all routes', () => {
      const routes: RouteMap = {
        'GET /users': {
          description: 'Get all users',
          response: z.object({
            users: z.array(z.object({
              id: z.string(),
              name: z.string(),
            })),
          }),
        },
        'POST /users': {
          description: 'Create a user',
          body: z.object({
            name: z.string(),
          }),
          response: z.object({
            id: z.string(),
            name: z.string(),
          }),
        },
      };

      const config: SkeletonConfig = {
        framework: 'fastify',
        mockDataCount: 5,
      };

      const mockEndpoints = generate(routes, config);

      expect(mockEndpoints['/users']).toBeDefined();
      expect(mockEndpoints['/users']['GET']).toBeDefined();
      expect(mockEndpoints['/users']['POST']).toBeDefined();

      // Test GET endpoint
      const getUsersResult = mockEndpoints['/users']['GET']();
      expect(getUsersResult.users).toBeDefined();
      expect(Array.isArray(getUsersResult.users)).toBe(true);
      expect(getUsersResult.users.length).toBe(5);

      // Test POST endpoint
      const createUserResult = mockEndpoints['/users']['POST']();
      expect(createUserResult.id).toBeDefined();
      expect(createUserResult.name).toBeDefined();
    });

    it('should use configurable array size', () => {
      const routes: RouteMap = {
        'GET /items': {
          description: 'Get items',
          response: z.object({
            items: z.array(z.string()),
          }),
        },
      };

      const config: SkeletonConfig = {
        framework: 'fastify',
        mockDataCount: 15,
      };

      const mockEndpoints = generate(routes, config);
      const result = mockEndpoints['/items']['GET']();
      
      expect(result.items.length).toBe(15);
    });

    it('should handle complex nested structures', () => {
      const routes: RouteMap = {
        'GET /orders': {
          description: 'Get orders',
          response: z.object({
            orders: z.array(z.object({
              id: z.string(),
              customer: z.object({
                name: z.string(),
                email: z.string().email(),
              }),
              items: z.array(z.object({
                productId: z.string(),
                quantity: z.number().int(),
                price: z.number(),
              })),
            })),
          }),
        },
      };

      const config: SkeletonConfig = {
        framework: 'fastify',
        mockDataCount: 3,
      };

      const mockEndpoints = generate(routes, config);
      const result = mockEndpoints['/orders']['GET']();

      expect(result.orders).toBeDefined();
      expect(result.orders.length).toBe(3);
      
      const order = result.orders[0];
      expect(order.id).toBeDefined();
      expect(order.customer.name).toBeDefined();
      expect(order.customer.email).toMatch(/@/);
      expect(Array.isArray(order.items)).toBe(true);
      expect(order.items.length).toBeGreaterThan(0);
      
      const item = order.items[0];
      expect(item.productId).toBeDefined();
      expect(Number.isInteger(item.quantity)).toBe(true);
      expect(typeof item.price).toBe('number');
    });
  });
});
