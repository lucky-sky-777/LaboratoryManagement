import { useState, type SyntheticEvent } from "react";
import { useNavigate, useLocation, Navigate, Link } from "react-router";
import { useAuth } from "../context/AuthContext";
import { tokenStorage } from "../../../utils/TokenStorage";
import { HttpError } from "../../../services/http/HttpError";
import { GoogleSignInButton } from "../components/GoogleSignInButton";
import { AuthShell } from "../components/AuthShell";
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

    const [username, setUsername] = useState(state?.prefillUsername || "");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [generalError, setGeneralError] = useState("");
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [loading, setLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [successMessage] = useState(
        state?.registered ? "Đăng ký tài khoản thành công! Vui lòng đăng nhập để tiếp tục." : ""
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

    const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>): Promise<void> => {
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
                setGeneralError("Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin tài khoản.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthShell
            title="Đăng nhập"
            subtitle="Truy cập không gian quản lý tổ chức và phòng thí nghiệm LabClass."
            footerLink={
                <>
                    Chưa có tài khoản?{" "}
                    <Link
                        to="/signup"
                        className="font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-sm"
                    >
                        Đăng ký ngay
                    </Link>
                </>
            }
        >
            {/* Google Sign In Button */}
            <div className="mb-5">
                <GoogleSignInButton
                    text="Đăng nhập với Google"
                    disabled={loading || isSuccess}
                />
            </div>

            {/* Divider */}
            <div className="relative mb-5">
                <Divider />
                <div className="relative -mt-2.5 flex justify-center text-[11px] uppercase tracking-wider">
                    <span className="bg-surface px-3 text-ink-muted font-semibold">
                        hoặc tài khoản hệ thống
                    </span>
                </div>
            </div>

            {/* Registration Success Banner */}
            {successMessage && !isSuccess && !generalError && (
                <div
                    role="status"
                    aria-live="polite"
                    className="mb-5 flex items-center gap-2.5 p-3 rounded-xl bg-success-soft border border-success/20 text-success-ink text-xs sm:text-sm"
                >
                    <Icon name="check_circle" size={18} className="text-success shrink-0" />
                    <span className="font-medium">{successMessage}</span>
                </div>
            )}

            {/* General Error Banner */}
            {generalError && (
                <div
                    role="alert"
                    aria-live="polite"
                    className="mb-5 flex items-start gap-2.5 p-3 rounded-xl bg-danger-soft border border-danger/25 text-danger-ink text-sm"
                >
                    <Icon name="error" size={18} className="text-danger shrink-0 mt-0.5" />
                    <div className="flex-1 leading-snug min-w-0">
                        <span className="font-semibold block">Đăng nhập không thành công</span>
                        <span className="text-danger text-xs mt-0.5 block break-words">{generalError}</span>
                    </div>
                </div>
            )}

            {/* Success Banner */}
            {isSuccess && (
                <div
                    role="status"
                    aria-live="polite"
                    className="mb-5 flex items-center gap-2.5 p-3 rounded-xl bg-success-soft border border-success/20 text-success-ink text-xs sm:text-sm"
                >
                    <Icon name="check_circle" size={18} className="text-success shrink-0" />
                    <span className="font-medium">Đăng nhập thành công! Đang chuyển hướng…</span>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <TextField
                    label="Tên đăng nhập"
                    required
                    name="username"
                    type="text"
                    value={username}
                    onChange={(e) => handleUsernameChange(e.target.value)}
                    placeholder="VD: nguyen_van_a…"
                    error={fieldErrors.username}
                    disabled={loading || isSuccess}
                    icon="person"
                    autoComplete="username"
                    spellCheck={false}
                />

                <TextField
                    label="Mật khẩu"
                    required
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => handlePasswordChange(e.target.value)}
                    placeholder="Nhập mật khẩu của bạn…"
                    error={fieldErrors.password}
                    disabled={loading || isSuccess}
                    icon="lock"
                    autoComplete="current-password"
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

                <div className="pt-2">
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
        </AuthShell>
    );
}

export default SignInPage;
