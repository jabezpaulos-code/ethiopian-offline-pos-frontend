import { useEffect, useMemo, useState } from "react";
import {
    Plus, Pencil, Trash2, Loader2, AlertCircle, CheckCircle2,
    Users as UsersIcon, X, Search, KeyRound, ShieldCheck, ShieldOff,
} from "lucide-react";
import { usersService } from "../services/usersService";
import { useAuth } from "../contexts/AuthContext";
import ConfirmDialog from "../components/ConfirmDialog";

const emptyForm = {
    username: "",
    password: "",
    fullName: "",
    phoneNumber: "",
    roleId: 2,
    isActive: true,
};

// The role IDs are seeded in this order:
// 1 = Admin, 2 = Cashier, 3 = Manager, 4 = Inventory
// But to be safe, we fetch them from the /api/roles endpoint if available.
// For now we hardcode from the seeder.
const ROLE_OPTIONS = [
    { id: 1, name: "Admin" },
    { id: 2, name: "Cashier" },
    { id: 3, name: "Manager" },
    { id: 4, name: "Inventory" },
];

export default function UsersPage() {
    const { user: currentUser, hasPermission } = useAuth();

    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [search, setSearch] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [formError, setFormError] = useState("");
    const [saving, setSaving] = useState(false);

    const [pwTarget, setPwTarget] = useState(null);
    const [pwValue, setPwValue] = useState("");
    const [pwError, setPwError] = useState("");
    const [pwSaving, setPwSaving] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const canCreate = hasPermission("Users.Create");
    const canEdit = hasPermission("Users.Edit");
    const canDelete = hasPermission("Users.Delete");

    async function load() {
        setLoading(true); setError("");
        try {
            const data = await usersService.getAll();
            setItems(data);
        } catch (err) {
            setError(err?.response?.data?.message || "Could not load users.");
        } finally { setLoading(false); }
    }

    useEffect(() => { load(); }, []);

    function flash(msg) {
        setSuccess(msg);
        setTimeout(() => setSuccess(""), 3000);
    }

    function openCreate() {
        setEditing(null);
        setForm(emptyForm);
        setFormError("");
        setModalOpen(true);
    }

    function openEdit(item) {
        setEditing(item);
        setForm({
            username: item.username,
            password: "",
            fullName: item.fullName,
            phoneNumber: item.phoneNumber || "",
            roleId: item.roleId || 2,
            isActive: item.isActive,
        });
        setFormError("");
        setModalOpen(true);
    }

    async function save(e) {
        e.preventDefault();
        setSaving(true);
        setFormError("");
        try {
            if (editing) {
                await usersService.update(editing.id, {
                    username: form.username.trim(),
                    fullName: form.fullName.trim(),
                    phoneNumber: form.phoneNumber.trim() || null,
                    roleId: Number(form.roleId),
                    isActive: form.isActive,
                });
                flash("User updated.");
            } else {
                await usersService.create({
                    username: form.username.trim(),
                    password: form.password,
                    fullName: form.fullName.trim(),
                    phoneNumber: form.phoneNumber.trim() || null,
                    roleId: Number(form.roleId),
                    isActive: form.isActive,
                });
                flash("User created.");
            }
            setModalOpen(false);
            await load();
        } catch (err) {
            setFormError(err?.response?.data?.message || "Could not save user.");
        } finally { setSaving(false); }
    }

    async function savePassword(e) {
        e.preventDefault();
        setPwSaving(true);
        setPwError("");
        try {
            await usersService.changePassword(pwTarget.id, pwValue);
            setPwTarget(null);
            setPwValue("");
            flash("Password changed.");
        } catch (err) {
            setPwError(err?.response?.data?.message || "Could not change password.");
        } finally { setPwSaving(false); }
    }

    async function confirmDelete() {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await usersService.remove(deleteTarget.id);
            setDeleteTarget(null);
            flash("User deleted.");
            await load();
        } catch (err) {
            setError(err?.response?.data?.message || "Could not delete user.");
            setDeleteTarget(null);
        } finally { setDeleting(false); }
    }

    const filtered = useMemo(() => {
        const q = search.toLowerCase().trim();
        if (!q) return items;
        return items.filter((u) =>
            `${u.username} ${u.fullName} ${u.role || ""} ${u.phoneNumber || ""}`
                .toLowerCase()
                .includes(q)
        );
    }, [items, search]);

    return (
        <div className="space-y-6">
            <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                        Users
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Manage accounts and roles.
                    </p>
                </div>
                {canCreate && (
                    <button
                        onClick={openCreate}
                        className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2 rounded-lg transition"
                    >
                        <Plus size={16} /> New User
                    </button>
                )}
            </div>

            {error && (
                <div className="flex items-start gap-2 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/40 text-red-700 dark:text-red-300 text-sm rounded-lg px-4 py-3">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                </div>
            )}
            {success && (
                <div className="flex items-start gap-2 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-sm rounded-lg px-4 py-3">
                    <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                    <span>{success}</span>
                </div>
            )}

            <div className="relative max-w-sm">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search users..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                />
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {loading ? (
                    <div className="p-8 flex items-center justify-center text-slate-500 dark:text-slate-400">
                        <Loader2 className="animate-spin mr-2" size={18} /> Loading...
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="p-12 text-center">
                        <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-3">
                            <UsersIcon size={22} />
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {search ? "No users match your search." : "No users yet."}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 dark:text-slate-400">
                                <tr>
                                    <th className="text-left px-4 py-3 font-medium">User</th>
                                    <th className="text-left px-4 py-3 font-medium">Role</th>
                                    <th className="text-left px-4 py-3 font-medium">Phone</th>
                                    <th className="text-center px-4 py-3 font-medium">Status</th>
                                    <th className="text-right px-4 py-3 font-medium">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                {filtered.map((u) => (
                                    <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-slate-900 dark:text-white">
                                                {u.fullName}
                                            </div>
                                            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                                                {u.username}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="inline-block text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                                {u.role}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400 font-mono text-xs">
                                            {u.phoneNumber || "—"}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            {u.isActive ? (
                                                <span className="inline-flex items-center gap-1 text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                                                    <ShieldCheck size={10} /> Active
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                                    <ShieldOff size={10} /> Inactive
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="flex justify-end gap-1">
                                                {canEdit && (
                                                    <>
                                                        <button
                                                            onClick={() => openEdit(u)}
                                                            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                                            title="Edit"
                                                        >
                                                            <Pencil size={15} />
                                                        </button>
                                                        <button
                                                            onClick={() => { setPwTarget(u); setPwValue(""); setPwError(""); }}
                                                            className="w-8 h-8 rounded-lg flex items-center justify-center text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition"
                                                            title="Change password"
                                                        >
                                                            <KeyRound size={15} />
                                                        </button>
                                                    </>
                                                )}
                                                {canDelete && u.id !== currentUser?.id && (
                                                    <button
                                                        onClick={() => setDeleteTarget(u)}
                                                        className="w-8 h-8 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition"
                                                        title="Delete"
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Create/Edit modal */}
            {modalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800 my-8">
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="font-semibold text-slate-900 dark:text-white">
                                {editing ? "Edit User" : "New User"}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={save} className="space-y-4">
                            <label className="block">
                                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Username <span className="text-red-500">*</span>
                                </span>
                                <input
                                    type="text"
                                    value={form.username}
                                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                                    required
                                    autoFocus
                                    className={inputCls + " font-mono"}
                                />
                            </label>

                            {!editing && (
                                <label className="block">
                                    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Password <span className="text-red-500">*</span>
                                    </span>
                                    <input
                                        type="password"
                                        value={form.password}
                                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                                        required
                                        minLength={8}
                                        className={inputCls}
                                    />
                                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                                        Minimum 8 characters.
                                    </span>
                                </label>
                            )}

                            <label className="block">
                                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Full name <span className="text-red-500">*</span>
                                </span>
                                <input
                                    type="text"
                                    value={form.fullName}
                                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                                    required
                                    className={inputCls}
                                />
                            </label>

                            <div className="grid grid-cols-2 gap-4">
                                <label className="block">
                                    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Phone
                                    </span>
                                    <input
                                        type="text"
                                        value={form.phoneNumber}
                                        onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                                        className={inputCls}
                                    />
                                </label>
                                <label className="block">
                                    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Role <span className="text-red-500">*</span>
                                    </span>
                                    <select
                                        value={form.roleId}
                                        onChange={(e) => setForm({ ...form, roleId: e.target.value })}
                                        required
                                        className={inputCls}
                                    >
                                        {ROLE_OPTIONS.map((r) => (
                                            <option key={r.id} value={r.id}>{r.name}</option>
                                        ))}
                                    </select>
                                </label>
                            </div>

                            <label className="flex items-center gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={form.isActive}
                                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                                    className="w-4 h-4 rounded accent-emerald-600"
                                />
                                <span className="text-sm text-slate-700 dark:text-slate-300">
                                    Active (can log in)
                                </span>
                            </label>

                            {formError && (
                                <div className="flex items-start gap-2 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/40 text-red-700 dark:text-red-300 text-sm rounded-lg px-3 py-2">
                                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                                    <span>{formError}</span>
                                </div>
                            )}

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    disabled={saving}
                                    className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition disabled:opacity-60"
                                >
                                    {saving && <Loader2 className="animate-spin" size={14} />}
                                    {editing ? "Save Changes" : "Create User"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Change password modal */}
            {pwTarget && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800">
                        <div className="flex items-center justify-between mb-5">
                            <div>
                                <h3 className="font-semibold text-slate-900 dark:text-white">
                                    Change Password
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                                    {pwTarget.username}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPwTarget(null)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                            >
                                <X size={16} />
                            </button>
                        </div>
                        <form onSubmit={savePassword} className="space-y-4">
                            <label className="block">
                                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    New Password <span className="text-red-500">*</span>
                                </span>
                                <input
                                    type="password"
                                    value={pwValue}
                                    onChange={(e) => setPwValue(e.target.value)}
                                    required
                                    minLength={8}
                                    autoFocus
                                    className={inputCls}
                                />
                            </label>

                            {pwError && (
                                <div className="flex items-start gap-2 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/40 text-red-700 dark:text-red-300 text-sm rounded-lg px-3 py-2">
                                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                                    <span>{pwError}</span>
                                </div>
                            )}

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setPwTarget(null)}
                                    disabled={pwSaving}
                                    className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={pwSaving}
                                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white transition disabled:opacity-60"
                                >
                                    {pwSaving && <Loader2 className="animate-spin" size={14} />}
                                    Change Password
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmDialog
                open={!!deleteTarget}
                title="Delete user?"
                message={
                    deleteTarget
                        ? `Delete "${deleteTarget.username}"? This cannot be undone.`
                        : ""
                }
                confirmLabel="Delete"
                loading={deleting}
                onCancel={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
            />
        </div>
    );
}

const inputCls =
    "w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";