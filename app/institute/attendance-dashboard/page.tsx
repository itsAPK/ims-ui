"use client";

import {
  BarChart3,
  BookMarked,
  CalendarDays,
  ChevronDown,
  Filter,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import type {
  AttendanceDashboard,
  Batch,
  Course,
  Division,
  PaginatedResponse,
  Semester,
} from "@/lib/types";

type PeriodType = "day" | "week" | "month" | "semester";

const PERIOD_TABS: { value: PeriodType; label: string }[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "semester", label: "Semester" },
];

function pctColor(pct: number): string {
  if (pct >= 85) return "text-green-700 bg-green-50 ring-green-200";
  if (pct >= 75) return "text-amber-700 bg-amber-50 ring-amber-200";
  return "text-red-700 bg-red-50 ring-red-200";
}

function pctBarColor(pct: number): string {
  if (pct >= 85) return "bg-green-500";
  if (pct >= 75) return "bg-amber-400";
  return "bg-red-500";
}

function AttendanceBar({ pct }: { pct: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-32 rounded-full bg-gray-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${pctBarColor(pct)}`}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
      <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ${pctColor(pct)}`}>
        {pct.toFixed(1)}%
      </span>
    </div>
  );
}

export default function AttendanceDashboardPage() {
  const today = new Date().toISOString().split("T")[0];

  const [periodType, setPeriodType] = useState<PeriodType>("week");
  const [refDate, setRefDate] = useState(today);

  // Semester view controls
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedSemesterId, setSelectedSemesterId] = useState("");
  const [semesterMode, setSemesterMode] = useState<"course" | "semester">("course");

  // Optional filters
  const [showFilters, setShowFilters] = useState(false);
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [selectedDivisionId, setSelectedDivisionId] = useState("");
  const [filterSemesterId, setFilterSemesterId] = useState("");

  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [divisions, setDivisions] = useState<Division[]>([]);

  // Semesters filtered for the selected course in semester view
  const courseSemesters = semesters.filter(
    (s) => !selectedCourseId || String(s.course_id) === selectedCourseId,
  );

  const [dashboard, setDashboard] = useState<AttendanceDashboard | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Load reference data on mount
  useEffect(() => {
    Promise.all([
      api.get<PaginatedResponse<Course>>("/api/courses?is_active=true&limit=200"),
      api.get<PaginatedResponse<Batch>>("/api/batches?is_active=true&limit=200"),
      api.get<PaginatedResponse<Semester>>("/api/semesters?limit=200"),
    ])
      .then(([c, b, s]) => {
        setCourses(c.items.filter((x) => x.is_active));
        setBatches(b.items.filter((x) => x.is_active));
        setSemesters(s.items);
      })
      .catch(() => undefined);
  }, []);

  // Load divisions when batch changes (uses batch's current semester)
  useEffect(() => {
    if (!selectedBatchId) {
      setDivisions([]);
      setSelectedDivisionId("");
      return;
    }
    const batch = batches.find((b) => b.id === Number(selectedBatchId));
    if (!batch?.current_semester_id) {
      setDivisions([]);
      return;
    }
    api
      .get<PaginatedResponse<Division>>(
        `/api/divisions?semester_id=${batch.current_semester_id}&limit=200`,
      )
      .then((r) => setDivisions(r.items.filter((d) => d.is_active)))
      .catch(() => undefined);
  }, [selectedBatchId, batches]);

  // Reset semester-specific state when switching period type
  const handlePeriodChange = (pt: PeriodType) => {
    setPeriodType(pt);
    if (pt !== "semester") {
      setSelectedCourseId("");
      setSelectedSemesterId("");
    }
  };

  const isReadyToFetch =
    periodType !== "semester" ||
    (semesterMode === "course" ? !!selectedCourseId : !!selectedSemesterId);

  const fetchDashboard = useCallback(async () => {
    if (!isReadyToFetch) {
      setDashboard(null);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ period_type: periodType });

      if (periodType !== "semester") {
        params.set("date", refDate);
        if (filterSemesterId) params.set("semester_id", filterSemesterId);
      } else {
        if (semesterMode === "course" && selectedCourseId) {
          params.set("course_id", selectedCourseId);
        } else if (semesterMode === "semester" && selectedSemesterId) {
          params.set("semester_id", selectedSemesterId);
        }
      }

      if (selectedBatchId) params.set("batch_id", selectedBatchId);
      if (selectedDivisionId) params.set("division_id", selectedDivisionId);

      const data = await api.get<AttendanceDashboard>(`/api/attendance/stats?${params}`);
      setDashboard(data);
    } catch {
      setError("Failed to load attendance data.");
      setDashboard(null);
    } finally {
      setLoading(false);
    }
  }, [
    periodType,
    refDate,
    semesterMode,
    selectedCourseId,
    selectedSemesterId,
    filterSemesterId,
    selectedBatchId,
    selectedDivisionId,
    isReadyToFetch,
  ]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const overallPct =
    dashboard && dashboard.subjects.length > 0
      ? dashboard.subjects.reduce((sum, s) => sum + s.attendance_pct, 0) /
        dashboard.subjects.length
      : null;

  const totalRecords = dashboard?.subjects.reduce((s, r) => s + r.total_records, 0) ?? 0;
  const totalPresent = dashboard?.subjects.reduce((s, r) => s + r.present_count, 0) ?? 0;

  return (
    <div className="p-6 space-y-6">
      <Header title="Attendance Dashboard" />

      {/* Period selector */}
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex rounded-lg border border-gray-200 overflow-hidden">
          {PERIOD_TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => handlePeriodChange(tab.value)}
              className={[
                "px-4 py-2 text-sm font-medium transition-colors",
                periodType === tab.value
                  ? "bg-emerald-600 text-white"
                  : "bg-white text-gray-600 hover:bg-gray-50",
              ].join(" ")}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Date picker for day / week / month */}
        {periodType !== "semester" && (
          <input
            type="date"
            value={refDate}
            max={today}
            onChange={(e) => setRefDate(e.target.value)}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        )}

        {/* Semester view: course / specific-semester toggle */}
        {periodType === "semester" && (
          <div className="flex flex-col gap-2">
            {/* Mode toggle */}
            <div className="flex w-fit rounded-md border border-gray-200 overflow-hidden text-sm">
              <button
                onClick={() => { setSemesterMode("course"); setSelectedSemesterId(""); }}
                className={[
                  "px-3 py-1.5 font-medium transition-colors",
                  semesterMode === "course"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-white text-gray-500 hover:bg-gray-50",
                ].join(" ")}
              >
                By Course
              </button>
              <button
                onClick={() => { setSemesterMode("semester"); setSelectedCourseId(""); }}
                className={[
                  "px-3 py-1.5 font-medium transition-colors",
                  semesterMode === "semester"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-white text-gray-500 hover:bg-gray-50",
                ].join(" ")}
              >
                Specific Semester
              </button>
            </div>

            {/* Course selector (shows all batches + all semesters of course) */}
            {semesterMode === "course" && (
              <div className="flex items-center gap-2">
                <select
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">— Select course —</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}{c.code ? ` (${c.code})` : ""}
                    </option>
                  ))}
                </select>
                {selectedCourseId && (
                  <span className="text-xs text-gray-400">
                    All active batches · All semesters
                  </span>
                )}
              </div>
            )}

            {/* Specific semester selector */}
            {semesterMode === "semester" && (
              <select
                value={selectedSemesterId}
                onChange={(e) => setSelectedSemesterId(e.target.value)}
                className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">— Select semester —</option>
                {semesters.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        <button
          onClick={() => setShowFilters((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          <Filter className="h-4 w-4" />
          Filters
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showFilters ? "rotate-180" : ""}`} />
        </button>
      </div>

      {/* Optional filters panel */}
      {showFilters && (
        <div className="flex flex-wrap gap-4 rounded-lg border border-gray-100 bg-gray-50 p-4">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">Batch</label>
            <select
              value={selectedBatchId}
              onChange={(e) => { setSelectedBatchId(e.target.value); setSelectedDivisionId(""); }}
              className="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">All batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">Division</label>
            <select
              value={selectedDivisionId}
              onChange={(e) => setSelectedDivisionId(e.target.value)}
              disabled={!selectedBatchId || divisions.length === 0}
              className="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50"
            >
              <option value="">All divisions</option>
              {divisions.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          {/* Semester filter only for day/week/month views */}
          {periodType !== "semester" && (
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-500">Semester</label>
              <select
                value={filterSemesterId}
                onChange={(e) => setFilterSemesterId(e.target.value)}
                className="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">All semesters</option>
                {semesters.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Narrow by specific semester when "By Course" semester mode */}
          {periodType === "semester" && semesterMode === "course" && selectedCourseId && (
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-500">Narrow to semester</label>
              <select
                value={selectedSemesterId}
                onChange={(e) => setSelectedSemesterId(e.target.value)}
                className="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">All semesters</option>
                {courseSemesters.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Prompt when no selection */}
      {!isReadyToFetch && !loading && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 py-16 text-sm text-gray-400">
          <BookMarked className="h-8 w-8 mb-2 text-gray-300" />
          {semesterMode === "course"
            ? "Select a course to view attendance across all its batches and semesters."
            : "Select a semester to view attendance."}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-16">
          <Spinner />
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loading && dashboard && (
        <>
          {/* Period label */}
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <CalendarDays className="h-4 w-4" />
            <span className="font-medium text-gray-700">{dashboard.period_label}</span>
            <span>·</span>
            <span>{dashboard.start_date} to {dashboard.end_date}</span>
          </div>

          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                <BarChart3 className="h-4 w-4 text-emerald-500" />
                Overall Avg
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {overallPct !== null ? `${overallPct.toFixed(1)}%` : "—"}
              </p>
              {overallPct !== null && (
                <p className={`mt-1 text-xs font-medium ${overallPct >= 75 ? "text-green-600" : "text-red-500"}`}>
                  {overallPct >= 85 ? "Excellent" : overallPct >= 75 ? "Satisfactory" : "Below threshold"}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                <BookMarked className="h-4 w-4 text-blue-500" />
                Subjects
              </div>
              <p className="text-2xl font-bold text-gray-900">{dashboard.subjects.length}</p>
            </div>

            <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                <TrendingUp className="h-4 w-4 text-green-500" />
                Present
              </div>
              <p className="text-2xl font-bold text-gray-900">{totalPresent.toLocaleString()}</p>
              <p className="mt-1 text-xs text-gray-400">of {totalRecords.toLocaleString()} entries</p>
            </div>

            <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                <TrendingDown className="h-4 w-4 text-red-400" />
                Absent
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {dashboard.subjects.reduce((s, r) => s + r.absent_count, 0).toLocaleString()}
              </p>
            </div>
          </div>

          {/* Subject stats table */}
          {dashboard.subjects.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 py-16 text-sm text-gray-400">
              <Users className="h-8 w-8 mb-2 text-gray-300" />
              No attendance data found for this period.
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3 text-center">Classes</th>
                    <th className="px-4 py-3 text-center">Present</th>
                    <th className="px-4 py-3 text-center">Absent</th>
                    <th className="px-4 py-3 text-center">Late</th>
                    <th className="px-4 py-3 text-center">Excused</th>
                    <th className="px-4 py-3">Attendance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {dashboard.subjects.map((s) => (
                    <tr key={s.subject_id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{s.subject_name}</p>
                        {s.subject_code && (
                          <p className="text-xs text-gray-400">{s.subject_code}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center text-gray-600">{s.total_classes}</td>
                      <td className="px-4 py-3 text-center font-medium text-green-700">{s.present_count}</td>
                      <td className="px-4 py-3 text-center font-medium text-red-600">{s.absent_count}</td>
                      <td className="px-4 py-3 text-center text-amber-600">{s.late_count}</td>
                      <td className="px-4 py-3 text-center text-blue-600">{s.excused_count}</td>
                      <td className="px-4 py-3">
                        <AttendanceBar pct={s.attendance_pct} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
