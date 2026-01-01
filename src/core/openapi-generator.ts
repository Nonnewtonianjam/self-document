import { z } from 'zod';
import type {
  OpenAPISpec,
  PathItemObject,
  OperationObject,
  ParameterObject,
  RequestBodyObject,
  ResponseObject,
  ComponentsObject,
  RouteMap,
  RouteDefinition,
  SkeletonConfig,
  HTTPMethod,
} from '../types';
import { zodToJsonSchema } from './schema-converter';

/**
 * Generates an OpenAPI 3.0 specification from route definitions
 * 
 * @param routes - Map of route definitions
 * @param config - Skeleton configuration
 * @returns Complete OpenAPI 3.0 specification
 */
export function generate(routes: RouteMap, config: SkeletonConfig): OpenAPISpec {
  const paths: Record<string, PathItemObject> = {};
  const components: ComponentsObject = {
    schemas: {},
  };

  // Process each route and generate path items
  for (const [routeKey, definition] of Object.entries(routes)) {
    const { method, path } = parseRouteKey(routeKey);
    
    if (!paths[path]) {
      paths[path] = {};
    }

    // Generate the operation object for this route
    const operation = generateOperation(method, path, definition, components);
    
    // Add operation to the appropriate HTTP method
    const methodLower = method.toLowerCase() as Lowercase<HTTPMethod>;
    paths[path][methodLower] = operation;
  }

  // Build the complete OpenAPI spec
  const spec: OpenAPISpec = {
    openapi: '3.0.0',
    info: {
      title: 'API Documentation',
      version: '1.0.0',
      description: 'Auto-generated API documentation from route definitions',
    },
    servers: [
      {
        url: config.basePath || `http://localhost:${config.port || 3000}`,
        description: 'Development server',
      },
    ],
    paths,
    components,
  };

  return spec;
}

/**
 * Parses a route key (e.g., "GET /users") into method and path
 * 
 * @param routeKey - Route key in format "METHOD /path"
 * @returns Object with method and path
 */
function parseRouteKey(routeKey: string): { method: HTTPMethod; path: string } {
  const [method, ...pathParts] = routeKey.split(' ');
  const routePath = pathParts.join(' ');
  
  return {
    method: method as HTTPMethod,
    path: routePath,
  };
}

/**
 * Generates an OpenAPI operation object for a single route
 * 
 * @param method - HTTP method
 * @param _path - Route path (unused but kept for future use)
 * @param definition - Route definition
 * @param _components - Components object to add reusable schemas (unused but kept for future use)
 * @returns OpenAPI operation object
 */
function generateOperation(
  method: HTTPMethod,
  _path: string,
  definition: RouteDefinition,
  _components: ComponentsObject
): OperationObject {
  const operation: OperationObject = {
    summary: definition.summary || definition.description,
    description: definition.description,
    tags: definition.tags,
    deprecated: definition.deprecated,
    parameters: [],
    responses: {},
  };

  // Generate path parameters
  if (definition.params) {
    const pathParams = generateParameters(definition.params, 'path');
    operation.parameters!.push(...pathParams);
  }

  // Generate query parameters
  if (definition.query) {
    const queryParams = generateParameters(definition.query, 'query');
    operation.parameters!.push(...queryParams);
  }

  // Generate header parameters
  if (definition.headers) {
    const headerParams = generateParameters(definition.headers, 'header');
    operation.parameters!.push(...headerParams);
  }

  // Remove parameters array if empty
  if (operation.parameters!.length === 0) {
    delete operation.parameters;
  }

  // Generate request body (for POST, PUT, PATCH)
  if (definition.body && ['POST', 'PUT', 'PATCH'].includes(method)) {
    operation.requestBody = generateRequestBody(definition.body, definition.examples?.request);
  }

  // Generate response
  operation.responses['200'] = generateResponse(definition.response, definition.examples?.response);

  // Add validation error response for routes with body/query/params
  if (definition.body || definition.query || definition.params) {
    operation.responses['400'] = {
      description: 'Validation Error',
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              error: { type: 'string', example: 'Validation Error' },
              status: { type: 'number', example: 400 },
              details: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    field: { type: 'string' },
                    message: { type: 'string' },
                    code: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    };
  }

  // Add generic error response
  operation.responses['500'] = {
    description: 'Internal Server Error',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            status: { type: 'number', example: 500 },
            message: { type: 'string' },
          },
        },
      },
    },
  };

  return operation;
}

/**
 * Generates parameter objects from a Zod schema
 * 
 * @param schema - Zod schema for parameters
 * @param location - Parameter location (path, query, header)
 * @returns Array of OpenAPI parameter objects
 */
function generateParameters(
  schema: z.ZodSchema,
  location: 'path' | 'query' | 'header'
): ParameterObject[] {
  const parameters: ParameterObject[] = [];

  // Convert schema to JSON Schema
  const jsonSchema = zodToJsonSchema(schema);

  // Handle object schemas
  if (jsonSchema.type === 'object' && jsonSchema.properties) {
    const required = jsonSchema.required || [];
    
    for (const [name, propSchema] of Object.entries(jsonSchema.properties)) {
      const param: ParameterObject = {
        name,
        in: location,
        required: required.includes(name),
        schema: propSchema as any,
      };

      // Add description if available
      if ((propSchema as any).description) {
        param.description = (propSchema as any).description;
      }

      parameters.push(param);
    }
  }

  return parameters;
}

/**
 * Generates a request body object from a Zod schema
 * 
 * @param schema - Zod schema for request body
 * @param example - Optional example request data
 * @returns OpenAPI request body object
 */
function generateRequestBody(
  schema: z.ZodSchema,
  example?: any
): RequestBodyObject {
  const jsonSchema = zodToJsonSchema(schema);

  const requestBody: RequestBodyObject = {
    required: true,
    content: {
      'application/json': {
        schema: jsonSchema as any,
      },
    },
  };

  // Add example if provided
  if (example) {
    requestBody.content['application/json'].example = example;
  }

  return requestBody;
}

/**
 * Generates a response object from a Zod schema
 * 
 * @param schema - Zod schema for response
 * @param example - Optional example response data
 * @returns OpenAPI response object
 */
function generateResponse(
  schema: z.ZodSchema,
  example?: any
): ResponseObject {
  const jsonSchema = zodToJsonSchema(schema);

  const response: ResponseObject = {
    description: 'Successful response',
    content: {
      'application/json': {
        schema: jsonSchema as any,
      },
    },
  };

  // Add example if provided
  if (example) {
    response.content!['application/json'].example = example;
  }

  return response;
}

/**
 * Converts Zod schema to JSON Schema format
 * This is a wrapper around the schema-converter function
 * 
 * @param schema - Zod schema to convert
 * @returns JSON Schema object
 */
export function convertZodToJsonSchema(schema: z.ZodSchema): any {
  return zodToJsonSchema(schema);
}

/**
 * Generates a path item object for a specific route
 * This function is exposed for testing and advanced use cases
 * 
 * @param method - HTTP method
 * @param _path - Route path (unused but kept for API consistency)
 * @param definition - Route definition
 * @returns OpenAPI path item object
 */
export function generatePathItem(
  method: HTTPMethod,
  _path: string,
  definition: RouteDefinition
): PathItemObject {
  const components: ComponentsObject = { schemas: {} };
  const operation = generateOperation(method, _path, definition, components);
  
  const pathItem: PathItemObject = {};
  const methodLower = method.toLowerCase() as Lowercase<HTTPMethod>;
  pathItem[methodLower] = operation;
  
  return pathItem;
}
