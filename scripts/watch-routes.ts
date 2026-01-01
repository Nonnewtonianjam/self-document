/**
 * Watch script for auto-regenerating OpenAPI spec on route changes
 * 
 * This script watches route definition files and automatically regenerates
 * the OpenAPI specification when changes are detected.
 */

import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

const WATCH_PATHS = [
  path.join(__dirname, '..', 'examples', 'todo-api', 'routes.ts'),
  path.join(__dirname, '..', 'examples', 'ecommerce-api', 'routes.ts'),
];

console.log('👀 Watching route definition files for changes...\n');

WATCH_PATHS.forEach((filePath) => {
  if (fs.existsSync(filePath)) {
    console.log(`  Watching: ${path.relative(process.cwd(), filePath)}`);
    
    fs.watch(filePath, { persistent: true }, (eventType, filename) => {
      if (eventType === 'change') {
        console.log(`\n📝 Detected change in: ${filename}`);
        console.log('🔄 Regenerating OpenAPI specification...\n');
        
        try {
          execSync('npm run generate:openapi', { stdio: 'inherit' });
          console.log('\n✅ Regeneration complete!\n');
        } catch (error) {
          console.error('\n❌ Regeneration failed:', error);
        }
      }
    });
  } else {
    console.log(`  ⚠️  File not found: ${path.relative(process.cwd(), filePath)}`);
  }
});

console.log('\n✓ Watching started. Press Ctrl+C to stop.\n');

// Keep the process running
process.stdin.resume();
