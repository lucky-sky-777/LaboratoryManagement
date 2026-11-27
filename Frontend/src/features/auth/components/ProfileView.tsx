import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { AuthApi } from "../api/AuthApi";
import { formatLongDate } from "../../../utils/formatters";
import {
  Avatar,
  Badge,
  Button,
  Icon,
  IconButton,
  TextField,
} from "../../../components/ui";

interface ProfileViewProps {
  onBack?: () => void;
  onShowToast: (message: string) => void;
}

export function ProfileView({ onBack, onShowToast }: ProfileViewProps) {
  const { user, updateUser } = useAuth();

  // Sync draft fields when user object reference updates (without setState inside useEffect)
  const [trackedUser, setTrackedUser] = useState(user);
  const [displayName, setDisplayName] = useState(user?.display_name || "");
  const [email, setEmail] = useState(user?.email || "");

  if (user !== trackedUser) {
    setTrackedUser(user);
    setDisplayName(user?.display_name || "");
    setEmail(user?.email || "");
  }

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
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const isOAuth = Boolean(user?.provider && user.provider !== "INTERNAL");

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      onShowToast("Tên hiển thị không được để trống.");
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
        onShowToast("Cập nhật thông tin tài khoản thành công.");
      }
    } catch (err: unknown) {
      const error = err as { message?: string };
      onShowToast(error?.message || "Không thể cập nhật thông tin tài khoản.");
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleSendVerificationCode = async () => {
    if (isOAuth) {
      onShowToast("Tài khoản liên kết không hỗ trợ gửi mã xác thực.");
      return;
    }
    if (!email.trim()) {
      onShowToast("Vui lòng cung cấp email trước khi xác thực.");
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
      onShowToast(error?.message || "Không thể gửi mã xác thực.");
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode.trim()) {
      onShowToast("Vui lòng nhập mã xác thực OTP.");
      return;
    }

    try {
      setIsVerifyingCode(true);
      const res = await AuthApi.verifyEmail({ code: otpCode.trim() });
      if (res.data) {
        updateUser(res.data);
        onShowToast("Xác thực email thành công.");
        setCodeSent(false);
        setOtpCode("");
      }
    } catch (err: unknown) {
      const error = err as { message?: string };
      onShowToast(error?.message || "Mã xác thực không hợp lệ hoặc đã hết hạn.");
    } finally {
      setIsVerifyingCode(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (newPassword.length < 6) {
      setPasswordError("Mật khẩu mới phải có tối thiểu 6 ký tự.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Mật khẩu xác nhận không khớp với mật khẩu mới.");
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
      onShowToast("Đổi mật khẩu thành công.");
    } catch (err: unknown) {
      const error = err as { message?: string };
      setPasswordError(error?.message || "Không thể đổi mật khẩu.");
    } finally {
      setIsChangingPassword(false);
    }
  };

  const fullName = displayName || user?.username || "Người dùng";

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink">
            Quản lý tài khoản cá nhân
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
            Xem và cập nhật thông tin định danh, email xác thực và bảo mật tài khoản.
          </p>
        </div>
        {onBack && (
          <Button variant="outlined" size="sm" icon="arrow_back" onClick={onBack}>
            Quay lại
          </Button>
        )}
      </div>

      {/* User Overview Card */}
      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)]">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <Avatar
            src={user?.avatar_url}
            name={fullName}
            size="xl"
            rounded="xl"
          />
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-ink truncate">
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
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-secondary">
              <span className="flex items-center gap-1.5 min-w-0 [overflow-wrap:anywhere]">
                <Icon name="mail" size={16} className="text-ink-muted shrink-0" />
                <span>{user?.email || "Chưa thiết lập email"}</span>
              </span>
              {user?.email && (
                <Badge
                  variant={user.email_verified ? "success" : "danger"}
                  icon={user.email_verified ? "check_circle" : "error"}
                  size="sm"
                >
                  {user.email_verified ? "Đã xác thực" : "Chưa xác thực"}
                </Badge>
              )}
              <span className="flex items-center gap-1.5 tabular-nums">
                <Icon name="calendar_today" size={16} className="text-ink-muted shrink-0" />
                <span>Tham gia: {formatLongDate(user?.joined_at)}</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Basic Info */}
        <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-5">
          <div className="flex items-center gap-3 pb-3 border-b border-border">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Icon name="person" size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">Thông tin cơ bản</h3>
              <p className="text-xs text-ink-muted">
                Thay đổi tên hiển thị và địa chỉ email
              </p>
            </div>
          </div>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <TextField
              label="Tên đăng nhập (Username)"
              disabled
              value={user?.username || ""}
              supportingText="Tên đăng nhập là định danh cố định không thể thay đổi."
              icon="person"
            />

            <TextField
              label="Tên hiển thị"
              required
              name="display_name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Nhập tên hiển thị…"
              icon="badge"
              autoComplete="name"
            />

            <TextField
              label="Địa chỉ Email"
              name="email"
              type="email"
              disabled={isOAuth}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@example.com…"
              supportingText={
                isOAuth
                  ? `Tài khoản qua ${user?.provider} không thể thay đổi email.`
                  : email !== user?.email
                  ? "Thay đổi email yêu cầu xác thực lại địa chỉ mới này."
                  : undefined
              }
              icon="email"
              autoComplete="email"
              spellCheck={false}
            />

            <div className="pt-1">
              <Button
                type="submit"
                variant="filled"
                loading={isUpdatingProfile}
                disabled={isUpdatingProfile}
                className="w-full"
              >
                {isUpdatingProfile ? "Đang lưu…" : "Lưu thay đổi thông tin"}
              </Button>
            </div>
          </form>
        </section>

        {/* Card 2: Email Verification */}
        <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-5">
          <div className="flex items-center gap-3 pb-3 border-b border-border">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Icon name="verified_user" size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">Xác thực Email</h3>
              <p className="text-xs text-ink-muted">
                Xác nhận quyền sở hữu email để nhận thông báo hệ thống
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-surface-subtle/60 p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-secondary shrink-0">Email cần xác thực:</span>
                <span className="font-semibold text-ink truncate [overflow-wrap:anywhere]">
                  {user?.email || "Chưa có email"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-secondary">Trạng thái:</span>
                <Badge
                  variant={user?.email_verified ? "success" : "danger"}
                  dot
                  size="sm"
                >
                  {user?.email_verified ? "Đã xác thực thành công" : "Chưa xác thực"}
                </Badge>
              </div>
            </div>

            {user?.email_verified ? (
              <div className="rounded-xl bg-success-soft/60 border border-success/20 p-5 text-center space-y-2">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-success-soft text-success">
                  <Icon name="check" size={20} />
                </div>
                <p className="text-sm font-semibold text-success-ink">
                  Email của bạn đã được xác thực an toàn
                </p>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  {isOAuth
                    ? `Địa chỉ email được đồng bộ trực tiếp từ tài khoản ${user?.provider}.`
                    : "Nếu bạn thay đổi email ở biểu mẫu bên cạnh, hệ thống sẽ chuyển sang trạng thái chờ xác thực lại."}
                </p>
              </div>
            ) : isOAuth ? (
              <div className="rounded-xl bg-surface-subtle border border-border p-4 text-center space-y-1">
                <p className="text-sm font-semibold text-ink">
                  Tài khoản liên kết {user?.provider}
                </p>
                <p className="text-xs text-ink-muted">
                  Email được quản lý bởi {user?.provider} và không cần xác thực thủ công.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <Button
                  type="button"
                  variant="tonal"
                  icon="send"
                  loading={isSendingCode}
                  disabled={isSendingCode || countdown > 0 || !user?.email}
                  onClick={handleSendVerificationCode}
                  className="w-full tabular-nums"
                >
                  {isSendingCode
                    ? "Đang gửi mã…"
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
                      placeholder="VD: 123456…"
                      maxLength={10}
                      supportingText="Mã xác thực có hiệu lực trong vòng 15 phút."
                      icon="pin"
                      inputMode="numeric"
                      spellCheck={false}
                    />
                    <Button
                      type="submit"
                      variant="filled"
                      loading={isVerifyingCode}
                      disabled={isVerifyingCode || !otpCode.trim()}
                      className="w-full"
                    >
                      {isVerifyingCode ? "Đang xác nhận…" : "Xác nhận mã"}
                    </Button>
                  </form>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Card 3: Password & Security */}
      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-5">
        <div className="flex items-center gap-3 pb-3 border-b border-border">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Icon name="lock" size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-ink">Bảo mật & Mật khẩu</h3>
            <p className="text-xs text-ink-muted">
              Thay đổi mật khẩu đăng nhập tài khoản
            </p>
          </div>
        </div>

        {isOAuth ? (
          <div className="rounded-xl bg-surface-subtle border border-border p-4 text-sm text-ink-secondary flex items-start gap-3">
            <Icon name="info" size={18} className="text-primary shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-ink">
                Tài khoản liên kết bên ngoài ({user?.provider})
              </p>
              <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                Tài khoản này được xác thực trực tiếp qua dịch vụ {user?.provider}. Bạn không cần thiết lập mật khẩu riêng cho hệ thống LabClass.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleChangePassword} className="space-y-4 max-w-xl">
            {passwordError && (
              <div
                role="alert"
                className="rounded-xl bg-danger-soft border border-danger/25 p-3 text-xs font-medium text-danger-ink flex items-center gap-2"
              >
                <Icon name="error" size={16} className="text-danger shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}

            <TextField
              label="Mật khẩu hiện tại"
              name="current-password"
              type={showOldPassword ? "text" : "password"}
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              placeholder="Nhập mật khẩu hiện tại…"
              icon="lock"
              autoComplete="current-password"
              trailingElement={
                <IconButton
                  size="sm"
                  icon={showOldPassword ? "visibility_off" : "visibility"}
                  onClick={() => setShowOldPassword((prev) => !prev)}
                  ariaLabel={showOldPassword ? "Ẩn mật khẩu" : "Hiển thị mật khẩu"}
                />
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextField
                label="Mật khẩu mới"
                name="new-password"
                type={showNewPassword ? "text" : "password"}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Ít nhất 6 ký tự…"
                icon="lock_reset"
                autoComplete="new-password"
                trailingElement={
                  <IconButton
                    size="sm"
                    icon={showNewPassword ? "visibility_off" : "visibility"}
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    ariaLabel={showNewPassword ? "Ẩn mật khẩu" : "Hiển thị mật khẩu"}
                  />
                }
              />

              <TextField
                label="Xác nhận mật khẩu mới"
                name="confirm-new-password"
                type={showConfirmPassword ? "text" : "password"}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu…"
                icon="lock_reset"
                autoComplete="new-password"
                trailingElement={
                  <IconButton
                    size="sm"
                    icon={showConfirmPassword ? "visibility_off" : "visibility"}
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    ariaLabel={showConfirmPassword ? "Ẩn mật khẩu" : "Hiển thị mật khẩu"}
                  />
                }
              />
            </div>

            <div className="pt-1">
              <Button
                type="submit"
                variant="filled"
                loading={isChangingPassword}
                disabled={isChangingPassword}
              >
                {isChangingPassword ? "Đang cập nhật…" : "Đổi mật khẩu"}
              </Button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
