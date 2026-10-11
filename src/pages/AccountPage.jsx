import { useState } from "react";
import { Loader2, AlertCircle, CheckCircle2, KeyRound, User as UserIcon, Shield } from "lucide-react";
import { authService } from "../services/authService";
import { useAuth } from "../contexts/AuthContext";

export default function AccountPage() {
    const { user } = useAuth();

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    async function submit(e) {
        e.preventDefault();
        setError("");
        setSuccess("");

        if (newPassword.length < 8) {
            setError("New password must be at least 8 characters.");
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("New password and confirmation do not match.");
            return;
        }

        setSaving(true);
        try {
            await authService.changeOwnPassword(currentPassword, newPassword);
            setSuccess("Password changed successfully.");
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
        } catch (err) {
            setError(err?.response?.data?.message || "Could not change password.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="space-y-6 max-w-2xl">
            <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    My Account
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Your details and password.
                </p>
            </div>

            {/* Profile card */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <div className="flex items-start gap-3 mb-5">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                        <UserIcon size={18} />
                    </div>
                    <div>
                        <h3 className="font-semibold text-slate-900 dark:text-white">
                            Profile
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Read-only. Contact an admin to change these.
                        </p>
                    </div>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-3 gap-y-3 gap-x-6 text-sm">
                    <div>
                        <dt className="text-slate-500 dark:text-slate-400 text-xs">Username</dt>
                        <dd className="text-slate-900 dark:text-white font-mono mt-0.5">
                            {user?.username}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-slate-500 dark:text-slate-400 text-xs">Full name</dt>
                        <dd className="text-slate-900 dark:text-white mt-0.5">
                            {user?.fullName}
                        </dd>
                    </div>
                    <div>
                        <dt className="flex items-center gap-1 text-slate-500 dark:text-slate-400 text-xs">
                            <Shield size={10} /> Role
                        </dt>
                        <dd className="text-slate-900 dark:text-white mt-0.5">
                            {user?.role}
                        </dd>
                    </div>
                </dl>
            </section>

            {/* Password change */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <div className="flex items-start gap-3 mb-5">
                    <div className="w-9 h-9 rounded-lg bg-blue-100 dark:bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                        <KeyRound size={18} />
                    </div>
                    <div>
                        <h3 className="font-semibold text-slate-900 dark:text-white">
                            Change Password
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Use a strong password you don't use anywhere else.
                        </p>
                    </div>
                </div>

                <form onSubmit={submit} className="space-y-4 max-w-md">
                    <label className="block">
                        <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Current password <span className="text-red-500">*</span>
                        </span>
                        <input
                            type="password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            required
                            autoComplete="current-password"
                            className={inputCls}
                        />
                    </label>

                    <label className="block">
                        <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            New password <span className="text-red-500">*</span>
                        </span>
                        <input
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            required
                            minLength={8}
                            autoComplete="new-password"
                            className={inputCls}
                        />
                        <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                            Minimum 8 characters.
                        </span>
                    </label>

                    <label className="block">
                        <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Confirm new password <span className="text-red-500">*</span>
                        </span>
                        <input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                            minLength={8}
                            autoComplete="new-password"
                            className={inputCls}
                        />
                    </label>

                    {error && (
                        <div className="flex items-start gap-2 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/40 text-red-700 dark:text-red-300 text-sm rounded-lg px-3 py-2">
                            <AlertCircle size={14} className="shrink-0 mt-0.5" />
                            <span>{error}</span>
                        </div>
                    )}
                    {success && (
                        <div className="flex items-start gap-2 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-sm rounded-lg px-3 py-2">
                            <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
                            <span>{success}</span>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={saving}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition disabled:opacity-60"
                    >
                        {saving && <Loader2 className="animate-spin" size={14} />}
                        Change Password
                    </button>
                </form>
            </section>
        </div>
    );
}

const inputCls =
    "w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";