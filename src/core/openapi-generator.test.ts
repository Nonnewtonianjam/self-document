import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { generate, generatePathItem, convertZodToJsonSchema } from './openapi-generator';
import type { RouteMap, SkeletonConfig } from '../types';

describe('OpenAPI Generator', () => {
  const defaultConfig: SkeletonConfig = {
    framework: 'fastify',
    port: 3000,
    basePath: 'http://localhost:3000',
    apiPrefix: '/api',
    mockPrefix: '/mock',
    docsPath: '/docs',
    sdkPath: '/sdk',
  };

  describe('convertZodToJsonSchema', () => {
    it('should convert simple Zod string schema to JSON Schema', () => {
      const schema = z.string();
      const jsonSchema = convertZodToJsonSchema(schema);
      
      expect(jsonSchema.type).toBe('string');
    });

    it('should convert Zod object schema to JSON Schema', () => {
      const schema = z.object({
        name: z.string(),
        age: z.number(),
      });
      const jsonSchema = convertZodToJsonSchema(schema);
      
      expect(jsonSchema.type).toBe('object');
      expect(jsonSchema.properties).toBeDefined();
      expect(jsonSchema.properties.name).toBeDefined();
      expect(jsonSchema.properties.age).toBeDefined();
    });

    it('should handle optional fields', () => {
      const schema = z.object({
        required: z.string(),
        optional: z.string().optional(),
      });
      const jsonSchema = convertZodToJsonSchema(schema);
      
      expect(jsonSchema.required).toContain('required');
      expect(jsonSchema.required).not.toContain('optional');
    });
  });

  describe('generatePathItem', () => {
    it('should generate path item for GET route', () => {
      const definition = {
        description: 'Get all users',
        response: z.object({
          users: z.array(z.object({
            id: z.string(),
            name: z.string(),
          })),
        }),
      };

      const pathItem = generatePathItem('GET', '/users', definition);
      
      expect(pathItem.get).toBeDefined();
      expect(pathItem.get?.description).toBe('Get all users');
      expect(pathItem.get?.responses['200']).toBeDefined();
    });

    it('should generate path item for POST route with body', () => {
      const definition = {
        description: 'Create a user',
        body: z.object({
          name: z.string(),
          email: z.string().email(),
        }),
        response: z.object({
          id: z.string(),
          name: z.string(),
          email: z.string(),
        }),
      };

      const pathItem = generatePathItem('POST', '/users', definition);
      
      expect(pathItem.post).toBeDefined();
      expect(pathItem.post?.requestBody).toBeDefined();
      expect(pathItem.post?.responses['200']).toBeDefined();
      expect(pathItem.post?.responses['400']).toBeDefined();
    });

    it('should generate parameters for query schema', () => {
      const definition = {
        description: 'Search users',
        query: z.object({
          search: z.string(),
          limit: z.number().optional(),
        }),
        response: z.object({
          users: z.array(z.object({ id: z.string() })),
        }),
      };

      const pathItem = generatePathItem('GET', '/users', definition);
      
      expect(pathItem.get?.parameters).toBeDefined();
      expect(pathItem.get?.parameters?.length).toBeGreaterThan(0);
      
      const searchParam = pathItem.get?.parameters?.find((p: any) => p.name === 'search') as any;
      expect(searchParam).toBeDefined();
      expect(searchParam.in).toBe('query');
      expect(searchParam.required).toBe(true);
    });

    it('should generate parameters for path params', () => {
      const definition = {
        description: 'Get user by ID',
        params: z.object({
          id: z.string(),
        }),
        response: z.object({
          id: z.string(),
          name: z.string(),
        }),
      };

      const pathItem = generatePathItem('GET', '/users/:id', definition);
      
      expect(pathItem.get?.parameters).toBeDefined();
      const idParam = pathItem.get?.parameters?.find((p: any) => p.name === 'id') as any;
      expect(idParam).toBeDefined();
      expect(idParam.in).toBe('path');
      expect(idParam.required).toBe(true);
    });

    it('should include examples when provided', () => {
      const definition = {
        description: 'Create a user',
        body: z.object({
          name: z.string(),
        }),
        response: z.object({
          id: z.string(),
          name: z.string(),
        }),
        examples: {
          request: { name: 'John Doe' },
          response: { id: '123', name: 'John Doe' },
        },
      };

      const pathItem = generatePathItem('POST', '/users', definition);
      
      const requestBody = pathItem.post?.requestBody as any;
      expect(requestBody?.content?.['application/json']?.example).toEqual({
        name: 'John Doe',
      });
      
      const response = pathItem.post?.responses['200'] as any;
      expect(response?.content?.['application/json']?.example).toEqual({
        id: '123',
        name: 'John Doe',
      });
    });

    it('should include tags when provided', () => {
      const definition = {
        description: 'Get users',
        tags: ['users', 'admin'],
        response: z.object({ users: z.array(z.any()) }),
      };

      const pathItem = generatePathItem('GET', '/users', definition);
      
      expect(pathItem.get?.tags).toEqual(['users', 'admin']);
    });

    it('should mark route as deprecated when specified', () => {
      const definition = {
        description: 'Old endpoint',
        deprecated: true,
        response: z.object({ data: z.string() }),
      };

      const pathItem = generatePathItem('GET', '/old', definition);
      
      expect(pathItem.get?.deprecated).toBe(true);
    });
  });

  describe('generate', () => {
    it('should generate complete OpenAPI spec from route map', () => {
      const routes: RouteMap = {
        'GET /users': {
          description: 'Get all users',
          tags: ['users'],
          response: z.object({
            users: z.array(z.object({
              id: z.string(),
              name: z.string(),
            })),
          }),
        },
        'POST /users': {
          description: 'Create a user',
          tags: ['users'],
          body: z.object({
            name: z.string(),
            email: z.string().email(),
          }),
          response: z.object({
            id: z.string(),
            name: z.string(),
            email: z.string(),
          }),
        },
      };

      const spec = generate(routes, defaultConfig);
      
      expect(spec.openapi).toBe('3.0.0');
      expect(spec.info).toBeDefined();
      expect(spec.info.title).toBe('API Documentation');
      expect(spec.servers).toBeDefined();
      expect(spec.servers).toHaveLength(1);
      expect(spec.servers![0].url).toBe('http://localhost:3000');
      expect(spec.paths).toBeDefined();
      
      const usersPath = spec.paths['/users'];
      expect(usersPath).toBeDefined();
      expect(usersPath!.get).toBeDefined();
      expect(usersPath!.post).toBeDefined();
    });

    it('should include components section', () => {
      const routes: RouteMap = {
        'GET /users': {
          description: 'Get users',
          response: z.object({ users: z.array(z.any()) }),
        },
      };

      const spec = generate(routes, defaultConfig);
      
      expect(spec.components).toBeDefined();
      expect(spec.components!.schemas).toBeDefined();
    });

    it('should handle multiple routes with different paths', () => {
      const routes: RouteMap = {
        'GET /users': {
          description: 'Get users',
          response: z.object({ users: z.array(z.any()) }),
        },
        'GET /posts': {
          description: 'Get posts',
          response: z.object({ posts: z.array(z.any()) }),
        },
        'GET /comments': {
          description: 'Get comments',
          response: z.object({ comments: z.array(z.any()) }),
        },
      };

      const spec = generate(routes, defaultConfig);
      
      expect(Object.keys(spec.paths)).toHaveLength(3);
      expect(spec.paths['/users']).toBeDefined();
      expect(spec.paths['/posts']).toBeDefined();
      expect(spec.paths['/comments']).toBeDefined();
    });

    it('should handle multiple methods on same path', () => {
      const routes: RouteMap = {
        'GET /users': {
          description: 'Get users',
          response: z.object({ users: z.array(z.any()) }),
        },
        'POST /users': {
          description: 'Create user',
          body: z.object({ name: z.string() }),
          response: z.object({ id: z.string() }),
        },
        'DELETE /users': {
          description: 'Delete all users',
          response: z.object({ deleted: z.number() }),
        },
      };

      const spec = generate(routes, defaultConfig);
      
      const usersPath = spec.paths['/users'];
      expect(usersPath).toBeDefined();
      expect(usersPath!.get).toBeDefined();
      expect(usersPath!.post).toBeDefined();
      expect(usersPath!.delete).toBeDefined();
    });

    it('should include validation error response for routes with validation', () => {
      const routes: RouteMap = {
        'POST /users': {
          description: 'Create user',
          body: z.object({ name: z.string() }),
          response: z.object({ id: z.string() }),
        },
      };

      const spec = generate(routes, defaultConfig);
      
      const usersPath = spec.paths['/users'];
      const postOp = usersPath?.post;
      expect(postOp?.responses['400']).toBeDefined();
      const errorResponse = postOp?.responses['400'] as any;
      expect(errorResponse.description).toBe('Validation Error');
    });

    it('should include 500 error response for all routes', () => {
      const routes: RouteMap = {
        'GET /users': {
          description: 'Get users',
          response: z.object({ users: z.array(z.any()) }),
        },
      };

      const spec = generate(routes, defaultConfig);
      
      const usersPath = spec.paths['/users'];
      const getOp = usersPath?.get;
      expect(getOp?.responses['500']).toBeDefined();
      const errorResponse = getOp?.responses['500'] as any;
      expect(errorResponse.description).toBe('Internal Server Error');
    });
  });
});
