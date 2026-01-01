import { BackendSkeleton } from '../../src';
import { todoRoutes } from './routes';
import { getTodos, createTodo, updateTodo, deleteTodo } from './handlers';

/**
 * Todo API Server
 * 
 * A simple todo application demonstrating the Backend Skeleton framework
 * with Fastify adapter.
 */

// Create skeleton instance with Fastify
const skeleton = new BackendSkeleton({
  framework: 'fastify',
  port: 3000,
  apiPrefix: '/api',
  mockPrefix: '/mock',
  docsPath: '/docs',
  sdkPath: '/sdk',
  enableHotReload: true,
  mockDataCount: 5
});

// Define routes with handlers
skeleton.defineRoutes({
  'GET /todos': {
    ...todoRoutes['GET /todos'],
    handler: getTodos
  },
  'POST /todos': {
    ...todoRoutes['POST /todos'],
    handler: createTodo
  },
  'PUT /todos/:id': {
    ...todoRoutes['PUT /todos/:id'],
    handler: updateTodo
  },
  'DELETE /todos/:id': {
    ...todoRoutes['DELETE /todos/:id'],
    handler: deleteTodo
  }
});

// Start the server
skeleton.start().then(() => {
  console.log('🚀 Todo API Server started!');
  console.log('');
  console.log('📚 API Documentation: http://localhost:3000/docs');
  console.log('📦 TypeScript SDK: http://localhost:3000/sdk');
  console.log('🎭 Mock Endpoints: http://localhost:3000/mock/api/todos');
  console.log('✅ Real Endpoints: http://localhost:3000/api/todos');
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
