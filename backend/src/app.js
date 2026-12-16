
import {
  sendOrderConfirmation,
  sendAdminOrderNotification
} from './mailer.js';

import express from 'express';
import cors from 'cors';
import { pool } from './db.js';

export const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Health Check
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      status: 'ok',
      service: 'freshcart-api',
      database: 'connected'
    });
  } catch {
    res.status(503).json({
      status: 'degraded',
      database: 'unavailable'
    });
  }
});

// Get Products
app.get('/api/products', async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, name, category, price, unit, stock, image_url FROM products WHERE stock > 0 ORDER BY category, name'
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// Place Order
app.post('/api/orders', async (req, res, next) => {
  const { customerName, customerEmail, items } = req.body ?? {};

  if (
    !customerName?.trim() ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail ?? '') ||
    !Array.isArray(items) ||
    items.length === 0
  ) {
    return res.status(400).json({
      error: 'Provide customerName, valid customerEmail, and at least one item.'
    });
  }

  const normalized = items.map(i => ({
    productId: Number(i.productId),
    quantity: Number(i.quantity)
  }));

  if (
    normalized.some(i =>
      !Number.isInteger(i.productId) ||
      i.productId < 1 ||
      !Number.isInteger(i.quantity) ||
      i.quantity < 1 ||
      i.quantity > 50
    )
  ) {
    return res.status(400).json({
      error: 'Each item needs a valid productId and quantity (1–50).'
    });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    let total = 0;
    const orderLines = [];

    for (const item of normalized) {
      const result = await client.query(
        'SELECT id, name, price, stock FROM products WHERE id = $1 FOR UPDATE',
        [item.productId]
      );

      if (!result.rowCount) {
        throw Object.assign(
          new Error(`Product ${item.productId} not found`),
          { status: 404 }
        );
      }

      const product = result.rows[0];

      if (product.stock < item.quantity) {
        throw Object.assign(
          new Error(`Insufficient stock for ${product.name}`),
          { status: 409 }
        );
      }

      const price = Number(product.price);

      total += price * item.quantity;

      orderLines.push({
        ...product,
        quantity: item.quantity,
        price
      });

      await client.query(
        'UPDATE products SET stock = stock - $1 WHERE id = $2',
        [item.quantity, item.productId]
      );
    }

    const orderResult = await client.query(
      'INSERT INTO orders (customer_name, customer_email, total) VALUES ($1, $2, $3) RETURNING id, customer_name, customer_email, total, status, created_at',
      [customerName.trim(), customerEmail, total.toFixed(2)]
    );

    const order = orderResult.rows[0];

    for (const line of orderLines) {
      await client.query(
        'INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price) VALUES ($1, $2, $3, $4, $5)',
        [order.id, line.id, line.name, line.quantity, line.price]
      );
    }

    // Save order permanently before sending emails.
    await client.query('COMMIT');

    const responseOrder = {
      ...order,
      items: orderLines.map(({ id, name, quantity, price }) => ({
        productId: id,
        name,
        quantity,
        unitPrice: price
      }))
    };

    // Customer Email Notification
    let emailNotification = {
      sent: false,
      reason: 'Email is not configured'
    };

    try {
      emailNotification = await sendOrderConfirmation(responseOrder);

      if (emailNotification.sent) {
        console.log(`Customer confirmation sent for order #${order.id}`);
      }
    } catch (mailError) {
      console.error(
        'Customer confirmation email failed:',
        mailError.message
      );

      emailNotification = {
        sent: false,
        reason: 'Customer email delivery failed; order was still saved'
      };
    }

    // Admin Email Notification
    let adminNotification = {
      sent: false,
      reason: 'Email is not configured'
    };

    try {
      adminNotification = await sendAdminOrderNotification(responseOrder);

      if (adminNotification.sent) {
        console.log(`Admin notification sent for order #${order.id}`);
      }
    } catch (mailError) {
      console.error(
        'Admin order notification failed:',
        mailError.message
      );

      adminNotification = {
        sent: false,
        reason: 'Admin notification failed; order was still saved'
      };
    }

    // Send order response
    res.status(201).json({
      ...responseOrder,
      emailNotification,
      adminNotification
    });

  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// Get Order Details
app.get('/api/orders/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ error: 'Invalid order ID' });
    }

    const order = await pool.query(
      'SELECT * FROM orders WHERE id = $1',
      [id]
    );

    if (!order.rowCount) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const items = await pool.query(
      'SELECT product_id, product_name, quantity, unit_price FROM order_items WHERE order_id = $1',
      [id]
    );

    res.json({
      ...order.rows[0],
      items: items.rows
    });

  } catch (err) {
    next(err);
  }
});

// Update Order Status
app.patch('/api/orders/:id/status', async (req, res, next) => {
  const allowed = [
    'PLACED',
    'PACKING',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED'
  ];

  if (!allowed.includes(req.body?.status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  try {
    const result = await pool.query(
      'UPDATE orders SET status = $1 WHERE id = $2 RETURNING *',
      [req.body.status, Number(req.params.id)]
    );

    if (!result.rowCount) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json(result.rows[0]);

  } catch (err) {
    next(err);
  }
});

// Error Handler
app.use((err, _req, res, _next) => {
  console.error(err);

  res.status(err.status || 500).json({
    error: err.status ? err.message : 'Internal server error'
  });
});
