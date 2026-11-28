export type LinkedChild = {
  id: string;
  firstName?: string;
  lastName?: string;
  admissionNumber?: string;
};

export type SessionUser = {
  id?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  permissions?: string[];
  roles?: { id?: string; name?: string }[];
  profileType?: "STAFF" | "PARENT" | "STUDENT" | string | null;
  children?: LinkedChild[];
  /** Set for admin-issued temporary passwords; user must pick a new one. */
  mustChangePassword?: boolean;
  schoolCode?: string;
  student?: LinkedChild | null;
  [key: string]: unknown;
};
