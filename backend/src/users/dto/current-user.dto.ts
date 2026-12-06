import { Role } from "../user.js";

export class CurrentUserDto {
  id: string;
  email: string;
  roles: Role[];
}
