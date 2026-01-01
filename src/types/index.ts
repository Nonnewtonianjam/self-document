import { z } from 'zod';
import type { OpenAPIV3 } from 'openapi-types';

/**
 * HTTP methods supported by the framework
 */
export type HTTPMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/**
 * Context object passed to route handlers
 */
export interface RouteContext {
  body?: any;
  query?: any;
  params?: any;
  headers?: any;
}

/**
 * Route handler function type
 */
export type RouteHandler = (context: RouteContext) => Promise<any> | any;

/**
 * Definition of a single API route
 */
export interface RouteDefinition {
  description: string;
  tags?: string[];
  summary?: string;
  body?: z.ZodSchema;
  query?: z.ZodSchema;
  params?: z.ZodSchema;
  headers?: z.ZodSchema;
  response: z.ZodSchema;
  handler?: RouteHandler;
  examples?: {
    request?: any;
    response?: any;
  };
  deprecated?: boolean;
}

/**
 * Map of routes with key format: "METHOD /path"
 */
export interface RouteMap {
  [key: string]: RouteDefinition;
}

/**
 * Configuration options for the Backend Skeleton
 */
export interface SkeletonConfig {
  framework: 'fastify' | 'express';
  port?: number;
  basePath?: string;
  apiPrefix?: string;
  mockPrefix?: string;
  docsPath?: string;
  sdkPath?: string;
  enableHotReload?: boolean;
  mockDataCount?: number;
}

/**
 * Validation error details
 */
export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

/**
 * Validation error response
 */
export interface ValidationErrorResponse {
  error: 'Validation Error';
  status: 400;
  details: ValidationError[];
}

/**
 * Client options for generated SDK
 */
export interface ClientOptions {
  headers?: Record<string, string>;
  timeout?: number;
}

/**
 * API response wrapper
 */
export interface APIResponse<T> {
  data: T;
  status: number;
  headers: Record<string, string>;
}

/**
 * API error response
 */
export interface APIError {
  message: string;
  status: number;
  errors?: ValidationError[];
}

/**
 * Custom error for route definition issues
 */
export class RouteDefinitionError extends Error {
  constructor(
    public route: string,
    public issue: string
  ) {
    super(`Invalid route definition for ${route}: ${issue}`);
    this.name = 'RouteDefinitionError';
  }
}

/**
 * OpenAPI-related type definitions
 */
export type OpenAPISpec = OpenAPIV3.Document;
export type PathItemObject = OpenAPIV3.PathItemObject;
export type OperationObject = OpenAPIV3.OperationObject;
export type SchemaObject = OpenAPIV3.SchemaObject;
export type ParameterObject = OpenAPIV3.ParameterObject;
export type RequestBodyObject = OpenAPIV3.RequestBodyObject;
export type ResponseObject = OpenAPIV3.ResponseObject;
export type ComponentsObject = OpenAPIV3.ComponentsObject;
export type InfoObject = OpenAPIV3.InfoObject;
export type ServerObject = OpenAPIV3.ServerObject;
export type PathsObject = OpenAPIV3.PathsObject;

/**
 * JSON Schema type (used for schema conversion)
 */
export type JSONSchema = OpenAPIV3.SchemaObject;

/**
 * Mock endpoint map structure
 */
export interface MockEndpointMap {
  [path: string]: {
    [method: string]: () => any;
  };
}

/**
 * Faker method reference for mock data generation
 */
export interface FakerMethod {
  category: string;
  method: string;
}

/**
 * Generic error response structure
 */
export interface ErrorResponse {
  error: string;
  status: number;
  message: string;
  stack?: string;
}
