
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { toast } from "sonner";

import {
  useAuthForgotPassword,
  useAuthLogin,
  useAuthRegister,
  useAuthResendVerification,
} from "@/api/generated/endpoints/auth/auth";
import { getUsersMeQueryKey } from "@/api/generated/endpoints/users/users";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { useAuthStore } from "@/features/auth/stores/auth-store";
import { getUserFacingErrorMessage } from "@/lib/error-messages";
import {
  isStrongPassword,
  STRONG_PASSWORD_HINT,
  STRONG_PASSWORD_MIN_LENGTH,
} from "@/lib/password-policy";

type Props = {
  isOpen: boolean;
  onClose: () => void;
};

export default function LoginDialog({ isOpen, onClose }: Props) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [isResetEmailSent, setIsResetEmailSent] = useState(false);
  const [isVerificationEmailSent, setIsVerificationEmailSent] =
    useState(false);
  const [isVerificationRequired, setIsVerificationRequired] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const queryClient = useQueryClient();
  const forgotPasswordMutation = useAuthForgotPassword();
  const loginMutation = useAuthLogin();
  const registerMutation = useAuthRegister();
  const resendVerificationMutation = useAuthResendVerification();

  const isSubmitting =
    forgotPasswordMutation.isPending ||
    loginMutation.isPending ||
    registerMutation.isPending ||
    resendVerificationMutation.isPending;

  const resetForm = () => {
    setEmail("");
    setPassword("");
    setIsRegistering(false);
    setIsForgotPassword(false);
    setIsResetEmailSent(false);
    setIsVerificationEmailSent(false);
    setIsVerificationRequired(false);
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      resetForm();
      onClose();
    }
  };

  const handleForgotPassword = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    try {
      await forgotPasswordMutation.mutateAsync({
        data: { email: email.trim() },
      });
      setIsResetEmailSent(true);
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          "Không thể gửi email lúc này. Vui lòng thử lại.",
        ),
      );
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!email.trim() || !password) {
      toast.error("Vui lòng nhập email và mật khẩu.");
      return;
    }
    if (isRegistering && !isStrongPassword(password)) {
      toast.error(STRONG_PASSWORD_HINT);
      return;
    }

    if (isRegistering) {
      const request = registerMutation
        .mutateAsync({
          data: { email: email.trim(), password },
        })
        .then(() => {
          setIsVerificationEmailSent(true);
          setPassword("");
          return "Nếu email có thể đăng ký, hướng dẫn xác minh sẽ được gửi đến hộp thư.";
        });

      toast.promise(request, {
        loading: "Đang đăng ký...",
        success: (message) => message,
        error: (error) =>
          getUserFacingErrorMessage(
            error,
            "Không thể tạo tài khoản. Vui lòng thử lại.",
          ),
      });
      return;
    }

    const pendingRequest = loginMutation
      .mutateAsync({
        data: { email: email.trim(), password },
      })
      .catch((error: unknown) => {
        if (axios.isAxiosError(error) && error.response?.status === 403) {
          setIsVerificationRequired(true);
        }
        throw error;
      })
      .then(({ accessToken }) => {
        useAuthStore.getState().setAccessToken(accessToken);

        void queryClient.invalidateQueries({
          queryKey: getUsersMeQueryKey(),
        });

        resetForm();
        onClose();

        return "Đăng nhập thành công.";
      });

    toast.promise(pendingRequest, {
      loading: "Đang đăng nhập...",
      success: (message) => message,
      error: (error) =>
        getUserFacingErrorMessage(
          error,
          "Không thể đăng nhập. Vui lòng thử lại.",
        ),
    });
  };

  const handleResendVerification = () => {
    const request = resendVerificationMutation
      .mutateAsync({ data: { email: email.trim() } })
      .then(
        () =>
          "Nếu tài khoản cần xác minh, email hướng dẫn sẽ được gửi đến hộp thư. Nếu vừa yêu cầu gửi lại, hãy chờ một phút rồi thử lại.",
      );

    toast.promise(request, {
      loading: "Đang gửi email...",
      success: (message) => message,
      error: (error) =>
        getUserFacingErrorMessage(
          error,
          "Không thể gửi email lúc này. Vui lòng thử lại.",
        ),
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isForgotPassword
              ? "Quên mật khẩu"
              : isRegistering
                ? "Đăng ký tài khoản"
                : "Đăng nhập"}
          </DialogTitle>
        </DialogHeader>

        {isVerificationEmailSent ? (
          <div className="space-y-4 text-sm">
            <p className="text-muted-foreground">
              Nếu email <strong>{email.trim()}</strong> có thể đăng ký, hướng
              dẫn xác minh sẽ được gửi đến hộp thư. Vui lòng kiểm tra cả thư
              mục spam. Nếu vừa yêu cầu gửi lại email, hãy chờ một phút trước
              khi thử lại.
            </p>
            <Button
              className="w-full"
              type="button"
              disabled={isSubmitting}
              onClick={handleResendVerification}
            >
              {resendVerificationMutation.isPending
                ? "Đang gửi..."
                : "Gửi lại email xác minh"}
            </Button>
            <Button
              className="w-full"
              type="button"
              variant="outline"
              onClick={() => {
                setIsVerificationEmailSent(false);
                setIsRegistering(false);
              }}
            >
              Quay lại đăng nhập
            </Button>
          </div>
        ) : isForgotPassword ? (
          isResetEmailSent ? (
            <div className="space-y-4 text-sm">
              <p className="text-muted-foreground">
                Nếu email này đã đăng ký, hướng dẫn đặt lại mật khẩu sẽ được gửi
                đến hộp thư của bạn.
              </p>
              <Button
                className="w-full"
                type="button"
                onClick={() => {
                  setIsForgotPassword(false);
                  setIsResetEmailSent(false);
                }}
              >
                Quay lại đăng nhập
              </Button>
            </div>
          ) : (
            <form
              className="space-y-3 text-sm"
              onSubmit={handleForgotPassword}
            >
              <p className="text-muted-foreground">
                Nhập email tài khoản để nhận liên kết đặt lại mật khẩu.
              </p>
              <Input
                autoComplete="email"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setIsVerificationRequired(false);
                }}
                placeholder="Email"
                required
              />
              <Button
                className="w-full"
                type="submit"
                disabled={isSubmitting}
              >
                {forgotPasswordMutation.isPending
                  ? "Đang gửi..."
                  : "Gửi liên kết đặt lại mật khẩu"}
              </Button>
              <p className="text-center">
                <button
                  className="text-blue-600 hover:underline"
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setIsForgotPassword(false)}
                >
                  Quay lại đăng nhập
                </button>
              </p>
            </form>
          )
        ) : (
        <form className="space-y-3 text-sm" onSubmit={handleSubmit}>
          {isRegistering && (
            <>
              <div className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
                <p>
                  Chỉ khách hàng mới có thể tự đăng ký tài khoản.
                </p>
                <p className="mt-1">
                  Tài khoản nhân viên được cấp bởi quản trị viên.
                </p>
              </div>
            </>
          )}

          <Input
            autoComplete="email"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setIsVerificationRequired(false);
            }}
            placeholder="Email"
            required
          />

          <PasswordInput
            autoComplete={
              isRegistering ? "new-password" : "current-password"
            }
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Mật khẩu"
            minLength={isRegistering ? STRONG_PASSWORD_MIN_LENGTH : undefined}
            pattern={
              isRegistering
                ? "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{12,128}$"
                : undefined
            }
            required
          />

          {isRegistering && (
            <p className="text-xs text-muted-foreground">
              {STRONG_PASSWORD_HINT}
            </p>
          )}

          {!isRegistering && (
            <div className="text-right">
              <button
                className="text-blue-600 hover:underline"
                type="button"
                disabled={isSubmitting}
                onClick={() => setIsForgotPassword(true)}
              >
                Quên mật khẩu?
              </button>
            </div>
          )}

          {!isRegistering && isVerificationRequired && (
            <div className="space-y-2 rounded-md bg-muted p-3 text-sm">
              <p className="text-muted-foreground">
                Email của tài khoản chưa được xác minh. Hãy kiểm tra hộp thư
                hoặc gửi lại liên kết xác minh. Nếu vừa yêu cầu gửi lại, hãy
                chờ một phút trước khi thử lại.
              </p>
              <Button
                className="w-full"
                type="button"
                variant="outline"
                disabled={isSubmitting || !email.trim()}
                onClick={handleResendVerification}
              >
                {resendVerificationMutation.isPending
                  ? "Đang gửi..."
                  : "Gửi lại email xác minh"}
              </Button>
            </div>
          )}

          <Button
            className="w-full"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? "Đang xử lý..."
              : isRegistering
                ? "Đăng ký"
                : "Đăng nhập"}
          </Button>

          <p className="text-center">
            {isRegistering ? "Đã có tài khoản?" : "Chưa có tài khoản?"}{" "}
            <button
              className="text-blue-600 hover:underline"
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setIsRegistering((registering) => !registering);
                setIsVerificationRequired(false);
              }}
            >
              {isRegistering ? "Đăng nhập" : "Đăng ký"}
            </button>
          </p>
        </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
