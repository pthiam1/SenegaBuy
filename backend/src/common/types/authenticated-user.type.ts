import { Role } from '@prisma/client';

export type AuthenticatedUser = {
  userId: string;
  phone: string;
  role: Role;
};
