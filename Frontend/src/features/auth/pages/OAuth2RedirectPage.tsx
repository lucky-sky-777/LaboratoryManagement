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

    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState<boolean>(true);

    const hasExecutedRef = useRef<boolean>(false);

    useEffect(() => {
        if (hasExecutedRef.current) return;
        hasExecutedRef.current = true;

        const authCode = searchParams.get("authorization-code");
        const provider = searchParams.get("provider") || "google";
        const errorParam = searchParams.get("error-message");

        if (errorParam) {
            setErrorMessage(decodeURIComponent(errorParam));
            setIsProcessing(false);
            return;
        }

        if (!authCode) {
            setErrorMessage("Mã xác thực OAuth không hợp lệ hoặc đã hết hạn.");
            setIsProcessing(false);
            return;
        }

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
                    setErrorMessage(response.message || "Xác thực tài khoản Google thất bại.");
                    setIsProcessing(false);
                }
            } catch (err: unknown) {
                setIsProcessing(false);
                if (err instanceof HttpError || err instanceof Error) {
                    setErrorMessage(err.message);
                } else {
                    setErrorMessage("Đã có lỗi xảy ra khi hoàn tất đăng nhập với Google.");
                }
            }
        };

        exchangeCode();
    }, [searchParams, loginWithTokens, navigate]);

    return (
        <main className="min-h-screen bg-[#f8faf8] flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8 font-sans antialiased selection:bg-[#d2f6dc] selection:text-[#00210d]">
            <div className="w-full max-w-md bg-white rounded-3xl shadow-sm border border-[#c1c9be]/50 p-8 text-center">
                {isProcessing ? (
                    <div className="py-8 space-y-4">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#d2f6dc] text-[#0f6d3d] mb-2 shadow-xs">
                            <Spinner size="lg" className="text-[#0f6d3d]" />
                        </div>
                        <h2 className="text-xl font-bold text-[#191c19]">
                            Đang xử lý đăng nhập Google...
                        </h2>
                        <p className="text-sm text-[#717971]">
                            Vui lòng đợi trong giây lát, hệ thống đang đồng bộ và xác thực thông tin tài khoản của bạn.
                        </p>
                    </div>
                ) : (
                    <div className="py-4 space-y-5">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#ffdad6] text-[#ba1a1a] mb-1">
                            <Icon name="error" className="text-[36px] text-[#ba1a1a]" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-[#191c19]">
                                Đăng nhập Google không thành công
                            </h2>
                            <p className="mt-2 text-sm text-[#ba1a1a] bg-[#ffdad6] border border-[#ba1a1a]/30 rounded-2xl p-3.5">
                                {errorMessage}
                            </p>
                        </div>

                        <div className="flex flex-col gap-2.5 pt-2">
                            <Button variant="filled" icon="login" onClick={() => navigate("/signin")}>
                                Về trang Đăng nhập
                            </Button>
                            <Button variant="outlined" icon="person_add" onClick={() => navigate("/signup")}>
                                Về trang Đăng ký
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            <footer className="mt-8 text-center text-xs text-[#717971]">
                Hệ thống Quản lý Phòng thí nghiệm LabClass
            </footer>
        </main>
    );
}

export default OAuth2RedirectPage;
