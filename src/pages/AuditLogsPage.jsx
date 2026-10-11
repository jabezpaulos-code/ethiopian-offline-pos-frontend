import { useEffect, useMemo, useState } from "react";
import {
    Loader2, AlertCircle, Search, Shield, X, Calendar, User as UserIcon,
} from "lucide-react";
import { auditService } from "../services/auditService";

const actionColors = {
    Create: "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400",
    Update: "bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400",
    Delete: "bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400",
    Cancel: "bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400",
    Login: "bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-400",
    LoginFailed: "bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400",
    Adjust: "bg-cyan-100 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-400",
    Restore: "bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400",
};

function fmtDate(d) {
    if (!d) return "—";
    return new Date(d).toLocaleString(undefined, {
        year: "numeric", month: "short", day: "numeric",
        hour: "2-digit", minute: "2-digit", second: "2-digit",
    });
}
function dateOnly(d) {
    const x = new Date(d);
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}

export default function AuditLogsPage() {
    const [items, setItems] = useState([]);
    const [actions, setActions] = useState([]);
    const [entityTypes, setEntityTypes] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [filterAction, setFilterAction] = useState("");
    const [filterEntity, setFilterEntity] = useState("");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");

    const [detail, setDetail] = useState(null);

    async function load() {
        setLoading(true); setError("");
        try {
            const [logs, filterData] = await Promise.all([
                auditService.getAll({ limit: 1000 }),
                auditService.filters(),
            ]);
            setItems(logs);
            setActions(filterData.actions || []);
            setEntityTypes(filterData.entityTypes || []);
        } catch (err) {
            setError(err?.response?.data?.message || "Could not load audit logs.");
        } finally { setLoading(false); }
    }

    useEffect(() => { load(); }, []);

    const filtered = useMemo(() => {
        const q = search.toLowerCase().trim();
        return items.filter((l) => {
            if (q) {
                const hay = `${l.summary} ${l.username} ${l.entityType} ${l.action} ${l.details || ""}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            if (filterAction && l.action !== filterAction) return false;
            if (filterEntity && l.entityType !== filterEntity) return false;
            if (fromDate) {
                const d = dateOnly(l.timestamp);
                if (d < fromDate) return false;
            }
            if (toDate) {
                const d = dateOnly(l.timestamp);
                if (d > toDate) return false;
            }
            return true;
        });
    }, [items, search, filterAction, filterEntity, fromDate, toDate]);

    const hasFilters = search || filterAction || filterEntity || fromDate || toDate;

    return (
        <div className="space-y-6">
            <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Shield size={22} className="text-emerald-600 dark:text-emerald-400" />
                        Audit Logs
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Track who did what and when.
                    </p>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-3">
                    <div className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400">
                        Shown
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {filtered.length} entries
                    </div>
                </div>
            </div>

            {error && (
                <div className="flex items-start gap-2 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/40 text-red-700 dark:text-red-300 text-sm rounded-lg px-4 py-3">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                </div>
            )}

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap gap-3 items-center">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search summary, user, or details..."
                            className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                        />
                    </div>
                    <select value={filterAction} onChange={(e) => setFilterAction(e.target.value)} className={selectCls}>
                        <option value="">All actions</option>
                        {actions.map((a) => <option key={a} value={a}>{a}</option>)}
                    </select>
                    <select value={filterEntity} onChange={(e) => setFilterEntity(e.target.value)} className={selectCls}>
                        <option value="">All entities</option>
                        {entityTypes.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                </div>

                <div className="flex flex-wrap gap-2 items-center">
                    <Calendar size={14} className="text-slate-400" />
                    <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className={dateCls} />
                    <span className="text-slate-400 text-xs">to</span>
                    <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className={dateCls} />
                    {hasFilters && (
                        <button
                            onClick={() => { setSearch(""); setFilterAction(""); setFilterEntity(""); setFromDate(""); setToDate(""); }}
                            className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 px-2 ml-auto"
                        >
                            Clear filters
                        </button>
                    )}
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {loading ? (
                    <div className="p-8 flex items-center justify-center text-slate-500 dark:text-slate-400">
                        <Loader2 className="animate-spin mr-2" size={18} /> Loading...
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="p-12 text-center">
                        <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-3">
                            <Shield size={22} />
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {hasFilters ? "No entries match your filters." : "No audit logs yet."}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 dark:text-slate-400">
                                <tr>
                                    <th className="text-left px-4 py-3 font-medium">Time</th>
                                    <th className="text-left px-4 py-3 font-medium">User</th>
                                    <th className="text-center px-4 py-3 font-medium">Action</th>
                                    <th className="text-left px-4 py-3 font-medium">Entity</th>
                                    <th className="text-left px-4 py-3 font-medium">Summary</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                {filtered.map((l) => (
                                    <tr
                                        key={l.id}
                                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                                        onClick={() => setDetail(l)}
                                    >
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400 text-xs whitespace-nowrap">
                                            {fmtDate(l.timestamp)}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-1.5">
                                                <UserIcon size={12} className="text-slate-400" />
                                                <span className="text-slate-900 dark:text-white text-xs font-medium">
                                                    {l.username}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`inline-block text-[10px] uppercase font-semibold px-2 py-0.5 rounded ${actionColors[l.action] || "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"}`}>
                                                {l.action}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400 text-xs">
                                            {l.entityType}{l.entityId ? ` #${l.entityId}` : ""}
                                        </td>
                                        <td className="px-4 py-3 text-slate-700 dark:text-slate-300 text-xs">
                                            {l.summary}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {detail && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-semibold text-slate-900 dark:text-white">
                                Audit Entry #{detail.id}
                            </h3>
                            <button
                                onClick={() => setDetail(null)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                            >
                                <X size={16} />
                            </button>
                        </div>
                        <dl className="space-y-3 text-sm">
                            <Row label="Time" value={fmtDate(detail.timestamp)} />
                            <Row label="User" value={detail.username} />
                            <Row label="Action" value={detail.action} />
                            <Row label="Entity" value={`${detail.entityType}${detail.entityId ? ` #${detail.entityId}` : ""}`} />
                            <Row label="IP" value={detail.ipAddress || "—"} />
                            <div>
                                <dt className="text-xs uppercase font-semibold text-slate-500 dark:text-slate-400">Summary</dt>
                                <dd className="text-slate-900 dark:text-white mt-1">{detail.summary}</dd>
                            </div>
                            {detail.details && (
                                <div>
                                    <dt className="text-xs uppercase font-semibold text-slate-500 dark:text-slate-400">Details</dt>
                                    <dd className="font-mono text-xs text-slate-700 dark:text-slate-300 mt-1 bg-slate-50 dark:bg-slate-800 rounded-lg p-3 break-all">
                                        {detail.details}
                                    </dd>
                                </div>
                            )}
                        </dl>
                    </div>
                </div>
            )}
        </div>
    );
}

function Row({ label, value }) {
    return (
        <div className="flex justify-between">
            <dt className="text-xs uppercase font-semibold text-slate-500 dark:text-slate-400">{label}</dt>
            <dd className="text-slate-900 dark:text-white text-right">{value}</dd>
        </div>
    );
}

const selectCls =
    "px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";

const dateCls =
    "px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";