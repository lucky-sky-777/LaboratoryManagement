import { useState, type SyntheticEvent } from "react";
import { useNavigate, Navigate, Link } from "react-router";
import { useTheme } from "../../../hooks/useTheme";
import { tokenStorage } from "../../../utils/TokenStorage";
import { HttpError } from "../../../services/http/HttpError";
import { AuthApi } from "../api/AuthApi";
import { AuthShowcasePanel } from "../components/AuthShowcasePanel";
import { Button, IconButton, Icon, TextField } from "../../../components/ui";

interface FieldErrors {
  displayName?: string;
  username?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

function SignUpPage() {
  const { isDark, toggleTheme } = useTheme();
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [generalError, setGeneralError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const navigate = useNavigate();

  if (tokenStorage.hasTokens()) {
    return <Navigate to="/" replace />;
  }

  const validateForm = (): boolean => {
    const errors: FieldErrors = {};

    const trimmedDisplayName = displayName.trim();
    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();

    if (trimmedDisplayName && trimmedDisplayName.length < 2) {
      errors.displayName = "Họ và tên cần có ít nhất 2 ký tự.";
    }

    if (!trimmedUsername) {
      errors.username = "Vui lòng nhập tên đăng nhập.";
    } else if (trimmedUsername.length < 3) {
      errors.username = "Tên đăng nhập phải có ít nhất 3 ký tự.";
    } else if (!/^[a-zA-Z0-9_.-]+$/.test(trimmedUsername)) {
      errors.username =
        "Tên đăng nhập chỉ chứa chữ cái, số, dấu gạch dưới, gạch ngang, dấu chấm.";
    }

    if (!trimmedEmail) {
      errors.email = "Vui lòng nhập địa chỉ email.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Địa chỉ email không đúng định dạng.";
    }

    if (!password) {
      errors.password = "Vui lòng nhập mật khẩu.";
    } else if (password.length < 6) {
      errors.password = "Mật khẩu phải có ít nhất 6 ký tự.";
    }

    if (!confirmPassword) {
      errors.confirmPassword = "Vui lòng xác nhận mật khẩu.";
    } else if (password !== confirmPassword) {
      errors.confirmPassword = "Mật khẩu xác nhận không trùng khớp.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleFieldChange = (field: keyof FieldErrors, val: string): void => {
    if (field === "displayName") setDisplayName(val);
    if (field === "username") setUsername(val);
    if (field === "email") setEmail(val);
    if (field === "password") setPassword(val);
    if (field === "confirmPassword") setConfirmPassword(val);

    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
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
      const trimmedUsername = username.trim();
      const trimmedEmail = email.trim();
      const trimmedDisplayName = displayName.trim();

      await AuthApi.signUp({
        username: trimmedUsername,
        email: trimmedEmail,
        password,
        display_name: trimmedDisplayName || undefined,
      });

      setIsSuccess(true);
      setTimeout(() => {
        navigate("/signin", {
          replace: true,
          state: {
            registered: true,
            prefillUsername: trimmedUsername,
          },
        });
      }, 1200);
    } catch (err: unknown) {
      setIsSuccess(false);
      if (err instanceof HttpError || err instanceof Error) {
        setGeneralError(err.message);
      } else {
        setGeneralError(
          "Đăng ký tài khoản thất bại. Vui lòng kiểm tra lại thông tin."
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
      <AuthShowcasePanel mode="signup" />

      {/* Right SignUp Column */}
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

        <div className="w-full max-w-md">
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
            <h1 className="text-ui-title-1 text-ink">Tạo tài khoản</h1>
            <p className="mt-1 text-ui-callout text-ink-2">
              Bắt đầu quản lý phòng thí nghiệm cùng{" "}
              <span className="font-medium text-ink" translate="no">
                HikariLab
              </span>
              .
            </p>
          </header>

          <div className="space-y-4">
              {generalError && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="flex items-start gap-2.5 rounded-ui-control bg-danger/[0.12] p-3 text-ui-callout text-danger-text"
                >
                  <Icon name="error" size={16} className="mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1 leading-snug">
                    <span className="block font-medium">
                      Đăng ký không thành công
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
                    Đăng ký tài khoản thành công! Đang chuyển đến trang đăng nhập…
                  </span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <TextField
                  label="Họ và tên"
                  name="displayName"
                  type="text"
                  autoComplete="name"
                  value={displayName}
                  onChange={(e) =>
                    handleFieldChange("displayName", e.target.value)
                  }
                  error={fieldErrors.displayName}
                  placeholder="Nguyễn Văn A"
                  disabled={loading || isSuccess}
                  icon="badge"
                />

                <TextField
                  label="Tên đăng nhập"
                  name="username"
                  type="text"
                  required
                  autoComplete="username"
                  spellCheck={false}
                  value={username}
                  onChange={(e) =>
                    handleFieldChange("username", e.target.value)
                  }
                  error={fieldErrors.username}
                  placeholder="Tối thiểu 3 ký tự…"
                  disabled={loading || isSuccess}
                  icon="person"
                />

                <TextField
                  label="Email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  spellCheck={false}
                  inputMode="email"
                  value={email}
                  onChange={(e) => handleFieldChange("email", e.target.value)}
                  error={fieldErrors.email}
                  placeholder="name@example.com"
                  disabled={loading || isSuccess}
                  icon="email"
                />

                <TextField
                  label="Mật khẩu"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) =>
                    handleFieldChange("password", e.target.value)
                  }
                  error={fieldErrors.password}
                  placeholder="Tối thiểu 6 ký tự…"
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

                <TextField
                  label="Xác nhận mật khẩu"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) =>
                    handleFieldChange("confirmPassword", e.target.value)
                  }
                  error={fieldErrors.confirmPassword}
                  placeholder="Nhập lại mật khẩu…"
                  disabled={loading || isSuccess}
                  icon="lock_reset"
                  trailingElement={
                    <IconButton
                      type="button"
                      size="sm"
                      icon={showConfirmPassword ? "visibility_off" : "visibility"}
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      disabled={loading || isSuccess}
                      ariaLabel={
                        showConfirmPassword ? "Ẩn mật khẩu" : "Hiển thị mật khẩu"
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
                    {loading ? "Đang tạo tài khoản…" : "Đăng ký tài khoản"}
                  </Button>
                </div>
              </form>

            <div className="border-t border-hairline pt-4 text-center text-ui-callout text-ink-2">
              Đã có tài khoản?{" "}
              <Link
                to="/signin"
                className="font-medium text-accent-strong hover:underline"
              >
                Đăng nhập ngay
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

export default SignUpPage;
