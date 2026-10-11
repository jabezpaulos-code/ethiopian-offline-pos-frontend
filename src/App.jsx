import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "./contexts/ThemeContext";
import { AuthProvider } from "./contexts/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./layouts/AppLayout";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import SettingsPage from "./pages/SettingsPage";
import BackupPage from "./pages/BackupPage";
import CategoriesPage from "./pages/CategoriesPage";
import ComingSoonPage from "./pages/ComingSoonPage";
import UnitsPage from "./pages/UnitsPage";
import BrandsPage from "./pages/BrandsPage";
import ProductsPage from "./pages/ProductsPage";
import SuppliersPage from "./pages/SuppliersPage";
import CustomersPage from "./pages/CustomersPage";
import InventoryPage from "./pages/InventoryPage";
import PurchasesPage from "./pages/PurchasesPage";
import SalesPage from "./pages/SalesPage";
import SalesHistoryPage from "./pages/SalesHistoryPage";
import ReportsPage from "./pages/ReportsPage";
import ExpensesPage from "./pages/ExpensesPage";
import AuditLogsPage from "./pages/AuditLogsPage";
import UsersPage from "./pages/UsersPage";
import AccountPage from "./pages/AccountPage";
export default function App() {
    return (
        <ThemeProvider>
            <BrowserRouter>
                <AuthProvider>
                    <Routes>
                        <Route path="/login" element={<LoginPage />} />

                        <Route
                            element={
                                <ProtectedRoute>
                                    <AppLayout />
                                </ProtectedRoute>
                            }
                        >
                            <Route path="/dashboard" element={<DashboardPage />} />
                            <Route path="/settings" element={<SettingsPage />} />
                            <Route path="/settings/account" element={<AccountPage />} />
                            <Route path="/settings/users" element={<UsersPage />} />
                            <Route path="/backup" element={<BackupPage />} />
                            <Route path="/products" element={<ProductsPage />} />
                            <Route path="/categories" element={<CategoriesPage />} />
                            <Route path="/units" element={<UnitsPage />} />
                            <Route path="/brands" element={<BrandsPage />} />
                            <Route path="/pos" element={<SalesPage />} />
                            <Route path="/sales" element={<SalesHistoryPage />} />
                            <Route path="/purchases" element={<PurchasesPage />} />
                            <Route path="/inventory" element={<InventoryPage />} />
                            <Route path="/customers" element={<CustomersPage />} />
                            <Route path="/suppliers" element={<SuppliersPage />} />
                            <Route path="/reports" element={<ReportsPage />} />
                            <Route path="/expenses" element={<ExpensesPage />} />
                            <Route path="/audit-logs" element={<AuditLogsPage />} />
                        </Route>

                        <Route path="/" element={<Navigate to="/dashboard" replace />} />
                        <Route path="*" element={<Navigate to="/dashboard" replace />} />
                    </Routes>
                </AuthProvider>
            </BrowserRouter>
        </ThemeProvider>
    );
}