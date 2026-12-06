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

  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);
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
          setErrorMessage(
            response.message || "Xác thực tài khoản Google thất bại."
          );
          setIsProcessing(false);
        }
      } catch (err: unknown) {
        setIsProcessing(false);
        if (err instanceof HttpError || err instanceof Error) {
          setErrorMessage(err.message);
        } else {
          setErrorMessage(
            "Đã có lỗi xảy ra khi hoàn tất đăng nhập với Google."
          );
        }
      }
    };

    exchangeCode();
  }, [authCode, initialError, loginWithTokens, navigate, provider]);

  return (
    <main className="min-h-screen bg-[var(--color-canvas)] flex flex-col justify-center items-center py-12 px-4 sm:px-6">
      <div className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-7 sm:p-8 text-center shadow-xs">
        {isProcessing ? (
          <div className="py-6 space-y-4">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
              <Spinner size="lg" />
            </div>
            <h1 className="text-lg font-bold text-[var(--color-ink)]">
              Đang xử lý đăng nhập Google…
            </h1>
            <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">
              Vui lòng đợi trong giây lát, hệ thống đang đồng bộ và xác thực thông tin tài khoản của bạn.
            </p>
          </div>
        ) : (
          <div className="py-2 space-y-5">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-[var(--color-danger-bg)] text-[var(--color-danger-ink)]">
              <Icon name="error" size={28} />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[var(--color-ink)]">
                Đăng nhập Google không thành công
              </h1>
              <p className="mt-2.5 rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-3.5 text-sm text-[var(--color-danger-ink)]">
                {errorMessage}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              <Button
                variant="filled"
                size="lg"
                icon="login"
                onClick={() => navigate("/signin")}
                className="w-full"
              >
                Về trang Đăng nhập
              </Button>
              <Button
                variant="outlined"
                size="lg"
                icon="person_add"
                onClick={() => navigate("/signup")}
                className="w-full"
              >
                Về trang Đăng ký
              </Button>
            </div>
          </div>
        )}
      </div>

      <footer className="mt-6 text-center text-xs text-[var(--color-ink-muted)]">
        Hệ thống Quản lý Phòng thí nghiệm HikariLab
      </footer>
    </main>
  );
}

export default OAuth2RedirectPage;
