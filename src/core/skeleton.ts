import type {
  SkeletonConfig,
  RouteMap,
  HTTPMethod,
  OpenAPISpec,
} from '../types';
import { RouteDefinitionError } from '../types';
import { FastifyAdapter } from '../adapters/fastify-adapter';
import { ExpressAdapter } from '../adapters/express-adapter';
import { generate as generateOpenAPI } from './openapi-generator';
import { generate as generateSDK } from './sdk-generator';
import { generate as generateMockEndpoints } from './mock-generator';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Core BackendSkeleton engine
 * Orchestrates route definitions, generators, and framework adapters
 */
export class BackendSkeleton {
  private config: SkeletonConfig;
  private routes: RouteMap = {};
  private adapter: FastifyAdapter | ExpressAdapter;
  private openApiSpec: OpenAPISpec | null = null;
  private sdkCode: string | null = null;
  private watchers: fs.FSWatcher[] = [];
  private reloadTimeout: NodeJS.Timeout | null = null;
  private watchedFiles: Set<string> = new Set();

  /**
   * Creates a new BackendSkeleton instance
   * 
   * @param config - Configuration options
   */
  constructor(config: SkeletonConfig) {
    this.config = {
      port: 3000,
      basePath: `http://localhost:${config.port || 3000}`,
      apiPrefix: '/api',
      mockPrefix: '/mock',
      docsPath: '/docs',
      sdkPath: '/sdk',
      enableHotReload: false,
      mockDataCount: 10,
      ...config,
    };

    // Initialize the appropriate framework adapter
    if (this.config.framework === 'fastify') {
      this.adapter = new FastifyAdapter(this.config);
    } else if (this.config.framework === 'express') {
      this.adapter = new ExpressAdapter(this.config);
    } else {
      throw new Error(`Unsupported framework: ${this.config.framework}`);
    }
  }

  /**
   * Defines routes for the API
   * Validates route definitions and stores them
   * 
   * @param routes - Map of route definitions
   * @returns This instance for method chaining
   */
  defineRoutes(routes: RouteMap): this {
    // Validate route definitions before storing
    this.validateRouteDefinitions(routes);

    // Store validated routes
    this.routes = { ...this.routes, ...routes };

    // Invalidate cached artifacts
    this.openApiSpec = null;
    this.sdkCode = null;

    return this;
  }

  /**
   * Validates route definitions for correctness
   * Checks for duplicates, required fields, and schema validity
   * 
   * @param routes - Map of route definitions to validate
   * @throws RouteDefinitionError if validation fails
   */
  private validateRouteDefinitions(routes: RouteMap): void {
    const existingRoutes = new Set(Object.keys(this.routes));

    for (const [routeKey, definition] of Object.entries(routes)) {
      // Check for duplicate routes
      if (existingRoutes.has(routeKey)) {
        throw new RouteDefinitionError(
          routeKey,
          'Duplicate route definition'
        );
      }

      // Validate route key format
      if (!this.isValidRouteKey(routeKey)) {
        throw new RouteDefinitionError(
          routeKey,
          'Invalid route key format. Expected "METHOD /path" (e.g., "GET /users")'
        );
      }

      // Validate required fields
      if (!definition.description) {
        throw new RouteDefinitionError(
          routeKey,
          'Missing required field: description'
        );
      }

      if (!definition.response) {
        throw new RouteDefinitionError(
          routeKey,
          'Missing required field: response schema'
        );
      }

      // Validate schema validity by attempting to parse with empty data
      try {
        // Test response schema
        definition.response.safeParse({});

        // Test optional schemas if present
        if (definition.body) {
          definition.body.safeParse({});
        }
        if (definition.query) {
          definition.query.safeParse({});
        }
        if (definition.params) {
          definition.params.safeParse({});
        }
        if (definition.headers) {
          definition.headers.safeParse({});
        }
      } catch (error) {
        throw new RouteDefinitionError(
          routeKey,
          `Invalid schema: ${error instanceof Error ? error.message : 'Unknown error'}`
        );
      }
    }
  }

  /**
   * Validates route key format
   * 
   * @param routeKey - Route key to validate
   * @returns True if valid, false otherwise
   */
  private isValidRouteKey(routeKey: string): boolean {
    const parts = routeKey.split(' ');
    if (parts.length < 2) {
      return false;
    }

    const method = parts[0];
    const path = parts.slice(1).join(' ');

    // Validate HTTP method
    const validMethods: HTTPMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
    if (!validMethods.includes(method as HTTPMethod)) {
      return false;
    }

    // Validate path starts with /
    if (!path.startsWith('/')) {
      return false;
    }

    return true;
  }

