/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { AuthApi } from "../api/AuthApi";
import {
  Alert,
  Badge,
  Button,
  Icon,
  TextField,
} from "../../../components/ui";

interface ProfileViewProps {
  onBack?: () => void;
  onShowToast: (message: string) => void;
}

export function ProfileView({ onBack, onShowToast }: ProfileViewProps) {
  const { user, updateUser } = useAuth();

  // Profile Edit State
  const [displayName, setDisplayName] = useState(user?.display_name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // Email Verification State
  const [otpCode, setOtpCode] = useState("");
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [codeSent, setCodeSent] = useState(false);

  // Password Change State
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setDisplayName(user.display_name || "");
      setEmail(user.email || "");
    }
  }, [user]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const initials = (displayName || user?.username || "U")
    .split(" ")
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  const isOAuth = user?.provider && user.provider !== "INTERNAL";

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      onShowToast("Tên hiển thị không được để trống");
      return;
    }

    try {
      setIsUpdatingProfile(true);
      const res = await AuthApi.updateProfile({
        display_name: displayName.trim(),
        email: isOAuth ? undefined : email.trim() || undefined,
      });

      if (res.data) {
        updateUser(res.data);
        onShowToast("Cập nhật thông tin tài khoản thành công!");
      }
    } catch (err: unknown) {
      const error = err as { message?: string };
      onShowToast(error?.message || "Không thể cập nhật thông tin tài khoản");
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleSendVerificationCode = async () => {
    if (isOAuth) {
      onShowToast("Tài khoản liên kết không hỗ trợ gửi mã xác thực");
      return;
    }
    if (!email.trim()) {
      onShowToast("Vui lòng cung cấp email trước khi xác thực");
      return;
    }

    try {
      setIsSendingCode(true);
      await AuthApi.sendEmailVerification({ email: email.trim() });
      setCodeSent(true);
      setCountdown(60);
      onShowToast("Mã xác thực đã được gửi! Vui lòng kiểm tra email của bạn.");
    } catch (err: unknown) {
      const error = err as { message?: string };
      onShowToast(error?.message || "Không thể gửi mã xác thực");
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode.trim()) {
      onShowToast("Vui lòng nhập mã xác thực OTP");
      return;
    }

    try {
      setIsVerifyingCode(true);
      const res = await AuthApi.verifyEmail({ code: otpCode.trim() });
      if (res.data) {
        updateUser(res.data);
        onShowToast("Xác thực email thành công!");
        setCodeSent(false);
        setOtpCode("");
      }
    } catch (err: unknown) {
      const error = err as { message?: string };
      onShowToast(
        error?.message || "Mã xác thực không hợp lệ hoặc đã hết hạn"
      );
    } finally {
      setIsVerifyingCode(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (newPassword.length < 6) {
      setPasswordError("Mật khẩu mới phải có tối thiểu 6 ký tự");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Mật khẩu xác nhận không khớp với mật khẩu mới");
      return;
    }

    try {
      setIsChangingPassword(true);
      await AuthApi.changePassword({
        old_password: oldPassword,
        new_password: newPassword,
      });
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      onShowToast("Đổi mật khẩu thành công!");
    } catch (err: unknown) {
      const error = err as { message?: string };
      setPasswordError(error?.message || "Không thể đổi mật khẩu");
    } finally {
      setIsChangingPassword(false);
    }
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return "Không xác định";
    try {
      return new Date(isoString).toLocaleDateString("vi-VN", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Quản lý tài khoản cá nhân
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Xem và cập nhật thông tin định danh, email và bảo mật tài khoản
          </p>
        </div>
        {onBack && (
          <Button
            variant="outlined"
            size="sm"
            icon="arrow_back"
            onClick={onBack}
          >
            Quay lại
          </Button>
        )}
      </div>

      {/* User Overview Card */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-2xl font-bold text-on-primary shadow-sm">
            {initials}
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-foreground truncate">
                {user?.display_name || user?.username}
              </h2>
              <Badge variant="primary">@{user?.username}</Badge>
              <Badge variant="neutral">
                {user?.provider === "GOOGLE"
                  ? "Google OAuth"
                  : user?.provider === "MEZON"
                  ? "Mezon OAuth"
                  : "Tài khoản hệ thống"}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Icon name="mail" size={16} className="text-subtle-foreground" />
                {user?.email || "Chưa thiết lập email"}
              </span>
              {user?.email &&
                (user.email_verified ? (
                  <Badge variant="success" icon="check_circle">
                    Đã xác thực
                  </Badge>
                ) : (
                  <Badge variant="danger" icon="error">
                    Chưa xác thực
                  </Badge>
                ))}
              <span className="flex items-center gap-1.5">
                <Icon
                  name="calendar_today"
                  size={16}
                  className="text-subtle-foreground"
                />
                Tham gia: {formatDate(user?.joined_at)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Change Display Name & Email */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-3 pb-3 border-b border-border">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Icon name="person" size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">
                Thông tin cơ bản
              </h3>
              <p className="text-xs text-subtle-foreground">
                Thay đổi tên hiển thị và địa chỉ email
              </p>
            </div>
          </div>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <TextField
              label="Tên đăng nhập (Username)"
              disabled
              value={user?.username || ""}
              supportingText="Tên đăng nhập là định danh cố định không thể thay đổi"
              icon="person"
            />

            <TextField
              label="Tên hiển thị"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Nhập tên hiển thị..."
              icon="badge"
            />

            <TextField
              label="Địa chỉ Email"
              type="email"
              disabled={Boolean(isOAuth)}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@example.com"
              supportingText={
                isOAuth
                  ? `Tài khoản qua ${user?.provider} không thể thay đổi email.`
                  : email !== user?.email
                  ? "* Thay đổi email yêu cầu bạn xác thực lại địa chỉ mới này."
                  : undefined
              }
              icon="email"
            />

            <div className="pt-2">
              <Button
                type="submit"
                variant="filled"
                loading={isUpdatingProfile}
                disabled={isUpdatingProfile}
                className="w-full"
              >
                Lưu thay đổi thông tin
              </Button>
            </div>
          </form>
        </div>

        {/* Card 2: Email Verification */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-3 pb-3 border-b border-border">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Icon name="verified_user" size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">
                Xác thực Email
              </h3>
              <p className="text-xs text-subtle-foreground">
                Xác nhận quyền sở hữu email để nhận thông báo và bảo mật
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-muted/50 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                  Email cần xác thực:
                </span>
                <span className="text-xs font-semibold text-foreground truncate">
                  {user?.email || "Chưa có email"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                  Trạng thái xác thực:
                </span>
                {user?.email_verified ? (
                  <Badge variant="success" dot>
                    Đã xác thực thành công
                  </Badge>
                ) : (
                  <Badge variant="danger" dot>
                    Chưa xác thực
                  </Badge>
                )}
              </div>
            </div>

            {user?.email_verified ? (
              <Alert variant="success" title="Email của bạn đã được xác thực an toàn">
                {isOAuth
                  ? `Địa chỉ email được liên kết và đồng bộ trực tiếp từ tài khoản ${user?.provider}.`
                  : "Nếu bạn thay đổi địa chỉ email ở ô bên trái, hệ thống sẽ tự động chuyển sang trạng thái chờ xác thực lại."}
              </Alert>
            ) : isOAuth ? (
              <Alert variant="info" title={`Tài khoản liên kết ${user?.provider}`}>
                Email được quản lý bởi {user?.provider} và không cần xác thực thủ
                công.
              </Alert>
            ) : (
              <div className="space-y-4">
                <Button
                  type="button"
                  variant="tonal"
                  icon="send"
                  loading={isSendingCode}
                  disabled={isSendingCode || countdown > 0 || !user?.email}
                  onClick={handleSendVerificationCode}
                  className="w-full"
                >
                  {isSendingCode
                    ? "Đang gửi mã..."
                    : countdown > 0
                    ? `Gửi lại sau (${countdown}s)`
                    : "Gửi mã xác thực qua Email"}
                </Button>

                {codeSent && (
                  <form
                    onSubmit={handleVerifyCode}
                    className="space-y-3 pt-3 border-t border-border"
                  >
                    <TextField
                      label="Mã OTP 6 chữ số"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="VD: 123456"
                      maxLength={10}
                      supportingText="Mã xác thực có hiệu lực trong vòng 15 phút."
                      icon="pin"
                    />
                    <div className="pt-1">
                      <Button
                        type="submit"
                        variant="filled"
                        loading={isVerifyingCode}
                        disabled={isVerifyingCode || !otpCode.trim()}
                        className="w-full"
                      >
                        Xác nhận mã
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Card 3: Password & Security */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-3 pb-3 border-b border-border">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Icon name="lock" size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">
              Bảo mật & Mật khẩu
            </h3>
            <p className="text-xs text-subtle-foreground">
              Thay đổi mật khẩu đăng nhập tài khoản
            </p>
          </div>
        </div>

        {isOAuth ? (
          <Alert
            variant="info"
            title={`Tài khoản liên kết bên ngoài (${user?.provider})`}
          >
            Tài khoản này được xác thực trực tiếp qua dịch vụ {user?.provider}.
            Bạn không cần thiết lập mật khẩu riêng cho hệ thống Laboratory
            Management.
          </Alert>
        ) : (
          <form onSubmit={handleChangePassword} className="space-y-4 max-w-xl">
            {passwordError && <Alert variant="error">{passwordError}</Alert>}

            <TextField
              label="Mật khẩu hiện tại"
              type="password"
              required
              autoComplete="current-password"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              placeholder="Nhập mật khẩu cũ..."
              icon="lock"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextField
                label="Mật khẩu mới"
                type="password"
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Ít nhất 6 ký tự..."
                icon="lock_reset"
              />

              <TextField
                label="Xác nhận mật khẩu mới"
                type="password"
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu..."
                icon="lock_reset"
              />
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="filled"
                loading={isChangingPassword}
                disabled={isChangingPassword}
              >
                Đổi mật khẩu
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
