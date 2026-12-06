import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { AuthApi } from "../api/AuthApi";
import type { UserProfile } from "../types/AuthType";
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
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
}

interface ProfileFormsProps {
  user: UserProfile | null;
  updateUser: (updatedUser: UserProfile) => void;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
}

function ProfileForms({ user, updateUser, onShowToast }: ProfileFormsProps) {
  const [displayName, setDisplayName] = useState(user?.display_name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  const [otpCode, setOtpCode] = useState("");
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [codeSent, setCodeSent] = useState(false);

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

  const isOAuth = user?.provider && user.provider !== "INTERNAL";

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      onShowToast("Tên hiển thị không được để trống", "error");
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
      onShowToast(
        error?.message || "Không thể cập nhật thông tin tài khoản",
        "error"
      );
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleSendVerificationCode = async () => {
    if (isOAuth) {
      onShowToast("Tài khoản liên kết không hỗ trợ gửi mã xác thực", "info");
      return;
    }
    if (!email.trim()) {
      onShowToast("Vui lòng cung cấp email trước khi xác thực", "error");
      return;
    }

    try {
      setIsSendingCode(true);
      await AuthApi.sendEmailVerification({ email: email.trim() });
      setCodeSent(true);
      setCountdown(60);
      onShowToast(
        "Mã xác thực đã được gửi! Vui lòng kiểm tra email của bạn."
      );
    } catch (err: unknown) {
      const error = err as { message?: string };
      onShowToast(error?.message || "Không thể gửi mã xác thực", "error");
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode.trim()) {
      onShowToast("Vui lòng nhập mã xác thực OTP", "error");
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
        error?.message || "Mã xác thực không hợp lệ hoặc đã hết hạn",
        "error"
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

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Basic Info */}
        <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 shadow-2xs space-y-5">
          <div className="flex items-center gap-3 pb-3 border-b border-[var(--color-border)]">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
              <Icon name="person" size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--color-ink)]">
                Thông tin cơ bản
              </h2>
              <p className="text-xs text-[var(--color-ink-muted)]">
                Thay đổi tên hiển thị và địa chỉ email
              </p>
            </div>
          </div>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <TextField
              label="Tên đăng nhập (Username)"
              disabled
              spellCheck={false}
              value={user?.username || ""}
              supportingText="Tên đăng nhập là định danh cố định không thể thay đổi"
              icon="person"
            />

            <TextField
              label="Tên hiển thị"
              required
              autoComplete="name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Nhập tên hiển thị…"
              icon="badge"
            />

            <TextField
              label="Địa chỉ Email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              inputMode="email"
              disabled={Boolean(isOAuth)}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@example.com"
              supportingText={
                isOAuth
                  ? `Tài khoản qua ${user?.provider} không thể thay đổi email.`
                  : email !== user?.email
                  ? "Thay đổi email yêu cầu bạn xác thực lại địa chỉ mới này."
                  : undefined
              }
              icon="email"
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
        <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 shadow-2xs space-y-5">
          <div className="flex items-center gap-3 pb-3 border-b border-[var(--color-border)]">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
              <Icon name="verified_user" size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--color-ink)]">
                Xác thực Email
              </h2>
              <p className="text-xs text-[var(--color-ink-muted)]">
                Xác nhận quyền sở hữu email để nhận thông báo và bảo mật
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--color-ink-muted)] shrink-0">
                  Email cần xác thực:
                </span>
                <span className="font-semibold text-[var(--color-ink)] overflow-wrap-anywhere text-right">
                  {user?.email || "Chưa có email"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--color-ink-muted)]">
                  Trạng thái xác thực:
                </span>
                {user?.email_verified ? (
                  <Badge tone="success" icon="check_circle">
                    Đã xác thực
                  </Badge>
                ) : (
                  <Badge tone="danger" icon="error">
                    Chưa xác thực
                  </Badge>
                )}
              </div>
            </div>

            {user?.email_verified ? (
              <div className="rounded-xl border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-5 text-center space-y-2">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-surface)] text-[var(--color-brand)] border border-[var(--color-success-border)]">
                  <Icon name="check" size={18} />
                </div>
                <p className="text-sm font-semibold text-[var(--color-success-ink)]">
                  Email của bạn đã được xác thực an toàn
                </p>
                <p className="text-xs text-[var(--color-ink-secondary)] leading-relaxed">
                  {isOAuth
                    ? `Địa chỉ email được liên kết và đồng bộ trực tiếp từ tài khoản ${user?.provider}.`
                    : "Nếu bạn thay đổi địa chỉ email ở mục bên cạnh, hệ thống sẽ chuyển sang trạng thái chờ xác thực lại."}
                </p>
              </div>
            ) : isOAuth ? (
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-4 text-center space-y-1">
                <p className="text-sm font-semibold text-[var(--color-ink)]">
                  Tài khoản liên kết {user?.provider}
                </p>
                <p className="text-xs text-[var(--color-ink-muted)]">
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
                  className="w-full"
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
                    className="space-y-3 pt-3 border-t border-[var(--color-border)]"
                  >
                    <TextField
                      label="Mã OTP 6 chữ số"
                      inputMode="numeric"
                      spellCheck={false}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="VD: 123456…"
                      maxLength={10}
                      supportingText="Mã xác thực có hiệu lực trong vòng 15 phút."
                      icon="pin"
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
      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex items-center gap-3 pb-3 border-b border-[var(--color-border)]">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
            <Icon name="lock" size={18} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[var(--color-ink)]">
              Bảo mật & Mật khẩu
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Thay đổi mật khẩu đăng nhập tài khoản
            </p>
          </div>
        </div>

        {isOAuth ? (
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-4 text-sm text-[var(--color-ink-secondary)] flex items-start gap-3">
            <Icon
              name="info"
              size={18}
              className="text-[var(--color-brand)] shrink-0 mt-0.5"
            />
            <div>
              <p className="font-semibold text-[var(--color-ink)]">
                Tài khoản liên kết bên ngoài ({user?.provider})
              </p>
              <p className="text-xs text-[var(--color-ink-muted)] mt-1 leading-relaxed">
                Tài khoản này được xác thực trực tiếp qua dịch vụ {user?.provider}. Bạn không cần thiết lập mật khẩu riêng cho hệ thống HikariLab.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleChangePassword} className="space-y-4 max-w-xl">
            {passwordError && (
              <div
                role="alert"
                className="rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-3 text-xs font-medium text-[var(--color-danger-ink)]"
              >
                {passwordError}
              </div>
            )}

            <TextField
              label="Mật khẩu hiện tại"
              type={showOldPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              placeholder="Nhập mật khẩu cũ…"
              icon="lock"
              trailingElement={
                <IconButton
                  type="button"
                  size="sm"
                  icon={showOldPassword ? "visibility_off" : "visibility"}
                  onClick={() => setShowOldPassword((prev) => !prev)}
                  ariaLabel={
                    showOldPassword ? "Ẩn mật khẩu cũ" : "Hiển thị mật khẩu cũ"
                  }
                />
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextField
                label="Mật khẩu mới"
                type={showNewPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Ít nhất 6 ký tự…"
                icon="lock_reset"
                trailingElement={
                  <IconButton
                    type="button"
                    size="sm"
                    icon={showNewPassword ? "visibility_off" : "visibility"}
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    ariaLabel={
                      showNewPassword
                        ? "Ẩn mật khẩu mới"
                        : "Hiển thị mật khẩu mới"
                    }
                  />
                }
              />

              <TextField
                label="Xác nhận mật khẩu mới"
                type={showConfirmPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu…"
                icon="lock_reset"
                trailingElement={
                  <IconButton
                    type="button"
                    size="sm"
                    icon={showConfirmPassword ? "visibility_off" : "visibility"}
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    ariaLabel={
                      showConfirmPassword
                        ? "Ẩn mật khẩu xác nhận"
                        : "Hiển thị mật khẩu xác nhận"
                    }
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
    </>
  );
}

export function ProfileView({ onBack, onShowToast }: ProfileViewProps) {
  const { user, updateUser } = useAuth();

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

  const displayName = user?.display_name || user?.username || "Người dùng";

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--color-ink)]">
            Quản lý tài khoản cá nhân
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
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
      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <Avatar
            src={user?.avatar_url}
            name={displayName}
            size="xl"
            rounded="lg"
          />
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-[var(--color-ink)] break-words">
                {displayName}
              </h2>
              <Badge tone="brand" mono>
                @{user?.username}
              </Badge>
              <Badge tone="neutral">
                {user?.provider === "GOOGLE"
                  ? "Google OAuth"
                  : user?.provider === "MEZON"
                  ? "Mezon OAuth"
                  : "Tài khoản hệ thống"}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--color-ink-secondary)]">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Icon
                  name="mail"
                  size={15}
                  className="text-[var(--color-ink-muted)] shrink-0"
                />
                <span className="overflow-wrap-anywhere">
                  {user?.email || "Chưa thiết lập email"}
                </span>
              </span>
              {user?.email &&
                (user.email_verified ? (
                  <Badge tone="success" icon="check_circle">
                    Đã xác thực
                  </Badge>
                ) : (
                  <Badge tone="danger" icon="error">
                    Chưa xác thực
                  </Badge>
                ))}
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Icon
                  name="calendar_today"
                  size={15}
                  className="text-[var(--color-ink-muted)] shrink-0"
                />
                <span>Tham gia: {formatDate(user?.joined_at)}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <ProfileForms
        key={`${user?.id ?? "anon"}-${user?.display_name ?? ""}-${user?.email ?? ""}`}
        user={user}
        updateUser={updateUser}
        onShowToast={onShowToast}
      />
    </div>
  );
}
