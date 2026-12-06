import { PERMISSIONS } from "@/lib/constants";
import type { SessionUser } from "@/lib/session-user";

// Made-up accounts for the design-system preview and tests; never sent anywhere.

export const SAMPLE_STAFF: SessionUser = {
  id: "staff-1",
  email: "principal@example.school",
  firstName: "Hana",
  lastName: "Bekele",
  profileType: "STAFF",
  schoolCode: "AB12",
  roles: [{ id: "r1", name: "Principal" }],
  permissions: Object.values(PERMISSIONS),
  children: [{ id: "c1", firstName: "Liya", lastName: "Bekele" }],
};

export const SAMPLE_PARENT: SessionUser = {
  id: "parent-1",
  email: "parent@example.com",
  firstName: "Dawit",
  lastName: "Alemu",
  profileType: "PARENT",
  schoolCode: "AB12",
  permissions: [
    PERMISSIONS.VIEW_PARENT_PORTAL,
    PERMISSIONS.VIEW_CHILD_ATTENDANCE,
    PERMISSIONS.VIEW_CHILD_REPORT_CARDS,
  ],
  children: [{ id: "c2", firstName: "Abel", lastName: "Alemu" }],
};

export const SAMPLE_STUDENT: SessionUser = {
  id: "student-1",
  firstName: "Abel",
  lastName: "Alemu",
  profileType: "STUDENT",
  schoolCode: "AB12",
};
