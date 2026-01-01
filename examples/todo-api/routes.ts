import { z } from 'zod';
import { defineRoutes } from '../../src';

/**
 * Todo model schema
 */
export const TodoSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(200),
  completed: z.boolean(),
  createdAt: z.string().datetime()
});

export type Todo = z.infer<typeof TodoSchema>;

/**
 * Todo API route definitions
 * 
 * Demonstrates simple CRUD operations with the Backend Skeleton
 */
export const todoRoutes = defineRoutes({
  'GET /todos': {
    description: 'Get all todos',
    tags: ['todos'],
    query: z.object({
      completed: z.enum(['true', 'false']).optional()
    }).optional(),
    response: z.object({
      todos: z.array(TodoSchema)
    }),
    examples: {
      response: {
        todos: [
          {
            id: '123e4567-e89b-12d3-a456-426614174000',
            title: 'Buy groceries',
            completed: false,
            createdAt: '2024-01-15T10:30:00Z'
          },
          {
            id: '223e4567-e89b-12d3-a456-426614174001',
            title: 'Write documentation',
            completed: true,
            createdAt: '2024-01-14T09:00:00Z'
          }
        ]
      }
    }
  },

  'POST /todos': {
    description: 'Create a new todo',
    tags: ['todos'],
    body: z.object({
      title: z.string().min(1).max(200)
    }),
    response: TodoSchema,
    examples: {
      request: {
        title: 'Buy groceries'
      },
      response: {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Buy groceries',
        completed: false,
        createdAt: '2024-01-15T10:30:00Z'
      }
    }
  },

  'PUT /todos/:id': {
    description: 'Update a todo',
    tags: ['todos'],
    params: z.object({
      id: z.string().uuid()
    }),
    body: z.object({
      title: z.string().min(1).max(200).optional(),
      completed: z.boolean().optional()
    }),
    response: TodoSchema,
    examples: {
      request: {
        completed: true
      },
      response: {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Buy groceries',
        completed: true,
        createdAt: '2024-01-15T10:30:00Z'
      }
    }
  },

  'DELETE /todos/:id': {
    description: 'Delete a todo',
    tags: ['todos'],
    params: z.object({
      id: z.string().uuid()
    }),
    response: z.object({
      success: z.boolean(),
      message: z.string()
    }),
    examples: {
      response: {
        success: true,
        message: 'Todo deleted successfully'
      }
    }
  }
});
