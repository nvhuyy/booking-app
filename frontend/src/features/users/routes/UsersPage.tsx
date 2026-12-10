import { useState } from "react";
import { keepPreviousData, useQueryClient } from "@tanstack/react-query";
import { Navigate } from "react-router";
import { toast } from "sonner";

import {
  getUsersFindAllQueryKey,
  useUsersCreate,
  useUsersDelete,
  useUsersFindAll,
  useUsersLogoutAll,
  useUsersMe,
  useUsersSetActive,
} from "@/api/generated/endpoints/users/users";
import type { ManagedUserDto, UsersFindAllParams } from "@/api/generated/models";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { getUserFacingErrorMessage } from "@/lib/error-messages";
import CreateUserForm, { type NewManagedUser } from "../components/CreateUserForm";
import UserFilters, { type UserFilterValues } from "../components/UserFilters";
import UserPagination from "../components/UserPagination";
import UserTable from "../components/UserTable";

const DEFAULT_FILTERS: UserFilterValues = { search: "", role: "ALL" };
const PAGE_LIMIT = 10;

type UserConfirmation =
  | { type: "logout"; user: ManagedUserDto }
  | { type: "active"; user: ManagedUserDto; isActive: boolean }
  | { type: "delete"; user: ManagedUserDto };

function buildParams(filters: UserFilterValues, page: number): UsersFindAllParams {
  return {
    search: filters.search.trim() || undefined,
    role: filters.role === "ALL" ? undefined : filters.role,
    page,
    limit: PAGE_LIMIT,
  };
}

