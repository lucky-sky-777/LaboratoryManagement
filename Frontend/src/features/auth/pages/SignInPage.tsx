import { useState, type SyntheticEvent } from "react";
import { useNavigate, useLocation, Navigate, Link } from "react-router";
import { useTheme } from "../../../hooks/useTheme";
import { useAuth } from "../context/AuthContext";
import { tokenStorage } from "../../../utils/TokenStorage";
import { getSystemSettings } from "../../settings/systemSettings";
import { HttpError } from "../../../services/http/HttpError";
import { GoogleSignInButton } from "../components/GoogleSignInButton";
import { AuthShowcasePanel } from "../components/AuthShowcasePanel";
import { Button, IconButton, Icon, TextField, Divider } from "../../../components/ui";

interface LocationState {
  from?: {
    pathname?: string;
  };
  registered?: boolean;
  prefillUsername?: string;
}

interface FieldErrors {
  username?: string;
  password?: string;
}

function SignInPage() {
  const location = useLocation();
  const state = location.state as LocationState | null;
  const { isDark, toggleTheme } = useTheme();

  const [username, setUsername] = useState(state?.prefillUsername || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [generalError, setGeneralError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [successMessage] = useState(
    state?.registered
      ? "Đăng ký tài khoản thành công! Vui lòng đăng nhập để tiếp tục."
      : ""
  );

  const { signin } = useAuth();
  const navigate = useNavigate();

  if (tokenStorage.hasTokens()) {
    return <Navigate to="/" replace />;
  }

  const from =
    state?.from?.pathname || getSystemSettings().defaultLandingRoute || "/";

  const validateForm = (): boolean => {
    const errors: FieldErrors = {};

    if (!username.trim()) {
      errors.username = "Vui lòng nhập tên đăng nhập.";
    }

    if (!password) {
      errors.password = "Vui lòng nhập mật khẩu.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleUsernameChange = (val: string): void => {
    setUsername(val);
    if (fieldErrors.username) {
      setFieldErrors((prev) => ({ ...prev, username: undefined }));
    }
    if (generalError) {
      setGeneralError("");
    }
  };

  const handlePasswordChange = (val: string): void => {
    setPassword(val);
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: undefined }));
    }
    if (generalError) {
      setGeneralError("");
    }
  };

  const handleSubmit = async (
    e: SyntheticEvent<HTMLFormElement>
  ): Promise<void> => {
    e.preventDefault();
    setGeneralError("");

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      await signin({ username: username.trim(), password });
      setIsSuccess(true);
      navigate(from, { replace: true });
    } catch (err: unknown) {
      setIsSuccess(false);
      if (err instanceof HttpError || err instanceof Error) {
        setGeneralError(err.message);
      } else {
        setGeneralError(
          "Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin tài khoản."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="lg-root min-h-dvh bg-canvas text-ink flex flex-col lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]"
      data-density="product"
    >
      {/* Left Laboratory Showcase Panel (Desktop) */}
      <AuthShowcasePanel mode="signin" />

      {/* Right Auth Column */}
      <main className="relative flex flex-1 flex-col items-center justify-center px-6 py-12 sm:px-10">
        <div className="absolute top-4 right-4">
          <IconButton
            icon={isDark ? "sun" : "moon"}
            size="md"
            onClick={toggleTheme}
            ariaLabel={
              isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"
            }
          />
        </div>

        <div className="w-full max-w-sm">
          <header className="mb-7 text-center lg:text-left">
            <Link
              to="/"
              className="mb-5 inline-flex items-center gap-2.5 rounded-ui-control lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-ui-control bg-accent-fill text-accent-ink">
                <Icon name="science" size={16} />
              </span>
              <span
                className="text-ui-title-3 font-semibold text-ink"
                translate="no"
              >
                HikariLab
              </span>
            </Link>
            <h1 className="text-ui-title-1 text-ink">Đăng nhập</h1>
            <p className="mt-1 text-ui-callout text-ink-2">
              Tiếp tục vào không gian{" "}
              <span className="font-medium text-ink" translate="no">
                HikariLab
              </span>
              .
            </p>
          </header>

          <div className="space-y-5">
              <GoogleSignInButton
                text="Đăng nhập với Google"
                disabled={loading || isSuccess}
              />

              <div className="flex items-center gap-3">
                <Divider className="flex-1" />
                <span className="shrink-0 text-ui-subhead text-ink-2">
                  hoặc dùng tài khoản
                </span>
                <Divider className="flex-1" />
              </div>

              {successMessage && !isSuccess && !generalError && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-start gap-2.5 rounded-ui-control bg-success/[0.12] p-3 text-ui-callout text-success-text"
                >
                  <Icon
                    name="check_circle"
                    size={16}
                    className="mt-0.5 shrink-0"
                  />
                  <span className="font-medium leading-snug">
                    {successMessage}
                  </span>
                </div>
              )}

              {generalError && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="flex items-start gap-2.5 rounded-ui-control bg-danger/[0.12] p-3 text-ui-callout text-danger-text"
                >
                  <Icon name="error" size={16} className="mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1 leading-snug">
                    <span className="block font-medium">
                      Đăng nhập không thành công
                    </span>
                    <span className="mt-0.5 block">{generalError}</span>
                  </div>
                </div>
              )}

              {isSuccess && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-2.5 rounded-ui-control bg-success/[0.12] p-3 text-ui-callout text-success-text"
                >
                  <Icon name="check_circle" size={16} className="shrink-0" />
                  <span className="font-medium">
                    Đăng nhập thành công! Đang chuyển hướng…
                  </span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <TextField
                  label="Tên đăng nhập"
                  name="username"
                  type="text"
                  required
                  autoComplete="username"
                  spellCheck={false}
                  value={username}
                  onChange={(e) => handleUsernameChange(e.target.value)}
                  placeholder="Nhập tên đăng nhập…"
                  error={fieldErrors.username}
                  disabled={loading || isSuccess}
                  icon="person"
                />

                <TextField
                  label="Mật khẩu"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => handlePasswordChange(e.target.value)}
                  placeholder="Nhập mật khẩu…"
                  error={fieldErrors.password}
                  disabled={loading || isSuccess}
                  icon="lock"
                  trailingElement={
                    <IconButton
                      type="button"
                      size="sm"
                      icon={showPassword ? "visibility_off" : "visibility"}
                      onClick={() => setShowPassword((prev) => !prev)}
                      disabled={loading || isSuccess}
                      ariaLabel={
                        showPassword ? "Ẩn mật khẩu" : "Hiển thị mật khẩu"
                      }
                    />
                  }
                />

                <div className="pt-1">
                  <Button
                    type="submit"
                    variant="filled"
                    size="lg"
                    loading={loading}
                    disabled={loading || isSuccess}
                    className="w-full"
                  >
                    {loading ? "Đang đăng nhập…" : "Đăng nhập"}
                  </Button>
                </div>
              </form>

            <div className="border-t border-hairline pt-4 text-center text-ui-callout text-ink-2">
              Chưa có tài khoản?{" "}
              <Link
                to="/signup"
                className="font-medium text-accent-strong hover:underline"
              >
                Đăng ký ngay
              </Link>
            </div>
          </div>

          <footer className="mt-8 text-center text-ui-caption text-ink-3 lg:hidden">
            HikariLab · Quản lý phòng thí nghiệm &amp; thiết bị
          </footer>
        </div>
      </main>
    </div>
  );
}

export default SignInPage;
