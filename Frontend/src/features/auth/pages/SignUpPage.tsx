import { useState, type SyntheticEvent } from "react";
import { useNavigate, Navigate, Link } from "react-router";
import { tokenStorage } from "../../../utils/TokenStorage";
import { HttpError } from "../../../services/http/HttpError";
import { AuthApi } from "../api/AuthApi";
import { Button, IconButton, Icon, TextField } from "../../../components/ui";

interface FieldErrors {
  displayName?: string;
  username?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

function SignUpPage() {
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
    <div className="min-h-screen bg-[var(--color-canvas)] flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Left Brand Panel (Desktop) */}
      <aside className="hidden lg:flex flex-col justify-between bg-[#0B4A2A] text-white p-10 xl:p-14 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 border border-white/20">
            <Icon name="science" size={20} className="text-white" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight" translate="no">
              HikariLab
            </span>
            <span className="block text-[11px] uppercase tracking-wider text-white/70">
              Laboratory Management
            </span>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-6 my-auto py-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#86EFAC]">
            Khởi tạo tài khoản nghiên cứu
          </p>
          <h2 className="text-3xl font-bold leading-tight tracking-tight text-white">
            Tham gia tổ chức nghiên cứu và quản lý phòng thí nghiệm chỉ trong vài bước.
          </h2>
          <p className="text-sm text-white/75 leading-relaxed">
            Sau khi đăng ký, bạn có thể tạo tổ chức mới, nhập mã tham gia phòng lab hoặc phản hồi lời mời từ quản lý.
          </p>
        </div>

        <div className="relative z-10 text-xs text-white/60">
          Hệ thống Quản lý Phòng thí nghiệm HikariLab
        </div>
      </aside>

      {/* Right SignUp Column */}
      <main className="flex flex-1 flex-col justify-center items-center py-10 px-4 sm:px-8">
        <div className="w-full max-w-[440px]">
          <header className="mb-6 text-center lg:text-left">
            <div className="inline-flex lg:hidden items-center justify-center w-11 h-11 rounded-xl bg-[var(--color-brand)] text-white mb-4 shadow-2xs">
              <Icon name="science" size={22} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--color-ink)]">
              Tạo tài khoản mới
            </h1>
            <p className="mt-1.5 text-sm text-[var(--color-ink-muted)]">
              Tham gia hệ thống Quản lý Phòng thí nghiệm{" "}
              <span className="font-semibold text-[var(--color-ink-secondary)]" translate="no">
                HikariLab
              </span>
            </p>
          </header>

          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-7 shadow-xs">
            {generalError && (
              <div
                role="alert"
                aria-live="polite"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-3.5 text-sm text-[var(--color-danger-ink)]"
              >
                <Icon name="error" size={17} className="mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0 leading-snug">
                  <span className="font-semibold block">
                    Đăng ký không thành công
                  </span>
                  <span className="text-xs mt-0.5 block">{generalError}</span>
                </div>
              </div>
            )}

            {isSuccess && (
              <div
                role="status"
                aria-live="polite"
                className="mb-5 flex items-center gap-2.5 rounded-xl border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-3.5 text-xs sm:text-sm text-[var(--color-success-ink)]"
              >
                <Icon
                  name="check_circle"
                  size={17}
                  className="shrink-0 text-[var(--color-brand)]"
                />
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
                onChange={(e) => handleFieldChange("username", e.target.value)}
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
                onChange={(e) => handleFieldChange("password", e.target.value)}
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
                    ariaLabel={showPassword ? "Ẩn mật khẩu" : "Hiển thị mật khẩu"}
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

              <div className="pt-1.5">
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

            <div className="mt-6 pt-5 border-t border-[var(--color-border)] text-center text-sm text-[var(--color-ink-muted)]">
              Đã có tài khoản?{" "}
              <Link
                to="/signin"
                className="font-semibold text-[var(--color-brand)] hover:text-[var(--color-brand-hover)] hover:underline transition-colors"
              >
                Đăng nhập ngay
              </Link>
            </div>
          </div>

          <footer className="mt-6 text-center text-xs text-[var(--color-ink-muted)] lg:hidden">
            Hệ thống Quản lý Phòng thí nghiệm HikariLab
          </footer>
        </div>
      </main>
    </div>
  );
}

export default SignUpPage;
