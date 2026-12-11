import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDatabase, disconnectDatabase } from './src/config/database.js';
import Product from './src/models/Product.js';

const backendDirectory = dirname(fileURLToPath(import.meta.url));
const sourceDataPath = resolve(
  backendDirectory,
  '..',
  'src',
  'data',
  'products.json'
);

async function seedProducts() {
  const sourceProducts = JSON.parse(await readFile(sourceDataPath, 'utf8'));

  if (!Array.isArray(sourceProducts) || sourceProducts.length === 0) {
    throw new Error('The product seed file must contain a non-empty array.');
  }

  const productIds = new Set();
  const products = sourceProducts.map((sourceProduct, index) => {
    if (
      !sourceProduct ||
      typeof sourceProduct !== 'object' ||
      Array.isArray(sourceProduct)
    ) {
      throw new Error(`Product at index ${index} must be a JSON object.`);
    }

    const product = {
      id: sourceProduct.id,
      title: sourceProduct.name,
      description: sourceProduct.description,
      price: sourceProduct.price,
      rating: sourceProduct.rating,
      category: sourceProduct.category,
      images: [sourceProduct.image]
    };

    if (productIds.has(product.id)) {
      throw new Error(`Duplicate product id in seed data: ${product.id}`);
    }
    productIds.add(product.id);

    return product;
  });

  for (const product of products) {
    await new Product(product).validate();
  }

  let databaseConnected = false;

  try {
    await connectDatabase();
    databaseConnected = true;
    await Product.init();

    const result = await Product.bulkWrite(
      products.map((product) => ({
        updateOne: {
          filter: { id: product.id },
          update: { $setOnInsert: product },
          upsert: true
        }
      }))
    );

    console.log(
      `Added ${result.upsertedCount} product(s); existing products were left unchanged.`
    );
  } finally {
    if (databaseConnected) {
      await disconnectDatabase();
    }
  }
}

await seedProducts();
