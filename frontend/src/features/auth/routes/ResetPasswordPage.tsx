import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";

import { useAuthResetPassword } from "@/api/generated/endpoints/auth/auth";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { getUserFacingErrorMessage } from "@/lib/error-messages";
import {
  isStrongPassword,
  STRONG_PASSWORD_HINT,
  STRONG_PASSWORD_MIN_LENGTH,
} from "@/lib/password-policy";

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isComplete, setIsComplete] = useState(false);
  const navigate = useNavigate();
  const resetPasswordMutation = useAuthResetPassword();
  const token = searchParams.get("token");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!token) {
      toast.error("Liên kết đặt lại mật khẩu không hợp lệ.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp.");
      return;
    }
    if (!isStrongPassword(password)) {
      toast.error(STRONG_PASSWORD_HINT);
      return;
    }

    try {
      await resetPasswordMutation.mutateAsync({
        data: { token, newPassword: password },
      });
      setIsComplete(true);
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.",
        ),
      );
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-lg border bg-white p-6 shadow-sm">
      {isComplete ? (
        <div className="space-y-4 text-center">
          <h1 className="text-xl font-semibold">Đặt lại mật khẩu thành công</h1>
          <p className="text-sm text-muted-foreground">
            Bạn có thể đăng nhập bằng mật khẩu mới.
          </p>
          <Button className="w-full" onClick={() => navigate("/")}>
            Về trang chủ
          </Button>
        </div>
      ) : !token ? (
        <div className="space-y-4 text-center">
          <h1 className="text-xl font-semibold">Liên kết không hợp lệ</h1>
          <p className="text-sm text-muted-foreground">
            Hãy yêu cầu một email đặt lại mật khẩu mới.
          </p>
          <Button asChild className="w-full">
            <Link to="/">Về trang chủ</Link>
          </Button>
        </div>
      ) : (
        <>
          <h1 className="mb-5 text-xl font-semibold">Tạo mật khẩu mới</h1>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-1.5">
              <Label htmlFor="reset-password">Mật khẩu mới</Label>
              <PasswordInput
                id="reset-password"
                autoComplete="new-password"
                maxLength={128}
                minLength={STRONG_PASSWORD_MIN_LENGTH}
                pattern="^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,128}$"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <p className="text-xs text-muted-foreground">
                {STRONG_PASSWORD_HINT}
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-reset-password">
                Xác nhận mật khẩu mới
              </Label>
              <PasswordInput
                id="confirm-reset-password"
                autoComplete="new-password"
                maxLength={128}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
              />
            </div>
            <Button
              className="w-full"
              type="submit"
              disabled={resetPasswordMutation.isPending}
            >
              {resetPasswordMutation.isPending
                ? "Đang cập nhật..."
                : "Đặt lại mật khẩu"}
            </Button>
          </form>
        </>
      )}
    </div>
  );
}
