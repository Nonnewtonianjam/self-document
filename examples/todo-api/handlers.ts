import { RouteContext } from '../../src';
import { Todo } from './routes';
import { randomUUID } from 'crypto';

/**
 * In-memory todo storage
 */
class TodoStore {
  private todos: Map<string, Todo> = new Map();

  constructor() {
    // Initialize with some sample data
    const sampleTodos: Todo[] = [
      {
        id: randomUUID(),
        title: 'Learn Backend Skeleton',
        completed: false,
        createdAt: new Date().toISOString()
      },
      {
        id: randomUUID(),
        title: 'Build an API',
        completed: false,
        createdAt: new Date().toISOString()
      }
    ];

    sampleTodos.forEach(todo => this.todos.set(todo.id, todo));
  }

  getAll(filter?: { completed?: boolean }): Todo[] {
    const todos = Array.from(this.todos.values());
    
    if (filter?.completed !== undefined) {
      return todos.filter(todo => todo.completed === filter.completed);
    }
    
    return todos;
  }

  getById(id: string): Todo | undefined {
    return this.todos.get(id);
  }

  create(title: string): Todo {
    const todo: Todo = {
      id: randomUUID(),
      title,
      completed: false,
      createdAt: new Date().toISOString()
    };

    this.todos.set(todo.id, todo);
    return todo;
  }

  update(id: string, updates: Partial<Omit<Todo, 'id' | 'createdAt'>>): Todo | null {
    const todo = this.todos.get(id);
    
    if (!todo) {
      return null;
    }

    const updatedTodo: Todo = {
      ...todo,
      ...updates
    };

    this.todos.set(id, updatedTodo);
    return updatedTodo;
  }

  delete(id: string): boolean {
    return this.todos.delete(id);
  }
}

// Create singleton store instance
const store = new TodoStore();

/**
 * Handler for GET /todos
 */
export async function getTodos(context: RouteContext) {
  const completed = context.query?.completed;
  
  const filter = completed !== undefined 
    ? { completed: completed === 'true' }
    : undefined;

  const todos = store.getAll(filter);
  
  return { todos };
}

/**
 * Handler for POST /todos
 */
export async function createTodo(context: RouteContext) {
  const { title } = context.body;
  
  const todo = store.create(title);
  
  return todo;
}

/**
 * Handler for PUT /todos/:id
 */
export async function updateTodo(context: RouteContext) {
  const { id } = context.params;
  const updates = context.body;

  const todo = store.update(id, updates);

  if (!todo) {
    throw new Error('Todo not found');
  }

  return todo;
}

/**
 * Handler for DELETE /todos/:id
 */
export async function deleteTodo(context: RouteContext) {
  const { id } = context.params;

  const success = store.delete(id);

  if (!success) {
    throw new Error('Todo not found');
  }

  return {
    success: true,
    message: 'Todo deleted successfully'
  };
}
