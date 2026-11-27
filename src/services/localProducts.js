import { getDb } from './localDb';

export const localProducts = {
    async getAll() {
        const db = await getDb();
        const res = await db.query("SELECT * FROM products WHERE is_active = 1 ORDER BY id DESC");
        
        // Map the database columns (snake_case) to what the frontend expects (camelCase)
        return res.values.map(p => ({
            id: p.id,
            name: p.name,
            sku: p.sku,
            barcode: p.barcode,
            purchasePrice: p.purchase_price,
            sellingPrice: p.selling_price,
            isActive: p.is_active === 1,
            category: "General", // Temporary until we build categories
            unitSymbol: "pcs"    // Temporary until we build units
        }));
    },

    async create(product) {
        const db = await getDb();
        const res = await db.run(
            `INSERT INTO products (name, sku, barcode, purchase_price, selling_price, is_active) 
             VALUES (?, ?, ?, ?, ?, 1)`,
            [
                product.name, 
                product.sku || null, 
                product.barcode || null, 
                product.purchasePrice, 
                product.sellingPrice
            ]
        );
        return res.changes.lastId;
    }
};