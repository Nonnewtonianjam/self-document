import type { RouteMap, RouteDefinition, SkeletonConfig, HTTPMethod } from '../types';
import { zodToTypeScript } from './schema-converter';

/**
 * Generates a TypeScript SDK client from route definitions
 * 
 * @param routes - Map of route definitions
 * @param config - Skeleton configuration
 * @returns TypeScript SDK code as a string
 */
export function generate(routes: RouteMap, config: SkeletonConfig): string {
  const typeDefinitions = generateTypeDefinitions(routes);
  const clientClass = generateClientClass(routes, config);
  
  // Combine all parts into a complete SDK file
  const sdkCode = `// Auto-generated TypeScript SDK
// Generated at: ${new Date().toISOString()}

${typeDefinitions}

${clientClass}

export default APIClient;
`;

  return sdkCode;
}

/**
 * Generates TypeScript type definitions from Zod schemas
 * 
 * @param routes - Map of route definitions
 * @returns TypeScript type definitions as a string
 */
export function generateTypeDefinitions(routes: RouteMap): string {
  const types = new Set<string>();
  const typeMap = new Map<string, string>();

  for (const [routeKey, definition] of Object.entries(routes)) {
    const typeName = generateTypeNameFromRoute(routeKey);

    // Generate request type if body exists
    if (definition.body) {
      const requestTypeName = `${typeName}Request`;
      if (!typeMap.has(requestTypeName)) {
        try {
          const typeDefinition = zodToTypeScript(definition.body, requestTypeName);
          // Wrap the type definition with export
          typeMap.set(requestTypeName, `export type ${requestTypeName} = ${typeDefinition};`);
          types.add(requestTypeName);
        } catch (error) {
          // Fallback to any if conversion fails
          typeMap.set(requestTypeName, `export type ${requestTypeName} = any;`);
        }
      }
    }

    // Generate query type if query params exist
    if (definition.query) {
      const queryTypeName = `${typeName}Query`;
      if (!typeMap.has(queryTypeName)) {
        try {
          const typeDefinition = zodToTypeScript(definition.query, queryTypeName);
          typeMap.set(queryTypeName, `export type ${queryTypeName} = ${typeDefinition};`);
          types.add(queryTypeName);
        } catch (error) {
          typeMap.set(queryTypeName, `export type ${queryTypeName} = any;`);
        }
      }
    }

    // Generate params type if path params exist
    if (definition.params) {
      const paramsTypeName = `${typeName}Params`;
      if (!typeMap.has(paramsTypeName)) {
        try {
          const typeDefinition = zodToTypeScript(definition.params, paramsTypeName);
          typeMap.set(paramsTypeName, `export type ${paramsTypeName} = ${typeDefinition};`);
          types.add(paramsTypeName);
        } catch (error) {
          typeMap.set(paramsTypeName, `export type ${paramsTypeName} = any;`);
        }
      }
    }

    // Generate response type
    const responseTypeName = `${typeName}Response`;
    if (!typeMap.has(responseTypeName)) {
      try {
        const typeDefinition = zodToTypeScript(definition.response, responseTypeName);
        typeMap.set(responseTypeName, `export type ${responseTypeName} = ${typeDefinition};`);
        types.add(responseTypeName);
      } catch (error) {
        typeMap.set(responseTypeName, `export type ${responseTypeName} = any;`);
      }
    }
  }

  // Add common types
  const commonTypes = `
/**
 * Client configuration options
 */
export interface ClientOptions {
  headers?: Record<string, string>;
  timeout?: number;
}

/**
 * API error response
 */
export interface APIError {
  message: string;
  status: number;
  errors?: Array<{
    field: string;
    message: string;
    code: string;
  }>;
}
`;

  return commonTypes + '\n' + Array.from(typeMap.values()).join('\n\n');
}

/**
 * Generates the main APIClient class with methods for each route
 * 
 * @param routes - Map of route definitions
 * @param config - Skeleton configuration
 * @returns APIClient class code as a string
 */
