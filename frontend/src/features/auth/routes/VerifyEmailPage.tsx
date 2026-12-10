import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";

import { useAuthVerifyEmail } from "@/api/generated/endpoints/auth/auth";
import { Button } from "@/components/ui/button";
import { getUserFacingErrorMessage } from "@/lib/error-messages";

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const [hasFailed, setHasFailed] = useState(false);
  const navigate = useNavigate();
  const { mutateAsync: verifyEmail } = useAuthVerifyEmail();
  const attempted = useRef(false);
  const token = searchParams.get("token");

  useEffect(() => {
    if (!token || attempted.current) return;

    attempted.current = true;
    verifyEmail({ data: { token } })
      .then(() => {
        toast.success("Email đã được xác minh. Bạn có thể đăng nhập.");
        navigate("/", { replace: true });
      })
      .catch((error: unknown) => {
        setHasFailed(true);
        toast.error(
          getUserFacingErrorMessage(
            error,
            "Liên kết xác minh không hợp lệ hoặc đã hết hạn.",
          ),
        );
      });
  }, [navigate, token, verifyEmail]);

  return (
    <div className="mx-auto max-w-md rounded-lg border bg-white p-6 text-center shadow-sm">
      {!token || hasFailed ? (
        <div className="space-y-4">
          <h1 className="text-xl font-semibold">Liên kết không hợp lệ</h1>
          <p className="text-sm text-muted-foreground">
            Liên kết xác minh không hợp lệ hoặc đã hết hạn. Hãy yêu cầu gửi lại
            email xác minh.
          </p>
          <Button asChild className="w-full">
            <Link to="/">Về trang chủ</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <h1 className="text-xl font-semibold">Đang xác minh email</h1>
          <p className="text-sm text-muted-foreground">
            Vui lòng đợi trong khi chúng tôi xác minh địa chỉ email của bạn.
          </p>
        </div>
      )}
    </div>
  );
}
