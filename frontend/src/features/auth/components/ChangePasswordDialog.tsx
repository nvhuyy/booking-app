import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { useAuthChangePassword } from "@/api/generated/endpoints/auth/auth";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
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

export default function ChangePasswordDialog({ isOpen, onClose }: Props) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const changePasswordMutation = useAuthChangePassword();

  const resetForm = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmNewPassword("");
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      resetForm();
      onClose();
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (newPassword !== confirmNewPassword) {
      toast.error("Mật khẩu xác nhận không khớp.");
      return;
    }
    if (!isStrongPassword(newPassword)) {
      toast.error(STRONG_PASSWORD_HINT);
      return;
    }

    try {
      await changePasswordMutation.mutateAsync({
        data: { currentPassword, newPassword },
      });
      toast.success("Đổi mật khẩu thành công.");
      resetForm();
      onClose();
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          "Không thể đổi mật khẩu lúc này. Vui lòng thử lại.",
        ),
      );
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Đổi mật khẩu</DialogTitle>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="current-password">Mật khẩu hiện tại</Label>
            <PasswordInput
              id="current-password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              maxLength={128}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="new-password">Mật khẩu mới</Label>
            <PasswordInput
              id="new-password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              minLength={STRONG_PASSWORD_MIN_LENGTH}
              pattern="^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{12,128}$"
              maxLength={128}
              required
            />
            <p className="text-xs text-muted-foreground">
              {STRONG_PASSWORD_HINT}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirm-new-password">
              Xác nhận mật khẩu mới
            </Label>
            <PasswordInput
              id="confirm-new-password"
              autoComplete="new-password"
              value={confirmNewPassword}
              onChange={(event) => setConfirmNewPassword(event.target.value)}
              maxLength={128}
              required
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={changePasswordMutation.isPending}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={changePasswordMutation.isPending}>
              {changePasswordMutation.isPending
                ? "Đang cập nhật..."
                : "Đổi mật khẩu"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