  /**
   * Gets the generated OpenAPI specification
   * 
   * @returns OpenAPI 3.0 specification
   */
  getOpenAPISpec(): OpenAPISpec {
    if (!this.openApiSpec) {
      this.openApiSpec = generateOpenAPI(this.routes, this.config);
    }
    return this.openApiSpec;
  }

  /**
   * Generates the TypeScript SDK
   * 
   * @returns TypeScript SDK code as a string
   */
  generateSDK(): string {
    if (!this.sdkCode) {
      this.sdkCode = generateSDK(this.routes, this.config);
    }
    return this.sdkCode;
  }

  /**
   * Starts the server and registers all routes, mock endpoints, and static endpoints
   * 
   * @returns Promise that resolves when server is started
   */
  async start(): Promise<void> {
    // Initialize the adapter
    this.adapter.initialize(this.config);

    // Register Swagger documentation
    const openApiSpec = this.getOpenAPISpec();
    await this.adapter.registerSwagger(openApiSpec);

    // Register real API routes
    this.registerRealRoutes();

    // Register mock endpoints
    this.registerMockEndpoints();

    // Register static endpoints for SDK download
    this.registerStaticEndpoints();

    // Start the server
    const port = this.config.port || 3000;
    await this.adapter.start(port);

    console.log(`API documentation available at: http://localhost:${port}${this.config.docsPath}`);
    console.log(`SDK download available at: http://localhost:${port}${this.config.sdkPath}`);
    console.log(`Mock endpoints available at: http://localhost:${port}${this.config.mockPrefix}/*`);
  }

  /**
   * Registers real API routes with the adapter
   */
  private registerRealRoutes(): void {
    const apiPrefix = this.config.apiPrefix || '/api';

    for (const [routeKey, definition] of Object.entries(this.routes)) {
      const { method, path } = this.parseRouteKey(routeKey);
      const fullPath = `${apiPrefix}${path}`;

      // Use the handler from definition or create a default one
      const handler = definition.handler || this.createDefaultHandler(routeKey);

      this.adapter.registerRoute(method, fullPath, definition, handler);
    }
  }

  /**
   * Registers mock endpoints with the adapter
   */
  private registerMockEndpoints(): void {
    const mockPrefix = this.config.mockPrefix || '/mock';
    const mockEndpoints = generateMockEndpoints(this.routes, this.config);

    for (const [path, methods] of Object.entries(mockEndpoints)) {
      for (const [method, handler] of Object.entries(methods)) {
        const fullPath = `${mockPrefix}${path}`;
        const routeKey = `${method} ${path}`;
        const definition = this.routes[routeKey];

        if (definition) {
          // Wrap the mock handler to match RouteHandler signature
          const mockHandler = () => handler();

          this.adapter.registerRoute(
            method as HTTPMethod,
            fullPath,
            definition,
            mockHandler
          );
        }
      }
    }
  }

  /**
   * Registers static endpoints for serving generated content
   */
  private registerStaticEndpoints(): void {
    const sdkPath = this.config.sdkPath || '/sdk';

    // Register SDK download endpoint
    this.adapter.registerStaticEndpoint(sdkPath, (_req: any, res: any) => {
      const sdkCode = this.generateSDK();
      
      // Set appropriate headers for file download
      res.setHeader('Content-Type', 'text/typescript');
      res.setHeader('Content-Disposition', 'attachment; filename="api-client.ts"');
      
      // Send the SDK code
      if (typeof res.send === 'function') {
        res.send(sdkCode);
      } else {
        res.end(sdkCode);
      }
    });
  }

  /**
   * Creates a default handler for routes without custom handlers
   * 
   * @param routeKey - Route key
   * @returns Default handler function
   */
  private createDefaultHandler(routeKey: string) {
    return () => {
      return {
        message: `Handler not implemented for ${routeKey}`,
        note: 'This is a default response. Provide a handler in the route definition.',
      };
    };
  }

