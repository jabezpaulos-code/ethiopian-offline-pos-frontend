import { useEffect, useState } from "react";
import {
    Monitor, Moon, Sun, Check, Building2, Receipt, Coins,
    Percent, Save, Loader2, AlertCircle, CheckCircle2,
} from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
import { useAuth } from "../contexts/AuthContext";
import { settingsService } from "../services/settingsService";

const themeOptions = [
    { value: "light", label: "Light", description: "Always use light theme", icon: Sun },
    { value: "dark", label: "Dark", description: "Always use dark theme", icon: Moon },
    { value: "system", label: "System", description: "Follow OS setting", icon: Monitor },
];

const emptyForm = {
    companyName: "",
    phoneNumber: "",
    email: "",
    address: "",
    tin: "",
    taxEnabled: true,
    taxName: "VAT",
    taxRate: 15,
    taxInclusive: false,
    currencyCode: "ETB",
    currencySymbol: "Br",
    currencyPosition: "before",
    decimalPlaces: 2,
    receiptHeader: "",
    receiptFooter: "",
    receiptShowLogo: false,
    receiptPaperWidth: "80mm",
};

export default function SettingsPage() {
    const { theme, setTheme } = useTheme();
    const { user } = useAuth();

    const [form, setForm] = useState(emptyForm);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);

    // Load settings once
    useEffect(() => {
        let cancelled = false;
        async function load() {
            try {
                const data = await settingsService.get();
                if (cancelled) return;
                setForm({
                    companyName: data.companyName ?? "",
                    phoneNumber: data.phoneNumber ?? "",
                    email: data.email ?? "",
                    address: data.address ?? "",
                    tin: data.tin ?? "",
                    taxEnabled: data.taxEnabled,
                    taxName: data.taxName ?? "VAT",
                    taxRate: data.taxRate ?? 15,
                    taxInclusive: data.taxInclusive,
                    currencyCode: data.currencyCode ?? "ETB",
                    currencySymbol: data.currencySymbol ?? "Br",
                    currencyPosition: data.currencyPosition ?? "before",
                    decimalPlaces: data.decimalPlaces ?? 2,
                    receiptHeader: data.receiptHeader ?? "",
                    receiptFooter: data.receiptFooter ?? "",
                    receiptShowLogo: data.receiptShowLogo,
                    receiptPaperWidth: data.receiptPaperWidth ?? "80mm",
                });
            } catch (err) {
                if (!cancelled) setError("Could not load settings.");
            } finally {
                if (!cancelled) setLoading(false);
            }
        }
        load();
        return () => { cancelled = true; };
    }, []);

    function update(field, value) {
        setForm((f) => ({ ...f, [field]: value }));
        setSuccess(false);
    }

    async function handleSave(e) {
        e.preventDefault();
        setSaving(true);
        setError("");
        setSuccess(false);

        try {
            await settingsService.update(form);
            setSuccess(true);
            setTimeout(() => setSuccess(false), 3000);
        } catch (err) {
            const msg =
                err?.response?.data?.message ||
                err?.message ||
                "Failed to save settings.";
            setError(msg);
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh] text-slate-500 dark:text-slate-400">
                <Loader2 className="animate-spin mr-2" size={20} />
                Loading settings...
            </div>
        );
    }

    return (
        <form onSubmit={handleSave} className="space-y-6 max-w-4xl pb-32">
            <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Settings
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Configure your business, tax, currency, and receipt preferences.
                </p>
            </div>

            {/* ===== Appearance ===== */}
            <Section icon={Sun} title="Appearance" subtitle="How the interface looks.">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {themeOptions.map((opt) => {
                        const Icon = opt.icon;
                        const selected = theme === opt.value;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => setTheme(opt.value)}
                                className={[
                                    "relative text-left p-4 rounded-lg border transition",
                                    selected
                                        ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10"
                                        : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700",
                                ].join(" ")}
                            >
                                {selected && (
                                    <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center text-white">
                                        <Check size={12} strokeWidth={3} />
                                    </div>
                                )}
                                <Icon size={22} className={selected ? "text-emerald-600 dark:text-emerald-400" : "text-slate-500 dark:text-slate-400"} />
                                <div className="mt-3 font-medium text-sm text-slate-900 dark:text-white">{opt.label}</div>
                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{opt.description}</div>
                            </button>
                        );
                    })}
                </div>
            </Section>

            {/* ===== Company ===== */}
            <Section icon={Building2} title="Company Information" subtitle="Shown on receipts and reports.">
                <Field label="Company Name" required>
                    <input
                        type="text"
                        value={form.companyName}
                        onChange={(e) => update("companyName", e.target.value)}
                        className={inputCls}
                        required
                    />
                </Field>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Phone Number">
                        <input
                            type="text"
                            value={form.phoneNumber}
                            onChange={(e) => update("phoneNumber", e.target.value)}
                            className={inputCls}
                        />
                    </Field>
                    <Field label="Email">
                        <input
                            type="email"
                            value={form.email}
                            onChange={(e) => update("email", e.target.value)}
                            className={inputCls}
                        />
                    </Field>
                </div>
                <Field label="Address">
                    <input
                        type="text"
                        value={form.address}
                        onChange={(e) => update("address", e.target.value)}
                        className={inputCls}
                    />
                </Field>
                <Field label="TIN (Tax Identification Number)">
                    <input
                        type="text"
                        value={form.tin}
                        onChange={(e) => update("tin", e.target.value)}
                        className={inputCls}
                    />
                </Field>
            </Section>

            {/* ===== Tax ===== */}
            <Section icon={Percent} title="Tax" subtitle="Applied to sales and purchases.">
                <Toggle
                    checked={form.taxEnabled}
                    onChange={(v) => update("taxEnabled", v)}
                    label="Tax Enabled"
                    description="Include tax calculations on sales."
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Tax Name" required>
                        <input
                            type="text"
                            value={form.taxName}
                            onChange={(e) => update("taxName", e.target.value)}
                            className={inputCls}
                            placeholder="VAT"
                            required
                        />
                    </Field>
                    <Field label="Tax Rate (%)" required>
                        <input
                            type="number"
                            step="0.01"
                            min="0"
                            max="100"
                            value={form.taxRate}
                            onChange={(e) => update("taxRate", parseFloat(e.target.value) || 0)}
                            className={inputCls}
                            required
                        />
                    </Field>
                </div>
                <Field label="Tax Mode">
                    <div className="flex gap-3">
                        <RadioCard
                            checked={!form.taxInclusive}
                            onChange={() => update("taxInclusive", false)}
                            title="Exclusive"
                            description="Tax added on top of price"
                        />
                        <RadioCard
                            checked={form.taxInclusive}
                            onChange={() => update("taxInclusive", true)}
                            title="Inclusive"
                            description="Price already includes tax"
                        />
                    </div>
                </Field>
            </Section>

            {/* ===== Currency ===== */}
            <Section icon={Coins} title="Currency" subtitle="Formatting used throughout the app.">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Currency Code" required>
                        <input
                            type="text"
                            value={form.currencyCode}
                            onChange={(e) => update("currencyCode", e.target.value.toUpperCase())}
                            className={inputCls}
                            placeholder="ETB"
                            maxLength={10}
                            required
                        />
                    </Field>
                    <Field label="Currency Symbol" required>
                        <input
                            type="text"
                            value={form.currencySymbol}
                            onChange={(e) => update("currencySymbol", e.target.value)}
                            className={inputCls}
                            placeholder="Br"
                            maxLength={10}
                            required
                        />
                    </Field>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Symbol Position">
                        <div className="flex gap-3">
                            <RadioCard
                                checked={form.currencyPosition === "before"}
                                onChange={() => update("currencyPosition", "before")}
                                title="Before"
                                description={`${form.currencySymbol} 100.00`}
                            />
                            <RadioCard
                                checked={form.currencyPosition === "after"}
                                onChange={() => update("currencyPosition", "after")}
                                title="After"
                                description={`100.00 ${form.currencySymbol}`}
                            />
                        </div>
                    </Field>
                    <Field label="Decimal Places">
                        <select
                            value={form.decimalPlaces}
                            onChange={(e) => update("decimalPlaces", parseInt(e.target.value, 10))}
                            className={inputCls}
                        >
                            <option value={0}>0</option>
                            <option value={1}>1</option>
                            <option value={2}>2</option>
                            <option value={3}>3</option>
                        </select>
                    </Field>
                </div>
            </Section>

            {/* ===== Receipt ===== */}
            <Section icon={Receipt} title="Receipt" subtitle="Customize the printed receipt.">
                <Field label="Receipt Header">
                    <input
                        type="text"
                        value={form.receiptHeader}
                        onChange={(e) => update("receiptHeader", e.target.value)}
                        className={inputCls}
                        placeholder="Jabez Mini Market"
                    />
                </Field>
                <Field label="Receipt Footer">
                    <input
                        type="text"
                        value={form.receiptFooter}
                        onChange={(e) => update("receiptFooter", e.target.value)}
                        className={inputCls}
                        placeholder="Thank you for your business!"
                    />
                </Field>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Paper Width">
                        <div className="flex gap-3">
                            <RadioCard
                                checked={form.receiptPaperWidth === "58mm"}
                                onChange={() => update("receiptPaperWidth", "58mm")}
                                title="58mm"
                                description="Small thermal printer"
                            />
                            <RadioCard
                                checked={form.receiptPaperWidth === "80mm"}
                                onChange={() => update("receiptPaperWidth", "80mm")}
                                title="80mm"
                                description="Standard thermal printer"
                            />
                        </div>
                    </Field>
                    <Field label="Logo">
                        <Toggle
                            checked={form.receiptShowLogo}
                            onChange={(v) => update("receiptShowLogo", v)}
                            label="Show Logo on Receipt"
                            description="Print the company logo at the top."
                        />
                    </Field>
                </div>
            </Section>

            {/* ===== Account ===== */}
            <Section icon={Building2} title="Account" subtitle="Your logged-in details.">
                <dl className="grid grid-cols-1 sm:grid-cols-3 gap-y-3 gap-x-6 text-sm">
                    <div>
                        <dt className="text-slate-500 dark:text-slate-400 text-xs">Username</dt>
                        <dd className="text-slate-900 dark:text-white font-mono mt-0.5">{user?.username}</dd>
                    </div>
                    <div>
                        <dt className="text-slate-500 dark:text-slate-400 text-xs">Full name</dt>
                        <dd className="text-slate-900 dark:text-white mt-0.5">{user?.fullName}</dd>
                    </div>
                    <div>
                        <dt className="text-slate-500 dark:text-slate-400 text-xs">Role</dt>
                        <dd className="text-slate-900 dark:text-white mt-0.5">{user?.role}</dd>
                    </div>
                </dl>
            </Section>

            {/* ===== Sticky save bar ===== */}
            <div className="fixed bottom-0 left-64 right-0 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-6 py-3 flex items-center justify-between z-20">
                <div>
                    {error && (
                        <div className="flex items-center gap-2 text-red-600 dark:text-red-400 text-sm">
                            <AlertCircle size={16} />
                            <span>{error}</span>
                        </div>
                    )}
                    {success && (
                        <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-sm">
                            <CheckCircle2 size={16} />
                            <span>Settings saved successfully.</span>
                        </div>
                    )}
                </div>
                <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold px-5 py-2 rounded-lg transition"
                >
                    {saving ? (
                        <><Loader2 className="animate-spin" size={16} /> Saving...</>
                    ) : (
                        <><Save size={16} /> Save Changes</>
                    )}
                </button>
            </div>
        </form>
    );
}

