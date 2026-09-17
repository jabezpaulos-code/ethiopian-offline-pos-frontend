import { Monitor, Moon, Sun, Check } from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
import { useAuth } from "../contexts/AuthContext";

const themeOptions = [
    {
        value: "light",
        label: "Light",
        description: "Always use light theme",
        icon: Sun,
    },
    {
        value: "dark",
        label: "Dark",
        description: "Always use dark theme",
        icon: Moon,
    },
    {
        value: "system",
        label: "System",
        description: "Follow your operating system setting",
        icon: Monitor,
    },
];

export default function SettingsPage() {
    const { theme, setTheme } = useTheme();
    const { user } = useAuth();

    return (
        <div className="space-y-6 max-w-3xl">
            <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Settings
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Manage your preferences.
                </p>
            </div>

            {/* Appearance */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <div className="mb-4">
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                        Appearance
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Choose how the interface looks.
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {themeOptions.map((opt) => {
                        const Icon = opt.icon;
                        const selected = theme === opt.value;
                        return (
                            <button
                                key={opt.value}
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
                                <Icon
                                    size={22}
                                    className={
                                        selected
                                            ? "text-emerald-600 dark:text-emerald-400"
                                            : "text-slate-500 dark:text-slate-400"
                                    }
                                />
                                <div className="mt-3 font-medium text-sm text-slate-900 dark:text-white">
                                    {opt.label}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    {opt.description}
                                </div>
                            </button>
                        );
                    })}
                </div>
            </section>

            {/* Account (read-only for now) */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <div className="mb-4">
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                        Account
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Your logged-in details.
                    </p>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6 text-sm">
                    <div>
                        <dt className="text-slate-500 dark:text-slate-400 text-xs">
                            Username
                        </dt>
                        <dd className="text-slate-900 dark:text-white font-mono mt-0.5">
                            {user?.username}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-slate-500 dark:text-slate-400 text-xs">
                            Full name
                        </dt>
                        <dd className="text-slate-900 dark:text-white mt-0.5">
                            {user?.fullName}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-slate-500 dark:text-slate-400 text-xs">
                            Role
                        </dt>
                        <dd className="text-slate-900 dark:text-white mt-0.5">
                            {user?.role}
                        </dd>
                    </div>
                </dl>

                <p className="text-xs text-slate-500 dark:text-slate-400 mt-4">
                    Business settings (tax rate, currency, receipt footer) will be added
                    when we build the Business Settings API.
                </p>
            </section>
        </div>
    );
}