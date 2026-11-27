import { Moon, Sun, Menu } from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
import { useAuth } from "../contexts/AuthContext";

export default function Header({ title = "Dashboard", onMenuClick }) {
    const { theme, toggleTheme } = useTheme();
    const { user } = useAuth();

    const isDark = theme === "dark";

    return (
        <header className="h-14 sticky top-0 z-30 bg-white/90 dark:bg-[#0B1121]/90 backdrop-blur-md border-b border-border dark:border-white/8 flex items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
                {/* Hamburger — mobile only */}
                <button
                    onClick={onMenuClick}
                    className="lg:hidden w-9 h-9 rounded-[var(--radius-md)] flex items-center justify-center text-secondary-text hover:bg-surface hover:text-primary-text dark:text-soft-blue/60 dark:hover:bg-white/5 dark:hover:text-white transition"
                    title="Menu"
                >
                    <Menu size={20} />
                </button>

                <h1 className="text-base font-semibold text-primary-text dark:text-white truncate">
                    {title}
                </h1>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
                <button
                    onClick={toggleTheme}
                    title={isDark ? "Switch to light mode" : "Switch to dark mode"}
                    className="w-9 h-9 rounded-[var(--radius-md)] flex items-center justify-center text-secondary-text hover:bg-surface hover:text-primary-text dark:text-soft-blue/60 dark:hover:bg-white/5 dark:hover:text-white transition"
                >
                    {isDark ? <Sun size={17} /> : <Moon size={17} />}
                </button>

                <div className="hidden sm:flex items-center gap-2.5 ml-1 pl-3 border-l border-border dark:border-white/8">
                    <div className="w-8 h-8 rounded-full bg-pale-blue dark:bg-dark-blue flex items-center justify-center text-xs font-semibold text-navy dark:text-soft-blue">
                        {(user?.fullName || user?.username || "?")
                            .charAt(0)
                            .toUpperCase()}
                    </div>
                    <div className="text-right leading-tight">
                        <div className="text-xs font-medium text-primary-text dark:text-white">
                            {user?.fullName || user?.username}
                        </div>
                        <div className="text-[10px] text-secondary-text dark:text-soft-blue/50">
                            {user?.role}
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
}