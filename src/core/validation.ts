import { z } from 'zod';
import { ValidationError, ValidationErrorResponse, ErrorResponse } from '../types';

/**
 * Transform Zod validation errors to standardized ValidationErrorResponse format
 * 
 * @param error - Zod validation error
 * @returns Standardized validation error response
 */
export function formatValidationError(error: z.ZodError): ValidationErrorResponse {
  const details: ValidationError[] = error.errors.map((err) => ({
    field: formatFieldPath(err.path),
    message: err.message,
    code: err.code,
  }));

  return {
    error: 'Validation Error',
    status: 400,
    details,
  };
}

/**
 * Format field path from Zod error path array
 * Handles nested objects and array indices
 * 
 * @param path - Array of path segments from Zod error
 * @returns Formatted field path string
 */
export function formatFieldPath(path: (string | number)[]): string {
  if (path.length === 0) {
    return 'root';
  }

  return path
    .map((segment, index) => {
      if (typeof segment === 'number') {
        return `[${segment}]`;
      }
      if (index === 0) {
        return segment;
      }
      // Check if previous segment was a number (array index)
      if (typeof path[index - 1] === 'number') {
        return `.${segment}`;
      }
      return `.${segment}`;
    })
    .join('');
}

/**
 * Validate request data against Zod schema
 * 
 * @param schema - Zod schema to validate against
 * @param data - Data to validate
 * @param fieldName - Name of the field being validated (for error messages)
 * @returns Validated and typed data
 * @throws ValidationErrorResponse if validation fails
 */
export function validateRequest<T>(
  schema: z.ZodSchema<T>,
  data: unknown,
  fieldName: string
): T {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      // Prefix field paths with the field name
      const prefixedError = new z.ZodError(
        error.errors.map((err) => ({
          ...err,
          path: [fieldName, ...err.path],
        }))
      );
      throw formatValidationError(prefixedError);
    }
    throw error;
  }
}

/**
 * Create a runtime error response with appropriate status code
 * 
 * @param error - Error object
 * @param isDevelopment - Whether to include stack traces
 * @returns Formatted error response
 */
export function formatRuntimeError(
  error: Error,
  isDevelopment: boolean = false
): ErrorResponse {
  // Default to 500 for unknown errors
  let status = 500;
  let message = 'Internal Server Error';

  // Check for common error types and set appropriate status codes
  if (error.name === 'UnauthorizedError') {
    status = 401;
    message = error.message || 'Unauthorized';
  } else if (error.name === 'ForbiddenError') {
    status = 403;
    message = error.message || 'Forbidden';
  } else if (error.name === 'NotFoundError') {
    status = 404;
    message = error.message || 'Not Found';
  } else if (error.name === 'ConflictError') {
    status = 409;
    message = error.message || 'Conflict';
  } else if (error.name === 'BadRequestError') {
    status = 400;
    message = error.message || 'Bad Request';
  } else if (isDevelopment) {
    // In development, show the actual error message
    message = error.message;
  }

  const response: ErrorResponse = {
    error: error.name || 'Error',
    status,
    message,
  };

  // Include stack trace only in development
  if (isDevelopment && error.stack) {
    response.stack = error.stack;
  }

  return response;
}

/**
 * Check if error is a validation error response
 * 
 * @param error - Error to check
 * @returns True if error is a validation error response
 */
export function isValidationError(error: any): error is ValidationErrorResponse {
  return (
    error &&
    typeof error === 'object' &&
    error.error === 'Validation Error' &&
    error.status === 400 &&
    Array.isArray(error.details)
  );
}

/**
 * Validation middleware factory for request validation
 * Returns a function that validates request data against schemas
 * 
 * @param schemas - Object containing schemas for body, query, params, headers
 * @returns Validation function that returns validated data or throws ValidationErrorResponse
 */
export function createValidator(schemas: {
  body?: z.ZodSchema;
  query?: z.ZodSchema;
  params?: z.ZodSchema;
  headers?: z.ZodSchema;
}) {
  return (request: {
    body?: unknown;
    query?: unknown;
    params?: unknown;
    headers?: unknown;
  }): {
    body?: any;
    query?: any;
    params?: any;
    headers?: any;
  } => {
    const validated: any = {};

    try {
      if (schemas.body && request.body !== undefined) {
        validated.body = validateRequest(schemas.body, request.body, 'body');
      }

      if (schemas.query && request.query !== undefined) {
        validated.query = validateRequest(schemas.query, request.query, 'query');
      }

      if (schemas.params && request.params !== undefined) {
        validated.params = validateRequest(schemas.params, request.params, 'params');
      }

      if (schemas.headers && request.headers !== undefined) {
        validated.headers = validateRequest(schemas.headers, request.headers, 'headers');
      }

      return validated;
    } catch (error) {
      // Re-throw validation errors
      if (isValidationError(error)) {
        throw error;
      }
      throw error;
    }
  };
}
