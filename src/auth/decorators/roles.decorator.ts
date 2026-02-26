import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '../../users/user.interface';

export const ROLES_KEY = 'roles';

/** Restricts route to users with at least one of the given roles */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
