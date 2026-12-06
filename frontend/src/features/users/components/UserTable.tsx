import { LogOut, Trash2 } from "lucide-react";

import type { ManagedUserDto } from "@/api/generated/models";
import { Button } from "@/components/ui/button";

type Props = {
  users: ManagedUserDto[];
  currentUserId?: string;
  pendingActionId?: string;
  onLogoutAll: (user: ManagedUserDto) => void;
  onRemove: (user: ManagedUserDto) => void;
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
  onRemove,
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
        <table className="w-full min-w-180 text-sm">
          <thead className="border-b bg-muted/40 text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Vai trò</th>
              <th className="px-4 py-3 font-medium">Ngày tạo</th>
              <th className="px-4 py-3 text-right font-medium">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users.map((user) => {
              const isCurrentUser = user.id === currentUserId;
              const isPending = user.id === pendingActionId;

              return (
                <tr key={user.id} className="hover:bg-muted/30">
                  <td className="max-w-72 px-4 py-3 font-medium">
                    <div className="truncate">{user.email}</div>
                    {isCurrentUser && (
                      <span className="text-xs font-normal text-muted-foreground">Bạn</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {user.roles.map((role) => (
                        <span
                          key={role}
                          className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-200"
                        >
                          {roleLabels[role] ?? role}
                        </span>
                      ))}
                    </div>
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
                        Đăng xuất mọi nơi
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={isPending || isCurrentUser}
                        title={isCurrentUser ? "Không thể tự xóa tài khoản đang đăng nhập" : undefined}
                        onClick={() => onRemove(user)}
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
