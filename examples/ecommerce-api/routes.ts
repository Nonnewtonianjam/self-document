import { z } from 'zod';
import { defineRoutes } from '../../src';

/**
 * E-commerce model schemas demonstrating complex types
 */

// Enums
export const ProductCategoryEnum = z.enum(['electronics', 'clothing', 'books', 'home', 'sports']);
export const OrderStatusEnum = z.enum(['pending', 'processing', 'shipped', 'delivered', 'cancelled']);
export const PaymentMethodEnum = z.enum(['credit_card', 'debit_card', 'paypal', 'bank_transfer']);
export const PaymentStatusEnum = z.enum(['pending', 'completed', 'failed', 'refunded']);

// Product schema with nested objects and optional fields
export const ProductSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(200),
  description: z.string().max(1000),
  price: z.number().positive(),
  category: ProductCategoryEnum,
  stock: z.number().int().nonnegative(),
  images: z.array(z.string().url()).min(1),
  specifications: z.record(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  rating: z.object({
    average: z.number().min(0).max(5),
    count: z.number().int().nonnegative()
  }).optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime()
});

export type Product = z.infer<typeof ProductSchema>;

// Order item schema (nested in Order)
export const OrderItemSchema = z.object({
  productId: z.string().uuid(),
  productName: z.string(),
  quantity: z.number().int().positive(),
  unitPrice: z.number().positive(),
  totalPrice: z.number().positive()
});

export type OrderItem = z.infer<typeof OrderItemSchema>;

// Shipping address schema (nested in Order)
export const ShippingAddressSchema = z.object({
  street: z.string().min(1),
  city: z.string().min(1),
  state: z.string().min(1),
  zipCode: z.string().min(1),
  country: z.string().min(1)
});

export type ShippingAddress = z.infer<typeof ShippingAddressSchema>;

// Order schema with nested objects and arrays
export const OrderSchema = z.object({
  id: z.string().uuid(),
  customerId: z.string().uuid(),
  customerEmail: z.string().email(),
  items: z.array(OrderItemSchema).min(1),
  subtotal: z.number().positive(),
  tax: z.number().nonnegative(),
  shipping: z.number().nonnegative(),
  total: z.number().positive(),
  status: OrderStatusEnum,
  shippingAddress: ShippingAddressSchema,
  trackingNumber: z.string().optional(),
  notes: z.string().max(500).optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime()
});

export type Order = z.infer<typeof OrderSchema>;

// Payment schema with relationships
export const PaymentSchema = z.object({
  id: z.string().uuid(),
  orderId: z.string().uuid(),
  amount: z.number().positive(),
  method: PaymentMethodEnum,
  status: PaymentStatusEnum,
  transactionId: z.string().optional(),
  cardLast4: z.string().length(4).optional(),
  errorMessage: z.string().optional(),
  processedAt: z.string().datetime().optional(),
  createdAt: z.string().datetime()
});

export type Payment = z.infer<typeof PaymentSchema>;

/**
 * E-commerce API route definitions
 * 
 * Demonstrates complex schemas with nested objects, arrays, enums, and relationships
 */