export function generateClientClass(routes: RouteMap, config: SkeletonConfig): string {
  const methods: string[] = [];

  for (const [routeKey, definition] of Object.entries(routes)) {
    const method = generateMethodForRoute(routeKey, definition, config);
    methods.push(method);
  }

  const classCode = `
/**
 * Type-safe API client for backend endpoints
 */
export class APIClient {
  private baseURL: string;
  private options: ClientOptions;

  /**
   * Creates a new API client instance
   * 
   * @param baseURL - Base URL for API requests
   * @param options - Optional client configuration
   */
  constructor(baseURL: string, options: ClientOptions = {}) {
    this.baseURL = baseURL.replace(/\\/$/, ''); // Remove trailing slash
    this.options = options;
  }

  /**
   * Makes an HTTP request with error handling
   * 
   * @param method - HTTP method
   * @param path - Request path
   * @param body - Optional request body
   * @param query - Optional query parameters
   * @returns Response data
   */
  private async request<T>(
    method: string,
    path: string,
    body?: any,
    query?: Record<string, any>
  ): Promise<T> {
    // Build URL with query parameters
    let url = \`\${this.baseURL}\${path}\`;
    if (query) {
      const queryString = new URLSearchParams(
        Object.entries(query).reduce((acc, [key, value]) => {
          if (value !== undefined && value !== null) {
            acc[key] = String(value);
          }
          return acc;
        }, {} as Record<string, string>)
      ).toString();
      if (queryString) {
        url += \`?\${queryString}\`;
      }
    }

    // Build request options
    const requestOptions: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...this.options.headers,
      },
    };

    // Add body for POST, PUT, PATCH
    if (body && ['POST', 'PUT', 'PATCH'].includes(method)) {
      requestOptions.body = JSON.stringify(body);
    }

    // Add timeout if specified
    if (this.options.timeout) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.options.timeout);
      requestOptions.signal = controller.signal;
      
      try {
        const response = await fetch(url, requestOptions);
        clearTimeout(timeoutId);
        return await this.handleResponse<T>(response);
      } catch (error) {
        clearTimeout(timeoutId);
        throw error;
      }
    }

    // Make request without timeout
    const response = await fetch(url, requestOptions);
    return await this.handleResponse<T>(response);
  }

  /**
   * Handles API response and error cases
   * 
   * @param response - Fetch response object
   * @returns Parsed response data
   */
  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      let errorData: any;
      try {
        errorData = await response.json();
      } catch {
        errorData = { message: response.statusText };
      }

      const error: APIError = {
        message: errorData.message || errorData.error || 'Request failed',
        status: response.status,
        errors: errorData.details || errorData.errors,
      };

      throw error;
    }

    // Handle empty responses
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      return {} as T;
    }

    return await response.json();
  }

${methods.join('\n\n')}
}
`;

  return classCode;
}

/**
 * Generates a type-safe method for a specific route
 * 
 * @param routeKey - Route key in format "METHOD /path"
 * @param definition - Route definition
 * @param config - Skeleton configuration
 * @returns Method code as a string
 */
export function generateMethodForRoute(
  routeKey: string,
  definition: RouteDefinition,
  config: SkeletonConfig
): string {
  const { method, path } = parseRouteKey(routeKey);
  const methodName = generateMethodName(method, path);
  const typeName = generateTypeNameFromRoute(routeKey);
  
  // Determine parameter types
  const hasBody = definition.body && ['POST', 'PUT', 'PATCH'].includes(method);
  const hasQuery = !!definition.query;
  const hasParams = !!definition.params;

  // Build method signature
  const params: string[] = [];
  
  if (hasParams) {
    params.push(`params: ${typeName}Params`);
  }
  
  if (hasBody) {
    params.push(`data: ${typeName}Request`);
  }
  
  if (hasQuery) {
    params.push(`query?: ${typeName}Query`);
  }

  const paramSignature = params.length > 0 ? params.join(', ') : '';
  const returnType = `Promise<${typeName}Response>`;

  // Build JSDoc comment
  const jsdoc = generateJSDoc(definition, method, path);

  // Build method body
  const apiPrefix = config.apiPrefix || '/api';
  let requestPath = path;
  
  // Replace path parameters with actual values
  if (hasParams) {
    const pathParamMatches = path.match(/:(\w+)/g);
    if (pathParamMatches) {
      for (const match of pathParamMatches) {
        const paramName = match.substring(1); // Remove ':'
        requestPath = requestPath.replace(match, `\${params.${paramName}}`);
      }
    }
  }

  // Build request call
  const requestArgs: string[] = [
    `'${method}'`,
    `\`${apiPrefix}${requestPath}\``,
  ];

  if (hasBody) {
    requestArgs.push('data');
  } else {
    requestArgs.push('undefined');
  }

  if (hasQuery) {
    requestArgs.push('query');
  }

  const methodBody = `    return this.request<${typeName}Response>(${requestArgs.join(', ')});`;

  return `${jsdoc}
  async ${methodName}(${paramSignature}): ${returnType} {
${methodBody}
  }`;
}

