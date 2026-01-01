import Fastify, { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import fastifySwagger from '@fastify/swagger';
import fastifySwaggerUI from '@fastify/swagger-ui';
import { z } from 'zod';
import { 
  HTTPMethod, 
  RouteDefinition, 
  RouteHandler, 
  SkeletonConfig,
  OpenAPISpec
} from '../types';
import { zodToJsonSchema } from '../core/schema-converter';
import { 
  formatValidationError, 
  formatRuntimeError, 
  isValidationError 
} from '../core/validation';

/**
 * Fastify framework adapter
 * Integrates the skeleton with Fastify's native schema validation
 */
export class FastifyAdapter {
  private instance: FastifyInstance | null = null;
  private config: SkeletonConfig;

  constructor(config: SkeletonConfig) {
    this.config = config;
  }

  /**
   * Initialize Fastify instance with plugins
   * 
   * @param config - Skeleton configuration
   * @returns Fastify instance
   */
  initialize(config: SkeletonConfig): FastifyInstance {
    this.config = config;
    
    // Create Fastify instance
    this.instance = Fastify({
      logger: false, // Can be enabled via config if needed
      ajv: {
        customOptions: {
          removeAdditional: false, // Keep additional properties
          useDefaults: true, // Use default values from schema
          coerceTypes: true, // Coerce types (e.g., string to number)
          allErrors: true, // Return all validation errors
        },
      },
    });

    // Add global error handler
    this.instance.setErrorHandler((error, _request, reply) => {
      // Check if it's a validation error from our validation module
      if (isValidationError(error)) {
        return reply.status(400).send(error);
      }

      // Handle Zod validation errors
      if (error instanceof z.ZodError) {
        const validationError = formatValidationError(error);
        return reply.status(400).send(validationError);
      }

      // Handle runtime errors
      const isDevelopment = process.env.NODE_ENV !== 'production';
      const errorResponse = formatRuntimeError(error, isDevelopment);
      return reply.status(errorResponse.status).send(errorResponse);
    });

    return this.instance;
  }

  /**
   * Register Swagger plugins for documentation
   * 
   * @param openApiSpec - OpenAPI specification to serve
   */
  async registerSwagger(openApiSpec: OpenAPISpec): Promise<void> {
    if (!this.instance) {
      throw new Error('Fastify instance not initialized');
    }

    // Register @fastify/swagger plugin
    await this.instance.register(fastifySwagger, {
      openapi: openApiSpec,
    });

    // Register @fastify/swagger-ui plugin
    await this.instance.register(fastifySwaggerUI, {
      routePrefix: this.config.docsPath || '/docs',
      uiConfig: {
        docExpansion: 'list',
        deepLinking: true,
      },
      staticCSP: true,
      transformStaticCSP: (header) => header,
    });
  }

  /**
   * Register a route with Fastify's native schema validation
   * 
   * @param method - HTTP method
   * @param path - Route path
   * @param definition - Route definition with schemas
   * @param handler - Route handler function
   */
  registerRoute(
    method: HTTPMethod,
    path: string,
    definition: RouteDefinition,
    handler: RouteHandler
  ): void {
    if (!this.instance) {
      throw new Error('Fastify instance not initialized');
    }

    // Convert Zod schemas to JSON Schema for Fastify validation
    const schema: any = {};

    if (definition.body) {
      schema.body = zodToJsonSchema(definition.body);
    }

    if (definition.query) {
      schema.querystring = zodToJsonSchema(definition.query);
    }

    if (definition.params) {
      schema.params = zodToJsonSchema(definition.params);
    }

    if (definition.headers) {
      schema.headers = zodToJsonSchema(definition.headers);
    }

    if (definition.response) {
      schema.response = {
        200: zodToJsonSchema(definition.response),
      };
    }

    // Register route with Fastify
    this.instance.route({
      method: method as any,
      url: path,
      schema,
      handler: async (request: FastifyRequest, reply: FastifyReply) => {
        try {
          // Validate request data using Zod for additional type safety
          const context: any = {};

          if (definition.body && request.body) {
            context.body = definition.body.parse(request.body);
          }

          if (definition.query && request.query) {
            context.query = definition.query.parse(request.query);
          }

          if (definition.params && request.params) {
            context.params = definition.params.parse(request.params);
          }

          if (definition.headers && request.headers) {
            context.headers = definition.headers.parse(request.headers);
          }

          // Call the handler with validated context
          const result = await handler(context);

          // Validate response if schema is provided
          if (definition.response) {
            const validatedResponse = definition.response.parse(result);
            return reply.send(validatedResponse);
          }

          return reply.send(result);
        } catch (error) {
          // Handle validation errors from our validation module
          if (isValidationError(error)) {
            return reply.status(400).send(error);
          }

          // Handle Zod validation errors
          if (error instanceof z.ZodError) {
            const validationError = formatValidationError(error);
            return reply.status(400).send(validationError);
          }

          // Pass other errors to global error handler
          throw error;
        }
      },
    });
  }

  /**
   * Register a static endpoint for serving generated content
   * 
   * @param path - Endpoint path
   * @param handler - Handler function
   */
  registerStaticEndpoint(path: string, handler: (request: any, reply: any) => void | Promise<void>): void {
    if (!this.instance) {
      throw new Error('Fastify instance not initialized');
    }

    this.instance.get(path, async (request: FastifyRequest, reply: FastifyReply) => {
      await handler(request, reply);
    });
  }

  /**
   * Start the Fastify server
   * 
   * @param port - Port number to listen on
   */
  async start(port: number): Promise<void> {
    if (!this.instance) {
      throw new Error('Fastify instance not initialized');
    }

    try {
      await this.instance.listen({ 
        port, 
        host: '0.0.0.0' // Listen on all interfaces
      });
      console.log(`Server listening on http://localhost:${port}`);
    } catch (error) {
      console.error('Error starting server:', error);
      throw error;
    }
  }

  /**
   * Stop the Fastify server gracefully
   */
  async stop(): Promise<void> {
    if (!this.instance) {
      return;
    }

    try {
      await this.instance.close();
      console.log('Server stopped gracefully');
    } catch (error) {
      console.error('Error stopping server:', error);
      throw error;
    }
  }

  /**
   * Get the Fastify instance
   * Useful for testing and advanced configuration
   * 
   * @returns Fastify instance or null if not initialized
   */
  getInstance(): FastifyInstance | null {
    return this.instance;
  }
}
