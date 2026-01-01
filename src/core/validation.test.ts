import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import {
  formatValidationError,
  formatFieldPath,
  validateRequest,
  formatRuntimeError,
  isValidationError,
  createValidator,
} from './validation';

describe('validation module', () => {
  describe('formatFieldPath', () => {
    it('should format simple field path', () => {
      const path = formatFieldPath(['name']);
      expect(path).toBe('name');
    });

    it('should format nested field path', () => {
      const path = formatFieldPath(['user', 'name']);
      expect(path).toBe('user.name');
    });

    it('should format array index path', () => {
      const path = formatFieldPath(['users', 0, 'name']);
      expect(path).toBe('users[0].name');
    });

    it('should format deeply nested path', () => {
      const path = formatFieldPath(['data', 'users', 0, 'address', 'city']);
      expect(path).toBe('data.users[0].address.city');
    });

    it('should return "root" for empty path', () => {
      const path = formatFieldPath([]);
      expect(path).toBe('root');
    });
  });

  describe('formatValidationError', () => {
    it('should format Zod validation error', () => {
      const schema = z.object({
        name: z.string(),
        age: z.number(),
      });

      try {
        schema.parse({ name: 123, age: 'invalid' });
      } catch (error) {
        if (error instanceof z.ZodError) {
          const formatted = formatValidationError(error);
          
          expect(formatted.error).toBe('Validation Error');
          expect(formatted.status).toBe(400);
          expect(formatted.details).toHaveLength(2);
          expect(formatted.details[0].field).toBe('name');
          expect(formatted.details[1].field).toBe('age');
        }
      }
    });

    it('should format nested validation errors', () => {
      const schema = z.object({
        user: z.object({
          name: z.string(),
        }),
      });

      try {
        schema.parse({ user: { name: 123 } });
      } catch (error) {
        if (error instanceof z.ZodError) {
          const formatted = formatValidationError(error);
          
          expect(formatted.details[0].field).toBe('user.name');
        }
      }
    });
  });

  describe('validateRequest', () => {
    it('should validate valid data', () => {
      const schema = z.object({
        name: z.string(),
        age: z.number(),
      });

      const result = validateRequest(schema, { name: 'John', age: 30 }, 'body');
      
      expect(result).toEqual({ name: 'John', age: 30 });
    });

    it('should throw validation error for invalid data', () => {
      const schema = z.object({
        name: z.string(),
      });

      expect(() => {
        validateRequest(schema, { name: 123 }, 'body');
      }).toThrow();
    });

    it('should prefix field paths with field name', () => {
      const schema = z.object({
        name: z.string(),
      });

      try {
        validateRequest(schema, { name: 123 }, 'body');
      } catch (error: any) {
        expect(error.details[0].field).toBe('body.name');
      }
    });
  });

  describe('formatRuntimeError', () => {
    it('should format generic error in production', () => {
      const error = new Error('Something went wrong');
      const formatted = formatRuntimeError(error, false);

      expect(formatted.error).toBe('Error');
      expect(formatted.status).toBe(500);
      expect(formatted.message).toBe('Internal Server Error');
      expect(formatted.stack).toBeUndefined();
    });

    it('should include error message in development', () => {
      const error = new Error('Something went wrong');
      const formatted = formatRuntimeError(error, true);

      expect(formatted.message).toBe('Something went wrong');
      expect(formatted.stack).toBeDefined();
    });

    it('should handle UnauthorizedError', () => {
      const error = new Error('Invalid token');
      error.name = 'UnauthorizedError';
      const formatted = formatRuntimeError(error, false);

      expect(formatted.status).toBe(401);
      expect(formatted.message).toBe('Invalid token');
    });

    it('should handle NotFoundError', () => {
      const error = new Error('Resource not found');
      error.name = 'NotFoundError';
      const formatted = formatRuntimeError(error, false);

      expect(formatted.status).toBe(404);
      expect(formatted.message).toBe('Resource not found');
    });

    it('should handle BadRequestError', () => {
      const error = new Error('Invalid input');
      error.name = 'BadRequestError';
      const formatted = formatRuntimeError(error, false);

      expect(formatted.status).toBe(400);
      expect(formatted.message).toBe('Invalid input');
    });
  });

  describe('isValidationError', () => {
    it('should identify validation error', () => {
      const error = {
        error: 'Validation Error',
        status: 400,
        details: [],
      };

      expect(isValidationError(error)).toBe(true);
    });

    it('should reject non-validation error', () => {
      const error = {
        error: 'Internal Server Error',
        status: 500,
      };

      expect(isValidationError(error)).toBe(false);
    });

    it('should reject null', () => {
      expect(isValidationError(null)).toBeFalsy();
    });
  });

  describe('createValidator', () => {
    it('should validate body', () => {
      const validator = createValidator({
        body: z.object({ name: z.string() }),
      });

      const result = validator({
        body: { name: 'John' },
      });

      expect(result.body).toEqual({ name: 'John' });
    });

    it('should validate multiple fields', () => {
      const validator = createValidator({
        body: z.object({ name: z.string() }),
        query: z.object({ page: z.string() }),
      });

      const result = validator({
        body: { name: 'John' },
        query: { page: '1' },
      });

      expect(result.body).toEqual({ name: 'John' });
      expect(result.query).toEqual({ page: '1' });
    });

    it('should throw validation error for invalid data', () => {
      const validator = createValidator({
        body: z.object({ name: z.string() }),
      });

      expect(() => {
        validator({ body: { name: 123 } });
      }).toThrow();
    });

    it('should handle missing optional fields', () => {
      const validator = createValidator({
        body: z.object({ name: z.string() }),
      });

      const result = validator({
        body: { name: 'John' },
      });

      expect(result.query).toBeUndefined();
      expect(result.params).toBeUndefined();
    });
  });
});
