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
  profileType?: string;
  children?: LinkedChild[];
  [key: string]: unknown;
};
