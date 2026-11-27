import React from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { ACCESS_TOKEN, REFRESH_TOKEN } from "../constants/StorageKey";
import { useAuth } from "../features/auth/context/AuthContext";
import { Icon, Spinner } from "../components/ui";

export const ProtectedRoute: React.FC = () => {
    const { isInitializing } = useAuth();
    const location = useLocation();

    const hasAnyToken =
        Boolean(localStorage.getItem(ACCESS_TOKEN)) ||
        Boolean(localStorage.getItem(REFRESH_TOKEN));

    // Khi truy cập bất cứ trang nào, nếu localStorage không có lưu token nào -> về trang đăng nhập
    if (!hasAnyToken) {
        return <Navigate to="/signin" state={{ from: location }} replace />;
    }

    if (isInitializing) {
        return (
            <div className="min-h-screen bg-canvas flex flex-col items-center justify-center gap-4 px-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white shadow-xs">
                    <Icon name="science" size={24} />
                </div>
                <div className="flex items-center gap-2.5 text-sm font-medium text-ink-secondary">
                    <Spinner size="sm" className="text-primary" />
                    <span>Đang tải thông tin người dùng…</span>
                </div>
            </div>
        );
    }

    return <Outlet />;
};
