// Generic API response wrapper matching backend ApiResponse[T]
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  timestamp: string;
  data: T | null;
}

export interface PaginatedResponse<T> {
  total: number;
  offset: number;
  limit: number;
  items: T[];
}

// ─── Auth ────────────────────────────────────────────────────────────────────

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

export interface UserSession {
  id: string; // UUID
  user_id: number;
  ip_address: string | null;
  user_agent: string | null;
  expires_at: string;
  revoked_at: string | null;
  created_at: string;
  is_active: boolean;
}

// ─── Enums ───────────────────────────────────────────────────────────────────

export type SystemRole = "super_admin" | "institute_admin" | "staff" | "student";

// ─── Plan ────────────────────────────────────────────────────────────────────

export interface Plan {
  id: number;
  name: string;
  max_students: number;
  max_staff: number;
  price_per_student: string;
  base_price: string;
  is_active: boolean;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface PlanCreate {
  name: string;
  max_students: number;
  max_staff: number;
  price_per_student: string;
  base_price: string;
  is_active: boolean;
}

export interface PlanUpdate {
  name?: string;
  max_students?: number;
  max_staff?: number;
  price_per_student?: string;
  base_price?: string;
  is_active?: boolean;
}

// ─── Institute ───────────────────────────────────────────────────────────────

export interface Institute {
  id: number;
  name: string;
  slug: string;
  plan_id: number;
  plan_starts_at: string;
  plan_expires_at: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  logo_url: string | null;
  is_active: boolean;
  created_by: number | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface InstituteCreate {
  name: string;
  slug: string;
  plan_id: number;
  plan_starts_at: string;
  plan_expires_at?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  logo_url?: string | null;
  is_active: boolean;
}

export interface InstituteUpdate {
  name?: string;
  plan_id?: number;
  plan_starts_at?: string;
  plan_expires_at?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  logo_url?: string | null;
  is_active?: boolean;
}

// ─── User ────────────────────────────────────────────────────────────────────

export interface User {
  id: number;
  institute_id: number | null;
  system_role: SystemRole;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  is_active: boolean;
  last_login_at: string | null;
  created_by: number | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface UserCreate {
  institute_id?: number | null;
  system_role: SystemRole;
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone?: string | null;
  is_active: boolean;
}

export interface UserUpdate {
  institute_id?: number | null;
  system_role?: SystemRole;
  first_name?: string;
  last_name?: string;
  email?: string;
  password?: string;
  phone?: string | null;
  is_active?: boolean;
}

// ─── Staff Role ───────────────────────────────────────────────────────────────

export interface StaffRole {
  id: number;
  institute_id: number | null;
  name: string;
  description: string | null;
  color: string | null;
  is_default: boolean;
  is_system: boolean;
  created_by: number | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface StaffRoleCreate {
  name: string;
  description?: string | null;
  color?: string | null;
  is_default?: boolean;
}

export interface StaffRoleUpdate {
  name?: string;
  description?: string | null;
  color?: string | null;
  is_default?: boolean;
}

export type ModuleName = "students" | "staff_roles" | "fees" | "attendance" | "timetable" | "reports";

export interface RoleModule {
  id: number;
  role_id: number;
  module: ModuleName;
  created_at: string;
}

// ─── Staff Profile ────────────────────────────────────────────────────────────

export interface StaffProfile {
  id: number;
  user_id: number;
  institute_id: number;
  role_id: number;
  employee_id: string;
  department: string | null;
  joining_date: string | null; // ISO date "YYYY-MM-DD"
  qualification: string | null;
  created_by: number | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface StaffCreateFull {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone?: string | null;
  institute_id?: number | null; // required for super_admin; omit for institute_admin
  role_id: number;
  employee_id: string;
  department?: string | null;
  joining_date?: string | null;
  qualification?: string | null;
}

export interface StaffUpdateFull {
  first_name?: string;
  last_name?: string;
  email?: string;
  password?: string;
  phone?: string | null;
  role_id?: number;
  employee_id?: string;
  department?: string | null;
  joining_date?: string | null;
  qualification?: string | null;
}

// ─── Student Profile ──────────────────────────────────────────────────────────

export type Gender = "male" | "female" | "other";

export interface StudentProfile {
  id: number;
  user_id: number;
  institute_id: number;
  enrollment_number: string;
  date_of_birth: string | null;
  gender: Gender | null;
  guardian_name: string | null;
  guardian_phone: string | null;
  guardian_email: string | null;
  class_grade: string | null;
  admission_date: string | null;
  created_by: number | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface StudentCreateFull {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone?: string | null;
  institute_id?: number | null;
  enrollment_number: string;
  date_of_birth?: string | null;
  gender?: Gender | null;
  guardian_name?: string | null;
  guardian_phone?: string | null;
  guardian_email?: string | null;
  class_grade?: string | null;
  admission_date?: string | null;
}

export interface StudentUpdateFull {
  first_name?: string;
  last_name?: string;
  email?: string;
  password?: string;
  phone?: string | null;
  enrollment_number?: string;
  date_of_birth?: string | null;
  gender?: Gender | null;
  guardian_name?: string | null;
  guardian_phone?: string | null;
  guardian_email?: string | null;
  class_grade?: string | null;
  admission_date?: string | null;
}

// ─── Specializations ──────────────────────────────────────────────────────────

export interface Specialization {
  id: number;
  course_id: number;
  institute_id: number;
  name: string;
  code: string | null;
  description: string | null;
  is_active: boolean;
  created_by: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface SpecializationCreate {
  course_id: number;
  name: string;
  code?: string | null;
  description?: string | null;
  is_active?: boolean;
  institute_id?: number | null;
}

export interface SpecializationUpdate {
  name?: string;
  code?: string | null;
  description?: string | null;
  is_active?: boolean;
}

// ─── Batch Semesters ──────────────────────────────────────────────────────────

export interface BatchSemester {
  id: number;
  batch_id: number;
  semester_id: number;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface BatchSemesterCreate {
  semester_id: number;
  start_date?: string | null;
  end_date?: string | null;
}

export interface BatchSemesterUpdate {
  start_date?: string | null;
  end_date?: string | null;
}

// ─── Batches ──────────────────────────────────────────────────────────────────

export interface Batch {
  id: number;
  course_id: number;
  institute_id: number;
  specialization_id: number | null;
  name: string;
  start_year: number;
  current_semester_id: number | null;
  is_active: boolean;
  created_by: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  batch_semesters?: BatchSemester[];
}

export interface BatchCreate {
  course_id: number;
  name: string;
  start_year: number;
  specialization_id?: number | null;
  batch_semesters?: BatchSemesterCreate[];
  current_semester_id?: number | null;
  is_active?: boolean;
  institute_id?: number | null;
}

export interface BatchUpdate {
  name?: string;
  specialization_id?: number | null;
  current_semester_id?: number | null;
  is_active?: boolean;
}

// ─── Courses ──────────────────────────────────────────────────────────────────

export type CourseType = "degree" | "diploma" | "certificate" | "coaching" | "professional";

export interface Course {
  id: number;
  institute_id: number;
  name: string;
  code: string | null;
  description: string | null;
  course_type: CourseType;
  total_semesters: number;
  duration_months: number | null;
  is_active: boolean;
  created_by: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CourseCreate {
  name: string;
  code?: string | null;
  description?: string | null;
  course_type: CourseType;
  total_semesters: number;
  duration_months?: number | null;
  is_active: boolean;
  institute_id?: number | null;
}

export interface CourseUpdate {
  name?: string;
  code?: string | null;
  description?: string | null;
  course_type?: CourseType;
  total_semesters?: number;
  duration_months?: number | null;
  is_active?: boolean;
}

// ─── Semesters ────────────────────────────────────────────────────────────────

export interface Semester {
  id: number;
  course_id: number;
  institute_id: number;
  name: string;
  semester_number: number;
  year_number: number;
  is_current: boolean;
  is_active: boolean;
  created_by: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface SemesterCreate {
  course_id: number;
  name: string;
  semester_number: number;
  year_number: number;
  is_current?: boolean;
  is_active?: boolean;
}

export interface SemesterUpdate {
  name?: string;
  semester_number?: number;
  year_number?: number;
  is_current?: boolean;
  is_active?: boolean;
}

// ─── Divisions ────────────────────────────────────────────────────────────────

export interface Division {
  id: number;
  semester_id: number;
  batch_id: number | null;
  institute_id: number;
  name: string;
  code: string | null;
  capacity: number | null;
  class_teacher_id: number | null;
  room_number: string | null;
  is_active: boolean;
  created_by: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface DivisionCreate {
  semester_id: number;
  batch_id?: number | null;
  name: string;
  code?: string | null;
  capacity?: number | null;
  class_teacher_id?: number | null;
  room_number?: string | null;
  is_active?: boolean;
  institute_id?: number | null;
}

export interface DivisionUpdate {
  name?: string;
  code?: string | null;
  capacity?: number | null;
  class_teacher_id?: number | null;
  room_number?: string | null;
  is_active?: boolean;
}

// ─── Subjects ─────────────────────────────────────────────────────────────────

export type SubjectType = "theory" | "practical" | "tutorial" | "project" | "elective" | "seminar";

export interface Subject {
  id: number;
  institute_id: number;
  name: string;
  code: string | null;
  short_name: string | null;
  description: string | null;
  subject_type: SubjectType;
  credit_hours: string | null; // Decimal serialised as string
  max_marks: number;
  passing_marks: number;
  theory_marks: number | null;
  practical_marks: number | null;
  internal_marks: number | null;
  is_active: boolean;
  created_by: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface SubjectCreate {
  name: string;
  code?: string | null;
  short_name?: string | null;
  description?: string | null;
  subject_type: SubjectType;
  credit_hours?: number | null;
  max_marks: number;
  passing_marks: number;
  theory_marks?: number | null;
  practical_marks?: number | null;
  internal_marks?: number | null;
  is_active?: boolean;
  institute_id?: number | null;
}

export interface SubjectUpdate {
  name?: string;
  code?: string | null;
  short_name?: string | null;
  description?: string | null;
  subject_type?: SubjectType;
  credit_hours?: number | null;
  max_marks?: number;
  passing_marks?: number;
  theory_marks?: number | null;
  practical_marks?: number | null;
  internal_marks?: number | null;
  is_active?: boolean;
}

// ─── Elective Groups ──────────────────────────────────────────────────────────

export interface ElectiveGroup {
  id: number;
  semester_id: number;
  institute_id: number;
  name: string;
  description: string | null;
  min_choices: number;
  max_choices: number;
  created_by: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface ElectiveGroupCreate {
  semester_id: number;
  name: string;
  description?: string | null;
  min_choices?: number;
  max_choices?: number;
  institute_id?: number | null;
}

export interface ElectiveGroupUpdate {
  name?: string;
  description?: string | null;
  min_choices?: number;
  max_choices?: number;
}

// ─── Subject Syllabus ─────────────────────────────────────────────────────────

export type SyllabusNodeType = "unit" | "topic" | "subtopic";

export interface SyllabusNode {
  id: number;
  subject_id: number;
  institute_id: number;
  parent_id: number | null;
  title: string;
  description: string | null;
  node_type: SyllabusNodeType;
  display_order: number;
  lecture_hours: string | null; // Decimal serialised as string
  is_active: boolean;
  created_by: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface SyllabusNodeCreate {
  subject_id: number;
  parent_id?: number | null;
  title: string;
  description?: string | null;
  node_type: SyllabusNodeType;
  display_order?: number;
  lecture_hours?: number | null;
  is_active?: boolean;
  institute_id?: number | null;
}

export interface SyllabusNodeUpdate {
  parent_id?: number | null;
  title?: string;
  description?: string | null;
  node_type?: SyllabusNodeType;
  display_order?: number;
  lecture_hours?: number | null;
  is_active?: boolean;
}

// ─── Division Subjects ────────────────────────────────────────────────────────

export interface DivisionSubject {
  id: number;
  division_id: number;
  course_structure_item_id: number;
  institute_id: number;
  subject_id: number;
  is_active: boolean;
  created_by: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface DivisionSubjectCreate {
  division_id: number;
  course_structure_item_id: number;
  subject_id: number;
  is_active?: boolean;
  institute_id?: number | null;
}

export interface DivisionSubjectUpdate {
  is_active?: boolean;
}

export interface GenerateSubjectsResponse {
  created: number;
  skipped: number;
  items: DivisionSubject[];
}

// ─── Course Structure ─────────────────────────────────────────────────────────

export interface CourseStructureItem {
  id: number;
  semester_id: number;
  institute_id: number;
  subject_id: number;
  elective_group_id: number | null;
  is_mandatory: boolean;
  display_order: number;
  created_by: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CourseStructureItemCreate {
  semester_id: number;
  subject_id: number;
  elective_group_id?: number | null;
  is_mandatory?: boolean;
  display_order?: number;
  institute_id?: number | null;
}

export interface CourseStructureItemUpdate {
  elective_group_id?: number | null;
  is_mandatory?: boolean;
  display_order?: number;
}

// ─── Student Enrollments ──────────────────────────────────────────────────────

export type EnrollmentStatus = "active" | "semester_complete" | "transferred" | "dropped" | "graduated";

export interface StudentEnrollment {
  id: number;
  student_id: number;
  course_id: number;
  semester_id: number;
  division_id: number;
  batch_id: number | null;
  institute_id: number;
  enrollment_date: string; // ISO date
  status: EnrollmentStatus;
  end_date: string | null;
  remarks: string | null;
  created_by: number;
  created_at: string;
  updated_at: string;
}

export interface EnrollmentCreate {
  student_id: number;
  course_id: number;
  semester_id: number;
  division_id: number;
  batch_id?: number | null;
  enrollment_date?: string | null;
  status?: EnrollmentStatus;
  end_date?: string | null;
  remarks?: string | null;
  institute_id?: number | null;
}

export interface EnrollmentUpdate {
  division_id?: number;
  status?: EnrollmentStatus;
  end_date?: string | null;
  remarks?: string | null;
}

// ─── Class Schedule ───────────────────────────────────────────────────────────

export type DayOfWeek = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";

export interface ClassSchedule {
  id: number;
  division_id: number;
  subject_id: number;
  staff_id: number | null;
  semester_id: number;
  batch_id: number | null;
  institute_id: number;
  day_of_week: DayOfWeek;
  start_time: string; // "HH:MM:SS"
  end_time: string;
  room_number: string | null;
  is_active: boolean;
  created_by: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface ClassScheduleCreate {
  division_id: number;
  subject_id: number;
  staff_id?: number | null;
  semester_id: number;
  batch_id?: number | null;
  day_of_week: DayOfWeek;
  start_time: string;
  end_time: string;
  room_number?: string | null;
  is_active?: boolean;
  institute_id?: number | null;
}

export interface ClassScheduleUpdate {
  staff_id?: number | null;
  day_of_week?: DayOfWeek;
  start_time?: string;
  end_time?: string;
  room_number?: string | null;
  is_active?: boolean;
}

// ─── Attendance ───────────────────────────────────────────────────────────────

export type AttendanceStatus = "present" | "absent" | "late" | "excused";

export interface StudentAttendance {
  id: number;
  student_id: number;
  enrollment_id: number;
  schedule_id: number;
  division_id: number;
  semester_id: number;
  institute_id: number;
  batch_id: number | null;
  date: string; // ISO date "YYYY-MM-DD"
  status: AttendanceStatus;
  remarks: string | null;
  created_by: number;
  created_at: string;
  updated_at: string;
}

export interface AttendanceRecord {
  student_id: number;
  enrollment_id: number;
  status: AttendanceStatus;
  remarks?: string | null;
}

export interface AttendanceBulkCreate {
  schedule_id: number;
  date: string;
  records: AttendanceRecord[];
}

// ─── Attendance Dashboard ─────────────────────────────────────────────────────

export interface AttendanceSubjectStat {
  subject_id: number;
  subject_name: string;
  subject_code: string | null;
  total_classes: number;
  total_records: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  excused_count: number;
  attendance_pct: number;
}

export interface AttendanceDashboard {
  period_type: string;
  period_label: string;
  start_date: string;
  end_date: string;
  subjects: AttendanceSubjectStat[];
}

// ─── Audit Log ────────────────────────────────────────────────────────────────

export interface AuditLog {
  id: number;
  actor_id: number;
  institute_id: number | null;
  action: string;
  entity_type: string;
  entity_id: number | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}