/* ============ Small helper components ============ */

const inputCls =
    "w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm";

function Section({ icon: Icon, title, subtitle, children }) {
    return (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="mb-5 flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                    <Icon size={18} />
                </div>
                <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">{title}</h3>
                    {subtitle && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
                    )}
                </div>
            </div>
            <div className="space-y-4">{children}</div>
        </section>
    );
}

function Field({ label, required, children }) {
    return (
        <label className="block">
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {label} {required && <span className="text-red-500">*</span>}
            </span>
            {children}
        </label>
    );
}

function Toggle({ checked, onChange, label, description }) {
    return (
        <button
            type="button"
            onClick={() => onChange(!checked)}
            className="flex items-start gap-3 w-full text-left"
        >
            <div
                className={[
                    "shrink-0 mt-0.5 w-10 h-6 rounded-full p-0.5 transition-colors",
                    checked ? "bg-emerald-600" : "bg-slate-300 dark:bg-slate-700",
                ].join(" ")}
            >
                <div
                    className={[
                        "w-5 h-5 rounded-full bg-white shadow transition-transform",
                        checked ? "translate-x-4" : "translate-x-0",
                    ].join(" ")}
                />
            </div>
            <div>
                <div className="text-sm font-medium text-slate-900 dark:text-white">{label}</div>
                {description && (
                    <div className="text-xs text-slate-500 dark:text-slate-400">{description}</div>
                )}
            </div>
        </button>
    );
}

function RadioCard({ checked, onChange, title, description }) {
    return (
        <button
            type="button"
            onClick={onChange}
            className={[
                "relative flex-1 text-left p-3 rounded-lg border transition",
                checked
                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10"
                    : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700",
            ].join(" ")}
        >
            <div className="flex items-center gap-2">
                <div
                    className={[
                        "w-4 h-4 rounded-full border-2 flex items-center justify-center",
                        checked ? "border-emerald-500" : "border-slate-300 dark:border-slate-600",
                    ].join(" ")}
                >
                    {checked && <div className="w-2 h-2 rounded-full bg-emerald-500" />}
                </div>
                <div className="font-medium text-sm text-slate-900 dark:text-white">{title}</div>
            </div>
            {description && (
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 ml-6">{description}</div>
            )}
        </button>
    );
}