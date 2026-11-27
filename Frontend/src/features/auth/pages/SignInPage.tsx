import { useState, type SyntheticEvent } from "react";
import { useNavigate, useLocation, Navigate, Link } from "react-router";
import { useAuth } from "../context/AuthContext";
import { tokenStorage } from "../../../utils/TokenStorage";
import { HttpError } from "../../../services/http/HttpError";
import { GoogleSignInButton } from "../components/GoogleSignInButton";
import {
  Alert,
  Button,
  Divider,
  Icon,
  IconButton,
  TextField,
} from "../../../components/ui";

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
    <main className="min-h-screen bg-background bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.08),_transparent_60%)] flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8">
      {/* Header / Brand */}
      <header className="w-full max-w-md text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary text-on-primary shadow-md shadow-primary/20 mb-4">
          <Icon name="science" size={28} />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Đăng nhập hệ thống
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Hệ thống Quản lý Phòng thí nghiệm LabClass
        </p>
      </header>

      {/* Login Card */}
      <div className="w-full max-w-md bg-card/95 backdrop-blur-md rounded-2xl shadow-lg shadow-slate-900/5 border border-border p-6 sm:p-8">
        {/* Google Sign In Button */}
        <div className="mb-6">
          <GoogleSignInButton
            text="Đăng nhập với Google"
            disabled={loading || isSuccess}
          />
        </div>

        {/* Divider */}
        <div className="relative mb-6">
          <Divider />
          <div className="relative -mt-3 flex justify-center text-[11px] uppercase tracking-wider">
            <span className="bg-card px-3 text-subtle-foreground font-semibold">
              hoặc đăng nhập bằng tài khoản
            </span>
          </div>
        </div>

        {/* Registration Success Banner */}
        {successMessage && !isSuccess && !generalError && (
          <Alert variant="success" className="mb-5">
            {successMessage}
          </Alert>
        )}

        {/* General Error Banner */}
        {generalError && (
          <Alert
            variant="error"
            title="Đăng nhập không thành công"
            className="mb-5"
          >
            {generalError}
          </Alert>
        )}

        {/* Success Banner */}
        {isSuccess && (
          <Alert variant="success" className="mb-5">
            Đăng nhập thành công! Đang chuyển hướng...
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <TextField
            label="Tên đăng nhập"
            required
            type="text"
            name="username"
            autoComplete="username"
            value={username}
            onChange={(e) => handleUsernameChange(e.target.value)}
            placeholder="Nhập tên đăng nhập của bạn"
            error={fieldErrors.username}
            disabled={loading || isSuccess}
            icon="person"
          />

          <TextField
            label="Mật khẩu"
            required
            type={showPassword ? "text" : "password"}
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => handlePasswordChange(e.target.value)}
            placeholder="Nhập mật khẩu của bạn"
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
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiển thị mật khẩu"}
              />
            }
          />

          <div className="pt-2">
            <Button
              type="submit"
              variant="filled"
              size="lg"
              loading={loading}
              disabled={loading || isSuccess}
              className="w-full"
            >
              {loading ? "Đang đăng nhập..." : "Đăng nhập"}
            </Button>
          </div>
        </form>

        {/* Don't have an account link */}
        <div className="mt-6 pt-5 border-t border-border text-center text-sm text-muted-foreground">
          Chưa có tài khoản?{" "}
          <Link
            to="/signup"
            className="font-semibold text-primary hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Đăng ký ngay
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-8 text-center text-xs text-subtle-foreground">
        Hệ thống Quản lý Phòng thí nghiệm LabClass
      </footer>
    </main>
  );
}

export default SignInPage;
