import { useState, type SyntheticEvent } from "react";
import { useNavigate, Navigate, Link } from "react-router";
import { tokenStorage } from "../../../utils/TokenStorage";
import { HttpError } from "../../../services/http/HttpError";
import { AuthApi } from "../api/AuthApi";
import { AuthShell } from "../components/AuthShell";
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
            errors.username = "Tên đăng nhập chỉ chứa chữ cái, số, dấu gạch dưới, gạch ngang, dấu chấm.";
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

    const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>): Promise<void> => {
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
                setGeneralError("Đăng ký tài khoản thất bại. Vui lòng kiểm tra lại thông tin.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthShell
            title="Tạo tài khoản mới"
            subtitle="Đăng ký để tham gia tổ chức và quản lý phòng thí nghiệm trên LabClass."
            footerLink={
                <>
                    Đã có tài khoản?{" "}
                    <Link
                        to="/signin"
                        className="font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-sm"
                    >
                        Đăng nhập ngay
                    </Link>
                </>
            }
        >
            {/* General Error Banner */}
            {generalError && (
                <div
                    role="alert"
                    aria-live="polite"
                    className="mb-5 flex items-start gap-2.5 p-3 rounded-xl bg-danger-soft border border-danger/25 text-danger-ink text-sm"
                >
                    <Icon name="error" size={18} className="text-danger shrink-0 mt-0.5" />
                    <div className="flex-1 leading-snug min-w-0">
                        <span className="font-semibold block">Đăng ký không thành công</span>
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
                    value={displayName}
                    onChange={(e) => handleFieldChange("displayName", e.target.value)}
                    error={fieldErrors.displayName}
                    placeholder="VD: Nguyễn Văn A…"
                    disabled={loading || isSuccess}
                    icon="badge"
                    autoComplete="name"
                />

                <TextField
                    label="Tên đăng nhập"
                    required
                    name="username"
                    type="text"
                    value={username}
                    onChange={(e) => handleFieldChange("username", e.target.value)}
                    error={fieldErrors.username}
                    placeholder="Tối thiểu 3 ký tự…"
                    disabled={loading || isSuccess}
                    icon="person"
                    autoComplete="username"
                    spellCheck={false}
                />

                <TextField
                    label="Email"
                    required
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => handleFieldChange("email", e.target.value)}
                    error={fieldErrors.email}
                    placeholder="name@example.com…"
                    disabled={loading || isSuccess}
                    icon="email"
                    autoComplete="email"
                    spellCheck={false}
                />

                <TextField
                    label="Mật khẩu"
                    required
                    name="new-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => handleFieldChange("password", e.target.value)}
                    error={fieldErrors.password}
                    placeholder="Tối thiểu 6 ký tự…"
                    disabled={loading || isSuccess}
                    icon="lock"
                    autoComplete="new-password"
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
                    required
                    name="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => handleFieldChange("confirmPassword", e.target.value)}
                    error={fieldErrors.confirmPassword}
                    placeholder="Nhập lại mật khẩu…"
                    disabled={loading || isSuccess}
                    icon="lock_reset"
                    autoComplete="new-password"
                    trailingElement={
                        <IconButton
                            type="button"
                            size="sm"
                            icon={showConfirmPassword ? "visibility_off" : "visibility"}
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                            disabled={loading || isSuccess}
                            ariaLabel={showConfirmPassword ? "Ẩn mật khẩu" : "Hiển thị mật khẩu"}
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
                        {loading ? "Đang tạo tài khoản…" : "Đăng ký tài khoản"}
                    </Button>
                </div>
            </form>
        </AuthShell>
    );
}

export default SignUpPage;
