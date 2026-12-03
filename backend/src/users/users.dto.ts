import { Role } from "./user.js";

export class CurrentUserDto {
  email: string;
  roles: Role[];
}
