#!/usr/bin/env node
import { BackendSkeleton } from '../src/core/skeleton';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Generate OpenAPI specification from route definitions
 * 
 * Usage:
 *   npx tsx scripts/generate-openapi.ts <route-file-path> [output-name]
 * 
 * Example:
 *   npx tsx scripts/generate-openapi.ts examples/todo-api/routes.ts todo-api
 *   npx tsx scripts/generate-openapi.ts examples/ecommerce-api/routes.ts ecommerce-api
 */
async function generateOpenAPISpec(): Promise<void> {
  try {
    // Parse command line arguments
    const args = process.argv.slice(2);
    
    if (args.length === 0) {
      console.error('Usage: npx tsx scripts/generate-openapi.ts <route-file-path> [output-name]');
      console.error('');
      console.error('Examples:');
      console.error('  npx tsx scripts/generate-openapi.ts examples/todo-api/routes.ts');
      console.error('  npx tsx scripts/generate-openapi.ts examples/ecommerce-api/routes.ts ecommerce-api');
      process.exit(1);
    }

    const routeFilePath = args[0];
    const outputName = args[1] || path.basename(routeFilePath, '.ts').replace('routes', 'openapi');

    // Resolve the route file path
    const resolvedPath = path.resolve(process.cwd(), routeFilePath);
    
    if (!fs.existsSync(resolvedPath)) {
      console.error(`Error: Route file not found: ${resolvedPath}`);
      process.exit(1);
    }

    console.log(`Loading routes from: ${routeFilePath}`);

    // Dynamically import the route definitions
    // Convert Windows path to file:// URL for ESM import
    const fileUrl = new URL(`file:///${resolvedPath.replace(/\\/g, '/')}`).href;
    const routeModule = await import(fileUrl);
    
    // Find the exported routes (look for common export names)
    const routes = routeModule.default || 
                   routeModule.routes || 
                   routeModule.todoRoutes || 
                   routeModule.ecommerceRoutes ||
                   Object.values(routeModule).find((exp: any) => 
                     exp && typeof exp === 'object' && Object.keys(exp).some(k => k.match(/^(GET|POST|PUT|PATCH|DELETE)\s+\//))
                   );

    if (!routes) {
      console.error('Error: Could not find route definitions in the file');
      console.error('Make sure the file exports routes using one of these names:');
      console.error('  - default export');
      console.error('  - routes');
      console.error('  - todoRoutes');
      console.error('  - ecommerceRoutes');
      process.exit(1);
    }

    // Create skeleton instance
    const skeleton = new BackendSkeleton({
      framework: 'fastify',
      port: 3000,
      basePath: 'http://localhost:3000',
      apiPrefix: '/api',
      mockPrefix: '/mock',
      docsPath: '/docs',
      sdkPath: '/sdk',
    });

    // Define routes
    skeleton.defineRoutes(routes);

    // Generate OpenAPI spec
    const openApiSpec = skeleton.getOpenAPISpec();

    // Ensure output directory exists
    const outputDir = path.join(process.cwd(), 'generated', 'docs');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Write OpenAPI spec to file
    const outputPath = path.join(outputDir, `${outputName}.json`);
    fs.writeFileSync(
      outputPath,
      JSON.stringify(openApiSpec, null, 2),
      'utf-8'
    );

    console.log('');
    console.log('✓ API documentation regenerated');
    console.log(`  Output: ${outputPath}`);
    console.log(`  Routes: ${Object.keys(routes).length}`);
    console.log(`  Paths: ${Object.keys(openApiSpec.paths).length}`);
    console.log(`  Tags: ${[...new Set(Object.values(routes).flatMap((r: any) => r.tags || []))].join(', ')}`);
  } catch (error) {
    console.error('Error generating OpenAPI spec:', error);
    if (error instanceof Error) {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

// Run the generator
generateOpenAPISpec();
