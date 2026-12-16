import { pool } from './db.js';

const products = [
  ["Onion", "Vegetables", 32, "kg", 70, "https://images.unsplash.com/photo-1508747703725-719777637510?w=600"],
  ["Carrot", "Vegetables", 55, "kg", 45, "https://images.unsplash.com/photo-1445282768818-728615cc910a?w=600"],
  ["Cucumber", "Vegetables", 40, "kg", 40, "https://images.unsplash.com/photo-1604977042946-1eecc30f269e?w=600"],
  ["Broccoli", "Vegetables", 90, "piece", 25, "https://images.unsplash.com/photo-1459411621453-7b03977f4bfc?w=600"],
  ["Capsicum", "Vegetables", 65, "kg", 35, "https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=600"],
  ["Cauliflower", "Vegetables", 38, "piece", 30, "https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?w=600"],
  ["Mango", "Fruits", 110, "kg", 35, "https://images.unsplash.com/photo-1553279768-865429fa0078?w=600"],
  ["Orange", "Fruits", 85, "kg", 45, "https://images.unsplash.com/photo-1547514701-42782101795e?w=600"],
  ["Grapes", "Fruits", 95, "500 g", 30, "https://images.unsplash.com/photo-1537640538966-79f369143f8f?w=600"],
  ["Watermelon", "Fruits", 35, "kg", 25, "https://images.unsplash.com/photo-1563114773-84221bd62daa?w=600"],
  ["Papaya", "Fruits", 50, "piece", 25, "https://images.unsplash.com/photo-1517282009859-f000ec3b26fe?w=600"],
  ["Pomegranate", "Fruits", 140, "kg", 20, "https://images.unsplash.com/photo-1541344999736-83eca272f6fc?w=600"],
  ["Orange Juice", "Juices", 85, "1 L", 20, "https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=600"],
  ["Apple Juice", "Juices", 95, "1 L", 18, "https://images.unsplash.com/photo-1576673442511-7e39b6545c87?w=600"],
  ["Mixed Fruit Juice", "Juices", 105, "1 L", 18, "https://images.unsplash.com/photo-1613478223719-2ab802602423?w=600"],
  ["Coconut Water", "Juices", 45, "300 ml", 30, "https://images.unsplash.com/photo-1553909489-cd47e0ef937f?w=600"],
  ["Lemon Juice", "Juices", 55, "500 ml", 24, "https://images.unsplash.com/photo-1513558161293-c23a7e2a9f1d?w=600"],
  ["Masoor Dal", "Pulses", 95, "kg", 35, "https://images.unsplash.com/photo-1515543904379-3d757f5f2d36?w=600"],
  ["Chana Dal", "Pulses", 88, "kg", 30, "https://images.unsplash.com/photo-1515543904379-3d757f5f2d36?w=600"],
  ["Moong Dal", "Pulses", 115, "kg", 28, "https://images.unsplash.com/photo-1515543904379-3d757f5f2d36?w=600"],
  ["Whole Wheat Atta", "Staples", 48, "kg", 60, "https://images.unsplash.com/photo-1627485937980-221c88ac04f9?w=600"],
  ["Basmati Rice", "Staples", 125, "kg", 40, "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600"],
  ["Peanuts", "Dry Fruits", 75, "500 g", 35, "https://images.unsplash.com/photo-1567892737950-30c4db37cd89?w=600"],
  ["Cashews", "Dry Fruits", 260, "250 g", 20, "https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=600"],
  ["Dates", "Dry Fruits", 180, "500 g", 20, "https://images.unsplash.com/photo-1590080877777-6c8b4c1f9a2b?w=600"],
  ["Roasted Makhana", "Snacks", 120, "100 g", 25, "https://images.unsplash.com/photo-1599599810694-b5b37304c041?w=600"],
  ["Potato Chips", "Snacks", 30, "pack", 50, "https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=600"],
  ["Oat Cookies", "Snacks", 65, "pack", 35, "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=600"],
  ["Soy Milk", "Dairy Alternatives", 110, "1 L", 20, "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=600"]
];


export async function seedAdditionalProducts() {
  for (const [name, category, price, unit, stock, imageUrl] of products) {
    await pool.query(
      `INSERT INTO products (name, category, price, unit, stock, image_url)
       SELECT $1, $2, $3, $4, $5, $6
       WHERE NOT EXISTS (
         SELECT 1 FROM products
         WHERE name = $7 AND category = $8
       )`,
      [name, category, price, unit, stock, imageUrl, name, category]
    );
  }

  console.log(
    `FreshCart catalogue checked: ${products.length} additional products available`
  );
}
