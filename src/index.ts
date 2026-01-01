/**
 * Self-Documenting Backend Skeleton
 * 
 * A universal backend framework that uses route definitions as the single source of truth
 * to automatically generate API documentation, type-safe frontend SDKs, mock data endpoints,
 * validation schemas, and example requests/responses.
 * 
 * @packageDocumentation
 */

// Core class export
export { BackendSkeleton } from './core/skeleton';

// Type exports
export type {
  HTTPMethod,
  RouteContext,
  RouteHandler,
  RouteDefinition,
  RouteMap,
  SkeletonConfig,
  ValidationError,
  ValidationErrorResponse,
  ClientOptions,
  APIResponse,
  APIError,
  OpenAPISpec,
  PathItemObject,
  OperationObject,
  SchemaObject,
  ParameterObject,
  RequestBodyObject,
  ResponseObject,
  ComponentsObject,
  InfoObject,
  ServerObject,
  PathsObject,
  JSONSchema,
  MockEndpointMap,
  FakerMethod,
  ErrorResponse
} from './types';

// Error class export
export { RouteDefinitionError } from './types';

// Utility functions
import type { RouteMap } from './types';

/**
 * Helper function to define routes with type safety
 * 
 * This is a simple identity function that provides better IDE support
 * and type checking when defining routes.
 * 
 * @param routes - Map of route definitions with keys in format "METHOD /path"
 * @returns The same route map with full type information
 * 
 * @example
 * ```typescript
 * import { defineRoutes } from 'self-documenting-backend';
 * import { z } from 'zod';
 * 
 * const routes = defineRoutes({
 *   'GET /users': {
 *     description: 'Get all users',
 *     tags: ['users'],
 *     response: z.object({
 *       users: z.array(z.object({
 *         id: z.string().uuid(),
 *         name: z.string(),
 *         email: z.string().email()
 *       }))
 *     })
 *   },
 *   'POST /users': {
 *     description: 'Create a new user',
 *     tags: ['users'],
 *     body: z.object({
 *       name: z.string().min(1),
 *       email: z.string().email()
 *     }),
 *     response: z.object({
 *       id: z.string().uuid(),
 *       name: z.string(),
 *       email: z.string().email()
 *     })
 *   }
 * });
 * ```
 */
export function defineRoutes(routes: RouteMap): RouteMap {
  return routes;
}
