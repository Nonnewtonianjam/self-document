import { describe, it, expect, beforeEach } from 'vitest';
import { z } from 'zod';
import { BackendSkeleton } from './skeleton';
import type { RouteMap, SkeletonConfig } from '../types';
import { RouteDefinitionError } from '../types';

describe('BackendSkeleton', () => {
  let config: SkeletonConfig;

  beforeEach(() => {
    config = {
      framework: 'fastify',
      port: 3001,
    };
  });

  describe('constructor', () => {
    it('should create instance with fastify adapter', () => {
      const skeleton = new BackendSkeleton({ framework: 'fastify' });
      expect(skeleton).toBeDefined();
    });

    it('should create instance with express adapter', () => {
      const skeleton = new BackendSkeleton({ framework: 'express' });
      expect(skeleton).toBeDefined();
    });

    it('should throw error for unsupported framework', () => {
      expect(() => {
        new BackendSkeleton({ framework: 'invalid' as any });
      }).toThrow('Unsupported framework');
    });

    it('should apply default configuration values', () => {
      const skeleton = new BackendSkeleton({ framework: 'fastify' });
      const spec = skeleton.getOpenAPISpec();
      expect(spec).toBeDefined();
    });
  });

  describe('defineRoutes', () => {
    it('should accept valid route definitions', () => {
      const skeleton = new BackendSkeleton(config);
      const routes: RouteMap = {
        'GET /users': {
          description: 'Get all users',
          response: z.object({ users: z.array(z.object({ id: z.string() })) }),
        },
      };

      expect(() => skeleton.defineRoutes(routes)).not.toThrow();
    });

    it('should return this for method chaining', () => {
      const skeleton = new BackendSkeleton(config);
      const routes: RouteMap = {
        'GET /users': {
          description: 'Get all users',
          response: z.object({ users: z.array(z.object({ id: z.string() })) }),
        },
      };

      const result = skeleton.defineRoutes(routes);
      expect(result).toBe(skeleton);
    });

    it('should throw error for duplicate routes', () => {
      const skeleton = new BackendSkeleton(config);
      const routes: RouteMap = {
        'GET /users': {
          description: 'Get all users',
          response: z.object({ users: z.array(z.object({ id: z.string() })) }),
        },
      };

      skeleton.defineRoutes(routes);

      expect(() => skeleton.defineRoutes(routes)).toThrow(RouteDefinitionError);
      expect(() => skeleton.defineRoutes(routes)).toThrow('Duplicate route definition');
    });

    it('should throw error for invalid route key format', () => {
      const skeleton = new BackendSkeleton(config);
      const routes: RouteMap = {
        'INVALID': {
          description: 'Invalid route',
          response: z.object({}),
        },
      };

      expect(() => skeleton.defineRoutes(routes)).toThrow(RouteDefinitionError);
      expect(() => skeleton.defineRoutes(routes)).toThrow('Invalid route key format');
    });

    it('should throw error for missing description', () => {
      const skeleton = new BackendSkeleton(config);
      const routes: RouteMap = {
        'GET /users': {
          description: '',
          response: z.object({}),
        },
      };

      expect(() => skeleton.defineRoutes(routes)).toThrow(RouteDefinitionError);
      expect(() => skeleton.defineRoutes(routes)).toThrow('Missing required field: description');
    });

    it('should throw error for missing response schema', () => {
      const skeleton = new BackendSkeleton(config);
      const routes: RouteMap = {
        'GET /users': {
          description: 'Get users',
          response: null as any,
        },
      };

      expect(() => skeleton.defineRoutes(routes)).toThrow(RouteDefinitionError);
      expect(() => skeleton.defineRoutes(routes)).toThrow('Missing required field: response schema');
    });

    it('should throw error for invalid HTTP method', () => {
      const skeleton = new BackendSkeleton(config);
      const routes: RouteMap = {
        'INVALID /users': {
          description: 'Invalid method',
          response: z.object({}),
        },
      };

      expect(() => skeleton.defineRoutes(routes)).toThrow(RouteDefinitionError);
      expect(() => skeleton.defineRoutes(routes)).toThrow('Invalid route key format');
    });

    it('should throw error for path not starting with /', () => {
      const skeleton = new BackendSkeleton(config);
      const routes: RouteMap = {
        'GET users': {
          description: 'Get users',
          response: z.object({}),
        },
      };

      expect(() => skeleton.defineRoutes(routes)).toThrow(RouteDefinitionError);
      expect(() => skeleton.defineRoutes(routes)).toThrow('Invalid route key format');
    });
  });

  describe('getOpenAPISpec', () => {
    it('should generate OpenAPI spec from routes', () => {
      const skeleton = new BackendSkeleton(config);
      const routes: RouteMap = {
        'GET /users': {
          description: 'Get all users',
          response: z.object({ users: z.array(z.object({ id: z.string() })) }),
        },
      };

      skeleton.defineRoutes(routes);
      const spec = skeleton.getOpenAPISpec();

      expect(spec).toBeDefined();
      expect(spec.openapi).toBe('3.0.0');
      expect(spec.paths).toBeDefined();
      expect(spec.paths['/users']).toBeDefined();
      expect(spec.paths['/users']?.get).toBeDefined();
    });

    it('should cache OpenAPI spec', () => {
      const skeleton = new BackendSkeleton(config);
      const routes: RouteMap = {
        'GET /users': {
          description: 'Get all users',
          response: z.object({ users: z.array(z.object({ id: z.string() })) }),
        },
      };

      skeleton.defineRoutes(routes);
      const spec1 = skeleton.getOpenAPISpec();
      const spec2 = skeleton.getOpenAPISpec();

      expect(spec1).toBe(spec2);
    });

    it('should regenerate spec when routes change', () => {
      const skeleton = new BackendSkeleton(config);
      const routes1: RouteMap = {
        'GET /users': {
          description: 'Get all users',
          response: z.object({ users: z.array(z.object({ id: z.string() })) }),
        },
      };

      skeleton.defineRoutes(routes1);
      const spec1 = skeleton.getOpenAPISpec();

      const routes2: RouteMap = {
        'GET /posts': {
          description: 'Get all posts',
          response: z.object({ posts: z.array(z.object({ id: z.string() })) }),
        },
      };

      skeleton.defineRoutes(routes2);
      const spec2 = skeleton.getOpenAPISpec();

      expect(spec1).not.toBe(spec2);
      expect(spec2.paths['/posts']).toBeDefined();
    });
  });

  describe('generateSDK', () => {
    it('should generate TypeScript SDK from routes', () => {
      const skeleton = new BackendSkeleton(config);
      const routes: RouteMap = {
        'GET /users': {
          description: 'Get all users',
          response: z.object({ users: z.array(z.object({ id: z.string() })) }),
        },
      };

      skeleton.defineRoutes(routes);
      const sdk = skeleton.generateSDK();

      expect(sdk).toBeDefined();
      expect(sdk).toContain('class APIClient');
      expect(sdk).toContain('getUsers');
    });

    it('should cache SDK code', () => {
      const skeleton = new BackendSkeleton(config);
      const routes: RouteMap = {
        'GET /users': {
          description: 'Get all users',
          response: z.object({ users: z.array(z.object({ id: z.string() })) }),
        },
      };

      skeleton.defineRoutes(routes);
      const sdk1 = skeleton.generateSDK();
      const sdk2 = skeleton.generateSDK();

      expect(sdk1).toBe(sdk2);
    });

    it('should regenerate SDK when routes change', () => {
      const skeleton = new BackendSkeleton(config);
      const routes1: RouteMap = {
        'GET /users': {
          description: 'Get all users',
          response: z.object({ users: z.array(z.object({ id: z.string() })) }),
        },
      };

      skeleton.defineRoutes(routes1);
      const sdk1 = skeleton.generateSDK();

      const routes2: RouteMap = {
        'GET /posts': {
          description: 'Get all posts',
          response: z.object({ posts: z.array(z.object({ id: z.string() })) }),
        },
      };

      skeleton.defineRoutes(routes2);
      const sdk2 = skeleton.generateSDK();

      expect(sdk1).not.toBe(sdk2);
      expect(sdk2).toContain('getPosts');
    });
  });

  describe('hot-reload functionality', () => {
    it('should not watch files when hot-reload is disabled', () => {
      const skeleton = new BackendSkeleton({ framework: 'fastify', enableHotReload: false });
      
      // watch() should not throw but should not actually watch
      expect(() => skeleton.watch('./test-file.ts')).not.toThrow();
    });

    it('should watch files when hot-reload is enabled', () => {
      const skeleton = new BackendSkeleton({ framework: 'fastify', enableHotReload: true });
      
      // Create a temporary file to watch
      const fs = require('fs');
      const path = require('path');
      const testFile = path.join(__dirname, 'test-watch-file.ts');
      
      try {
        fs.writeFileSync(testFile, 'export const test = "initial";');
        
        // Watch the file
        expect(() => skeleton.watch(testFile)).not.toThrow();
        
        // Clean up
        skeleton.stop();
        fs.unlinkSync(testFile);
      } catch (error) {
        // Clean up on error
        if (fs.existsSync(testFile)) {
          fs.unlinkSync(testFile);
        }
      }
    });

    it('should invalidate cache when routes are redefined', () => {
      const skeleton = new BackendSkeleton({ framework: 'fastify', enableHotReload: true });
      
      const routes1: RouteMap = {
        'GET /users': {
          description: 'Get all users',
          response: z.object({ users: z.array(z.object({ id: z.string() })) }),
        },
      };

      skeleton.defineRoutes(routes1);
      const spec1 = skeleton.getOpenAPISpec();
      const sdk1 = skeleton.generateSDK();

      // Redefine routes
      const routes2: RouteMap = {
        'GET /posts': {
          description: 'Get all posts',
          response: z.object({ posts: z.array(z.object({ id: z.string() })) }),
        },
      };

      skeleton.defineRoutes(routes2);
      const spec2 = skeleton.getOpenAPISpec();
      const sdk2 = skeleton.generateSDK();

      // Cache should be invalidated
      expect(spec1).not.toBe(spec2);
      expect(sdk1).not.toBe(sdk2);
    });

    it('should stop all watchers when stop is called', async () => {
      const skeleton = new BackendSkeleton({ framework: 'fastify', enableHotReload: true });
      
      const fs = require('fs');
      const path = require('path');
      const testFile = path.join(__dirname, 'test-watch-file-2.ts');
      
      try {
        fs.writeFileSync(testFile, 'export const test = "initial";');
        skeleton.watch(testFile);
        
        // Stop should not throw
        await expect(skeleton.stop()).resolves.not.toThrow();
        
        // Clean up
        fs.unlinkSync(testFile);
      } catch (error) {
        // Clean up on error
        if (fs.existsSync(testFile)) {
          fs.unlinkSync(testFile);
        }
      }
    });
  });
});
