import { BackendSkeleton } from '../../src';
import { ecommerceRoutes } from './routes';
import {
  getProducts,
  getProduct,
  createProduct,
  getOrders,
  getOrder,
  createOrder,
  processPayment,
  getPayment
} from './handlers';

/**
 * E-commerce API Server
 * 
 * A complex e-commerce application demonstrating the Backend Skeleton framework
 * with Express adapter, showcasing nested objects, arrays, enums, and relationships.
 */

// Create skeleton instance with Express
const skeleton = new BackendSkeleton({
  framework: 'express',
  port: 3001,
  apiPrefix: '/api',
  mockPrefix: '/mock',
  docsPath: '/docs',
  sdkPath: '/sdk',
  enableHotReload: true,
  mockDataCount: 5
});

// Define routes with handlers
skeleton.defineRoutes({
  'GET /products': {
    ...ecommerceRoutes['GET /products'],
    handler: getProducts
  },
  'GET /products/:id': {
    ...ecommerceRoutes['GET /products/:id'],
    handler: getProduct
  },
  'POST /products': {
    ...ecommerceRoutes['POST /products'],
    handler: createProduct
  },
  'GET /orders': {
    ...ecommerceRoutes['GET /orders'],
    handler: getOrders
  },
  'GET /orders/:id': {
    ...ecommerceRoutes['GET /orders/:id'],
    handler: getOrder
  },
  'POST /orders': {
    ...ecommerceRoutes['POST /orders'],
    handler: createOrder
  },
  'POST /payments': {
    ...ecommerceRoutes['POST /payments'],
    handler: processPayment
  },
  'GET /payments/:id': {
    ...ecommerceRoutes['GET /payments/:id'],
    handler: getPayment
  }
});

// Start the server
skeleton.start().then(() => {
  console.log('🚀 E-commerce API Server started!');
  console.log('');
  console.log('📚 API Documentation: http://localhost:3001/docs');
  console.log('📦 TypeScript SDK: http://localhost:3001/sdk');
  console.log('🎭 Mock Endpoints:');
  console.log('   - Products: http://localhost:3001/mock/api/products');
  console.log('   - Orders: http://localhost:3001/mock/api/orders');
  console.log('   - Payments: http://localhost:3001/mock/api/payments');
  console.log('✅ Real Endpoints:');
  console.log('   - Products: http://localhost:3001/api/products');
  console.log('   - Orders: http://localhost:3001/api/orders');
  console.log('   - Payments: http://localhost:3001/api/payments');
  console.log('');
  console.log('Press Ctrl+C to stop the server');
}).catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n\nShutting down gracefully...');
  await skeleton.stop();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n\nShutting down gracefully...');
  await skeleton.stop();
  process.exit(0);
});
