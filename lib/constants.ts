/** Match backend permission slugs (JWT `user.permissions`). */
export const PERMISSIONS = {
  MANAGE_ROLES: "manage_roles",
  GENERATE_INVITE_CODES: "generate_invite_codes",
  APPROVE_USERS: "approve_users",
  VIEW_STUDENTS: "view_students",
  CREATE_STUDENT: "create_student",
  EDIT_STUDENTS: "edit_students",
  VIEW_ACADEMICS: "view_academics",
  MANAGE_ACADEMIC_YEARS: "manage_academic_years",
  MANAGE_ACADEMIC_TERMS: "manage_academic_terms",
  MANAGE_CLASS_LEVELS: "manage_class_levels",
  MANAGE_SECTIONS: "manage_sections",
  MANAGE_SUBJECTS: "manage_subjects",
  MANAGE_TEACHER_ASSIGNMENTS: "manage_teacher_assignments",
  MANAGE_ENROLLMENTS: "manage_enrollments",
  TAKE_ATTENDANCE: "take_attendance",
  VIEW_ATTENDANCE: "view_attendance",
  MANAGE_ATTENDANCE: "manage_attendance",
  ENTER_GRADES: "enter_grades",
  VIEW_GRADEBOOK: "view_gradebook",
  MANAGE_GRADEBOOK: "manage_gradebook",
  MANAGE_EXAMS: "manage_exams",
  ENTER_EXAM_SCORES: "enter_exam_scores",
  VIEW_EXAM_SCORES: "view_exam_scores",
  MANAGE_RESULT_RULES: "manage_result_rules",
  VIEW_RESULT_RULES: "view_result_rules",
  VIEW_PARENT_PORTAL: "view_parent_portal",
  VIEW_CHILD_ATTENDANCE: "view_child_attendance",
  VIEW_CHILD_REPORT_CARDS: "view_child_report_cards",
  MANAGE_STUDENT_ACCOUNTS: "manage_student_accounts",
  VIEW_STUDENT_PORTAL: "view_student_portal",
  MANAGE_ONLINE_EXAMS: "manage_online_exams",
  AUTHOR_ONLINE_EXAMS: "author_online_exams",
  TAKE_ONLINE_EXAMS: "take_online_exams",
} as const;

export const BRAND_NAME = "SchoolHub";

export const TOKEN_STORAGE_KEY = "school-mgmt:accessToken";
export const REFRESH_TOKEN_STORAGE_KEY = "school-mgmt:refreshToken";
export const USER_STORAGE_KEY = "school-mgmt:user";
export const ONBOARDING_STORAGE_KEY = "school-mgmt:onboarding";
