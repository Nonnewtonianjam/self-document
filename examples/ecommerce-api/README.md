# E-commerce API Example

A comprehensive e-commerce API demonstrating the Backend Skeleton framework with complex data models, nested objects, arrays, enums, and relationships between entities.

## Features

This example showcases:

- **Complex Schemas**: Nested objects, arrays, enums, and optional fields
- **Relationships**: Products, Orders, and Payments with interconnected data
- **Advanced Filtering**: Query parameters for filtering and pagination
- **Business Logic**: Stock management, order calculations, payment processing
- **Express Adapter**: Uses Express.js as the HTTP framework

## Data Models

### Product
- Complex product catalog with categories, specifications, images, and ratings
- Demonstrates nested objects (`rating`, `specifications`) and arrays (`images`, `tags`)
- Uses enums for product categories

### Order
- Multi-item orders with calculated totals (subtotal, tax, shipping)
- Nested shipping address and order items
- Order status tracking with enums
- Relationships to products and customers

### Payment
- Payment processing with multiple payment methods
- Links to orders via `orderId`
- Demonstrates optional fields and status tracking

## Setup

1. Install dependencies (from project root):
```bash
npm install
```

2. Build the project:
```bash
npm run build
```

3. Run the server:
```bash
npm run example:ecommerce
```

Or run directly with ts-node:
```bash
npx ts-node examples/ecommerce-api/server.ts
```

## Available Endpoints

The server runs on `http://localhost:3001` with the following endpoints:

### Documentation & Tools
- **API Documentation**: http://localhost:3001/docs
- **TypeScript SDK**: http://localhost:3001/sdk

### Products
- `GET /api/products` - List all products with filtering
  - Query params: `category`, `minPrice`, `maxPrice`, `inStock`, `limit`, `offset`
- `GET /api/products/:id` - Get a single product
- `POST /api/products` - Create a new product

### Orders
- `GET /api/orders` - List all orders with filtering
  - Query params: `customerId`, `status`, `limit`, `offset`
- `GET /api/orders/:id` - Get a single order
- `POST /api/orders` - Create a new order

### Payments
- `POST /api/payments` - Process a payment
- `GET /api/payments/:id` - Get payment details

### Mock Endpoints
All endpoints are also available with mock data at `/mock/api/*`:
- http://localhost:3001/mock/api/products
- http://localhost:3001/mock/api/orders
- http://localhost:3001/mock/api/payments

## Example Usage

### Create a Product
```bash
curl -X POST http://localhost:3001/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Wireless Mouse",
    "description": "Ergonomic wireless mouse with precision tracking",
    "price": 29.99,
    "category": "electronics",
    "stock": 100,
    "images": ["https://example.com/mouse.jpg"],
    "specifications": {
      "DPI": "1600",
      "Battery": "AA"
    },
    "tags": ["wireless", "ergonomic"]
  }'
```

### List Products with Filters
```bash
# Get electronics under $200
curl "http://localhost:3001/api/products?category=electronics&maxPrice=200"

# Get in-stock items with pagination
curl "http://localhost:3001/api/products?inStock=true&limit=5&offset=0"
```

### Create an Order
```bash
curl -X POST http://localhost:3001/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "550e8400-e29b-41d4-a716-446655440000",
    "customerEmail": "customer@example.com",
    "items": [
      {
        "productId": "PRODUCT_ID_HERE",
        "quantity": 2
      }
    ],
    "shippingAddress": {
      "street": "123 Main St",
      "city": "San Francisco",
      "state": "CA",
      "zipCode": "94102",
      "country": "USA"
    },
    "notes": "Please deliver before 5 PM"
  }'
```

### Process a Payment
```bash
curl -X POST http://localhost:3001/api/payments \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "ORDER_ID_HERE",
    "method": "credit_card",
    "cardNumber": "4111111111111111",
    "cardExpiry": "12/25",
    "cardCvv": "123"
  }'
```

## Using the Generated SDK

Download the TypeScript SDK from http://localhost:3001/sdk and use it in your frontend:

```typescript
import { EcommerceAPI } from './ecommerce-api-sdk';

const api = new EcommerceAPI('http://localhost:3001/api');

// Get products
const { products } = await api.getProducts({ 
  category: 'electronics',
  maxPrice: 200 
});

// Create an order
const order = await api.createOrder({
  customerId: '550e8400-e29b-41d4-a716-446655440000',
  customerEmail: 'customer@example.com',
  items: [{ productId: products[0].id, quantity: 1 }],
  shippingAddress: {
    street: '123 Main St',
    city: 'San Francisco',
    state: 'CA',
    zipCode: '94102',
    country: 'USA'
  }
});

// Process payment
const payment = await api.processPayment({
  orderId: order.id,
  method: 'credit_card',
  cardNumber: '4111111111111111',
  cardExpiry: '12/25',
  cardCvv: '123'
});
```

## Schema Highlights

### Enums
```typescript
ProductCategoryEnum: 'electronics' | 'clothing' | 'books' | 'home' | 'sports'
OrderStatusEnum: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
PaymentMethodEnum: 'credit_card' | 'debit_card' | 'paypal' | 'bank_transfer'
PaymentStatusEnum: 'pending' | 'completed' | 'failed' | 'refunded'
```

### Nested Objects
```typescript
// Product rating
rating: {
  average: number;  // 0-5
  count: number;    // number of reviews
}

// Shipping address
shippingAddress: {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

// Order item
items: [{
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}]
```

### Optional Fields
- `product.specifications` - Key-value pairs for product specs
- `product.tags` - Array of tags
- `product.rating` - Rating information
- `order.trackingNumber` - Tracking number (added when shipped)
- `order.notes` - Customer notes
- `payment.transactionId` - Transaction ID (when successful)
- `payment.errorMessage` - Error message (when failed)

## Architecture

This example demonstrates:

1. **Express Adapter**: Uses Express.js instead of Fastify
2. **In-Memory Storage**: Simple stores for products, orders, and payments
3. **Business Logic**: Stock management, price calculations, payment simulation
4. **Data Relationships**: Orders reference products, payments reference orders
5. **Validation**: Automatic request/response validation via Zod schemas
6. **Mock Data**: Realistic fake data for all endpoints

## Hot Reload

The server supports hot-reloading of route definitions. Modify `routes.ts` and see changes immediately without restarting the server.

## Next Steps

- Explore the interactive API documentation at http://localhost:3001/docs
- Download and integrate the TypeScript SDK
- Try the mock endpoints for frontend development
- Modify the schemas to add new fields or endpoints
- Compare with the Todo API example to see different patterns

## Notes

- Payment processing is simulated with a 90% success rate
- Stock is automatically decremented when orders are created
- Tax is calculated at 8% of subtotal
- Shipping is a flat $10.00 rate
- All data is stored in-memory and resets on server restart
