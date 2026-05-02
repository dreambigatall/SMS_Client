/** Match backend permission slugs (JWT `user.permissions`). */
export const PERMISSIONS = {
  MANAGE_ROLES: "manage_roles",
  GENERATE_INVITE_CODES: "generate_invite_codes",
  APPROVE_USERS: "approve_users",
  VIEW_STUDENTS: "view_students",
  CREATE_STUDENT: "create_student",
  EDIT_STUDENTS: "edit_students",
} as const;

export const BRAND_NAME = "SchoolHub";

export const TOKEN_STORAGE_KEY = "school-mgmt:accessToken";
export const USER_STORAGE_KEY = "school-mgmt:user";
