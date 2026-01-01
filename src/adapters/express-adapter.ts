import express, { Express, Request, Response, NextFunction } from 'express';
import swaggerUi from 'swagger-ui-express';
import { z } from 'zod';
import { Server } from 'http';
import { 
  HTTPMethod, 
  RouteDefinition, 
  RouteHandler, 
  SkeletonConfig,
  OpenAPISpec
} from '../types';
import { 
  formatValidationError, 
  formatRuntimeError, 
  isValidationError,
  createValidator
} from '../core/validation';

/**
 * Express framework adapter
 * Integrates the skeleton with Express using custom validation middleware
 */
export class ExpressAdapter {
  private app: Express | null = null;
  private server: Server | null = null;
  private config: SkeletonConfig;

  constructor(config: SkeletonConfig) {
    this.config = config;
  }

  /**
   * Initialize Express app with middleware
   * 
   * @param config - Skeleton configuration
   * @returns Express app instance
   */
  initialize(config: SkeletonConfig): Express {
    this.config = config;
    
    // Create Express app
    this.app = express();

    // Add JSON body parser middleware
    this.app.use(express.json());
    
    // Add URL-encoded body parser middleware
    this.app.use(express.urlencoded({ extended: true }));

    // Add CORS headers (can be configured later)
    this.app.use((req: Request, res: Response, next: NextFunction) => {
      res.header('Access-Control-Allow-Origin', '*');
      res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      
      if (req.method === 'OPTIONS') {
        res.sendStatus(200);
        return;
      }
      
      next();
    });

    // Add global error handler
    this.app.use((error: any, _req: Request, res: Response, _next: NextFunction) => {
      // Check if it's a validation error from our validation module
      if (isValidationError(error)) {
        res.status(400).json(error);
        return;
      }

      // Handle Zod validation errors
      if (error instanceof z.ZodError) {
        const validationError = formatValidationError(error);
        res.status(400).json(validationError);
        return;
      }

      // Handle runtime errors
      const isDevelopment = process.env.NODE_ENV !== 'production';
      const errorResponse = formatRuntimeError(error, isDevelopment);
      res.status(errorResponse.status).json(errorResponse);
    });

    return this.app;
  }

  /**
   * Register Swagger UI for documentation
   * 
   * @param openApiSpec - OpenAPI specification to serve
   */
  registerSwagger(openApiSpec: OpenAPISpec): void {
    if (!this.app) {
      throw new Error('Express app not initialized');
    }

    const docsPath = this.config.docsPath || '/docs';

    // Serve Swagger UI
    this.app.use(
      docsPath,
      swaggerUi.serve,
      swaggerUi.setup(openApiSpec, {
        explorer: true,
        customCss: '.swagger-ui .topbar { display: none }',
        customSiteTitle: 'API Documentation',
      })
    );
  }

  /**
   * Create validation middleware for Zod schemas
   * 
   * @param definition - Route definition with schemas
   * @returns Express middleware function
   */
  private createValidationMiddleware(definition: RouteDefinition) {
    const validator = createValidator({
      body: definition.body,
      query: definition.query,
      params: definition.params,
      headers: definition.headers,
    });

    return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
      try {
        const validated = validator({
          body: req.body,
          query: req.query,
          params: req.params,
          headers: req.headers,
        });

        // Update request with validated data
        if (validated.body !== undefined) {
          req.body = validated.body;
        }
        if (validated.query !== undefined) {
          req.query = validated.query as any;
        }
        if (validated.params !== undefined) {
          req.params = validated.params;
        }

        next();
      } catch (error) {
        // Pass validation errors to error handler
        next(error);
      }
    };
  }

  /**
   * Register a route with custom validation middleware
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
    if (!this.app) {
      throw new Error('Express app not initialized');
    }

    // Convert Express path format (e.g., /users/:id)
    const expressPath = path.replace(/:(\w+)/g, ':$1');

    // Create validation middleware
    const validationMiddleware = this.createValidationMiddleware(definition);

    // Create route handler
    const routeHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        // Build context from validated request data
        const context: any = {};

        if (definition.body && req.body) {
          context.body = req.body;
        }

        if (definition.query && req.query) {
          context.query = req.query;
        }

        if (definition.params && req.params) {
          context.params = req.params;
        }

        if (definition.headers && req.headers) {
          context.headers = req.headers;
        }

        // Call the handler with validated context
        const result = await handler(context);

        // Validate response if schema is provided
        if (definition.response) {
          const validatedResponse = definition.response.parse(result);
          res.json(validatedResponse);
          return;
        }

        res.json(result);
      } catch (error) {
        // Handle Zod validation errors in response
        if (error instanceof z.ZodError) {
          const validationError = formatValidationError(error);
          res.status(500).json({
            ...validationError,
            error: 'Response Validation Error',
            status: 500,
          });
          return;
        }

        // Pass other errors to error handler
        next(error);
      }
    };

    // Register route with Express based on HTTP method
    switch (method) {
      case 'GET':
        this.app.get(expressPath, validationMiddleware, routeHandler);
        break;
      case 'POST':
        this.app.post(expressPath, validationMiddleware, routeHandler);
        break;
      case 'PUT':
        this.app.put(expressPath, validationMiddleware, routeHandler);
        break;
      case 'PATCH':
        this.app.patch(expressPath, validationMiddleware, routeHandler);
        break;
      case 'DELETE':
        this.app.delete(expressPath, validationMiddleware, routeHandler);
        break;
      default:
        throw new Error(`Unsupported HTTP method: ${method}`);
    }
  }

  /**
   * Register a static endpoint for serving generated content
   * 
   * @param path - Endpoint path
   * @param handler - Handler function
   */
  registerStaticEndpoint(path: string, handler: (req: Request, res: Response) => void | Promise<void>): void {
    if (!this.app) {
      throw new Error('Express app not initialized');
    }

    this.app.get(path, async (req: Request, res: Response) => {
      await handler(req, res);
    });
  }

  /**
   * Start the Express server
   * 
   * @param port - Port number to listen on
   */
  async start(port: number): Promise<void> {
    if (!this.app) {
      throw new Error('Express app not initialized');
    }

    return new Promise((resolve, reject) => {
      try {
        this.server = this.app!.listen(port, () => {
          console.log(`Server listening on http://localhost:${port}`);
          resolve();
        });

        this.server.on('error', (error) => {
          console.error('Error starting server:', error);
          reject(error);
        });
      } catch (error) {
        console.error('Error starting server:', error);
        reject(error);
      }
    });
  }

  /**
   * Stop the Express server gracefully
   */
  async stop(): Promise<void> {
    if (!this.server) {
      return;
    }

    return new Promise((resolve, reject) => {
      this.server!.close((error) => {
        if (error) {
          console.error('Error stopping server:', error);
          reject(error);
        } else {
          console.log('Server stopped gracefully');
          this.server = null;
          resolve();
        }
      });
    });
  }

  /**
   * Get the Express app instance
   * Useful for testing and advanced configuration
   * 
   * @returns Express app or null if not initialized
   */
  getInstance(): Express | null {
    return this.app;
  }
}
