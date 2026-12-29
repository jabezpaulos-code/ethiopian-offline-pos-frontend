import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { Capacitor } from '@capacitor/core';

const sqlite = new SQLiteConnection(CapacitorSQLite);

let dbPromise = null;

export function getDb() {
    if (!dbPromise) {
        dbPromise = (async () => {
            const dbName = "pos_offline_v3";
            const ret = await sqlite.createConnection(dbName, false, "no-encryption", 1, false);
            await ret.open();

            const schema = `
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    full_name TEXT,
                    role TEXT
                );
                CREATE TABLE IF NOT EXISTS categories (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS products (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    sku TEXT,
                    barcode TEXT,
                    category_id INTEGER,
                    purchase_price REAL,
                    selling_price REAL,
                    stock REAL DEFAULT 0,
                    is_active INTEGER DEFAULT 1
                );
                CREATE TABLE IF NOT EXISTS sales (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    receipt_number TEXT UNIQUE,
                    customer_name TEXT,
                    sub_total REAL,
                    tax REAL,
                    total REAL,
                    payment_method TEXT,
                    created_at TEXT
                );
                CREATE TABLE IF NOT EXISTS sale_items (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    sale_id INTEGER NOT NULL,
                    product_id INTEGER NOT NULL,
                    product_name TEXT,
                    qty REAL,
                    price REAL,
                    total REAL,
                    FOREIGN KEY (sale_id) REFERENCES sales(id)
                );

                CREATE TABLE IF NOT EXISTS customers (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    phone TEXT,
                    email TEXT,
                    address TEXT,
                    is_active INTEGER DEFAULT 1,
                    created_at TEXT
                );

                CREATE TABLE IF NOT EXISTS suppliers (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    phone TEXT,
                    email TEXT,
                    address TEXT,
                    is_active INTEGER DEFAULT 1
                );
                CREATE TABLE IF NOT EXISTS purchases (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    purchase_number TEXT UNIQUE,
                    supplier_id INTEGER,
                    sub_total REAL, tax REAL, total REAL,
                    status TEXT DEFAULT 'Received',
                    created_at TEXT
                );
                CREATE TABLE IF NOT EXISTS purchase_items (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    purchase_id INTEGER,
                    product_id INTEGER,
                    qty REAL, unit_cost REAL, total REAL, expiry_date TEXT
                );
                CREATE TABLE IF NOT EXISTS sale_returns (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    return_number TEXT UNIQUE,
                    sale_id INTEGER,
                    refund_method TEXT,
                    sub_total REAL, tax REAL, total REAL,
                    created_at TEXT
                );
                CREATE TABLE IF NOT EXISTS sale_return_items (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    return_id INTEGER,
                    sale_item_id INTEGER,
                    product_id INTEGER,
                    qty REAL, unit_price REAL, total REAL
                );
                CREATE TABLE IF NOT EXISTS expenses (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    category TEXT, description TEXT,
                    amount REAL, expense_date TEXT, notes TEXT
                );
                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    value TEXT
                );
                CREATE TABLE IF NOT EXISTS inventory_transactions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    product_id INTEGER,
                    type TEXT, quantity REAL,
                    reference_type TEXT, reference_id INTEGER,
                    notes TEXT, created_at TEXT
                );
                CREATE TABLE IF NOT EXISTS audit_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT, action TEXT,
                    entity_type TEXT, summary TEXT,
                    created_at TEXT
                );
            `;

            await ret.execute(schema);

            // Safe migration for existing DBs: add created_at column if missing.
            // SQLite doesn't support IF NOT EXISTS for ALTER, so check pragma first.
            try {
                const cols = await ret.query(`PRAGMA table_info(customers)`);
                const hasCreatedAt = (cols.values || []).some(c => c.name === "created_at");
                if (!hasCreatedAt) {
                    await ret.execute(`ALTER TABLE customers ADD COLUMN created_at TEXT`);
                }
            } catch { /* table doesn't exist yet — the CREATE above handles it */ }

            const usersCount = await ret.query("SELECT count(*) as count FROM users");
            if (usersCount.values[0].count === 0) {
                await ret.run(
                    "INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)",
                    ["admin", "Admin@12345", "Administrator", "Admin"]
                );
                await ret.run("INSERT INTO categories (name) VALUES ('General'), ('Beverages'), ('Food')");
            }

            return ret;
        })().catch((e) => { dbPromise = null; throw e; });
    }
    return dbPromise;
}