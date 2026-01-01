# Self-Documenting Backend Framework

> **Write your routes once. Get everything else for free.**

A TypeScript framework that transforms route definitions into a complete backend ecosystem: interactive documentation, type-safe SDKs, mock endpoints, and automatic validation.

## ✨ Features

- 🚀 **Zero Configuration** - No config files, no build steps, just define routes
- 📚 **Interactive Documentation** - Auto-generated OpenAPI 3.0 with Swagger UI
- 🔒 **Type-Safe SDKs** - Full TypeScript client with autocomplete and validation
- 🎭 **Smart Mock Data** - Realistic fake data that matches your schemas
- ✅ **Automatic Validation** - Request/response validation with clear error messages
- ⚡ **Framework Agnostic** - Works with Fastify or Express
- 🔄 **Always In Sync** - Documentation can never be outdated
- 🎯 **Developer First** - Designed for maximum productivity

## 🚀 Quick Start

```bash
npm install self-documenting-backend zod
```

Define your API in one place:

```typescript
import { BackendSkeleton, defineRoutes } from 'self-documenting-backend';
import { z } from 'zod';

const routes = defineRoutes({
  'GET /users': {
    description: 'Get all users',
    tags: ['users'],
    response: z.object({
      users: z.array(z.object({
        id: z.string().uuid(),
        name: z.string(),
        email: z.string().email()
      }))
    })
  },
  
  'POST /users': {
    description: 'Create a new user',
    tags: ['users'],
    body: z.object({
      name: z.string().min(1),
      email: z.string().email()
    }),
    response: z.object({
      id: z.string().uuid(),
      name: z.string(),
      email: z.string().email(),
      createdAt: z.string().datetime()
    })
  }
});

const app = new BackendSkeleton({ framework: 'fastify' });
app.defineRoutes(routes);
await app.start();
```

**That's it!** You now have:
- ✅ Live API at `http://localhost:3000/api/*`
- ✅ Interactive docs at `http://localhost:3000/docs`
- ✅ Type-safe SDK at `http://localhost:3000/sdk`
- ✅ Mock endpoints at `http://localhost:3000/mock/api/*`

## 🎯 The Problem We Solve

Traditional backend development requires maintaining multiple sources of truth:

```
❌ Write API routes
❌ Write OpenAPI specs
❌ Create TypeScript types
❌ Build mock data generators
❌ Keep everything in sync
❌ Debug when they drift apart
```

**Our approach:**

```
✅ Write routes with Zod schemas
✅ Everything else is generated automatically
✅ Single source of truth
✅ Always in sync
```

## 📖 What You Get

### Interactive Documentation
Visit `/docs` for beautiful Swagger UI documentation:
- Try API calls directly in your browser
- See request/response schemas with validation rules
- View realistic examples for every endpoint
- Always up-to-date (generated from your code)

### Type-Safe SDK
Download a fully typed TypeScript client from `/sdk`:

```typescript
import { APIClient } from './api-client';

const client = new APIClient('http://localhost:3000/api');

// Full autocomplete and type checking
const { users } = await client.getUsers();
const newUser = await client.createUser({
  name: 'John Doe',
  email: 'john@example.com'
});
```

### Smart Mock Data
Every endpoint gets a mock version at `/mock/api/*`:
- Returns realistic fake data matching your schemas
- Perfect for frontend development
- Respects validation constraints (min/max, formats, etc.)

### Automatic Validation
All requests validated against your Zod schemas:

```bash
# Invalid request
curl -X POST /api/users -d '{"name":"","email":"invalid"}'

# Clear error response
{
  "error": "Validation Error",
  "details": [
    {"field": "name", "message": "String must contain at least 1 character(s)"},
    {"field": "email", "message": "Invalid email"}
  ]
}
```

## 🛠️ Route Definition Syntax

Routes use a simple, declarative syntax with Zod schemas:

```typescript
const routes = defineRoutes({
  'GET /products': {
    description: 'List products with filtering',
    tags: ['products'],
    query: z.object({
      category: z.string().optional(),
      minPrice: z.number().positive().optional(),
      limit: z.number().int().positive().default(20)
    }).optional(),
    response: z.object({
      products: z.array(ProductSchema),
      total: z.number().int()
    })
  },
  
  'POST /products': {
    description: 'Create a new product',
    tags: ['products'],
    body: z.object({
      name: z.string().min(1).max(200),
      price: z.number().positive(),
      category: z.enum(['electronics', 'clothing', 'books'])
    }),
    response: ProductSchema
  }
});
```

