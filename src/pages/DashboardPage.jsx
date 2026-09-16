import { useAuth } from "../contexts/AuthContext";

export default function DashboardPage() {
    const { user, logout } = useAuth();

    return (
        <div className="min-h-screen bg-slate-900 text-white p-8">
            <div className="max-w-3xl mx-auto">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-3xl font-bold">Dashboard</h1>
                        <p className="text-slate-400 mt-1">
                            Welcome, {user?.fullName || user?.username}
                        </p>
                    </div>
                    <button
                        onClick={logout}
                        className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg text-sm font-medium"
                    >
                        Logout
                    </button>
                </div>

                <div className="bg-slate-800 rounded-2xl p-6">
                    <h2 className="text-lg font-semibold mb-4">Your session</h2>
                    <div className="space-y-2 text-sm">
                        <div>
                            <span className="text-slate-400">Username:</span>{" "}
                            <span className="font-mono">{user?.username}</span>
                        </div>
                        <div>
                            <span className="text-slate-400">Role:</span>{" "}
                            <span className="font-mono">{user?.role}</span>
                        </div>
                        <div>
                            <span className="text-slate-400">Full name:</span>{" "}
                            <span className="font-mono">{user?.fullName}</span>
                        </div>
                    </div>
                </div>

                <p className="text-slate-500 text-sm mt-6 text-center">
                    This is a temporary dashboard. We'll build the real one later.
                </p>
            </div>
        </div>
    );
}