export default function UsersPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [draftFilters, setDraftFilters] = useState<UserFilterValues>(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<UserFilterValues>(DEFAULT_FILTERS);
  const [pendingActionId, setPendingActionId] = useState<string>();
  const [confirmation, setConfirmation] = useState<UserConfirmation>();

  const { data: currentUser, isLoading: isLoadingCurrentUser } = useUsersMe({
    query: { retry: false },
  });
  const isAdmin = currentUser?.roles.includes("ADMIN") ?? false;
  const params = buildParams(appliedFilters, page);
  const usersQuery = useUsersFindAll(params, {
    query: {
      enabled: isAdmin,
      placeholderData: keepPreviousData,
    },
  });
  const createMutation = useUsersCreate();
  const deleteMutation = useUsersDelete();
  const logoutAllMutation = useUsersLogoutAll();
  const setActiveMutation = useUsersSetActive();

  if (isLoadingCurrentUser) {
    return <p className="text-sm text-muted-foreground">Đang kiểm tra quyền truy cập...</p>;
  }

  if (!isAdmin) return <Navigate to="/" replace />;

  const refreshUsers = () =>
    queryClient.invalidateQueries({ queryKey: getUsersFindAllQueryKey() });

  const handleCreate = async (user: NewManagedUser) => {
    try {
      await createMutation.mutateAsync({ data: user });
      setPage(1);
      await refreshUsers();
      toast.success("Đã tạo người dùng mới.");
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          "Không thể tạo người dùng. Vui lòng thử lại.",
        ),
      );
      throw error;
    }
  };

  const handleLogoutAll = (user: ManagedUserDto) => {
    setConfirmation({ type: "logout", user });
  };

  const confirmLogoutAll = async (user: ManagedUserDto) => {
    setPendingActionId(user.id);
    try {
      await logoutAllMutation.mutateAsync({ id: user.id });
      toast.success(`Đã thu hồi mọi phiên đăng nhập của ${user.email}.`);
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          "Không thể đăng xuất tất cả thiết bị.",
        ),
      );
    } finally {
      setPendingActionId(undefined);
    }
  };

  const handleSetActive = (user: ManagedUserDto) => {
    const isActive = !user.isActive;
    setConfirmation({ type: "active", user, isActive });
  };

  const confirmSetActive = async (
    user: ManagedUserDto,
    isActive: boolean,
  ) => {
    setPendingActionId(user.id);
    try {
      await setActiveMutation.mutateAsync({
        id: user.id,
        data: { isActive },
      });
      await refreshUsers();
      toast.success(
        isActive
          ? `Đã kích hoạt ${user.email}.`
          : `Đã khóa ${user.email}.`,
      );
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          "Không thể cập nhật trạng thái người dùng.",
        ),
      );
    } finally {
      setPendingActionId(undefined);
    }
  };

  const handleDelete = (user: ManagedUserDto) => {
    setConfirmation({ type: "delete", user });
  };

  const confirmDelete = async (user: ManagedUserDto) => {
    setPendingActionId(user.id);
    try {
      await deleteMutation.mutateAsync({ id: user.id });
      if (usersQuery.data?.items.length === 1 && page > 1) {
        setPage((currentPage) => currentPage - 1);
      }
      await refreshUsers();
      toast.success(`Đã xóa tài khoản ${user.email}.`);
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(error, "Không thể xóa người dùng."),
      );
    } finally {
      setPendingActionId(undefined);
    }
  };

  const handleApplyFilters = () => {
    setAppliedFilters({ ...draftFilters });
    setPage(1);
  };

  const handleResetFilters = () => {
    setDraftFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
    setPage(1);
  };

  const data = usersQuery.data;

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Người dùng</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Quản lý tài khoản và phiên đăng nhập trong hệ thống.
        </p>
      </div>
      <ConfirmDialog
        open={confirmation !== undefined}
        onOpenChange={(open) => {
          if (!open) setConfirmation(undefined);
        }}
        title={
          confirmation?.type === "logout"
            ? "Thu hồi phiên đăng nhập?"
            : confirmation?.type === "delete"
              ? "Xóa người dùng?"
              : confirmation?.type === "active" && confirmation.isActive
                ? "Kích hoạt tài khoản?"
                : "Tạm khóa tài khoản?"
        }
        description={
          confirmation?.type === "logout"
            ? `Đăng xuất tất cả thiết bị của ${confirmation.user.email}?`
            : confirmation?.type === "delete"
              ? `Xóa vĩnh viễn tài khoản ${confirmation.user.email}? Không thể hoàn tác. Nếu tài khoản còn lịch đặt liên quan, thao tác sẽ bị từ chối để bảo toàn lịch sử.`
              : confirmation?.type === "active" && confirmation.isActive
                ? `Kích hoạt tài khoản ${confirmation.user.email}?`
                : confirmation?.type === "active"
                  ? `Tạm khóa tài khoản ${confirmation.user.email}? Người dùng sẽ không thể đăng nhập và các phiên refresh sẽ bị thu hồi.`
                  : ""
        }
        confirmLabel={
          confirmation?.type === "logout"
            ? "Thu hồi phiên"
            : confirmation?.type === "delete"
              ? "Xóa"
              : confirmation?.type === "active" && confirmation.isActive
                ? "Kích hoạt"
                : "Tạm khóa"
        }
        confirmVariant={
          confirmation?.type === "active" && confirmation.isActive
            ? "default"
            : "destructive"
        }
        isPending={
          confirmation?.type === "logout"
            ? logoutAllMutation.isPending
            : confirmation?.type === "active"
              ? setActiveMutation.isPending
              : deleteMutation.isPending
        }
        onConfirm={() => {
          const action = confirmation;
          setConfirmation(undefined);
          if (action?.type === "logout") {
            void confirmLogoutAll(action.user);
          } else if (action?.type === "active") {
            void confirmSetActive(action.user, action.isActive);
          } else if (action?.type === "delete") {
            void confirmDelete(action.user);
          }
        }}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-20">
          <CreateUserForm isSubmitting={createMutation.isPending} onSubmit={handleCreate} />
        </aside>

        <div className="min-w-0 space-y-4">
          <UserFilters
            values={draftFilters}
            onChange={setDraftFilters}
            onApply={handleApplyFilters}
            onReset={handleResetFilters}
          />

          {usersQuery.isFetching && !usersQuery.isLoading && (
            <p className="text-sm text-muted-foreground">Đang cập nhật danh sách...</p>
          )}

          {usersQuery.isLoading ? (
            <div className="rounded-xl border bg-white p-8 text-center text-sm text-muted-foreground">
              Đang tải người dùng...
            </div>
          ) : usersQuery.isError ? (
            <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive">
              <p>
                {getUserFacingErrorMessage(
                  usersQuery.error,
                  "Không thể tải danh sách người dùng. Vui lòng thử lại.",
                )}
              </p>
              <Button variant="outline" onClick={() => void usersQuery.refetch()}>
                Thử lại
              </Button>
            </div>
          ) : (
            <>
              <UserTable
                users={data?.items ?? []}
                currentUserId={currentUser?.id}
                pendingActionId={pendingActionId}
                onLogoutAll={handleLogoutAll}
                onSetActive={handleSetActive}
                onDelete={handleDelete}
              />
              {data && (
                <UserPagination
                  page={data.page}
                  totalPages={data.totalPages}
                  total={data.total}
                  limit={data.limit}
                  isFetching={usersQuery.isFetching}
                  onPageChange={setPage}
                />
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
