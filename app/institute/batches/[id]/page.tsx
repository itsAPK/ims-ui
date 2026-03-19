"use client";

import { ArrowLeft, Award, BookOpen, Calendar, ChevronsRight, GraduationCap, Pencil, Plus, Search, Tag, Trash2, Users } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import LoadingScreen from "@/components/ui/LoadingScreen";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import type {
  Batch,
  BatchSemester,
  Course,
  Division,
  PaginatedResponse,
  Semester,
  Specialization,
  StudentEnrollment,
  StudentProfile,
  User,
} from "@/lib/types";

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  semester_complete: "Completed",
  transferred: "Transferred",
  dropped: "Dropped",
  graduated: "Graduated",
};

const STATUS_BADGE: Record<string, string> = {
  active: "bg-green-50 text-green-700",
  semester_complete: "bg-blue-50 text-blue-700",
  transferred: "bg-amber-50 text-amber-700",
  dropped: "bg-red-50 text-red-700",
  graduated: "bg-emerald-50 text-emerald-700",
};

type Tab = "overview" | "students";

export default function BatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const batchId = Number(id);

  const [loading, setLoading] = useState(true);
  const [batch, setBatch] = useState<Batch | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [specialization, setSpecialization] = useState<Specialization | null>(null);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [studentProfiles, setStudentProfiles] = useState<StudentProfile[]>([]);
  const [studentUsers, setStudentUsers] = useState<User[]>([]);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(false);

  const [tab, setTab] = useState<Tab>("overview");
  const [studentsSearch, setStudentsSearch] = useState("");
  const [studentsSemTab, setStudentsSemTab] = useState<number | "all">("all");

  useEffect(() => {
    loadAll();
  }, [batchId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadAll() {
    setLoading(true);
    try {
      const b = await api.get<Batch>(`/api/batches/${batchId}`);
      setBatch(b);

      const [courseRes, semsRes, divsRes] = await Promise.all([
        api.get<PaginatedResponse<Course>>(`/api/courses?limit=200`),
        api.get<PaginatedResponse<Semester>>(`/api/semesters?course_id=${b.course_id}&limit=200`),
        api.get<PaginatedResponse<Division>>(`/api/divisions?batch_id=${batchId}&limit=200`),
      ]);
      const foundCourse = courseRes.items.find(c => c.id === b.course_id) ?? null;
      setCourse(foundCourse);
      setSemesters(semsRes.items);
      setDivisions(divsRes.items);

      if (b.specialization_id) {
        const specRes = await api.get<PaginatedResponse<Specialization>>(`/api/specializations?course_id=${b.course_id}&limit=200`);
        setSpecialization(specRes.items.find(s => s.id === b.specialization_id) ?? null);
      }
    } catch { /* silent */ } finally {
      setLoading(false);
    }
  }

  async function loadStudents() {
    setEnrollmentsLoading(true);
    try {
      const [enrollRes, profileRes, userRes] = await Promise.all([
        api.get<PaginatedResponse<StudentEnrollment>>(`/api/enrollments?batch_id=${batchId}&limit=500`),
        api.get<PaginatedResponse<StudentProfile>>("/api/student-profiles?limit=1000"),
        api.get<PaginatedResponse<User>>("/api/users?system_role=student&limit=1000"),
      ]);
      setEnrollments(enrollRes.items);
      setStudentProfiles(profileRes.items);
      setStudentUsers(userRes.items);
    } catch { /* silent */ } finally {
      setEnrollmentsLoading(false);
    }
  }

  useEffect(() => {
    if (tab === "students" && enrollments.length === 0) loadStudents();
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <LoadingScreen message="Loading batch..." />;
  if (!batch) return (
    <div className="flex flex-col items-center justify-center h-full gap-3 text-gray-400">
      <GraduationCap className="h-12 w-12" />
      <p className="text-sm">Batch not found.</p>
      <button onClick={() => router.back()} className="text-sm text-emerald-600 hover:underline">Go back</button>
    </div>
  );

  const semesterMap = Object.fromEntries(semesters.map(s => [s.id, s]));
  const divisionMap = Object.fromEntries(divisions.map(d => [d.id, d]));
  const studentMap = Object.fromEntries(studentProfiles.map(p => [p.id, p]));
  const userByUserId = Object.fromEntries(studentUsers.map(u => [u.id, u]));

  const batchSems: BatchSemester[] = batch.batch_semesters ?? [];
  const divsBySem = divisions.reduce<Record<number, Division[]>>((acc, d) => {
    if (!acc[d.semester_id]) acc[d.semester_id] = [];
    acc[d.semester_id].push(d);
    return acc;
  }, {});

  // Students tab derived data
  const enrollmentSemIds = [...new Set(enrollments.map(e => e.semester_id))];
  const filteredEnrollments = enrollments.filter(e => {
    const profile = studentMap[e.student_id];
    const user = profile ? userByUserId[profile.user_id] : undefined;
    const q = studentsSearch.toLowerCase();
    const matchesSearch = !q
      || (user ? `${user.first_name} ${user.last_name}`.toLowerCase().includes(q) : false)
      || (profile?.enrollment_number ?? "").toLowerCase().includes(q);
    const matchesSem = studentsSemTab === "all" || e.semester_id === studentsSemTab;
    return matchesSearch && matchesSem;
  });
  const groupedEnrollments = filteredEnrollments.reduce<Record<number, Record<number, StudentEnrollment[]>>>((acc, e) => {
    if (!acc[e.semester_id]) acc[e.semester_id] = {};
    if (!acc[e.semester_id][e.division_id]) acc[e.semester_id][e.division_id] = [];
    acc[e.semester_id][e.division_id].push(e);
    return acc;
  }, {});

  const currentSem = batch.current_semester_id ? semesterMap[batch.current_semester_id] : null;

  return (
    <div className="flex flex-col h-full">
      <Header title="Batch Details" />
      <div className="flex-1 overflow-y-auto p-6">

        {/* Back + title */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => router.back()}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-gray-900">{batch.name}</h1>
              <span className={`text-xs font-medium rounded-full px-2.5 py-0.5 ${batch.is_active ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                {batch.is_active ? "Active" : "Inactive"}
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-0.5">
              {course?.name ?? "—"}
              {specialization && <span className="ml-1.5 text-emerald-600">· {specialization.name}</span>}
              <span className="ml-1.5 text-gray-400">· {batch.start_year}</span>
            </p>
          </div>
          <button
            onClick={() => router.push(`/institute/batches`)}
            className="hidden sm:flex items-center gap-1.5 text-xs text-gray-500 hover:text-emerald-600 transition-colors"
          >
            <BookOpen className="h-3.5 w-3.5" /> All Batches
          </button>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {[
            { icon: <Calendar className="h-4 w-4" />, label: "Start Year", value: String(batch.start_year), color: "text-blue-600 bg-blue-50" },
            { icon: <ChevronsRight className="h-4 w-4" />, label: "Current Semester", value: currentSem?.name ?? "Not started", color: "text-emerald-600 bg-emerald-50" },
            { icon: <Users className="h-4 w-4" />, label: "Divisions", value: String(divisions.length), color: "text-violet-600 bg-violet-50" },
            { icon: <GraduationCap className="h-4 w-4" />, label: "Semesters", value: String(semesters.length), color: "text-amber-600 bg-amber-50" },
          ].map(card => (
            <div key={card.label} className="rounded-xl border border-gray-100 bg-white p-4 flex items-center gap-3">
              <div className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${card.color}`}>
                {card.icon}
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-400 truncate">{card.label}</p>
                <p className="text-sm font-semibold text-gray-800 truncate">{card.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-gray-200 mb-6">
          {(["overview", "students"] as Tab[]).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 text-sm font-medium capitalize border-b-2 transition-colors -mb-px ${
                tab === t ? "border-emerald-500 text-emerald-700" : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* ── Overview Tab ── */}
        {tab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

            {/* Semester Schedule */}
            <div className="rounded-xl border border-gray-100 bg-white overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-gray-400" />
                <h2 className="text-sm font-semibold text-gray-700">Semester Schedule</h2>
              </div>
              {batchSems.length === 0 ? (
                <p className="px-5 py-8 text-xs text-gray-400 text-center">No semester schedule defined.</p>
              ) : (
                <div className="divide-y divide-gray-50">
                  {batchSems.map(bs => {
                    const sem = semesterMap[bs.semester_id];
                    const isCurrent = batch.current_semester_id === bs.semester_id;
                    return (
                      <div key={bs.id} className="flex items-center gap-3 px-5 py-3">
                        <div className={`h-2 w-2 rounded-full shrink-0 ${isCurrent ? "bg-emerald-500" : "bg-gray-200"}`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-800">{sem?.name ?? `Sem #${bs.semester_id}`}</p>
                          {(bs.start_date || bs.end_date) && (
                            <p className="text-xs text-gray-400 mt-0.5">
                              {bs.start_date ?? "?"} → {bs.end_date ?? "?"}
                            </p>
                          )}
                        </div>
                        {isCurrent && (
                          <span className="text-xs bg-emerald-50 text-emerald-700 rounded-full px-2 py-0.5 font-medium shrink-0">Current</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Divisions by Semester */}
            <div className="rounded-xl border border-gray-100 bg-white overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 flex items-center gap-2">
                <Users className="h-4 w-4 text-gray-400" />
                <h2 className="text-sm font-semibold text-gray-700">Divisions</h2>
              </div>
              {divisions.length === 0 ? (
                <p className="px-5 py-8 text-xs text-gray-400 text-center">No divisions created yet.</p>
              ) : (
                <div className="divide-y divide-gray-50">
                  {semesters
                    .filter(s => divsBySem[s.id])
                    .map(s => (
                      <div key={s.id}>
                        <div className="px-5 py-2 bg-gray-50">
                          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{s.name}</span>
                        </div>
                        {divsBySem[s.id].map(d => (
                          <div key={d.id} className="flex items-center gap-3 px-5 py-2.5">
                            <div className="h-7 w-7 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                              <Users className="h-3.5 w-3.5 text-emerald-600" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-800">{d.name}</p>
                              {d.capacity && <p className="text-xs text-gray-400">Capacity: {d.capacity}</p>}
                            </div>
                            {d.code && (
                              <span className="text-xs text-gray-500 bg-gray-100 rounded px-2 py-0.5 shrink-0">{d.code}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    ))}
                </div>
              )}
            </div>

          </div>
        )}

        {/* ── Students Tab ── */}
        {tab === "students" && (
          <div className="rounded-xl border border-gray-100 bg-white overflow-hidden">

            {/* Search + semester filter */}
            <div className="px-5 pt-4 pb-0 border-b border-gray-100">
              <div className="relative mb-3">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by name or enrollment number…"
                  value={studentsSearch}
                  onChange={e => setStudentsSearch(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 pl-8 pr-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              {enrollmentSemIds.length > 1 && (
                <div className="flex gap-1 overflow-x-auto">
                  <button
                    onClick={() => setStudentsSemTab("all")}
                    className={`shrink-0 px-3 py-1.5 text-xs font-medium rounded-t-lg border-b-2 transition-colors ${studentsSemTab === "all" ? "border-emerald-500 text-emerald-700 bg-emerald-50/50" : "border-transparent text-gray-500 hover:text-gray-700"}`}
                  >
                    All
                  </button>
                  {enrollmentSemIds.map(sid => (
                    <button
                      key={sid}
                      onClick={() => setStudentsSemTab(sid)}
                      className={`shrink-0 px-3 py-1.5 text-xs font-medium rounded-t-lg border-b-2 transition-colors ${studentsSemTab === sid ? "border-emerald-500 text-emerald-700 bg-emerald-50/50" : "border-transparent text-gray-500 hover:text-gray-700"}`}
                    >
                      {semesterMap[sid]?.name ?? `Sem #${sid}`}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {enrollmentsLoading ? (
              <div className="flex justify-center py-16"><Spinner /></div>
            ) : enrollments.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-16 text-gray-400">
                <Users className="h-10 w-10" />
                <p className="text-sm">No students enrolled in this batch.</p>
              </div>
            ) : filteredEnrollments.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-16 text-gray-400">
                <Search className="h-10 w-10" />
                <p className="text-sm">No students match your search.</p>
              </div>
            ) : (
              <div>
                {Object.entries(groupedEnrollments).map(([semIdStr, divGroups]) => {
                  const semId = Number(semIdStr);
                  return (
                    <div key={semId}>
                      {enrollmentSemIds.length > 1 && studentsSemTab === "all" && (
                        <div className="px-5 py-2 bg-gray-50 border-b border-gray-100">
                          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                            {semesterMap[semId]?.name ?? `Semester #${semId}`}
                          </span>
                        </div>
                      )}
                      {Object.entries(divGroups).map(([divIdStr, rows]) => {
                        const divId = Number(divIdStr);
                        const div = divisionMap[divId];
                        return (
                          <div key={divId}>
                            {/* Division header */}
                            <div className="flex items-center justify-between px-5 py-2.5 bg-emerald-50/70 border-y border-emerald-100/80">
                              <div className="flex items-center gap-2">
                                <div className="h-5 w-5 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                                  <Users className="h-3 w-3 text-emerald-600" />
                                </div>
                                <span className="text-xs font-semibold text-emerald-800">
                                  {div?.name ?? `Division #${divId}`}
                                </span>
                                {div?.code && (
                                  <span className="text-xs text-emerald-600 bg-emerald-100 rounded px-1.5 py-0.5">{div.code}</span>
                                )}
                              </div>
                              <span className="text-xs text-emerald-600 font-medium">{rows.length} student{rows.length !== 1 ? "s" : ""}</span>
                            </div>

                            {/* Student rows */}
                            <div className="divide-y divide-gray-50">
                              {rows.map(e => {
                                const profile = studentMap[e.student_id];
                                const user = profile ? userByUserId[profile.user_id] : undefined;
                                const displayName = user
                                  ? `${user.first_name} ${user.last_name}`
                                  : profile?.enrollment_number ?? `#${e.student_id}`;
                                const initials = user
                                  ? `${user.first_name[0] ?? ""}${user.last_name[0] ?? ""}`.toUpperCase()
                                  : "?";
                                return (
                                  <div
                                    key={e.id}
                                    onClick={() => router.push(`/institute/students/${e.student_id}`)}
                                    className="flex items-center gap-3 px-5 py-3 cursor-pointer hover:bg-gray-50 transition-colors"
                                  >
                                    <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-semibold text-gray-500 shrink-0">
                                      {initials}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-medium text-gray-900 truncate">{displayName}</p>
                                      {profile?.enrollment_number && (
                                        <p className="text-xs text-gray-400">#{profile.enrollment_number}</p>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      {e.end_date && <span className="text-xs text-gray-400">{e.end_date}</span>}
                                      <span className={`text-xs rounded-full px-2 py-0.5 font-medium ${STATUS_BADGE[e.status] ?? "bg-gray-100 text-gray-500"}`}>
                                        {STATUS_LABELS[e.status] ?? e.status}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
                <div className="px-5 py-3 border-t border-gray-100">
                  <span className="text-xs text-gray-400">
                    {filteredEnrollments.length !== enrollments.length
                      ? `${filteredEnrollments.length} of ${enrollments.length} shown`
                      : `${enrollments.length} enrollment${enrollments.length !== 1 ? "s" : ""}`}
                  </span>
                </div>
              </div>
            )}

          </div>
        )}

      </div>
    </div>
  );
}
