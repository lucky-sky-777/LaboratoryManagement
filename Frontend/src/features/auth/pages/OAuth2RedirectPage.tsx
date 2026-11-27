import { useEffect, useState, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { AuthApi } from "../api/AuthApi";
import { HttpError } from "../../../services/http/HttpError";
import { Button, Icon, Spinner } from "../../../components/ui";

function OAuth2RedirectPage() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { loginWithTokens } = useAuth();

    const authCode = searchParams.get("authorization-code");
    const provider = searchParams.get("provider") || "google";
    const errorParam = searchParams.get("error-message");

    const initialError = errorParam
        ? decodeURIComponent(errorParam)
        : !authCode
        ? "Mã xác thực OAuth không hợp lệ hoặc đã hết hạn."
        : null;

    const [asyncError, setAsyncError] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState<boolean>(!initialError);

    const hasExecutedRef = useRef<boolean>(false);

    useEffect(() => {
        if (initialError || !authCode || hasExecutedRef.current) return;
        hasExecutedRef.current = true;

        const exchangeCode = async () => {
            try {
                const response = await AuthApi.exchangeOAuth(provider, {
                    oauth_authorization_code: authCode,
                });

                if (response.success && response.data) {
                    await loginWithTokens(
                        response.data.access_token,
                        response.data.refresh_token
                    );
                    navigate("/", { replace: true });
                } else {
                    setAsyncError(response.message || "Xác thực tài khoản Google thất bại.");
                    setIsProcessing(false);
                }
            } catch (err: unknown) {
                setIsProcessing(false);
                if (err instanceof HttpError || err instanceof Error) {
                    setAsyncError(err.message);
                } else {
                    setAsyncError("Đã có lỗi xảy ra khi hoàn tất đăng nhập với Google.");
                }
            }
        };

        exchangeCode();
    }, [authCode, provider, initialError, loginWithTokens, navigate]);

    const errorMessage = initialError || asyncError;

    return (
        <main className="min-h-screen bg-canvas flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8 antialiased">
            <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-7 sm:p-8 text-center shadow-[var(--shadow-card)]">
                {isProcessing && !errorMessage ? (
                    <div className="py-6 space-y-4">
                        <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-primary-soft text-primary">
                            <Spinner size="lg" className="text-primary" />
                        </div>
                        <h1 className="text-lg sm:text-xl font-bold text-ink">
                            Đang xử lý đăng nhập Google…
                        </h1>
                        <p className="text-sm text-ink-muted leading-relaxed">
                            Vui lòng đợi trong giây lát, hệ thống đang đồng bộ và xác thực thông tin tài khoản của bạn.
                        </p>
                    </div>
                ) : (
                    <div className="py-2 space-y-5">
                        <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-danger-soft text-danger">
                            <Icon name="error" size={30} />
                        </div>
                        <div className="space-y-2.5">
                            <h1 className="text-lg sm:text-xl font-bold text-ink">
                                Đăng nhập Google không thành công
                            </h1>
                            <p
                                role="alert"
                                className="text-sm text-danger-ink bg-danger-soft border border-danger/25 rounded-xl p-3.5 break-words"
                            >
                                {errorMessage}
                            </p>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                            <Button
                                variant="outlined"
                                icon="person_add"
                                className="flex-1"
                                onClick={() => navigate("/signup")}
                            >
                                Trang Đăng ký
                            </Button>
                            <Button
                                variant="filled"
                                icon="login"
                                className="flex-1"
                                onClick={() => navigate("/signin")}
                            >
                                Về Đăng nhập
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            <footer className="mt-6 text-center text-xs text-ink-muted">
                Hệ thống Quản lý Phòng thí nghiệm LabClass
            </footer>
        </main>
    );
}

export default OAuth2RedirectPage;
