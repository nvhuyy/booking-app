import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  CalendarCheck,
  ClipboardList,
  Home,
  KeyRound,
  LogOut,
  Menu,
  User,
  Users,
} from "lucide-react";
import { useAuthLogout } from "@/api/generated/endpoints/auth/auth";
import {
  getUsersMeQueryKey,
  useUsersMe,
} from "@/api/generated/endpoints/users/users";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import ChangePasswordDialog from "@/features/auth/components/ChangePasswordDialog";
import LoginDialog from "@/features/auth/components/LoginDialog";
import { useAuthStore } from "@/features/auth/stores/auth-store";
import { getUserFacingErrorMessage } from "@/lib/error-messages";
import { cn } from "@/lib/utils";

const appName = "HealthSpa";

const navItems = [{ to: "/", label: "Trang chủ", icon: Home }];
const customerBookingNavItem = {
  to: "/my-bookings",
  label: "Lịch sử đặt lịch",
  icon: ClipboardList,
};
const statisticsNavItem = {
  to: "/statistics",
  label: "Thống kê",
  icon: BarChart3,
};
const usersNavItem = {
  to: "/users",
  label: "Người dùng",
  icon: Users,
};

function Brand({ className }: { className?: string }) {
  return (
    <NavLink to="/" className="flex items-center gap-2">
      <span className="flex size-8 items-center justify-center rounded-lg bg-amber-500 text-stone-900">
        <CalendarCheck className="size-5" />
      </span>
      <span className={cn("text-lg font-semibold tracking-tight", className)}>
        {appName}
      </span>
    </NavLink>
  );
}

export default function RootLayout() {
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isAccountInfoOpen, setIsAccountInfoOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const accessToken = useAuthStore((state) => state.accessToken);
  const { data: currentUser, isLoading } = useUsersMe({
    query: {
      retry: false,
    },
  });
  const logoutMutation = useAuthLogout();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const isAuthenticated = Boolean(currentUser);
  const isCustomer = currentUser?.roles.includes("CUSTOMER") ?? false;
  const isStaffOrAdmin =
    currentUser?.roles.some(
      (role) => role === "STAFF" || role === "ADMIN",
    ) ?? false;
  const isAdmin = currentUser?.roles.includes("ADMIN") ?? false;
  const visibleNavItems = [
    ...navItems,
    ...(isCustomer ? [customerBookingNavItem] : []),
    ...(isStaffOrAdmin ? [statisticsNavItem] : []),
    ...(isAdmin ? [usersNavItem] : []),
  ];
  const initials = currentUser?.email.slice(0, 1).toUpperCase() ?? "";

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      useAuthStore.getState().clearAuth();
      queryClient.setQueryData(getUsersMeQueryKey(), null);
      queryClient.removeQueries({ queryKey: getUsersMeQueryKey(), exact: true });
      queryClient.removeQueries({
        queryKey: ["/api/customers/me/bookings"],
      });
      queryClient.removeQueries({
        queryKey: ["/api/bookings/statistics"],
      });
      toast.success("Đã đăng xuất");
      navigate("/", { replace: true });
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          "Không thể đăng xuất lúc này. Vui lòng thử lại.",
        ),
      );
    }
  };

  return (
    <div className="flex min-h-svh flex-col bg-stone-50">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-stone-900 text-stone-100 shadow-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
          {/* Trái: hamburger (nếu mobile) + logo + nav (nếu desktop) */}
          <div className="flex items-center gap-2 md:gap-8">
            {isAuthenticated && (
              <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Hoạt động menu"
                    className="text-stone-100 hover:bg-white/10 hover:text-white md:hidden"
                  >
                    <Menu className="size-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="left"
                  className="w-60 border-r border-white/10 bg-stone-900 text-stone-100"
                >
                  <SheetHeader className="border-b border-white/10 pb-4">
                    <SheetTitle className="text-left">
                      <Brand className="text-stone-100" />
                    </SheetTitle>
                    <SheetDescription className="sr-only">
                      Điều hướng {appName}
                    </SheetDescription>
                  </SheetHeader>

                  <nav className="mt-2 flex flex-col gap-1 px-2">
                    {visibleNavItems.map(({ to, label, icon: Icon }) => (
                      <NavLink
                        key={to}
                        to={to}
                        end
                        onClick={() => setIsMenuOpen(false)}
                        className={({ isActive }) =>
                          cn(
                            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                            isActive
                              ? "bg-amber-400/15 text-amber-400"
                              : "text-stone-300 hover:bg-white/10 hover:text-white",
                          )
                        }
                      >
                        <Icon className="size-4" />
                        {label}
                      </NavLink>
                    ))}
                  </nav>
                </SheetContent>
              </Sheet>
            )}

            <Brand className="text-white" />

            {isAuthenticated && (
              <nav className="hidden items-center gap-1 md:flex">
                {visibleNavItems.map(({ to, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end
                    className={({ isActive }) =>
                      cn(
                        "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-white/10 text-amber-400"
                          : "text-stone-300 hover:bg-white/5 hover:text-white",
                      )
                    }
                  >
                    {label}
                  </NavLink>
                ))}
              </nav>
            )}
          </div>

          {/* Phải: tài khoản / đăng nhập */}
          <div className="flex items-center">
            {isAuthenticated && currentUser ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    aria-label="Hoạt động menu tài khoản"
                    className="size-9 rounded-full p-0 hover:bg-white/10"
                  >
                    <Avatar className="size-9">
                      <AvatarFallback className="bg-amber-500 text-sm font-semibold text-stone-900">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuLabel className="font-normal">
                    <p className="text-xs text-muted-foreground">
                      Đăng nhập với
                    </p>
                    <p className="truncate text-sm font-medium">
                      {currentUser.email}
                    </p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => setIsAccountInfoOpen(true)}
                  >
                    <User className="size-4" />
                    Thông tin tài khoản
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => setIsChangePasswordOpen(true)}
                  >
                    <KeyRound className="size-4" />
                    Đổi mật khẩu
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={handleLogout}
                    className="text-destructive focus:text-destructive"
                  >
                    <LogOut className="size-4" />
                    Đăng xuất
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                disabled={isLoading && !accessToken}
                onClick={() => setIsLoginOpen(true)}
                className="bg-amber-500 font-medium text-stone-900 hover:bg-amber-400"
              >
                Đăng nhập
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Outlet />
      </main>

      <LoginDialog
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
      />
      <ChangePasswordDialog
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />

      <Dialog open={isAccountInfoOpen} onOpenChange={setIsAccountInfoOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Thông tin tài khoản</DialogTitle>
            {/* <DialogDescription>
              Thông tin tài khoản đang đăng nhập.
            </DialogDescription> */}
          </DialogHeader>
          {currentUser && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Avatar className="size-12">
                  <AvatarFallback className="bg-amber-100 text-base font-medium text-amber-800">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="truncate font-medium">{currentUser.email}</p>
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-xs text-muted-foreground">Vai trò</p>
                <div className="flex flex-wrap gap-1.5">
                  {currentUser.roles.length > 0 ? (
                    currentUser.roles.map((role) => (
                      <span
                        key={role}
                        className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-200"
                      >
                        {role}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      Chưa có vai trò
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
