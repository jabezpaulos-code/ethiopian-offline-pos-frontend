import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { Capacitor } from '@capacitor/core';

const sqlite = new SQLiteConnection(CapacitorSQLite);
let db = null;

export async function getDb() {
    if (db) return db;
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
            receipt_number TEXT,
            customer_name TEXT,
            sub_total REAL,
            tax REAL,
            total REAL,
            payment_method TEXT,
            created_at TEXT
        );
        CREATE TABLE IF NOT EXISTS sale_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sale_id INTEGER,
            product_id INTEGER,
            product_name TEXT,
            qty REAL,
            price REAL,
            total REAL
        );
    `;
    
    await ret.execute(schema);

    // Seed default data
    const usersCount = await ret.query("SELECT count(*) as count FROM users");
    if (usersCount.values[0].count === 0) {
        await ret.run("INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)", 
            ["admin", "Admin@12345", "Administrator", "Admin"]);
        await ret.run("INSERT INTO categories (name) VALUES ('General'), ('Beverages'), ('Food')");
    }

    db = ret;
    return db;
}