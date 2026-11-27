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

    // Nếu đã đăng nhập thì chuyển hướng về trang chủ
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
        <main className="min-h-screen bg-[#f8faf8] flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8 font-sans antialiased selection:bg-[#d2f6dc] selection:text-[#00210d]">
            {/* Header / Brand */}
            <header className="w-full max-w-md text-center mb-8">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#d2f6dc] text-[#0f6d3d] shadow-xs mb-4">
                    <Icon name="science" className="text-[28px]" />
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#191c19]">
                    Tạo tài khoản mới
                </h1>
                <p className="mt-2 text-sm text-[#717971]">
                    Tham gia hệ thống Quản lý Phòng thí nghiệm LabClass
                </p>
            </header>

            {/* SignUp Card */}
            <div className="w-full max-w-md bg-white rounded-3xl shadow-sm border border-[#c1c9be]/50 p-6 sm:p-8">
                {/* General Error Banner */}
                {generalError && (
                    <div
                        role="alert"
                        aria-live="polite"
                        className="mb-6 flex items-start gap-3 p-3.5 rounded-2xl bg-[#ffdad6] border border-[#ba1a1a]/30 text-[#410002] text-sm animate-in fade-in duration-200"
                    >
                        <Icon name="error" className="text-[#ba1a1a] mt-0.5" />
                        <div className="flex-1 leading-snug">
                            <span className="font-semibold block text-[#410002]">Đăng ký không thành công</span>
                            <span className="text-[#ba1a1a] text-xs mt-0.5 block">{generalError}</span>
                        </div>
                    </div>
                )}

                {/* Success Banner */}
                {isSuccess && (
                    <div
                        role="status"
                        aria-live="polite"
                        className="mb-6 flex items-center gap-3 p-3.5 rounded-2xl bg-[#d2f6dc] border border-[#0f6d3d]/30 text-[#00210d] text-sm animate-in fade-in duration-200"
                    >
                        <Icon name="check_circle" className="text-[#0f6d3d]" />
                        <span className="font-medium text-xs sm:text-sm">
                            Đăng ký tài khoản thành công! Đang chuyển đến trang đăng nhập...
                        </span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                    {/* Display Name Input */}
                    <TextField
                        label="Họ và tên"
                        type="text"
                        value={displayName}
                        onChange={(e) => handleFieldChange("displayName", e.target.value)}
                        error={fieldErrors.displayName}
                        placeholder="Nguyễn Văn A"
                        disabled={loading || isSuccess}
                        icon="badge"
                    />

                    {/* Username Input */}
                    <TextField
                        label="Tên đăng nhập *"
                        type="text"
                        value={username}
                        onChange={(e) => handleFieldChange("username", e.target.value)}
                        error={fieldErrors.username}
                        placeholder="Tối thiểu 3 ký tự"
                        disabled={loading || isSuccess}
                        icon="person"
                    />

                    {/* Email Input */}
                    <TextField
                        label="Email *"
                        type="email"
                        value={email}
                        onChange={(e) => handleFieldChange("email", e.target.value)}
                        error={fieldErrors.email}
                        placeholder="name@example.com"
                        disabled={loading || isSuccess}
                        icon="email"
                    />

                    {/* Password Input */}
                    <TextField
                        label="Mật khẩu *"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => handleFieldChange("password", e.target.value)}
                        error={fieldErrors.password}
                        placeholder="Tối thiểu 6 ký tự"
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

                    {/* Confirm Password Input */}
                    <TextField
                        label="Xác nhận mật khẩu *"
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => handleFieldChange("confirmPassword", e.target.value)}
                        error={fieldErrors.confirmPassword}
                        placeholder="Nhập lại mật khẩu"
                        disabled={loading || isSuccess}
                        icon="lock_reset"
                        trailingElement={
                            <IconButton
                                type="button"
                                size="sm"
                                icon={showConfirmPassword ? "visibility_off" : "visibility"}
                                onClick={() => setShowConfirmPassword((prev) => !prev)}
                                disabled={loading || isSuccess}
                                aria-label={showConfirmPassword ? "Ẩn mật khẩu" : "Hiển thị mật khẩu"}
                            />
                        }
                    />

                    {/* Submit Button */}
                    <div className="pt-3">
                        <Button
                            type="submit"
                            variant="filled"
                            size="lg"
                            loading={loading}
                            disabled={loading || isSuccess}
                            className="w-full !min-h-[48px]"
                        >
                            {loading ? "Đang tạo tài khoản..." : "Đăng ký tài khoản"}
                        </Button>
                    </div>
                </form>

                {/* Already have an account link */}
                <div className="mt-6 pt-5 border-t border-[#c1c9be]/30 text-center text-sm text-[#717971]">
                    Đã có tài khoản?{" "}
                    <Link
                        to="/signin"
                        className="font-medium text-[#0f6d3d] hover:underline transition-colors"
                    >
                        Đăng nhập ngay
                    </Link>
                </div>
            </div>

            {/* Footer */}
            <footer className="mt-8 text-center text-xs text-[#717971]">
                Hệ thống Quản lý Phòng thí nghiệm LabClass
            </footer>
        </main>
    );
}

export default SignUpPage;
