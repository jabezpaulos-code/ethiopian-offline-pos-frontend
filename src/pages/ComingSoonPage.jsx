import { Construction } from "lucide-react";

export default function ComingSoonPage({ title = "This page" }) {
    return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center max-w-sm">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-100 dark:bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400 mb-4">
                    <Construction size={28} />
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    {title} is coming soon
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                    We'll build this in an upcoming phase.
                </p>
            </div>
        </div>
    );
}