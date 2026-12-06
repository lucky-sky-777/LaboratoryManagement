import { useState, type SyntheticEvent } from "react";
import { useNavigate, useLocation, Navigate, Link } from "react-router";
import { useAuth } from "../context/AuthContext";
import { tokenStorage } from "../../../utils/TokenStorage";
import { HttpError } from "../../../services/http/HttpError";
import { GoogleSignInButton } from "../components/GoogleSignInButton";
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

const CAPABILITY_HIGHLIGHTS = [
  {
    icon: "domain",
    title: "Tổ chức & Phòng thí nghiệm tập trung",
    desc: "Quản lý đa tổ chức, phân tách khu vực phòng lab công khai và riêng tư rõ ràng.",
  },
  {
    icon: "shield_person",
    title: "Phân quyền theo vai trò minh bạch",
    desc: "Kiểm soát quyền hạn Chủ sở hữu, Quản lý tổ chức, Quản lý lab và Thành viên.",
  },
  {
    icon: "how_to_reg",
    title: "Điều phối gia nhập & lời mời",
    desc: "Phê duyệt yêu cầu bằng mã mời hoặc gửi lời mời trực tiếp qua email và username.",
  },
];

function SignInPage() {
  const location = useLocation();
  const state = location.state as LocationState | null;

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

  const from = state?.from?.pathname || "/";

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
    <div className="min-h-screen bg-[var(--color-canvas)] flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Left Brand Panel (Desktop) */}
      <aside className="hidden lg:flex flex-col justify-between bg-[#0B4A2A] text-white p-10 xl:p-14 relative overflow-hidden">
        {/* Subtle technical grid */}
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

        <div className="relative z-10 max-w-md space-y-8 my-auto py-12">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#86EFAC]">
              Nền tảng vận hành phòng thí nghiệm
            </p>
            <h2 className="text-3xl font-bold leading-tight tracking-tight text-white">
              Chuẩn hóa tổ chức, phòng lab và quyền truy cập thành viên.
            </h2>
            <p className="text-sm text-white/75 leading-relaxed">
              Không gian làm việc thống nhất cho giảng viên, nghiên cứu viên và ban quản lý phòng thí nghiệm.
            </p>
          </div>

          <ul className="space-y-4">
            {CAPABILITY_HIGHLIGHTS.map((item) => (
              <li key={item.title} className="flex items-start gap-3.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/12 border border-white/15 mt-0.5">
                  <Icon name={item.icon} size={16} className="text-[#86EFAC]" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">
                    {item.title}
                  </div>
                  <div className="text-xs text-white/70 mt-0.5 leading-relaxed">
                    {item.desc}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 text-xs text-white/60">
          Hệ thống Quản lý Phòng thí nghiệm HikariLab
        </div>
      </aside>

      {/* Right Auth Column */}
      <main className="flex flex-1 flex-col justify-center items-center py-10 px-4 sm:px-8">
        <div className="w-full max-w-[420px]">
          {/* Mobile/Tablet Brand Header */}
          <header className="mb-7 text-center lg:text-left">
            <div className="inline-flex lg:hidden items-center justify-center w-11 h-11 rounded-xl bg-[var(--color-brand)] text-white mb-4 shadow-2xs">
              <Icon name="science" size={22} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--color-ink)]">
              Đăng nhập hệ thống
            </h1>
            <p className="mt-1.5 text-sm text-[var(--color-ink-muted)]">
              Truy cập không gian quản lý phòng thí nghiệm{" "}
              <span className="font-semibold text-[var(--color-ink-secondary)]" translate="no">
                HikariLab
              </span>
            </p>
          </header>

          {/* Auth Card */}
          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-7 shadow-xs">
            <div className="mb-5">
              <GoogleSignInButton
                text="Đăng nhập với Google"
                disabled={loading || isSuccess}
              />
            </div>

            <div className="relative my-5 flex items-center">
              <Divider />
              <span className="mx-3 shrink-0 text-[11px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]">
                hoặc dùng tài khoản
              </span>
              <Divider />
            </div>

            {/* Registration Success Banner */}
            {successMessage && !isSuccess && !generalError && (
              <div
                role="status"
                aria-live="polite"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-3.5 text-xs sm:text-sm text-[var(--color-success-ink)]"
              >
                <Icon
                  name="check_circle"
                  size={17}
                  className="mt-0.5 shrink-0 text-[var(--color-brand)]"
                />
                <span className="font-medium leading-snug">{successMessage}</span>
              </div>
            )}

            {/* General Error Banner */}
            {generalError && (
              <div
                role="alert"
                aria-live="polite"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-3.5 text-sm text-[var(--color-danger-ink)]"
              >
                <Icon name="error" size={17} className="mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0 leading-snug">
                  <span className="font-semibold block">
                    Đăng nhập không thành công
                  </span>
                  <span className="text-xs mt-0.5 block">{generalError}</span>
                </div>
              </div>
            )}

            {/* Success Banner */}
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
                    ariaLabel={showPassword ? "Ẩn mật khẩu" : "Hiển thị mật khẩu"}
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
                  {loading ? "Đang đăng nhập…" : "Đăng nhập"}
                </Button>
              </div>
            </form>

            <div className="mt-6 pt-5 border-t border-[var(--color-border)] text-center text-sm text-[var(--color-ink-muted)]">
              Chưa có tài khoản?{" "}
              <Link
                to="/signup"
                className="font-semibold text-[var(--color-brand)] hover:text-[var(--color-brand-hover)] hover:underline transition-colors"
              >
                Đăng ký ngay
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

export default SignInPage;
