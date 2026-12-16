import 'dotenv/config';
import { app } from './app.js';
import { pool } from './db.js';
import { seedAdditionalProducts } from './seed.js';

const port = process.env.PORT || 5000;
try {
  await seedAdditionalProducts();
} catch (error) {
  console.error('Product seed check failed:', error.message);
  process.exit(1);
}
app.listen(port, '0.0.0.0', () => console.log(`FreshCart API listening on ${port}`));