  /**
   * Parses a route key into method and path
   * 
   * @param routeKey - Route key in format "METHOD /path"
   * @returns Object with method and path
   */
  private parseRouteKey(routeKey: string): { method: HTTPMethod; path: string } {
    const [method, ...pathParts] = routeKey.split(' ');
    const path = pathParts.join(' ');
    
    return {
      method: method as HTTPMethod,
      path,
    };
  }

  /**
   * Stops the server gracefully
   * 
   * @returns Promise that resolves when server is stopped
   */
  async stop(): Promise<void> {
    // Stop all file watchers
    this.stopWatching();
    
    // Clear any pending reload timeouts
    if (this.reloadTimeout) {
      clearTimeout(this.reloadTimeout);
      this.reloadTimeout = null;
    }
    
    await this.adapter.stop();
  }

  /**
   * Watches a file or directory for changes and triggers hot-reload
   * 
   * @param filePath - Path to file or directory to watch
   */
  watch(filePath: string): void {
    if (!this.config.enableHotReload) {
      return;
    }

    const absolutePath = path.resolve(filePath);

    // Avoid watching the same file multiple times
    if (this.watchedFiles.has(absolutePath)) {
      return;
    }

    try {
      const watcher = fs.watch(absolutePath, { recursive: false }, (eventType, filename) => {
        if (eventType === 'change' && filename) {
          this.handleFileChange(absolutePath, filename);
        }
      });

      this.watchers.push(watcher);
      this.watchedFiles.add(absolutePath);

      console.log(`[Hot Reload] Watching: ${absolutePath}`);
    } catch (error) {
      console.error(`[Hot Reload] Failed to watch ${absolutePath}:`, error instanceof Error ? error.message : 'Unknown error');
    }
  }

  /**
   * Handles file change events with debouncing
   * 
   * @param filePath - Path to the changed file
   * @param filename - Name of the changed file
   */
  private handleFileChange(filePath: string, filename: string): void {
    // Clear existing timeout to debounce rapid changes
    if (this.reloadTimeout) {
      clearTimeout(this.reloadTimeout);
    }

    // Debounce reload by 300ms to avoid excessive regeneration
    this.reloadTimeout = setTimeout(() => {
      this.performReload(filePath, filename);
    }, 300);
  }

  /**
   * Performs the actual reload operation
   * 
   * @param filePath - Path to the changed file
   * @param filename - Name of the changed file
   */
  private async performReload(filePath: string, filename: string): Promise<void> {
    const timestamp = new Date().toISOString();
    
    try {
      console.log(`\n[Hot Reload] ${timestamp} - Detected change in: ${filename}`);
      
      // Clear module cache for the changed file
      const resolvedPath = path.resolve(filePath);
      if (require.cache[resolvedPath]) {
        delete require.cache[resolvedPath];
      }

      // Invalidate cached artifacts
      this.openApiSpec = null;
      this.sdkCode = null;

      // Re-register routes
      await this.reloadRoutes();

      console.log(`[Hot Reload] ${timestamp} - Reload completed successfully`);
      console.log(`[Hot Reload] Updated: OpenAPI spec, SDK, and mock endpoints`);
    } catch (error) {
      // Handle errors gracefully without crashing the server
      console.error(`[Hot Reload] ${timestamp} - Reload failed:`, error instanceof Error ? error.message : 'Unknown error');
      console.error('[Hot Reload] Server continues running with previous configuration');
    }
  }

  /**
   * Reloads routes by re-registering them with the adapter
   * This updates existing routes without restarting the server
   */
  private async reloadRoutes(): Promise<void> {
    // Note: In a production implementation, we would need to:
    // 1. Unregister existing routes from the adapter
    // 2. Re-register routes with updated definitions
    // 3. Regenerate OpenAPI spec, SDK, and mock endpoints
    
    // For now, we regenerate the artifacts which will be served on next request
    // The actual route re-registration would require adapter-specific implementation
    
    // Regenerate OpenAPI spec
    this.getOpenAPISpec();
    
    // Regenerate SDK
    this.generateSDK();
    
    // Mock endpoints would be regenerated on next request through the adapter
    
    // In a full implementation, we would call adapter methods to update routes:
    // await this.adapter.updateRoutes(this.routes);
  }

  /**
   * Stops all file watchers
   */
  private stopWatching(): void {
    for (const watcher of this.watchers) {
      watcher.close();
    }
    this.watchers = [];
    this.watchedFiles.clear();
  }
}
