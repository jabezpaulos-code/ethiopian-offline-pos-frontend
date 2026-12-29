import { getDb } from './localDb';

export const store = {
    // ==================== PRODUCTS ====================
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
        const name = String(data.name ?? '').trim();
        if (!name) throw new Error('Product name is required');

        const price = Number(data.sellingPrice);
        if (!Number.isFinite(price) || price < 0) throw new Error('Selling price must be a non-negative number');

        const stock = data.stock === undefined || data.stock === null || data.stock === ''
            ? 0
            : Number(data.stock);
        if (!Number.isFinite(stock) || stock < 0) throw new Error('Stock must be a non-negative number');

        const db = await getDb();
        await db.run(
            `INSERT INTO products
                (name, sku, barcode, category_id, purchase_price, selling_price, stock)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                name,
                data.sku ?? null,
                data.barcode ?? null,
                Number(data.categoryId ?? 1),
                Number(data.purchasePrice ?? 0),
                price,
                stock,
            ]
        );
    },

    async getCategories() {
        const db = await getDb();
        const res = await db.query("SELECT * FROM categories");
        return res.values;
    },

    // ==================== CUSTOMERS ====================
    async getCustomers() {
        const db = await getDb();
        const res = await db.query(`
            SELECT id, name, phone, email, address, is_active, created_at
            FROM customers
            ORDER BY name COLLATE NOCASE ASC
        `);
        return (res.values || []).map(mapCustomerRow);
    },

    async createCustomer(data) {
        const name = String(data.name ?? '').trim();
        if (!name) throw new Error('Customer name is required');

        const db = await getDb();
        await db.run(
            `INSERT INTO customers (name, phone, email, address, is_active, created_at)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                name,
                emptyToNull(data.phoneNumber),
                emptyToNull(data.email),
                emptyToNull(data.address),
                data.isActive === false ? 0 : 1,
                new Date().toISOString(),
            ]
        );
    },

    async updateCustomer(id, data) {
        const customerId = Number(id);
        if (!Number.isInteger(customerId) || customerId <= 0) {
            throw new Error('Invalid customer id');
        }

        const name = String(data.name ?? '').trim();
        if (!name) throw new Error('Customer name is required');

        const db = await getDb();
        const existing = await db.query(`SELECT id FROM customers WHERE id = ?`, [customerId]);
        if (!existing.values || existing.values.length === 0) {
            throw new Error(`Customer ${customerId} not found`);
        }

        await db.run(
            `UPDATE customers
             SET name = ?, phone = ?, email = ?, address = ?, is_active = ?
             WHERE id = ?`,
            [
                name,
                emptyToNull(data.phoneNumber),
                emptyToNull(data.email),
                emptyToNull(data.address),
                data.isActive === false ? 0 : 1,
                customerId,
            ]
        );
    },

    async deleteCustomer(id) {
        const customerId = Number(id);
        if (!Number.isInteger(customerId) || customerId <= 0) {
            throw new Error('Invalid customer id');
        }
        // Soft delete to match Windows behaviour and keep sales history intact.
        const db = await getDb();
        await db.run(`UPDATE customers SET is_active = 0 WHERE id = ?`, [customerId]);
    },

    // ==================== SALES / CHECKOUT ====================
    async checkout(cartItems, paymentMethod, totals, options = {}) {
        if (!Array.isArray(cartItems) || cartItems.length === 0) {
            throw new Error('Cart is empty');
        }

        const items = cartItems.map((it) => {
            const productId = Number(it.productId);
            if (!Number.isInteger(productId) || productId <= 0) {
                throw new Error(`Missing or invalid productId for "${it.name ?? 'unknown item'}"`);
            }
            const qty = Number(it.qty);
            if (!Number.isFinite(qty) || qty <= 0) {
                throw new Error(`Invalid quantity for "${it.name}"`);
            }
            const price = Number(it.unitPrice ?? it.price ?? 0);
            if (!Number.isFinite(price) || price < 0) {
                throw new Error(`Invalid price for "${it.name}"`);
            }
            return { productId, name: it.name, qty, price, lineTotal: qty * price };
        });

        const qtyByProduct = new Map();
        for (const it of items) {
            qtyByProduct.set(it.productId, (qtyByProduct.get(it.productId) || 0) + it.qty);
        }

        const db = await getDb();

        for (const [productId, neededQty] of qtyByProduct) {
            const res = await db.query(
                `SELECT name, stock, is_active FROM products WHERE id = ?`,
                [productId]
            );
            const row = res.values?.[0];
            if (!row) throw new Error(`Product ${productId} not found`);
            if (!row.is_active) throw new Error(`Product "${row.name}" is inactive`);
            if (Number(row.stock) < neededQty) {
                throw new Error(
                    `Insufficient stock for "${row.name}": need ${neededQty}, have ${row.stock}`
                );
            }
        }

        const receiptNumber = `REC-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const now = new Date().toISOString();
        const customerName = emptyToNull(options.customerName);
        const statements = [];

        statements.push({
            statement: `INSERT INTO sales (receipt_number, customer_name, sub_total, tax, total, payment_method, created_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?)`,
            values: [
                receiptNumber,
                customerName,
                totals.subTotal, totals.tax, totals.total,
                paymentMethod, now,
            ],
        });

        for (const it of items) {
            statements.push({
                statement: `INSERT INTO sale_items (sale_id, product_id, product_name, qty, price, total)
                            SELECT id, ?, ?, ?, ?, ?
                            FROM sales WHERE receipt_number = ?`,
                values: [it.productId, it.name, it.qty, it.price, it.lineTotal, receiptNumber],
            });
            statements.push({
                statement: `UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?`,
                values: [it.qty, it.productId, it.qty],
            });
        }

        await db.executeSet(statements);

        return receiptNumber;
    },

    async getSales() {
        const db = await getDb();
        const res = await db.query("SELECT * FROM sales ORDER BY id DESC");
        return res.values;
    },
};

// ==================== HELPERS ====================
function mapCustomerRow(r) {
    return {
        id: r.id,
        name: r.name,
        phoneNumber: r.phone || "",
        email: r.email || "",
        address: r.address || "",
        isActive: r.is_active === 1 || r.is_active === true,
        createdAt: r.created_at || null,
    };
}

function emptyToNull(v) {
    if (v === undefined || v === null) return null;
    const s = String(v).trim();
    return s === "" ? null : s;
}