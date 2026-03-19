"use client";

import { ArrowLeft, Calendar, CalendarCheck, ChevronLeft, ChevronRight, GraduationCap, Mail, Phone, User, X } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import type { AttendanceStatus, ClassSchedule, Course, PaginatedResponse, Semester, StudentAttendance, StudentEnrollment, StudentProfile, Subject, User as UserType } from "@/lib/types";

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  semester_complete: "Completed",
  transferred: "Transferred",
  dropped: "Dropped",
  graduated: "Graduated",
};

const AVATAR_COLORS = [
  "bg-emerald-500", "bg-indigo-500", "bg-violet-500",
  "bg-amber-500", "bg-rose-500", "bg-sky-500",
];


function avatarColor(id: number) { return AVATAR_COLORS[id % AVATAR_COLORS.length]; }
function initials(first: string, last: string) { return `${first[0] ?? ""}${last[0] ?? ""}`.toUpperCase(); }

function Detail({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 text-gray-400">{icon}</span>
      <div>
        <p className="text-xs text-gray-400">{label}</p>
        <p className="text-sm text-gray-800">{value || "—"}</p>
      </div>
    </div>
  );
}

const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const STAT_CONFIG = [
  { key: "present", label: "Present", dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50" },
  { key: "absent", label: "Absent", dot: "bg-red-400", text: "text-red-700", bg: "bg-red-50" },
  { key: "late", label: "Late", dot: "bg-amber-400", text: "text-amber-700", bg: "bg-amber-50" },
  { key: "excused", label: "Excused", dot: "bg-blue-400", text: "text-blue-700", bg: "bg-blue-50" },
] as const;

const STATUS_COLORS: Record<AttendanceStatus, string> = {
  present: "bg-emerald-500 text-white",
  absent: "bg-red-400 text-white",
  late: "bg-amber-400 text-white",
  excused: "bg-blue-400 text-white",
};

const STATUS_BADGE: Record<AttendanceStatus, string> = {
  present: "bg-emerald-50 text-emerald-700",
  absent: "bg-red-50 text-red-700",
  late: "bg-amber-50 text-amber-700",
  excused: "bg-blue-50 text-blue-700",
};

function AttendanceCalendar({
  records,
  schedules,
  subjects,
}: {
  records: StudentAttendance[];
  schedules: ClassSchedule[];
  subjects: Subject[];
}) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const scheduleMap = Object.fromEntries(schedules.map(s => [s.id, s]));
  const subjectMap = Object.fromEntries(subjects.map(s => [s.id, s]));

  // Map date → list of records (a date can have multiple schedule records)
  const attByDate: Record<string, StudentAttendance[]> = {};
  records.forEach(r => {
    if (!attByDate[r.date]) attByDate[r.date] = [];
    attByDate[r.date].push(r);
  });

  // Dominant status for a date (worst = absent > late > excused > present)
  function dominantStatus(recs: StudentAttendance[]): AttendanceStatus {
    if (recs.some(r => r.status === "absent")) return "absent";
    if (recs.some(r => r.status === "late")) return "late";
    if (recs.some(r => r.status === "excused")) return "excused";
    return "present";
  }

  const counts = { present: 0, absent: 0, late: 0, excused: 0 };
  records.forEach(r => { if (r.status in counts) counts[r.status as keyof typeof counts]++; });
  const total = records.length;
  const pct = total > 0 ? Math.round((counts.present + counts.late) / total * 100) : 0;

  function prevMonth() {
    if (month === 0) { setMonth(11); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  }
  function nextMonth() {
    if (month === 11) { setMonth(0); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  }

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const selectedRecords = selectedDate ? (attByDate[selectedDate] ?? []) : [];

  return (
    <div className="space-y-5">
      {/* Stats row */}
      {total > 0 && (
        <div className="space-y-3">
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-xs text-gray-500">Overall Attendance</span>
              <span className="text-sm font-bold text-gray-800">{pct}%</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${pct >= 75 ? "bg-emerald-500" : pct >= 50 ? "bg-amber-400" : "bg-red-400"}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {STAT_CONFIG.map(s => (
              <div key={s.key} className={`${s.bg} rounded-xl p-3 text-center`}>
                <p className={`text-lg font-bold ${s.text}`}>{counts[s.key]}</p>
                <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Month navigation */}
      <div className="flex items-center justify-between">
        <button onClick={prevMonth} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-sm font-semibold text-gray-800">{MONTHS[month]} {year}</span>
        <button onClick={nextMonth} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Calendar */}
      <div>
        <div className="grid grid-cols-7 mb-1">
          {DAYS.map((d, i) => (
            <div key={d} className={`text-center text-xs font-medium py-1 ${i === 0 || i === 6 ? "text-gray-300" : "text-gray-400"}`}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, i) => {
            if (!day) return <div key={i} />;
            const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const dayRecords = attByDate[dateStr];
            const status = dayRecords ? dominantStatus(dayRecords) : undefined;
            const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
            const isWeekend = (i % 7 === 0) || (i % 7 === 6);
            const isSelected = dateStr === selectedDate;
            const hasRecords = !!dayRecords;

            return (
              <div
                key={i}
                className="flex flex-col items-center justify-center py-1 gap-0.5"
              >
                <button
                  onClick={() => setSelectedDate(isSelected ? null : dateStr)}
                  title={status ? `${status.charAt(0).toUpperCase() + status.slice(1)} — click to view` : undefined}
                  className={[
                    "flex items-center justify-center w-8 h-8 rounded-full text-xs font-medium transition-colors",
                    isSelected ? "ring-2 ring-offset-1 ring-gray-400" : "",
                    status ? STATUS_COLORS[status] :
                      isToday ? "ring-2 ring-emerald-400 text-emerald-700 font-semibold" :
                        isWeekend ? "text-gray-300 cursor-default" : "text-gray-500 hover:bg-gray-100",
                    hasRecords ? "cursor-pointer" : "",
                  ].join(" ")}
                >
                  {day}
                </button>
                {/* dot indicators for multiple records */}
                {dayRecords && dayRecords.length > 1 && (
                  <span className="text-[9px] text-gray-400">{dayRecords.length}</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-gray-100">
          {STAT_CONFIG.map(s => (
            <div key={s.key} className="flex items-center gap-1.5 text-xs text-gray-500">
              <span className={`h-2.5 w-2.5 rounded-full ${s.dot}`} />
              {s.label}
            </div>
          ))}
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <span className="h-2.5 w-2.5 rounded-full ring-2 ring-emerald-400" />
            Today
          </div>
        </div>
      </div>

      {/* Date detail modal */}
      {selectedDate && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
          onClick={() => setSelectedDate(null)}
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/30" />

          {/* Sheet */}
          <div
            className="relative w-full max-w-sm bg-white rounded-2xl shadow-xl overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {new Date(selectedDate + "T00:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">{selectedRecords.length} record{selectedRecords.length !== 1 ? "s" : ""}</p>
              </div>
              <button onClick={() => setSelectedDate(null)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="px-5 py-2 max-h-72 overflow-y-auto">
              {selectedRecords.length === 0 ? (
                <p className="text-xs text-gray-400 py-4 text-center">No attendance records for this date.</p>
              ) : (
                <div className="divide-y divide-gray-100">
                  {selectedRecords.map(rec => {
                    const sched = scheduleMap[rec.schedule_id];
                    const subj = sched ? subjectMap[sched.subject_id] : undefined;
                    const timeLabel = sched
                      ? `${sched.start_time.slice(0, 5)} – ${sched.end_time.slice(0, 5)}`
                      : null;
                    return (
                      <div key={rec.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-gray-800 truncate">
                            {subj?.name ?? (sched ? `Schedule #${sched.id}` : `Record #${rec.id}`)}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            {subj?.code && (
                              <span className="text-xs text-gray-400 font-mono">{subj.code}</span>
                            )}
                            {timeLabel && (
                              <span className="text-xs text-gray-400">{timeLabel}</span>
                            )}
                            {subj?.subject_type && (
                              <span className="text-xs text-gray-400 capitalize">{subj.subject_type}</span>
                            )}
                          </div>
                        </div>
                        <span className={`flex-shrink-0 text-xs rounded-full px-2.5 py-0.5 font-medium capitalize ${STATUS_BADGE[rec.status as AttendanceStatus]}`}>
                          {rec.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudentProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [user, setUser] = useState<UserType | null>(null);
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [attendance, setAttendance] = useState<StudentAttendance[]>([]);
  const [schedules, setSchedules] = useState<ClassSchedule[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"enrollments" | "attendance">("enrollments");

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const profileData = await api.get<StudentProfile>(`/api/student-profiles/${id}`);
        setProfile(profileData);
        const [userData, enrollData, courseData, semData, attData, subjectData] = await Promise.all([
          api.get<UserType>(`/api/users/${profileData.user_id}`),
          api.get<PaginatedResponse<StudentEnrollment>>(`/api/enrollments?student_id=${id}&limit=100`),
          api.get<PaginatedResponse<Course>>("/api/courses?limit=200"),
          api.get<PaginatedResponse<Semester>>("/api/semesters?limit=200"),
          api.get<PaginatedResponse<StudentAttendance>>(`/api/attendance?student_id=${id}&limit=500`),
          api.get<PaginatedResponse<Subject>>("/api/subjects?limit=200"),
        ]);
        setUser(userData);
        setEnrollments(enrollData.items);
        setCourses(courseData.items);
        setSemesters(semData.items);
        setAttendance(attData.items);
        setSubjects(subjectData.items);

        // Fetch schedules for all divisions the student is enrolled in
        const divisionIds = [...new Set(enrollData.items.map(e => e.division_id))];
        if (divisionIds.length > 0) {
          const scheduleResults = await Promise.all(
            divisionIds.map(divId =>
              api.get<PaginatedResponse<ClassSchedule>>(`/api/class-schedules?division_id=${divId}&limit=200`)
            )
          );
          setSchedules(scheduleResults.flatMap(r => r.items));
        }
      } catch { /* silent */ } finally { setLoading(false); }
    }
    load();
  }, [id]);

  const courseMap = Object.fromEntries(courses.map(c => [c.id, c]));
  const semesterMap = Object.fromEntries(semesters.map(s => [s.id, s]));

  if (loading) {
    return (
      <div>
        <Header title="Student Profile" />
        <div className="flex justify-center py-20"><Spinner /></div>
      </div>
    );
  }

  if (!profile || !user) {
    return (
      <div>
        <Header title="Student Profile" />
        <div className="p-6 text-sm text-gray-400">Student not found.</div>
      </div>
    );
  }

  const fullName = `${user.first_name} ${user.last_name}`;

  return (
    <div>
      <Header title="Student Profile" />
      <div className="p-6 max-w-4xl mx-auto space-y-5">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        {/* Identity card */}
        <div className="rounded-2xl bg-white shadow-sm ring-1 ring-gray-100 p-6">
          <div className="flex items-start gap-4">
            <div className={`h-16 w-16 flex-shrink-0 rounded-2xl flex items-center justify-center text-xl font-bold text-white ${avatarColor(user.id)}`}>
              {initials(user.first_name, user.last_name)}
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-semibold text-gray-900">{fullName}</h1>
              <p className="text-sm text-gray-400 mt-0.5 font-mono">#{profile.enrollment_number}</p>
              <div className="flex flex-wrap gap-2 mt-2">
                <span className={`inline-flex text-xs rounded-full px-2.5 py-0.5 font-medium ${user.is_active ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                  {user.is_active ? "Active" : "Inactive"}
                </span>
                {profile.class_grade && (
                  <span className="inline-flex text-xs rounded-full px-2.5 py-0.5 font-medium bg-indigo-50 text-indigo-700">{profile.class_grade}</span>
                )}
                {profile.gender && (
                  <span className="inline-flex text-xs rounded-full px-2.5 py-0.5 font-medium bg-gray-100 text-gray-600 capitalize">{profile.gender}</span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Detail icon={<Mail className="h-4 w-4" />} label="Email" value={user.email} />
            <Detail icon={<Phone className="h-4 w-4" />} label="Phone" value={user.phone ?? ""} />
            <Detail icon={<Calendar className="h-4 w-4" />} label="Date of Birth" value={profile.date_of_birth ?? ""} />
            <Detail icon={<Calendar className="h-4 w-4" />} label="Admission Date" value={profile.admission_date ?? ""} />
          </div>
        </div>

        {/* Guardian */}
        {(profile.guardian_name || profile.guardian_phone || profile.guardian_email) && (
          <div className="rounded-2xl bg-white shadow-sm ring-1 ring-gray-100 p-6">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Guardian / Parent</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {profile.guardian_name && <Detail icon={<User className="h-4 w-4" />} label="Name" value={profile.guardian_name} />}
              {profile.guardian_phone && <Detail icon={<Phone className="h-4 w-4" />} label="Phone" value={profile.guardian_phone} />}
              {profile.guardian_email && <Detail icon={<Mail className="h-4 w-4" />} label="Email" value={profile.guardian_email} />}
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="rounded-2xl bg-white shadow-sm ring-1 ring-gray-100 overflow-hidden">
          <div className="flex border-b border-gray-100">
            <button
              onClick={() => setTab("enrollments")}
              className={[
                "flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-px",
                tab === "enrollments"
                  ? "border-emerald-500 text-emerald-700"
                  : "border-transparent text-gray-500 hover:text-gray-700",
              ].join(" ")}
            >
              <GraduationCap className="h-4 w-4" />
              Enrollments
              <span className="text-xs text-gray-400">{enrollments.length}</span>
            </button>
            <button
              onClick={() => setTab("attendance")}
              className={[
                "flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-px",
                tab === "attendance"
                  ? "border-emerald-500 text-emerald-700"
                  : "border-transparent text-gray-500 hover:text-gray-700",
              ].join(" ")}
            >
              <CalendarCheck className="h-4 w-4" />
              Attendance
              <span className="text-xs text-gray-400">{attendance.length}</span>
            </button>
          </div>

          <div className="p-6">
            {tab === "enrollments" && (
              enrollments.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-8 text-gray-400">
                  <GraduationCap className="h-8 w-8" />
                  <p className="text-xs">No enrollments found.</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {enrollments.map(e => (
                    <div key={e.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {courseMap[e.course_id]?.name ?? `Course #${e.course_id}`}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {semesterMap[e.semester_id]?.name ?? `Sem #${e.semester_id}`}
                          {e.batch_id && ` · Batch #${e.batch_id}`}
                          {e.end_date && ` · Graduated ${e.end_date}`}
                        </p>
                      </div>
                      <span className={`flex-shrink-0 text-xs rounded px-1.5 py-0.5 font-medium ${e.status === "active" ? "bg-green-50 text-green-700" :
                        e.status === "graduated" ? "bg-emerald-50 text-emerald-700" :
                          e.status === "dropped" ? "bg-red-50 text-red-700" :
                            "bg-gray-100 text-gray-500"
                        }`}>
                        {STATUS_LABELS[e.status] ?? e.status}
                      </span>
                    </div>
                  ))}
                </div>
              )
            )}

            {tab === "attendance" && (
              attendance.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-8 text-gray-400">
                  <CalendarCheck className="h-8 w-8" />
                  <p className="text-xs">No attendance records found.</p>
                </div>
              ) : (
                <AttendanceCalendar records={attendance} schedules={schedules} subjects={subjects} />
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
