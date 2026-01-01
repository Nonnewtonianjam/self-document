# Todo API Example

A simple todo application demonstrating the Self-Documenting Backend Skeleton framework with CRUD operations.

## Features

- ✅ Full CRUD operations for todos
- 📚 Auto-generated OpenAPI documentation
- 📦 Type-safe TypeScript SDK
- 🎭 Mock endpoints with realistic data
- ⚡ Built with Fastify for high performance
- 🔄 Hot-reload support during development

## Setup

### Prerequisites

- Node.js 16+ installed
- npm or yarn package manager

### Installation

1. Install dependencies from the project root:

```bash
npm install
```

2. Build the project:

```bash
npm run build
```

## Running the Server

From the project root, run:

```bash
npm run example:todo
```

Or directly with Node:

```bash
node dist/examples/todo-api/server.js
```

The server will start on `http://localhost:3000`

## Available Endpoints

### Real API Endpoints

- `GET /api/todos` - Get all todos (supports `?completed=true/false` filter)
- `POST /api/todos` - Create a new todo
- `PUT /api/todos/:id` - Update a todo
- `DELETE /api/todos/:id` - Delete a todo

### Mock Endpoints

- `GET /mock/api/todos` - Get mock todos
- `POST /mock/api/todos` - Get mock todo response
- `PUT /mock/api/todos/:id` - Get mock update response
- `DELETE /mock/api/todos/:id` - Get mock delete response

### Documentation & SDK

- `GET /docs` - Interactive Swagger UI documentation
- `GET /sdk` - Download TypeScript SDK

## Usage Examples

### Create a Todo

```bash
curl -X POST http://localhost:3000/api/todos \
  -H "Content-Type: application/json" \
  -d '{"title": "Buy groceries"}'
```

### Get All Todos

```bash
curl http://localhost:3000/api/todos
```

### Get Completed Todos Only

```bash
curl http://localhost:3000/api/todos?completed=true
```

### Update a Todo

```bash
curl -X PUT http://localhost:3000/api/todos/{id} \
  -H "Content-Type: application/json" \
  -d '{"completed": true}'
```

### Delete a Todo

```bash
curl -X DELETE http://localhost:3000/api/todos/{id}
```

## Using the Generated SDK

1. Download the SDK:

```bash
curl http://localhost:3000/sdk -o TodoAPI.ts
```

2. Use it in your frontend:

```typescript
import { APIClient } from './TodoAPI';

const client = new APIClient('http://localhost:3000/api');

// Get all todos
const { todos } = await client.getTodos();

// Create a todo
const newTodo = await client.createTodo({ title: 'Learn Backend Skeleton' });

// Update a todo
const updated = await client.updateTodoById(newTodo.id, { completed: true });

// Delete a todo
await client.deleteTodoById(newTodo.id);
```

## Exploring the Documentation

Visit `http://localhost:3000/docs` in your browser to:

- View all available endpoints
- See request/response schemas
- Try out API calls directly from the browser
- View example requests and responses

## Project Structure

```
examples/todo-api/
├── routes.ts      # Route definitions with Zod schemas
├── handlers.ts    # Business logic and in-memory storage
├── server.ts      # Server initialization and startup
└── README.md      # This file
```

## Key Concepts Demonstrated

### Route Definitions

Routes are defined using Zod schemas for type safety:

```typescript
'GET /todos': {
  description: 'Get all todos',
  tags: ['todos'],
  query: z.object({
    completed: z.enum(['true', 'false']).optional()
  }).optional(),
  response: z.object({
    todos: z.array(TodoSchema)
  })
}
```

### Type-Safe Handlers

Handlers receive validated data through the context:

```typescript
export async function getTodos(context: RouteContext) {
  const completed = context.query?.completed;
  // Query is already validated and typed
  return { todos: store.getAll() };
}
```

### In-Memory Storage

This example uses a simple in-memory store for demonstration. In production, you would replace this with a real database.

## Development Tips

1. **Hot Reload**: The server automatically reloads when you modify route definitions
2. **Mock Data**: Use mock endpoints to develop your frontend before implementing handlers
3. **Type Safety**: The generated SDK provides full TypeScript type checking
4. **Validation**: All requests are automatically validated against your Zod schemas

## Next Steps

- Check out the [E-commerce API example](../ecommerce-api/README.md) for more complex scenarios
- Read the [main project README](../../README.md) for full framework documentation
- Explore the generated OpenAPI spec at `/docs`
- Download and use the TypeScript SDK from `/sdk`

## Troubleshooting

### Port Already in Use

If port 3000 is already in use, modify the `port` in `server.ts`:

```typescript
const skeleton = new BackendSkeleton({
  framework: 'fastify',
  port: 3001, // Change to available port
  // ...
});
```

### Module Not Found Errors

Make sure you've built the project:

```bash
npm run build
```

### Hot Reload Not Working

Hot reload only works in development mode. Make sure `enableHotReload: true` is set in the config.
