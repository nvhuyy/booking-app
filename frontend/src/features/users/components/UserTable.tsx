import { LogOut, Power, Trash2 } from "lucide-react";

import type { ManagedUserDto } from "@/api/generated/models";
import { Button } from "@/components/ui/button";

type Props = {
  users: ManagedUserDto[];
  currentUserId?: string;
  pendingActionId?: string;
  onLogoutAll: (user: ManagedUserDto) => void;
  onSetActive: (user: ManagedUserDto) => void;
  onDelete: (user: ManagedUserDto) => void;
};

const roleLabels: Record<string, string> = {
  ADMIN: "Quản trị viên",
  STAFF: "Nhân viên",
  CUSTOMER: "Khách hàng",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function UserTable({
  users,
  currentUserId,
  pendingActionId,
  onLogoutAll,
  onSetActive,
  onDelete,
}: Props) {
  if (users.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-white p-10 text-center text-sm text-muted-foreground">
        Không tìm thấy người dùng phù hợp.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-220 text-sm">
          <thead className="border-b bg-muted/40 text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Vai trò</th>
              <th className="px-4 py-3 font-medium">Trạng thái</th>
              <th className="px-4 py-3 font-medium">Ngày tạo</th>
              <th className="px-4 py-3 text-right font-medium">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users.map((user) => {
              const isCurrentUser = user.id === currentUserId;
              const isPending = user.id === pendingActionId;
              const cannotDeactivateSelf = isCurrentUser && user.isActive;
              const cannotDeleteSelf = isCurrentUser;

              return (
                <tr key={user.id} className="hover:bg-muted/30">
                  <td className="max-w-72 px-4 py-3 font-medium">
                    <div className="truncate">{user.email}</div>
                    {isCurrentUser && (
                      <span className="text-xs font-normal text-muted-foreground">Bạn</span>
                    )}
                  </td>
                  <td className="px-4 py-3 align-middle">
                    <div className="flex flex-wrap gap-1.5">
                      {user.roles.map((role) => (
                        <span
                          key={role}
                          className="inline-flex items-center whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-amber-200/80"
                        >
                          {roleLabels[role] ?? role}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle">
                    <span
                      className={
                        user.isActive
                          ? "inline-flex items-center whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200/80"
                          : "inline-flex items-center whitespace-nowrap rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-rose-200/80"
                      }
                    >
                      {user.isActive ? "Hoạt động" : "Đã khóa"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                    {formatDate(user.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isPending}
                        onClick={() => onLogoutAll(user)}
                      >
                        <LogOut className="size-3.5" />
                        Thu hồi phiên
                      </Button>
                      <Button
                        type="button"
                        variant={user.isActive ? "destructive" : "outline"}
                        size="sm"
                        disabled={isPending || cannotDeactivateSelf}
                        title={
                          cannotDeactivateSelf
                            ? "Không thể tự vô hiệu hóa tài khoản đang đăng nhập"
                            : undefined
                        }
                        onClick={() => onSetActive(user)}
                      >
                        <Power className="size-3.5" />
                        {user.isActive ? "Tạm khóa" : "Kích hoạt"}
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={isPending || cannotDeleteSelf}
                        title={
                          cannotDeleteSelf
                            ? "Không thể xóa tài khoản đang đăng nhập"
                            : undefined
                        }
                        onClick={() => onDelete(user)}
                      >
                        <Trash2 className="size-3.5" />
                        Xóa
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
