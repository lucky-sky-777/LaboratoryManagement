import { useEffect, useState, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { AuthApi } from "../api/AuthApi";
import { HttpError } from "../../../services/http/HttpError";
import { Alert, Button, Icon, Spinner } from "../../../components/ui";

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
    if (initialError || !authCode) return;
    if (hasExecutedRef.current) return;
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
  }, [authCode, initialError, provider, loginWithTokens, navigate]);

  return (
    <main className="min-h-screen bg-background bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.08),_transparent_60%)] flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md bg-card/95 backdrop-blur-md rounded-2xl shadow-lg shadow-slate-900/5 border border-border p-8 text-center">
        {isProcessing ? (
          <div role="status" aria-live="polite" className="py-6 space-y-4">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary-soft text-primary mb-1">
              <Spinner size="lg" />
            </div>
            <h1 className="text-xl font-bold text-foreground">
              Đang xử lý đăng nhập Google...
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Vui lòng đợi trong giây lát, hệ thống đang đồng bộ và xác thực
              thông tin tài khoản của bạn.
            </p>
          </div>
        ) : (
          <div className="py-2 space-y-5">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-destructive-soft text-destructive">
              <Icon name="error" size={30} />
            </div>
            <div className="space-y-3">
              <h1 className="text-xl font-bold text-foreground">
                Đăng nhập Google không thành công
              </h1>
              <Alert variant="error" className="text-left">
                {errorMessage}
              </Alert>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <Button
                variant="filled"
                icon="login"
                onClick={() => navigate("/signin")}
                className="w-full"
              >
                Về trang Đăng nhập
              </Button>
              <Button
                variant="outlined"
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

      <footer className="mt-8 text-center text-xs text-subtle-foreground">
        Hệ thống Quản lý Phòng thí nghiệm LabClass
      </footer>
    </main>
  );
}

export default OAuth2RedirectPage;
