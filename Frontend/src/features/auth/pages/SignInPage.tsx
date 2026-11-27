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
        <main className="min-h-screen bg-[#f8faf8] flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8 font-sans antialiased selection:bg-[#d2f6dc] selection:text-[#00210d]">
            {/* Header / Brand */}
            <header className="w-full max-w-md text-center mb-8">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#d2f6dc] text-[#0f6d3d] shadow-xs mb-4">
                    <Icon name="science" className="text-[28px]" />
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#191c19]">
                    Đăng nhập hệ thống
                </h1>
                <p className="mt-2 text-sm text-[#717971]">
                    Hệ thống Quản lý Phòng thí nghiệm LabClass
                </p>
            </header>

            {/* Login Card */}
            <div className="w-full max-w-md bg-white rounded-3xl shadow-sm border border-[#c1c9be]/50 p-6 sm:p-8">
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
                    <div className="relative -mt-2.5 flex justify-center text-xs uppercase">
                        <span className="bg-white px-3 text-[#717971] font-medium">
                            hoặc đăng nhập bằng tài khoản
                        </span>
                    </div>
                </div>

                {/* Registration Success Banner */}
                {successMessage && !isSuccess && !generalError && (
                    <div
                        role="status"
                        aria-live="polite"
                        className="mb-6 flex items-center gap-3 p-3.5 rounded-2xl bg-[#d2f6dc] border border-[#0f6d3d]/30 text-[#00210d] text-sm animate-in fade-in duration-200"
                    >
                        <Icon name="check_circle" className="text-[#0f6d3d]" />
                        <span className="font-medium text-xs sm:text-sm">{successMessage}</span>
                    </div>
                )}

                {/* General Error Banner */}
                {generalError && (
                    <div
                        role="alert"
                        aria-live="polite"
                        className="mb-6 flex items-start gap-3 p-3.5 rounded-2xl bg-[#ffdad6] border border-[#ba1a1a]/30 text-[#410002] text-sm animate-in fade-in duration-200"
                    >
                        <Icon name="error" className="text-[#ba1a1a] mt-0.5" />
                        <div className="flex-1 leading-snug">
                            <span className="font-semibold block text-[#410002]">Đăng nhập không thành công</span>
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
                        <span className="font-medium text-xs sm:text-sm">Đăng nhập thành công! Đang chuyển hướng...</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                    {/* Username Input */}
                    <TextField
                        label="Tên đăng nhập *"
                        type="text"
                        value={username}
                        onChange={(e) => handleUsernameChange(e.target.value)}
                        placeholder="Nhập tên đăng nhập của bạn"
                        error={fieldErrors.username}
                        disabled={loading || isSuccess}
                        icon="person"
                    />

                    {/* Password Input */}
                    <TextField
                        label="Mật khẩu *"
                        type={showPassword ? "text" : "password"}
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
                            {loading ? "Đang đăng nhập..." : "Đăng nhập"}
                        </Button>
                    </div>
                </form>

                {/* Don't have an account link */}
                <div className="mt-6 pt-5 border-t border-[#c1c9be]/30 text-center text-sm text-[#717971]">
                    Chưa có tài khoản?{" "}
                    <Link
                        to="/signup"
                        className="font-medium text-[#0f6d3d] hover:underline transition-colors"
                    >
                        Đăng ký ngay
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

export default SignInPage;
