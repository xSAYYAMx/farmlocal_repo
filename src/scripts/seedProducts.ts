import database from '../database';
import logger from '../utils/logger';

const categories = ['Vegetables', 'Fruits', 'Dairy', 'Grains', 'Spices'];
const locations = ['Bangalore', 'Pune', 'Delhi', 'Hyderabad', 'Mumbai', 'Chennai', 'Kolkata'];

const productNames: Record<string, string[]> = {
    Vegetables: ['Tomato', 'Potato', 'Onion', 'Carrot', 'Cabbage', 'Cauliflower', 'Spinach', 'Brinjal'],
    Fruits: ['Apple', 'Banana', 'Mango', 'Orange', 'Grapes', 'Papaya', 'Watermelon', 'Pomegranate'],
    Dairy: ['Milk', 'Curd', 'Paneer', 'Butter', 'Ghee', 'Cheese'],
    Grains: ['Rice', 'Wheat', 'Jowar', 'Bajra', 'Ragi', 'Quinoa'],
    Spices: ['Turmeric', 'Chili Powder', 'Coriander', 'Cumin', 'Cardamom', 'Pepper'],
};

/**
 * Generate random product data
 */
function generateProduct(id: number): any {
    const category = categories[Math.floor(Math.random() * categories.length)];
    const names = productNames[category];
    const name = names[Math.floor(Math.random() * names.length)];
    const location = locations[Math.floor(Math.random() * locations.length)];
    const farmerId = Math.floor(Math.random() * 5) + 1;
    const price = parseFloat((Math.random() * 500 + 10).toFixed(2));
    const stock = Math.floor(Math.random() * 1000) + 10;
    const isOrganic = Math.random() > 0.5;
    const isAvailable = Math.random() > 0.1;

    return {
        name: `${name} - ${location}`,
        description: `Fresh ${name.toLowerCase()} from local farmers in ${location}. ${isOrganic ? 'Organically grown.' : 'Conventionally grown.'}`,
        category,
        price,
        stock_quantity: stock,
        farmer_id: farmerId,
        farmer_name: `Farmer ${farmerId}`,
        location,
        image_url: `https://via.placeholder.com/300?text=${name}`,
        is_organic: isOrganic,
        is_available: isAvailable,
    };
}

/**
 * Seed products in batches
 */
async function seedProducts(count: number): Promise<void> {
    const batchSize = 1000;
    const batches = Math.ceil(count / batchSize);

    logger.info(`Seeding ${count} products in ${batches} batches...`);

    for (let batch = 0; batch < batches; batch++) {
        const currentBatchSize = Math.min(batchSize, count - batch * batchSize);
        const products = [];

        for (let i = 0; i < currentBatchSize; i++) {
            const id = batch * batchSize + i + 1;
            products.push(generateProduct(id));
        }

        // Build bulk insert query
        const values = products.map((p) => [
            p.name,
            p.description,
            p.category,
            p.price,
            p.stock_quantity,
            p.farmer_id,
            p.farmer_name,
            p.location,
            p.image_url,
            p.is_organic,
            p.is_available,
        ]);

        const placeholders = products.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
        const sql = `
      INSERT INTO products 
      (name, description, category, price, stock_quantity, farmer_id, farmer_name, location, image_url, is_organic, is_available)
      VALUES ${placeholders}
    `;

        const flatValues = values.flat();
        await database.query(sql, flatValues);

        logger.info(`Batch ${batch + 1}/${batches} completed (${currentBatchSize} products)`);
    }

    logger.info(`Successfully seeded ${count} products!`);
}

/**
 * Main function
 */
async function main(): Promise<void> {
    try {
        await database.connect();

        const count = parseInt(process.argv[2] || '10000', 10);
        await seedProducts(count);

        await database.disconnect();
        process.exit(0);
    } catch (error) {
        logger.error('Seeding failed:', error);
        process.exit(1);
    }
}

main();
