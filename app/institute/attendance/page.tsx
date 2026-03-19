"use client";

import { CalendarCheck, CheckCircle2, Clock, Save, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import type {
  AttendanceBulkCreate,
  AttendanceStatus,
  Batch,
  ClassSchedule,
  PaginatedResponse,
  Semester,
  StudentAttendance,
  StudentEnrollment,
  StudentProfile,
  Subject,
  User,
} from "@/lib/types";

const DAY_NAMES: Record<string, string> = {
  monday: "Monday", tuesday: "Tuesday", wednesday: "Wednesday",
  thursday: "Thursday", friday: "Friday", saturday: "Saturday", sunday: "Sunday",
};

const STATUS_OPTIONS: { value: AttendanceStatus; label: string; color: string; icon: React.ReactNode }[] = [
  { value: "present", label: "Present", color: "bg-green-100 text-green-700 ring-green-300", icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
  { value: "absent", label: "Absent", color: "bg-red-100 text-red-700 ring-red-300", icon: <XCircle className="h-3.5 w-3.5" /> },
  { value: "late", label: "Late", color: "bg-amber-100 text-amber-700 ring-amber-300", icon: <Clock className="h-3.5 w-3.5" /> },
  { value: "excused", label: "Excused", color: "bg-blue-100 text-blue-700 ring-blue-300", icon: <CalendarCheck className="h-3.5 w-3.5" /> },
];

function fmt(time: string) {
  const [h, m] = time.split(":");
  const hour = parseInt(h);
  return `${hour % 12 || 12}:${m} ${hour >= 12 ? "PM" : "AM"}`;
}

function dateToDayName(dateStr: string) {
  return ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][new Date(dateStr + "T12:00:00").getDay()];
}

type StudentRow = {
  enrollment: StudentEnrollment;
  profile: StudentProfile;
  user: User;
  status: AttendanceStatus;
};

export default function AttendancePage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [schedules, setSchedules] = useState<ClassSchedule[]>([]);

  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [selectedScheduleId, setSelectedScheduleId] = useState("");

  const [loadingMeta, setLoadingMeta] = useState(true);
  const [loadingSchedules, setLoadingSchedules] = useState(false);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  const [rows, setRows] = useState<StudentRow[]>([]);

  useEffect(() => {
    Promise.all([
      api.get<PaginatedResponse<Batch>>("/api/batches?limit=200"),
      api.get<PaginatedResponse<Semester>>("/api/semesters?limit=200"),
      api.get<PaginatedResponse<Subject>>("/api/subjects?limit=200"),
    ]).then(([b, s, sub]) => {
      setBatches(b.items.filter(x => x.is_active));
      setSemesters(s.items);
      setSubjects(sub.items);
    }).catch(() => undefined).finally(() => setLoadingMeta(false));
  }, []);

  useEffect(() => {
    if (!selectedBatchId || !selectedDate) { setSchedules([]); setSelectedScheduleId(""); setRows([]); return; }
    const batch = batches.find(b => b.id === Number(selectedBatchId));
    if (!batch?.current_semester_id) { setSchedules([]); return; }
    const dayName = dateToDayName(selectedDate);
    setLoadingSchedules(true);
    setSelectedScheduleId("");
    setRows([]);
    api.get<PaginatedResponse<ClassSchedule>>(
      `/api/class-schedules?batch_id=${batch.id}&semester_id=${batch.current_semester_id}&day_of_week=${dayName}&is_active=true&limit=100`
    ).then(r => {
      setSchedules(r.items);
      if (r.items.length === 1) setSelectedScheduleId(String(r.items[0].id));
    }).catch(() => setSchedules([])).finally(() => setLoadingSchedules(false));
  }, [selectedBatchId, selectedDate, batches]);

  useEffect(() => {
    if (!selectedScheduleId) { setRows([]); return; }
    loadStudents();
  }, [selectedScheduleId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadStudents() {
    const schedule = schedules.find(s => s.id === Number(selectedScheduleId));
    const batch = batches.find(b => b.id === Number(selectedBatchId));
    if (!schedule || !batch?.current_semester_id) return;

    setLoadingStudents(true);
    try {
      const [enrollRes, profileRes, userRes, attRes] = await Promise.all([
        api.get<PaginatedResponse<StudentEnrollment>>(
          `/api/enrollments?batch_id=${batch.id}&semester_id=${batch.current_semester_id}&division_id=${schedule.division_id}&status=active&limit=200`
        ),
        api.get<PaginatedResponse<StudentProfile>>("/api/student-profiles?limit=200"),
        api.get<PaginatedResponse<User>>("/api/users?system_role=student&limit=200"),
        api.get<PaginatedResponse<StudentAttendance>>(
          `/api/attendance?schedule_id=${schedule.id}&date=${selectedDate}&limit=200`
        ),
      ]);

      const profileById = Object.fromEntries(profileRes.items.map(p => [p.id, p]));
      const userById = Object.fromEntries(userRes.items.map(u => [u.id, u]));
      const attByStudent = Object.fromEntries(attRes.items.map(a => [a.student_id, a.status as AttendanceStatus]));

      const newRows: StudentRow[] = [];
      for (const enrollment of enrollRes.items) {
        const profile = profileById[enrollment.student_id];
        if (!profile) continue;
        const user = userById[profile.user_id];
        if (!user) continue;
        newRows.push({ enrollment, profile, user, status: attByStudent[enrollment.student_id] ?? "present" });
      }
      newRows.sort((a, b) => `${a.user.first_name} ${a.user.last_name}`.localeCompare(`${b.user.first_name} ${b.user.last_name}`));
      setRows(newRows);
    } catch { /* silent */ } finally { setLoadingStudents(false); }
  }

  function setRowStatus(studentId: number, s: AttendanceStatus) {
    setRows(prev => prev.map(r => r.enrollment.student_id === studentId ? { ...r, status: s } : r));
  }

  function markAll(s: AttendanceStatus) {
    setRows(prev => prev.map(r => ({ ...r, status: s })));
  }

  async function handleSave() {
    const schedule = schedules.find(s => s.id === Number(selectedScheduleId));
    if (!schedule || rows.length === 0) return;
    setSaving(true); setSavedMsg("");
    try {
      const payload: AttendanceBulkCreate = {
        schedule_id: schedule.id,
        date: selectedDate,
        records: rows.map(r => ({
          student_id: r.enrollment.student_id,
          enrollment_id: r.enrollment.id,
          status: r.status,
        })),
      };
      await api.post("/api/attendance/bulk", payload);
      setSavedMsg(`Saved for ${rows.length} students`);
      setTimeout(() => setSavedMsg(""), 3000);
    } catch { /* silent */ } finally { setSaving(false); }
  }

  const subjectMap = Object.fromEntries(subjects.map(s => [s.id, s]));
  const batch = batches.find(b => b.id === Number(selectedBatchId));
  const semester = semesters.find(s => s.id === batch?.current_semester_id);
  const selectedSchedule = schedules.find(s => s.id === Number(selectedScheduleId));
  const dayName = selectedDate ? DAY_NAMES[dateToDayName(selectedDate)] : "";
  const summary = {
    present: rows.filter(r => r.status === "present").length,
    absent: rows.filter(r => r.status === "absent").length,
    late: rows.filter(r => r.status === "late").length,
    excused: rows.filter(r => r.status === "excused").length,
  };

  if (loadingMeta) return <div><Header title="Attendance" /><div className="flex justify-center py-20"><Spinner /></div></div>;

  return (
    <div>
      <Header title="Attendance" />
      <div className="p-6 space-y-5">

        {/* Filters */}
        <div className="rounded-2xl bg-white shadow-sm ring-1 ring-gray-100 p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-600">Batch</label>
              <select
                value={selectedBatchId}
                onChange={e => { setSelectedBatchId(e.target.value); setRows([]); }}
                className="h-9 rounded-lg border border-gray-200 px-3 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">Select batch</option>
                {batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-600">Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={e => setSelectedDate(e.target.value)}
                className="h-9 rounded-lg border border-gray-200 px-3 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
          {batch && semester && <p className="text-xs text-gray-400">{batch.name} · {semester.name} · {dayName}</p>}

          {/* Schedule slot selector */}
          {selectedBatchId && selectedDate && (
            loadingSchedules ? (
              <div className="flex items-center gap-2 text-xs text-gray-400"><Spinner /><span>Loading schedule…</span></div>
            ) : schedules.length === 0 ? (
              <p className="text-xs text-amber-600">No scheduled classes for {dayName}. Set up the class schedule first.</p>
            ) : (
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-xs font-medium text-gray-500">Class:</span>
                {schedules.map(s => {
                  const sub = subjectMap[s.subject_id];
                  const active = String(s.id) === selectedScheduleId;
                  return (
                    <button
                      key={s.id}
                      onClick={() => setSelectedScheduleId(String(s.id))}
                      className={[
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ring-1 transition-all",
                        active ? "bg-emerald-600 text-white ring-emerald-600" : "bg-white text-gray-700 ring-gray-200 hover:ring-emerald-300",
                      ].join(" ")}
                    >
                      <Clock className="h-3 w-3" />
                      {sub?.name ?? `Subject #${s.subject_id}`}
                      <span className={active ? "opacity-80" : "opacity-50"}>{fmt(s.start_time)}–{fmt(s.end_time)}</span>
                    </button>
                  );
                })}
              </div>
            )
          )}
        </div>

        {/* Student list */}
        {selectedScheduleId && (
          loadingStudents ? (
            <div className="flex justify-center py-16"><Spinner /></div>
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-gray-400">
              <CalendarCheck className="h-10 w-10" />
              <p className="text-sm">No active students for this class.</p>
            </div>
          ) : (
            <div className="rounded-2xl bg-white shadow-sm ring-1 ring-gray-100 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-gray-100">
                <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                  <span className="font-semibold text-gray-700">{rows.length} students</span>
                  {selectedSchedule && <span className="text-gray-400">· {subjectMap[selectedSchedule.subject_id]?.name} · {fmt(selectedSchedule.start_time)}–{fmt(selectedSchedule.end_time)}</span>}
                  <span>·</span>
                  <span className="text-green-600">{summary.present} present</span>
                  <span>·</span>
                  <span className="text-red-600">{summary.absent} absent</span>
                  {summary.late > 0 && <><span>·</span><span className="text-amber-600">{summary.late} late</span></>}
                  {summary.excused > 0 && <><span>·</span><span className="text-blue-600">{summary.excused} excused</span></>}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-gray-400 mr-1">Mark all:</span>
                  {STATUS_OPTIONS.map(opt => (
                    <button key={opt.value} onClick={() => markAll(opt.value)} className={`text-xs px-2.5 py-1 rounded-md font-medium ring-1 transition-colors ${opt.color}`}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-gray-50">
                {rows.map((row, idx) => (
                  <div key={row.enrollment.id} className="flex items-center gap-4 px-5 py-3">
                    <span className="w-6 text-xs text-gray-300 text-right flex-shrink-0">{idx + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{row.user.first_name} {row.user.last_name}</p>
                      <p className="text-xs text-gray-400 font-mono">{row.profile.enrollment_number}</p>
                    </div>
                    <div className="flex gap-1.5 flex-shrink-0">
                      {STATUS_OPTIONS.map(o => (
                        <button
                          key={o.value}
                          onClick={() => setRowStatus(row.enrollment.student_id, o.value)}
                          className={["flex items-center gap-1 text-xs px-2 py-1 rounded-lg font-medium ring-1 transition-all",
                            row.status === o.value ? o.color : "bg-gray-50 text-gray-400 ring-gray-200 hover:bg-gray-100",
                          ].join(" ")}
                        >
                          {o.icon}
                          <span className="hidden sm:inline">{o.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-gray-100 bg-gray-50">
                {savedMsg ? <p className="text-sm text-emerald-600 font-medium">{savedMsg}</p> : <span />}
                <Button onClick={handleSave} loading={saving} size="sm">
                  <Save className="h-4 w-4 mr-1.5" /> Save Attendance
                </Button>
              </div>
            </div>
          )
        )}

        {!selectedBatchId && (
          <div className="flex flex-col items-center gap-2 py-16 text-gray-300">
            <CalendarCheck className="h-12 w-12" />
            <p className="text-sm">Select a batch and date to mark attendance.</p>
          </div>
        )}
      </div>
    </div>
  );
}
