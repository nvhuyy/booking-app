
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  useAuthLogin,
  useAuthRegister,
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
import { useAuthStore } from "@/features/auth/stores/auth-store";

type Props = {
  isOpen: boolean;
  onClose: () => void;
};

export default function LoginDialog({ isOpen, onClose }: Props) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const queryClient = useQueryClient();
  const loginMutation = useAuthLogin();
  const registerMutation = useAuthRegister();

  const isSubmitting =
    loginMutation.isPending || registerMutation.isPending;

  const resetForm = () => {
    setEmail("");
    setPassword("");
    setIsRegistering(false);
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      resetForm();
      onClose();
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!email.trim() || !password) {
      toast.error("Vui lòng nhập email và mật khẩu.");
      return;
    }

    const isRegister = isRegistering;

    const request = isRegister
      ? registerMutation.mutateAsync({
          data: { email: email.trim(), password },
        })
      : loginMutation.mutateAsync({
          data: { email: email.trim(), password },
        });

    const pendingRequest = request.then(({ accessToken }) => {
      useAuthStore.getState().setAccessToken(accessToken);

      void queryClient.invalidateQueries({
        queryKey: getUsersMeQueryKey(),
      });

      resetForm();
      onClose();

      return isRegister
        ? "Đăng ký thành công."
        : "Đăng nhập thành công.";
    });

    toast.promise(pendingRequest, {
      loading: isRegister ? "Đang đăng ký..." : "Đang đăng nhập...",
      success: (message) => message,
      error: (error) =>
        error instanceof Error
          ? error.message || "Đã xảy ra lỗi. Vui lòng thử lại."
          : isRegister
            ? "Đăng ký thất bại. Vui lòng thử lại."
            : "Đăng nhập thất bại. Vui lòng thử lại.",
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isRegistering ? "Đăng ký tài khoản" : "Đăng nhập"}
          </DialogTitle>
        </DialogHeader>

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
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email"
            required
          />

          <Input
            autoComplete={
              isRegistering ? "new-password" : "current-password"
            }
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Mật khẩu"
            minLength={isRegistering ? 12 : undefined}
            required
          />

          {/* {isRegistering && (
            <p className="text-muted-foreground">
              Mật khẩu cần ít nhất 12 ký tự, gồm chữ hoa, chữ thường và số.
            </p>
          )} */}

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
              onClick={() =>
                setIsRegistering((registering) => !registering)
              }
            >
              {isRegistering ? "Đăng nhập" : "Đăng ký"}
            </button>
          </p>
        </form>
      </DialogContent>
    </Dialog>
  );
}
