export type SessionUser = {
  id?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  permissions?: string[];
  profileType?: string;
  [key: string]: unknown;
};
