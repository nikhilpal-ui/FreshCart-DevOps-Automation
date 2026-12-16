CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(60) NOT NULL,
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  unit VARCHAR(30) NOT NULL DEFAULT 'piece',
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  customer_name VARCHAR(120) NOT NULL,
  customer_email VARCHAR(180) NOT NULL,
  total NUMERIC(10,2) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'PLACED',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  product_name VARCHAR(120) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10,2) NOT NULL
);

INSERT INTO products (name, category, price, unit, stock, image_url) VALUES
('Banana', 'Fruits', 45, 'dozen', 40, 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600'),
('Apple', 'Fruits', 160, 'kg', 25, 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=600'),
('Tomato', 'Vegetables', 35, 'kg', 60, 'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=600'),
('Potato', 'Vegetables', 30, 'kg', 80, 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=600'),
('Rice', 'Staples', 75, 'kg', 50, 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600'),
('Oats', 'Breakfast', 120, 'pack', 30, 'https://images.unsplash.com/photo-1517673132405-a56a62b18caf?w=600'),
('Almonds', 'Dry Fruits', 220, '250 g', 20, 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=600'),
('Spinach', 'Vegetables', 25, 'bunch', 35, 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=600')
ON CONFLICT DO NOTHING;
