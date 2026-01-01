import { BackendSkeleton } from '../src/core/skeleton';
import { ecommerceRoutes } from '../examples/ecommerce-api/routes';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Generate OpenAPI specification from e-commerce route definitions
 */
async function generateOpenAPISpec(): Promise<void> {
  try {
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
    skeleton.defineRoutes(ecommerceRoutes);

    // Generate OpenAPI spec
    const openApiSpec = skeleton.getOpenAPISpec();

    // Ensure output directory exists
    const outputDir = path.join(process.cwd(), 'generated', 'docs');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Write OpenAPI spec to file
    const outputPath = path.join(outputDir, 'ecommerce-openapi.json');
    fs.writeFileSync(
      outputPath,
      JSON.stringify(openApiSpec, null, 2),
      'utf-8'
    );

    console.log('✓ API documentation regenerated');
    console.log(`  Output: ${outputPath}`);
    console.log(`  Routes: ${Object.keys(ecommerceRoutes).length}`);
    console.log(`  Paths: ${Object.keys(openApiSpec.paths).length}`);
  } catch (error) {
    console.error('Error generating OpenAPI spec:', error);
    process.exit(1);
  }
}

// Run the generator
generateOpenAPISpec();
