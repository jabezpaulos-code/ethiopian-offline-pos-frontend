import api from "./api";
import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory, Encoding } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { getDb } from "./localDb";

const isNative = Capacitor.isNativePlatform();

// =====================================================================
// WINDOWS / WEB — existing axios-based implementation (unchanged)
// =====================================================================
const webBackupService = {
    async info() {
        const response = await api.get("/backup/info");
        return response.data;
    },
    async download() {
        const response = await api.get("/backup/download", {
            responseType: "blob",
        });
        return response;
    },
    async restore(file) {
        const formData = new FormData();
        formData.append("file", file);
        const response = await api.post("/backup/restore", formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return response.data;
    },
};

// =====================================================================
// ANDROID — local SQLite backup via Filesystem + Share
// =====================================================================

function timestamp() {
    return new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
}

async function nativeInfo() {
    try {
        const db = await getDb();
        const products = await db.query("SELECT count(*) as c FROM products");
        const sales = await db.query("SELECT count(*) as c FROM sales");

        return {
            filename: "pos_offline_v3 (local SQLite)",
            sizeBytes: null,
            lastModified: new Date().toISOString(),
            productCount: products.values?.[0]?.c ?? 0,
            saleCount: sales.values?.[0]?.c ?? 0,
            isNative: true,
        };
    } catch (err) {
        throw new Error(err?.message || "Could not read local database info.");
    }
}

async function nativeDownload() {
    const db = await getDb();

    // 1. Serialise the whole DB to JSON. Respects open connections.
    const exportJson = await db.exportToJson("full");
    const jsonText = typeof exportJson === "string"
        ? exportJson
        : JSON.stringify(exportJson);

    // 2. Write to app cache dir (no storage permission needed).
    const filename = `pos-backup-${timestamp()}.json`;
    const writeResult = await Filesystem.writeFile({
        path: filename,
        data: jsonText,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
    });

    // 3. Open Android share sheet.
    await Share.share({
        title: "POS Database Backup",
        text: "POS backup file",
        url: writeResult.uri,
        dialogTitle: "Save or share your backup",
    });

    return {
        filename,
        data: jsonText,
    };
}

async function nativeRestore(file) {
    if (!file) throw new Error("No file selected.");

    const text = await file.text();

    let parsed;
    try {
        parsed = JSON.parse(text);
    } catch {
        throw new Error("Selected file is not valid JSON.");
    }

    if (!parsed || !Array.isArray(parsed.tables)) {
        throw new Error(
            "This doesn't look like a POS backup file. It should be a .json produced by this app."
        );
    }

    const hasProducts = parsed.tables.some((t) => t.name === "products");
    const hasSales = parsed.tables.some((t) => t.name === "sales");
    if (!hasProducts || !hasSales) {
        throw new Error(
            "Backup is missing required tables (products / sales). Refusing to restore."
        );
    }

    const db = await getDb();
    await db.importFromJson(JSON.stringify(parsed));

    return {
        message: "Restore successful. Reload the app to see your data.",
    };
}

// =====================================================================
// EXPORT — one service, platform-switched
// =====================================================================
export const backupService = isNative
    ? {
        async info() { return nativeInfo(); },
        async download() { return nativeDownload(); },
        async restore(file) { return nativeRestore(file); },
    }
    : webBackupService;