### Route Properties

| Property | Required | Description |
|----------|----------|-------------|
| `description` | ✅ | Human-readable endpoint description |
| `response` | ✅ | Response schema (Zod object) |
| `tags` | ❌ | Tags for documentation grouping |
| `body` | ❌ | Request body schema (POST/PUT/PATCH) |
| `query` | ❌ | Query parameters schema |
| `params` | ❌ | Path parameters schema |
| `handler` | ❌ | Optional request handler function |

## ⚙️ Configuration

```typescript
const app = new BackendSkeleton({
  framework: 'fastify',        // or 'express'
  port: 3000,                  // Server port
  apiPrefix: '/api',           // API route prefix
  docsPath: '/docs',           // Documentation path
  sdkPath: '/sdk',             // SDK download path
  mockPrefix: '/mock',         // Mock endpoints prefix
  info: {
    title: 'My API',
    version: '1.0.0',
    description: 'API description'
  }
});
```

## 🏗️ Framework Support

Works with your preferred Node.js framework:

### Fastify (Recommended)
```typescript
const app = new BackendSkeleton({ framework: 'fastify' });
```
- Native JSON Schema validation
- Superior performance
- Built-in serialization

### Express
```typescript
const app = new BackendSkeleton({ framework: 'express' });
```
- Familiar middleware pattern
- Large ecosystem
- Easy migration from existing apps

## 📁 Example Applications

### Todo API
Simple CRUD operations demonstrating the basics:

```bash
cd examples/todo-api
npm run dev
# Visit http://localhost:3000/docs
```

**Features:**
- Basic CRUD operations
- Query parameter filtering
- Simple data models

### E-commerce API
Complex application with nested objects and relationships:

```bash
cd examples/ecommerce-api
npm run dev
# Visit http://localhost:3001/docs
```

**Features:**
- Complex nested schemas (Products, Orders, Payments)
- Enums and optional fields
- Array validation and transformations
- Realistic business logic

## 🔧 API Reference

### BackendSkeleton Class

```typescript
class BackendSkeleton {
  constructor(config: SkeletonConfig)
  
  // Define your routes
  defineRoutes(routes: RouteMap): this
  
  // Start the server
  start(): Promise<void>
  
  // Stop the server
  stop(): Promise<void>
  
  // Get OpenAPI specification
  getOpenAPISpec(): OpenAPISpec
  
  // Generate TypeScript SDK
  generateSDK(): string
}
```

### Helper Functions

```typescript
// Type-safe route definition
function defineRoutes(routes: RouteMap): RouteMap
```

## 🚨 Troubleshooting

### Common Issues

**Port Already in Use**
```bash
# Change port in configuration
const app = new BackendSkeleton({ framework: 'fastify', port: 3001 });
```

**Module Not Found**
```bash
npm install self-documenting-backend zod
npm run build  # If building from source
```

**Validation Errors Not Clear**
- Check server logs for detailed error information
- Ensure Zod schemas are properly defined
- Verify validation middleware is active

**TypeScript Type Errors**
```typescript
// Use the defineRoutes helper for better type inference
const routes = defineRoutes({
  // Your routes here
});
```

## 🏗️ Development

### Project Structure
```
src/
├── core/                    # Core framework logic
│   ├── skeleton.ts          # Main BackendSkeleton class
│   ├── openapi-generator.ts # OpenAPI spec generation
│   ├── sdk-generator.ts     # TypeScript SDK generation
│   ├── mock-generator.ts    # Mock data generation
│   └── schema-converter.ts  # Zod to JSON Schema conversion
├── adapters/                # Framework adapters
│   ├── fastify-adapter.ts   # Fastify integration
│   └── express-adapter.ts   # Express integration
└── types/                   # TypeScript definitions
    └── index.ts
```

### Available Scripts
```bash
npm run build              # Build the project
npm test                   # Run tests
npm run test:watch         # Run tests in watch mode
npm run example:todo       # Run Todo API example
npm run example:ecommerce  # Run E-commerce API example
```

### Building from Source
```bash
git clone https://github.com/yourusername/self-documenting-backend.git
cd self-documenting-backend
npm install
npm run build
npm test
```

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.


---

