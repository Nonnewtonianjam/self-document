import { RouteContext } from '../../src';
import { Product, Order, Payment, OrderItem } from './routes';
import { randomUUID } from 'crypto';

/**
 * In-memory product storage
 */
class ProductStore {
  private products: Map<string, Product> = new Map();

  constructor() {
    // Initialize with sample products
    const sampleProducts: Product[] = [
      {
        id: randomUUID(),
        name: 'Wireless Headphones',
        description: 'High-quality wireless headphones with active noise cancellation and 30-hour battery life',
        price: 199.99,
        category: 'electronics',
        stock: 50,
        images: ['https://example.com/headphones1.jpg', 'https://example.com/headphones2.jpg'],
        specifications: {
          'Battery Life': '30 hours',
          'Bluetooth': '5.0',
          'Weight': '250g',
          'Driver Size': '40mm'
        },
        tags: ['wireless', 'audio', 'noise-cancelling'],
        rating: {
          average: 4.5,
          count: 128
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: randomUUID(),
        name: 'Running Shoes',
        description: 'Lightweight running shoes with excellent cushioning and breathable mesh upper',
        price: 89.99,
        category: 'sports',
        stock: 100,
        images: ['https://example.com/shoes1.jpg'],
        specifications: {
          'Material': 'Mesh and Synthetic',
          'Sole': 'Rubber',
          'Weight': '280g'
        },
        tags: ['running', 'athletic', 'comfortable'],
        rating: {
          average: 4.7,
          count: 256
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: randomUUID(),
        name: 'Programming Book Bundle',
        description: 'Complete collection of modern programming books covering JavaScript, TypeScript, and Node.js',
        price: 149.99,
        category: 'books',
        stock: 30,
        images: ['https://example.com/books1.jpg'],
        tags: ['programming', 'education', 'technology'],
        rating: {
          average: 4.8,
          count: 89
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];

    sampleProducts.forEach(product => this.products.set(product.id, product));
  }

  getAll(filter?: {
    category?: string;
    minPrice?: number;
    maxPrice?: number;
    inStock?: boolean;
    limit?: number;
    offset?: number;
  }): { products: Product[]; total: number } {
    let products = Array.from(this.products.values());

    // Apply filters
    if (filter?.category) {
      products = products.filter(p => p.category === filter.category);
    }

    if (filter?.minPrice !== undefined) {
      products = products.filter(p => p.price >= filter.minPrice!);
    }

    if (filter?.maxPrice !== undefined) {
      products = products.filter(p => p.price <= filter.maxPrice!);
    }

    if (filter?.inStock !== undefined) {
      products = products.filter(p => filter.inStock ? p.stock > 0 : p.stock === 0);
    }

    const total = products.length;

    // Apply pagination
    const offset = filter?.offset || 0;
    const limit = filter?.limit || 10;
    products = products.slice(offset, offset + limit);

    return { products, total };
  }

  getById(id: string): Product | undefined {
    return this.products.get(id);
  }

  create(data: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'rating'>): Product {
    const product: Product = {
      id: randomUUID(),
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.products.set(product.id, product);
    return product;
  }

  updateStock(id: string, quantity: number): void {
    const product = this.products.get(id);
    if (product) {
      product.stock -= quantity;
      product.updatedAt = new Date().toISOString();
    }
  }
}

/**
 * In-memory order storage
 */
class OrderStore {
  private orders: Map<string, Order> = new Map();

  getAll(filter?: {
    customerId?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }): { orders: Order[]; total: number } {
    let orders = Array.from(this.orders.values());

    // Apply filters
    if (filter?.customerId) {
      orders = orders.filter(o => o.customerId === filter.customerId);
    }

    if (filter?.status) {
      orders = orders.filter(o => o.status === filter.status);
    }

    const total = orders.length;

    // Apply pagination
    const offset = filter?.offset || 0;
    const limit = filter?.limit || 10;
    orders = orders.slice(offset, offset + limit);

    return { orders, total };
  }

  getById(id: string): Order | undefined {
    return this.orders.get(id);
  }

  create(
    customerId: string,
    customerEmail: string,
    items: OrderItem[],
    shippingAddress: Order['shippingAddress'],
    notes?: string
  ): Order {
    const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
    const tax = subtotal * 0.08; // 8% tax
    const shipping = 10.00; // Flat shipping rate
    const total = subtotal + tax + shipping;

    const order: Order = {
      id: randomUUID(),
      customerId,
      customerEmail,
      items,
      subtotal,
      tax,
      shipping,
      total,
      status: 'pending',
      shippingAddress,
      notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.orders.set(order.id, order);
    return order;
  }

  updateStatus(id: string, status: Order['status'], trackingNumber?: string): Order | null {
    const order = this.orders.get(id);
    if (!order) {
      return null;
    }

    order.status = status;
    order.updatedAt = new Date().toISOString();
    
    if (trackingNumber) {
      order.trackingNumber = trackingNumber;
    }

    return order;
  }
}

/**
 * In-memory payment storage
 */
class PaymentStore {
  private payments: Map<string, Payment> = new Map();

  getById(id: string): Payment | undefined {
    return this.payments.get(id);
  }

  create(
    orderId: string,
    amount: number,
    method: Payment['method'],
    cardNumber?: string
  ): Payment {
    // Simulate payment processing
    const isSuccess = Math.random() > 0.1; // 90% success rate

    const payment: Payment = {
      id: randomUUID(),
      orderId,
      amount,
      method,
      status: isSuccess ? 'completed' : 'failed',
      transactionId: isSuccess ? `TXN${Date.now()}` : undefined,
      cardLast4: cardNumber ? cardNumber.slice(-4) : undefined,
      errorMessage: isSuccess ? undefined : 'Payment declined by issuer',
      processedAt: isSuccess ? new Date().toISOString() : undefined,
      createdAt: new Date().toISOString()
    };

    this.payments.set(payment.id, payment);
    return payment;
  }
}

// Create singleton store instances
const productStore = new ProductStore();
const orderStore = new OrderStore();
const paymentStore = new PaymentStore();

/**
 * Handler for GET /products
 */
export async function getProducts(context: RouteContext) {
  const query = context.query || {};
  
  const filter = {
    category: query.category,
    minPrice: query.minPrice,
    maxPrice: query.maxPrice,
    inStock: query.inStock === 'true' ? true : query.inStock === 'false' ? false : undefined,
    limit: query.limit || 10,
    offset: query.offset || 0
  };

  const { products, total } = productStore.getAll(filter);

  return {
    products,
    total,
    limit: filter.limit,
    offset: filter.offset
  };
}

/**
 * Handler for GET /products/:id
 */
export async function getProduct(context: RouteContext) {
  const { id } = context.params;

  const product = productStore.getById(id);

  if (!product) {
    throw new Error('Product not found');
  }

  return product;
}

/**
 * Handler for POST /products
 */
export async function createProduct(context: RouteContext) {
  const data = context.body;

  const product = productStore.create(data);

  return product;
}

/**
 * Handler for GET /orders
 */
export async function getOrders(context: RouteContext) {
  const query = context.query || {};

  const filter = {
    customerId: query.customerId,
    status: query.status,
    limit: query.limit || 10,
    offset: query.offset || 0
  };

  const { orders, total } = orderStore.getAll(filter);

  return {
    orders,
    total,
    limit: filter.limit,
    offset: filter.offset
  };
}

/**
 * Handler for GET /orders/:id
 */
export async function getOrder(context: RouteContext) {
  const { id } = context.params;

  const order = orderStore.getById(id);

  if (!order) {
    throw new Error('Order not found');
  }

  return order;
}

/**
 * Handler for POST /orders
 */
export async function createOrder(context: RouteContext) {
  const { customerId, customerEmail, items, shippingAddress, notes } = context.body;

  // Build order items with product details and calculate prices
  const orderItems: OrderItem[] = [];

  for (const item of items) {
    const product = productStore.getById(item.productId);

    if (!product) {
      throw new Error(`Product not found: ${item.productId}`);
    }

    if (product.stock < item.quantity) {
      throw new Error(`Insufficient stock for product: ${product.name}`);
    }

    const orderItem: OrderItem = {
      productId: product.id,
      productName: product.name,
      quantity: item.quantity,
      unitPrice: product.price,
      totalPrice: product.price * item.quantity
    };

    orderItems.push(orderItem);

    // Update product stock
    productStore.updateStock(product.id, item.quantity);
  }

  const order = orderStore.create(
    customerId,
    customerEmail,
    orderItems,
    shippingAddress,
    notes
  );

  return order;
}

/**
 * Handler for POST /payments
 */
export async function processPayment(context: RouteContext) {
  const { orderId, method, cardNumber } = context.body;

  // Verify order exists
  const order = orderStore.getById(orderId);

  if (!order) {
    throw new Error('Order not found');
  }

  // Create payment
  const payment = paymentStore.create(
    orderId,
    order.total,
    method,
    cardNumber
  );

  // Update order status if payment successful
  if (payment.status === 'completed') {
    orderStore.updateStatus(orderId, 'processing');
  }

  return payment;
}

/**
 * Handler for GET /payments/:id
 */
export async function getPayment(context: RouteContext) {
  const { id } = context.params;

  const payment = paymentStore.getById(id);

  if (!payment) {
    throw new Error('Payment not found');
  }

  return payment;
}
