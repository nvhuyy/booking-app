import { useState } from "react";
import { UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CreateManagedUserDtoRole } from "@/api/generated/models";
import {
  STRONG_PASSWORD_HINT,
  STRONG_PASSWORD_MIN_LENGTH,
} from "@/lib/password-policy";

export type NewManagedUser = {
  email: string;
  password: string;
  role: CreateManagedUserDtoRole;
};

type Props = {
  isSubmitting: boolean;
  onSubmit: (user: NewManagedUser) => Promise<void>;
};

const initialValues: NewManagedUser = {
  email: "",
  password: "",
  role: CreateManagedUserDtoRole.STAFF,
};

export default function CreateUserForm({ isSubmitting, onSubmit }: Props) {
  const [values, setValues] = useState<NewManagedUser>(initialValues);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onSubmit({ ...values, email: values.email.trim() });
    setValues(initialValues);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tạo người dùng nội bộ</CardTitle>
        {/* <p className="text-sm text-muted-foreground">
          Chỉ tạo được tài khoản nhân viên hoặc quản trị viên.
        </p> */}
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
          <div className="space-y-2">
            <Label htmlFor="managed-user-email">Email</Label>
            <Input
              id="managed-user-email"
              type="email"
              autoComplete="email"
              value={values.email}
              onChange={(event) =>
                setValues((current) => ({ ...current, email: event.target.value }))
              }
              placeholder="staff@example.com"
              maxLength={254}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="managed-user-password">Mật khẩu</Label>
            <PasswordInput
              id="managed-user-password"
              autoComplete="new-password"
              value={values.password}
              onChange={(event) =>
                setValues((current) => ({ ...current, password: event.target.value }))
              }
              maxLength={128}
              minLength={STRONG_PASSWORD_MIN_LENGTH}
              pattern="^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,128}$"
              placeholder="Nhập mật khẩu"
              required
            />
            <p className="text-xs text-muted-foreground">
              {STRONG_PASSWORD_HINT}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="managed-user-role">Vai trò</Label>
            <Select
              value={values.role}
              onValueChange={(role: CreateManagedUserDtoRole) =>
                setValues((current) => ({ ...current, role }))
              }
            >
              <SelectTrigger id="managed-user-role" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={CreateManagedUserDtoRole.STAFF}>Nhân viên</SelectItem>
                <SelectItem value={CreateManagedUserDtoRole.ADMIN}>Quản trị viên</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button className="w-full" type="submit" disabled={isSubmitting}>
            <UserPlus className="size-4" />
            {isSubmitting ? "Đang tạo..." : "Tạo mới"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