export const ecommerceRoutes = defineRoutes({
  'GET /products': {
    description: 'Get all products with optional filtering',
    tags: ['products'],
    query: z.object({
      category: ProductCategoryEnum.optional(),
      minPrice: z.string().transform(Number).pipe(z.number().positive()).optional(),
      maxPrice: z.string().transform(Number).pipe(z.number().positive()).optional(),
      inStock: z.enum(['true', 'false']).optional(),
      limit: z.string().transform(Number).pipe(z.number().int().positive()).optional(),
      offset: z.string().transform(Number).pipe(z.number().int().nonnegative()).optional()
    }).optional(),
    response: z.object({
      products: z.array(ProductSchema),
      total: z.number().int().nonnegative(),
      limit: z.number().int().positive(),
      offset: z.number().int().nonnegative()
    }),
    examples: {
      response: {
        products: [
          {
            id: '123e4567-e89b-12d3-a456-426614174000',
            name: 'Wireless Headphones',
            description: 'High-quality wireless headphones with noise cancellation',
            price: 199.99,
            category: 'electronics',
            stock: 50,
            images: ['https://example.com/headphones1.jpg', 'https://example.com/headphones2.jpg'],
            specifications: {
              'Battery Life': '30 hours',
              'Bluetooth': '5.0',
              'Weight': '250g'
            },
            tags: ['wireless', 'audio', 'noise-cancelling'],
            rating: {
              average: 4.5,
              count: 128
            },
            createdAt: '2024-01-15T10:30:00Z',
            updatedAt: '2024-01-15T10:30:00Z'
          }
        ],
        total: 1,
        limit: 10,
        offset: 0
      }
    }
  },

  'GET /products/:id': {
    description: 'Get a single product by ID',
    tags: ['products'],
    params: z.object({
      id: z.string().uuid()
    }),
    response: ProductSchema,
    examples: {
      response: {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Wireless Headphones',
        description: 'High-quality wireless headphones with noise cancellation',
        price: 199.99,
        category: 'electronics',
        stock: 50,
        images: ['https://example.com/headphones1.jpg'],
        specifications: {
          'Battery Life': '30 hours',
          'Bluetooth': '5.0'
        },
        tags: ['wireless', 'audio'],
        rating: {
          average: 4.5,
          count: 128
        },
        createdAt: '2024-01-15T10:30:00Z',
        updatedAt: '2024-01-15T10:30:00Z'
      }
    }
  },

  'POST /products': {
    description: 'Create a new product',
    tags: ['products'],
    body: z.object({
      name: z.string().min(1).max(200),
      description: z.string().max(1000),
      price: z.number().positive(),
      category: ProductCategoryEnum,
      stock: z.number().int().nonnegative(),
      images: z.array(z.string().url()).min(1),
      specifications: z.record(z.string()).optional(),
      tags: z.array(z.string()).optional()
    }),
    response: ProductSchema,
    examples: {
      request: {
        name: 'Wireless Headphones',
        description: 'High-quality wireless headphones with noise cancellation',
        price: 199.99,
        category: 'electronics',
        stock: 50,
        images: ['https://example.com/headphones1.jpg'],
        specifications: {
          'Battery Life': '30 hours',
          'Bluetooth': '5.0'
        },
        tags: ['wireless', 'audio']
      },
      response: {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Wireless Headphones',
        description: 'High-quality wireless headphones with noise cancellation',
        price: 199.99,
        category: 'electronics',
        stock: 50,
        images: ['https://example.com/headphones1.jpg'],
        specifications: {
          'Battery Life': '30 hours',
          'Bluetooth': '5.0'
        },
        tags: ['wireless', 'audio'],
        createdAt: '2024-01-15T10:30:00Z',
        updatedAt: '2024-01-15T10:30:00Z'
      }
    }
  },

  'GET /orders': {
    description: 'Get all orders with optional filtering',
    tags: ['orders'],
    query: z.object({
      customerId: z.string().uuid().optional(),
      status: OrderStatusEnum.optional(),
      limit: z.string().transform(Number).pipe(z.number().int().positive()).optional(),
      offset: z.string().transform(Number).pipe(z.number().int().nonnegative()).optional()
    }).optional(),
    response: z.object({
      orders: z.array(OrderSchema),
      total: z.number().int().nonnegative(),
      limit: z.number().int().positive(),
      offset: z.number().int().nonnegative()
    }),
    examples: {
      response: {
        orders: [
          {
            id: '223e4567-e89b-12d3-a456-426614174001',
            customerId: '323e4567-e89b-12d3-a456-426614174002',
            customerEmail: 'customer@example.com',
            items: [
              {
                productId: '123e4567-e89b-12d3-a456-426614174000',
                productName: 'Wireless Headphones',
                quantity: 2,
                unitPrice: 199.99,
                totalPrice: 399.98
              }
            ],
            subtotal: 399.98,
            tax: 32.00,
            shipping: 10.00,
            total: 441.98,
            status: 'processing',
            shippingAddress: {
              street: '123 Main St',
              city: 'San Francisco',
              state: 'CA',
              zipCode: '94102',
              country: 'USA'
            },
            createdAt: '2024-01-15T10:30:00Z',
            updatedAt: '2024-01-15T10:30:00Z'
          }
        ],
        total: 1,
        limit: 10,
        offset: 0
      }
    }
  },

  'GET /orders/:id': {
    description: 'Get a single order by ID',
    tags: ['orders'],
    params: z.object({
      id: z.string().uuid()
    }),
    response: OrderSchema,
    examples: {
      response: {
        id: '223e4567-e89b-12d3-a456-426614174001',
        customerId: '323e4567-e89b-12d3-a456-426614174002',
        customerEmail: 'customer@example.com',
        items: [
          {
            productId: '123e4567-e89b-12d3-a456-426614174000',
            productName: 'Wireless Headphones',
            quantity: 2,
            unitPrice: 199.99,
            totalPrice: 399.98
          }
        ],
        subtotal: 399.98,
        tax: 32.00,
        shipping: 10.00,
        total: 441.98,
        status: 'processing',
        shippingAddress: {
          street: '123 Main St',
          city: 'San Francisco',
          state: 'CA',
          zipCode: '94102',
          country: 'USA'
        },
        trackingNumber: 'TRACK123456',
        createdAt: '2024-01-15T10:30:00Z',
        updatedAt: '2024-01-15T10:30:00Z'
      }
    }
  },

  'POST /orders': {
    description: 'Create a new order',
    tags: ['orders'],
    body: z.object({
      customerId: z.string().uuid(),
      customerEmail: z.string().email(),
      items: z.array(z.object({
        productId: z.string().uuid(),
        quantity: z.number().int().positive()
      })).min(1),
      shippingAddress: ShippingAddressSchema,
      notes: z.string().max(500).optional()
    }),
    response: OrderSchema,
    examples: {
      request: {
        customerId: '323e4567-e89b-12d3-a456-426614174002',
        customerEmail: 'customer@example.com',
        items: [
          {
            productId: '123e4567-e89b-12d3-a456-426614174000',
            quantity: 2
          }
        ],
        shippingAddress: {
          street: '123 Main St',
          city: 'San Francisco',
          state: 'CA',
          zipCode: '94102',
          country: 'USA'
        }
      },
      response: {
        id: '223e4567-e89b-12d3-a456-426614174001',
        customerId: '323e4567-e89b-12d3-a456-426614174002',
        customerEmail: 'customer@example.com',
        items: [
          {
            productId: '123e4567-e89b-12d3-a456-426614174000',
            productName: 'Wireless Headphones',
            quantity: 2,
            unitPrice: 199.99,
            totalPrice: 399.98
          }
        ],
        subtotal: 399.98,
        tax: 32.00,
        shipping: 10.00,
        total: 441.98,
        status: 'pending',
        shippingAddress: {
          street: '123 Main St',
          city: 'San Francisco',
          state: 'CA',
          zipCode: '94102',
          country: 'USA'
        },
        createdAt: '2024-01-15T10:30:00Z',
        updatedAt: '2024-01-15T10:30:00Z'
      }
    }
  },

  'POST /payments': {
    description: 'Process a payment for an order',
    tags: ['payments'],
    body: z.object({
      orderId: z.string().uuid(),
      method: PaymentMethodEnum,
      cardNumber: z.string().optional(),
      cardExpiry: z.string().optional(),
      cardCvv: z.string().optional()
    }),
    response: PaymentSchema,
    examples: {
      request: {
        orderId: '223e4567-e89b-12d3-a456-426614174001',
        method: 'credit_card',
        cardNumber: '4111111111111111',
        cardExpiry: '12/25',
        cardCvv: '123'
      },
      response: {
        id: '423e4567-e89b-12d3-a456-426614174003',
        orderId: '223e4567-e89b-12d3-a456-426614174001',
        amount: 441.98,
        method: 'credit_card',
        status: 'completed',
        transactionId: 'TXN123456789',
        cardLast4: '1111',
        processedAt: '2024-01-15T10:35:00Z',
        createdAt: '2024-01-15T10:35:00Z'
      }
    }
  },

  'GET /payments/:id': {
    description: 'Get payment details by ID',
    tags: ['payments'],
    params: z.object({
      id: z.string().uuid()
    }),
    response: PaymentSchema,
    examples: {
      response: {
        id: '423e4567-e89b-12d3-a456-426614174003',
        orderId: '223e4567-e89b-12d3-a456-426614174001',
        amount: 441.98,
        method: 'credit_card',
        status: 'completed',
        transactionId: 'TXN123456789',
        cardLast4: '1111',
        processedAt: '2024-01-15T10:35:00Z',
        createdAt: '2024-01-15T10:35:00Z'
      }
    }
  }
});
