import { getDb } from './localDb';

export const store = {
    // --- PRODUCTS ---
    async getProducts() {
        const db = await getDb();
        const res = await db.query(`
            SELECT p.*, c.name as category 
            FROM products p 
            LEFT JOIN categories c ON p.category_id = c.id 
            WHERE p.is_active = 1 
            ORDER BY p.id DESC
        `);
        return res.values;
    },

    async createProduct(data) {
        const db = await getDb();
        await db.run(
            `INSERT INTO products (name, sku, barcode, category_id, purchase_price, selling_price, stock) 
             VALUES (?, ?, ?, ?, ?, ?, 10)`, // Starting stock at 10 for testing
            [data.name, data.sku, data.barcode, 1, data.purchasePrice, data.sellingPrice]
        );
    },

    async getCategories() {
        const db = await getDb();
        const res = await db.query("SELECT * FROM categories");
        return res.values;
    },

    // --- SALES / CHECKOUT ---
    async checkout(cartItems, paymentMethod, totals) {
        const db = await getDb();
        
        // 1. Generate receipt number
        const receiptNumber = "REC-" + Date.now().toString().slice(-6);
        const now = new Date().toISOString();

        // 2. Save the Sale
        const saleRes = await db.run(
            `INSERT INTO sales (receipt_number, sub_total, tax, total, payment_method, created_at) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [receiptNumber, totals.subTotal, totals.tax, totals.total, paymentMethod, now]
        );
        const saleId = saleRes.changes.lastId;

        // 3. Save Items & Deduct Stock
        for (const item of cartItems) {
            await db.run(
                `INSERT INTO sale_items (sale_id, product_id, product_name, qty, price, total) 
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [saleId, item.productId, item.name, item.qty, item.unitPrice, (item.qty * item.unitPrice)]
            );

            // Deduct stock
            await db.run(
                `UPDATE products SET stock = stock - ? WHERE id = ?`,
                [item.qty, item.productId]
            );
        }

        return receiptNumber;
    },

    async getSales() {
        const db = await getDb();
        const res = await db.query("SELECT * FROM sales ORDER BY id DESC");
        return res.values;
    }
};