/**
 * Parses a route key into method and path components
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
 * Generates a method name from HTTP method and path
 * 
 * @param method - HTTP method
 * @param path - Route path
 * @returns Camel-cased method name
 */
function generateMethodName(method: HTTPMethod, path: string): string {
  // Remove leading slash and split by /
  const pathParts = path.replace(/^\//, '').split('/');
  
  // Convert all parts to camelCase, including path parameters (without the colon)
  const nameParts = pathParts
    .map(part => {
      // Remove colon from path parameters
      const cleanPart = part.startsWith(':') ? part.substring(1) : part;
      // Remove non-alphanumeric characters
      return cleanPart.replace(/[^a-zA-Z0-9]/g, '');
    })
    .filter(part => part.length > 0);

  // Build method name based on HTTP method
  let methodPrefix = '';
  switch (method) {
    case 'GET':
      methodPrefix = 'get';
      break;
    case 'POST':
      methodPrefix = 'create';
      break;
    case 'PUT':
      methodPrefix = 'update';
      break;
    case 'PATCH':
      methodPrefix = 'patch';
      break;
    case 'DELETE':
      methodPrefix = 'delete';
      break;
  }

  // Combine prefix with path parts in camelCase
  const fullName = [methodPrefix, ...nameParts]
    .map((part, index) => {
      if (index === 0) return part;
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join('');

  return fullName || methodPrefix;
}

/**
 * Generates a TypeScript type name from a route key
 * 
 * @param routeKey - Route key in format "METHOD /path"
 * @returns Pascal-cased type name
 */
function generateTypeNameFromRoute(routeKey: string): string {
  const { method, path } = parseRouteKey(routeKey);
  
  // Remove leading slash and split by /
  const pathParts = path.replace(/^\//, '').split('/');
  
  // Convert all parts to PascalCase, including path parameters (without the colon)
  const nameParts = pathParts
    .map(part => {
      // Remove colon from path parameters
      const cleanPart = part.startsWith(':') ? part.substring(1) : part;
      // Remove non-alphanumeric characters
      return cleanPart.replace(/[^a-zA-Z0-9]/g, '');
    })
    .filter(part => part.length > 0)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1));

  // Add method prefix
  const methodPrefix = method.charAt(0).toUpperCase() + method.slice(1).toLowerCase();
  
  return methodPrefix + nameParts.join('');
}

/**
 * Generates JSDoc comment for a route method
 * 
 * @param definition - Route definition
 * @param method - HTTP method
 * @param path - Route path
 * @returns JSDoc comment string
 */
function generateJSDoc(definition: RouteDefinition, method: HTTPMethod, path: string): string {
  const lines: string[] = ['  /**'];
  
  // Add description
  if (definition.description) {
    lines.push(`   * ${definition.description}`);
    lines.push('   *');
  }

  // Add method and path info
  lines.push(`   * @endpoint ${method} ${path}`);
  
  // Add tags if present
  if (definition.tags && definition.tags.length > 0) {
    lines.push(`   * @tags ${definition.tags.join(', ')}`);
  }

  // Add deprecation notice
  if (definition.deprecated) {
    lines.push('   * @deprecated This endpoint is deprecated');
  }

  lines.push('   */');
  
  return lines.join('\n');
}
