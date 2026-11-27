import { Loader2, Package } from "lucide-react";
import { emptyWrap, emptyIcon, emptyText, loadingWrap } from "../styles/tableStyles";

export function TableLoading({ label = "Loading..." }) {
    return (
        <div className={loadingWrap}>
            <Loader2 className="animate-spin mr-2" size={18} />
            {label}
        </div>
    );
}

export function TableEmpty({ icon: Icon = Package, title, hint, action }) {
    return (
        <div className={emptyWrap}>
            <div className={emptyIcon}>
                <Icon size={22} />
            </div>
            {title && (
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {title}
                </p>
            )}
            {hint && <p className={emptyText}>{hint}</p>}
            {action && <div className="mt-4 flex justify-center">{action}</div>}
        </div>
    );
}