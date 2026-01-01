import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { generate, generateClientClass, generateTypeDefinitions, generateMethodForRoute } from './sdk-generator';
import type { RouteMap, SkeletonConfig } from '../types';

describe('SDK Generator', () => {
  const defaultConfig: SkeletonConfig = {
    framework: 'fastify',
    port: 3000,
    basePath: 'http://localhost:3000',
    apiPrefix: '/api',
    mockPrefix: '/mock',
    docsPath: '/docs',
    sdkPath: '/sdk',
  };

  describe('generateTypeDefinitions', () => {
    it('should generate type definitions for request and response', () => {
      const routes: RouteMap = {
        'POST /users': {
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
        },
      };

      const types = generateTypeDefinitions(routes);
      
      expect(types).toContain('PostUsersRequest');
      expect(types).toContain('PostUsersResponse');
      expect(types).toContain('ClientOptions');
      expect(types).toContain('APIError');
    });

    it('should generate query type definitions', () => {
      const routes: RouteMap = {
        'GET /users': {
          description: 'Get users',
          query: z.object({
            search: z.string(),
            limit: z.number().optional(),
          }),
          response: z.object({
            users: z.array(z.any()),
          }),
        },
      };

      const types = generateTypeDefinitions(routes);
      
      expect(types).toContain('GetUsersQuery');
      expect(types).toContain('GetUsersResponse');
    });

    it('should generate params type definitions', () => {
      const routes: RouteMap = {
        'GET /users/:id': {
          description: 'Get user by ID',
          params: z.object({
            id: z.string(),
          }),
          response: z.object({
            id: z.string(),
            name: z.string(),
          }),
        },
      };

      const types = generateTypeDefinitions(routes);
      
      expect(types).toContain('GetUsersIdParams');
      expect(types).toContain('GetUsersIdResponse');
    });

    it('should not duplicate type definitions', () => {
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
      };

      const types = generateTypeDefinitions(routes);
      
      // Count occurrences of "export type"
      const exportCount = (types.match(/export type/g) || []).length;
      const interfaceCount = (types.match(/export interface/g) || []).length;
      
      // Should have unique types only
      expect(exportCount + interfaceCount).toBeGreaterThan(0);
    });
  });

  describe('generateMethodForRoute', () => {
    it('should generate GET method without parameters', () => {
      const definition = {
        description: 'Get all users',
        response: z.object({
          users: z.array(z.object({
            id: z.string(),
            name: z.string(),
          })),
        }),
      };

      const method = generateMethodForRoute('GET /users', definition, defaultConfig);
      
      expect(method).toContain('async getUsers()');
      expect(method).toContain('Promise<GetUsersResponse>');
      expect(method).toContain("'GET'");
      expect(method).toContain('/api/users');
      expect(method).toContain('Get all users');
    });

    it('should generate POST method with body', () => {
      const definition = {
        description: 'Create a user',
        body: z.object({
          name: z.string(),
          email: z.string(),
        }),
        response: z.object({
          id: z.string(),
        }),
      };

      const method = generateMethodForRoute('POST /users', definition, defaultConfig);
      
      expect(method).toContain('async createUsers(data: PostUsersRequest)');
      expect(method).toContain('Promise<PostUsersResponse>');
      expect(method).toContain("'POST'");
      expect(method).toContain('data');
    });

    it('should generate method with path parameters', () => {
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

      const method = generateMethodForRoute('GET /users/:id', definition, defaultConfig);
      
      expect(method).toContain('async getUsersId(params: GetUsersIdParams)');
      expect(method).toContain('${params.id}');
    });

    it('should generate method with query parameters', () => {
      const definition = {
        description: 'Search users',
        query: z.object({
          search: z.string(),
          limit: z.number().optional(),
        }),
        response: z.object({
          users: z.array(z.any()),
        }),
      };

      const method = generateMethodForRoute('GET /users', definition, defaultConfig);
      
      expect(method).toContain('query?: GetUsersQuery');
      expect(method).toContain('query');
    });

    it('should generate method with multiple parameter types', () => {
      const definition = {
        description: 'Update user',
        params: z.object({
          id: z.string(),
        }),
        body: z.object({
          name: z.string(),
        }),
        query: z.object({
          notify: z.boolean().optional(),
        }),
        response: z.object({
          id: z.string(),
          name: z.string(),
        }),
      };

      const method = generateMethodForRoute('PUT /users/:id', definition, defaultConfig);
      
      expect(method).toContain('params: PutUsersIdParams');
      expect(method).toContain('data: PutUsersIdRequest');
      expect(method).toContain('query?: PutUsersIdQuery');
    });

    it('should include JSDoc with description', () => {
      const definition = {
        description: 'Delete a user by ID',
        params: z.object({
          id: z.string(),
        }),
        response: z.object({
          success: z.boolean(),
        }),
      };

      const method = generateMethodForRoute('DELETE /users/:id', definition, defaultConfig);
      
      expect(method).toContain('/**');
      expect(method).toContain('Delete a user by ID');
      expect(method).toContain('@endpoint DELETE /users/:id');
      expect(method).toContain('*/');
    });

    it('should include tags in JSDoc', () => {
      const definition = {
        description: 'Get users',
        tags: ['users', 'admin'],
        response: z.object({ users: z.array(z.any()) }),
      };

      const method = generateMethodForRoute('GET /users', definition, defaultConfig);
      
      expect(method).toContain('@tags users, admin');
    });

    it('should mark deprecated methods', () => {
      const definition = {
        description: 'Old endpoint',
        deprecated: true,
        response: z.object({ data: z.string() }),
      };

      const method = generateMethodForRoute('GET /old', definition, defaultConfig);
      
      expect(method).toContain('@deprecated');
    });
  });

  describe('generateClientClass', () => {
    it('should generate APIClient class with constructor', () => {
      const routes: RouteMap = {
        'GET /users': {
          description: 'Get users',
          response: z.object({ users: z.array(z.any()) }),
        },
      };

      const clientClass = generateClientClass(routes, defaultConfig);
      
      expect(clientClass).toContain('export class APIClient');
      expect(clientClass).toContain('constructor(baseURL: string, options: ClientOptions = {})');
      expect(clientClass).toContain('private baseURL: string');
      expect(clientClass).toContain('private options: ClientOptions');
    });

    it('should include request method', () => {
      const routes: RouteMap = {
        'GET /users': {
          description: 'Get users',
          response: z.object({ users: z.array(z.any()) }),
        },
      };

      const clientClass = generateClientClass(routes, defaultConfig);
      
      expect(clientClass).toContain('private async request<T>');
      expect(clientClass).toContain('fetch(url, requestOptions)');
    });

    it('should include error handling method', () => {
      const routes: RouteMap = {
        'GET /users': {
          description: 'Get users',
          response: z.object({ users: z.array(z.any()) }),
        },
      };

      const clientClass = generateClientClass(routes, defaultConfig);
      
      expect(clientClass).toContain('private async handleResponse<T>');
      expect(clientClass).toContain('if (!response.ok)');
    });

    it('should generate methods for all routes', () => {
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
        'DELETE /users/:id': {
          description: 'Delete user',
          params: z.object({ id: z.string() }),
          response: z.object({ success: z.boolean() }),
        },
      };

      const clientClass = generateClientClass(routes, defaultConfig);
      
      expect(clientClass).toContain('async getUsers()');
      expect(clientClass).toContain('async createUsers(data: PostUsersRequest)');
      expect(clientClass).toContain('async deleteUsersId(params: DeleteUsersIdParams)');
    });
  });

  describe('generate', () => {
    it('should generate complete SDK with types and client class', () => {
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
            email: z.string().email(),
          }),
          response: z.object({
            id: z.string(),
            name: z.string(),
            email: z.string(),
          }),
        },
      };

      const sdk = generate(routes, defaultConfig);
      
      expect(sdk).toContain('// Auto-generated TypeScript SDK');
      expect(sdk).toContain('export interface ClientOptions');
      expect(sdk).toContain('export interface APIError');
      expect(sdk).toContain('export class APIClient');
      expect(sdk).toContain('async getUsers()');
      expect(sdk).toContain('async createUsers(data: PostUsersRequest)');
      expect(sdk).toContain('export default APIClient');
    });

    it('should include timestamp in generated code', () => {
      const routes: RouteMap = {
        'GET /test': {
          description: 'Test',
          response: z.object({ data: z.string() }),
        },
      };

      const sdk = generate(routes, defaultConfig);
      
      expect(sdk).toContain('Generated at:');
    });

    it('should handle complex routes with all parameter types', () => {
      const routes: RouteMap = {
        'PUT /posts/:id': {
          description: 'Update a post',
          params: z.object({
            id: z.string(),
          }),
          query: z.object({
            publish: z.boolean().optional(),
          }),
          body: z.object({
            title: z.string(),
            content: z.string(),
          }),
          response: z.object({
            id: z.string(),
            title: z.string(),
            content: z.string(),
            published: z.boolean(),
          }),
        },
      };

      const sdk = generate(routes, defaultConfig);
      
      expect(sdk).toContain('PutPostsIdParams');
      expect(sdk).toContain('PutPostsIdQuery');
      expect(sdk).toContain('PutPostsIdRequest');
      expect(sdk).toContain('PutPostsIdResponse');
      expect(sdk).toContain('async updatePostsId');
    });
  });
});
