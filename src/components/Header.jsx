import { LogOut, Moon, Sun, Menu } from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
import { useAuth } from "../contexts/AuthContext";

export default function Header({ title = "Dashboard", onMenuClick }) {
    const { theme, toggleTheme } = useTheme();
    const { user, logout } = useAuth();

    const isDark = theme === "dark";

    return (
        <header className="h-16 sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
                {/* Hamburger — mobile only */}
                <button
                    onClick={onMenuClick}
                    className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition shrink-0"
                    title="Menu"
                >
                    <Menu size={20} />
                </button>

                <h1 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white truncate">
                    {title}
                </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
                <button
                    onClick={toggleTheme}
                    title={isDark ? "Switch to light mode" : "Switch to dark mode"}
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                    {isDark ? <Sun size={18} /> : <Moon size={18} />}
                </button>

                <div className="hidden sm:flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg">
                    <div className="text-right leading-tight">
                        <div className="text-xs font-medium text-slate-800 dark:text-slate-100">
                            {user?.fullName || user?.username}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                            {user?.role}
                        </div>
                    </div>
                </div>

                <button
                    onClick={logout}
                    title="Log out"
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition"
                >
                    <LogOut size={18} />
                </button>
            </div>
        </header>
    );
}