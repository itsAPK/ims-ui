"use client";

import { GraduationCap, Pencil, Plus, Tag, Trash2, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Input from "@/components/ui/Input";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import type {
  Batch,
  BatchCreate,
  BatchSemesterCreate,
  BatchUpdate,
  Course,
  Division,
  EnrollmentCreate,
  Institute,
  PaginatedResponse,
  Semester,
  Specialization,
  StudentEnrollment,
  StudentProfile,
} from "@/lib/types";

const EMPTY_FORM: BatchCreate = {
  course_id: 0,
  name: "",
  start_year: new Date().getFullYear(),
  current_semester_id: null,
  is_active: true,
  institute_id: null,
  specialization_id: null,
  batch_semesters: [],
};

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  semester_complete: "Completed",
  transferred: "Transferred",
  dropped: "Dropped",
  graduated: "Graduated",
};

export default function AdminBatchesPage() {
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [total, setTotal] = useState(0);
  const [filterSpecializations, setFilterSpecializations] = useState<Specialization[]>([]);

  const [filterInstitute, setFilterInstitute] = useState("");
  const [filterCourse, setFilterCourse] = useState("");

  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Batch | null>(null);
  const [form, setForm] = useState<BatchCreate>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteItem, setDeleteItem] = useState<Batch | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [modalSemesters, setModalSemesters] = useState<Semester[]>([]);
  const [modalSpecializations, setModalSpecializations] = useState<Specialization[]>([]);
  const [batchSemesters, setBatchSemesters] = useState<BatchSemesterCreate[]>([]);

  // Students panel
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(false);
  const [studentProfiles, setStudentProfiles] = useState<StudentProfile[]>([]);
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [showEnrollForm, setShowEnrollForm] = useState(false);
  const [enrollForm, setEnrollForm] = useState<Partial<EnrollmentCreate>>({});
  const [enrollSaving, setEnrollSaving] = useState(false);
  const [enrollDivisions, setEnrollDivisions] = useState<Division[]>([]);

  useEffect(() => {
    api.get<PaginatedResponse<Institute>>("/api/institutes?limit=200")
      .then(r => setInstitutes(r.items)).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!filterInstitute) { setCourses([]); setFilterCourse(""); return; }
    api.get<PaginatedResponse<Course>>(`/api/courses?institute_id=${filterInstitute}&limit=200`)
      .then(r => setCourses(r.items)).catch(() => undefined);
    setFilterCourse("");
  }, [filterInstitute]);

  useEffect(() => {
    if (!filterCourse) { setBatches([]); setFilterSpecializations([]); return; }
    fetchBatches();
    api.get<PaginatedResponse<Semester>>(`/api/semesters?course_id=${filterCourse}&limit=200`)
      .then(r => setSemesters(r.items)).catch(() => undefined);
    api.get<PaginatedResponse<Specialization>>(`/api/specializations?course_id=${filterCourse}&limit=200`)
      .then(r => setFilterSpecializations(r.items)).catch(() => undefined);
  }, [filterCourse]); // eslint-disable-line react-hooks/exhaustive-deps

  async function fetchBatches() {
    if (!filterCourse) return;
    setLoading(true);
    try {
      const data = await api.get<PaginatedResponse<Batch>>(`/api/batches?course_id=${filterCourse}&limit=200`);
      setBatches(data.items);
      setTotal(data.total);
    } catch { setBatches([]); } finally { setLoading(false); }
  }

  // Modal: load semesters and specializations for the selected course
  useEffect(() => {
    const courseId = editing ? editing.course_id : Number(form.course_id) || 0;
    if (!courseId) { setModalSemesters([]); setModalSpecializations([]); return; }
    api.get<PaginatedResponse<Semester>>(`/api/semesters?course_id=${courseId}&limit=200`)
      .then(r => setModalSemesters(r.items)).catch(() => undefined);
    api.get<PaginatedResponse<Specialization>>(`/api/specializations?course_id=${courseId}&limit=200`)
      .then(r => setModalSpecializations(r.items)).catch(() => undefined);
  }, [form.course_id, editing]);

  // Pre-populate batch semesters when modal semesters load (create mode only)
  useEffect(() => {
    if (!editing) {
      setBatchSemesters(modalSemesters.map(s => ({ semester_id: s.id, start_date: null, end_date: null })));
    }
  }, [modalSemesters, editing]);

  // Students panel: load enrollments when batch is selected
  useEffect(() => {
    if (!selectedBatch) { setEnrollments([]); return; }
    loadBatchStudents();
    api.get<PaginatedResponse<StudentProfile>>("/api/student-profiles?limit=500")
      .then(r => setStudentProfiles(r.items)).catch(() => undefined);
  }, [selectedBatch]); // eslint-disable-line react-hooks/exhaustive-deps

  // Enroll form: load divisions when semester changes
  useEffect(() => {
    const semId = enrollForm.semester_id;
    if (!semId) { setEnrollDivisions([]); return; }
    api.get<PaginatedResponse<Division>>(`/api/divisions?semester_id=${semId}&limit=200`)
      .then(r => setEnrollDivisions(r.items)).catch(() => undefined);
  }, [enrollForm.semester_id]);

  async function loadBatchStudents() {
    if (!selectedBatch) return;
    setEnrollmentsLoading(true);
    try {
      const data = await api.get<PaginatedResponse<StudentEnrollment>>(
        `/api/enrollments?batch_id=${selectedBatch.id}&limit=200`
      );
      setEnrollments(data.items);
    } catch { setEnrollments([]); } finally { setEnrollmentsLoading(false); }
  }

  function openStudentsPanel(b: Batch) {
    setSelectedBatch(b);
    setShowEnrollForm(false);
    setEnrollForm({});
    if (b.current_semester_id) {
      api.get<PaginatedResponse<Division>>(`/api/divisions?semester_id=${b.current_semester_id}&limit=200`)
        .then(r => setDivisions(r.items)).catch(() => undefined);
    }
  }

  function openEnrollForm() {
    if (!selectedBatch) return;
    setEnrollForm({
      course_id: selectedBatch.course_id,
      batch_id: selectedBatch.id,
      semester_id: selectedBatch.current_semester_id ?? undefined,
      division_id: undefined,
      student_id: undefined,
    });
    setShowEnrollForm(true);
  }

  async function handleEnroll() {
    if (!enrollForm.student_id || !enrollForm.semester_id || !enrollForm.division_id) return;
    setEnrollSaving(true);
    try {
      await api.post("/api/enrollments", { ...enrollForm, status: "active" });
      setShowEnrollForm(false);
      setEnrollForm({});
      loadBatchStudents();
    } catch { /* silent */ } finally { setEnrollSaving(false); }
  }

  function openCreate() {
    setEditing(null);
    setBatchSemesters([]);
    setForm({
      ...EMPTY_FORM,
      institute_id: filterInstitute ? Number(filterInstitute) : null,
      course_id: filterCourse ? Number(filterCourse) : 0,
    });
    setShowModal(true);
  }

  function openEdit(b: Batch) {
    setEditing(b);
    setForm({
      course_id: b.course_id,
      name: b.name,
      start_year: b.start_year,
      current_semester_id: b.current_semester_id,
      is_active: b.is_active,
      institute_id: b.institute_id,
      specialization_id: b.specialization_id ?? null,
      batch_semesters: [],
    });
    setShowModal(true);
  }

  async function handleSave() {
    if (!form.course_id || !form.name || !form.start_year) return;
    setSaving(true);
    try {
      if (editing) {
        const body: BatchUpdate = {
          name: form.name,
          current_semester_id: form.current_semester_id,
          is_active: form.is_active,
          specialization_id: form.specialization_id,
        };
        await api.patch(`/api/batches/${editing.id}`, body);
      } else {
        await api.post("/api/batches", { ...form, batch_semesters: batchSemesters });
      }
      setShowModal(false);
      fetchBatches();
    } catch { /* silent */ } finally { setSaving(false); }
  }

  async function handleDelete() {
    if (!deleteItem) return;
    setDeleting(true);
    try {
      await api.delete(`/api/batches/${deleteItem.id}`);
      setDeleteItem(null);
      fetchBatches();
    } catch { /* silent */ } finally { setDeleting(false); }
  }

  function updateBatchSemDate(semesterId: number, field: "start_date" | "end_date", value: string) {
    setBatchSemesters(prev =>
      prev.map(bs => bs.semester_id === semesterId ? { ...bs, [field]: value || null } : bs)
    );
  }

  const courseMap = Object.fromEntries(courses.map(c => [c.id, c]));
  const semesterMap = Object.fromEntries(semesters.map(s => [s.id, s]));
  const specializationMap = Object.fromEntries(filterSpecializations.map(s => [s.id, s]));
  const studentMap = Object.fromEntries(studentProfiles.map(s => [s.id, s]));
  const divisionMap = Object.fromEntries(divisions.map(d => [d.id, d]));

  return (
    <div className="flex h-full">
      {/* Main content */}
      <div className={`flex-1 transition-all ${selectedBatch ? "mr-[400px]" : ""}`}>
        <Header title="Batches" />
        <div className="p-6">
          {/* Filters + actions */}
          <div className="flex flex-wrap items-end gap-3 mb-6">
            {[
              { label: "Institute", value: filterInstitute, onChange: setFilterInstitute, options: institutes.map(i => ({ value: String(i.id), label: i.name })), disabled: false },
              { label: "Course", value: filterCourse, onChange: setFilterCourse, options: courses.map(c => ({ value: String(c.id), label: c.name })), disabled: !filterInstitute },
            ].map(({ label, value, onChange, options, disabled }) => (
              <div key={label} className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-500">{label}</label>
                <select value={value} onChange={e => onChange(e.target.value)} disabled={disabled} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50">
                  <option value="">Select {label.toLowerCase()}</option>
                  {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            ))}
            <Button onClick={openCreate} disabled={!filterCourse} variant="primary">
              <Plus className="h-4 w-4 mr-1.5" /> New Batch
            </Button>
          </div>

          {/* Table */}
          {!filterCourse ? (
            <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
              <GraduationCap className="h-12 w-12" />
              <p className="text-sm">Select a course to view its batches.</p>
            </div>
          ) : loading ? (
            <div className="flex justify-center py-20"><Spinner /></div>
          ) : batches.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
              <GraduationCap className="h-12 w-12" />
              <p className="text-sm">No batches yet. Create the first one.</p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
              <div className="px-4 py-2.5 border-b border-gray-100 text-xs text-gray-500">{total} batch{total !== 1 ? "es" : ""}</div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50 text-xs font-medium text-gray-500 uppercase tracking-wide">
                    <th className="px-4 py-3 text-left">Name</th>
                    <th className="px-4 py-3 text-left">Year</th>
                    <th className="px-4 py-3 text-left">Specialization</th>
                    <th className="px-4 py-3 text-left">Current Semester</th>
                    <th className="px-4 py-3 text-left">Status</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {batches.map(b => (
                    <tr key={b.id} className={`hover:bg-gray-50 transition-colors ${selectedBatch?.id === b.id ? "bg-indigo-50/50" : ""}`}>
                      <td className="px-4 py-3 font-medium text-gray-900">{b.name}</td>
                      <td className="px-4 py-3 text-gray-600">{b.start_year}</td>
                      <td className="px-4 py-3 text-gray-500 text-xs">
                        {b.specialization_id ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-indigo-700">
                            <Tag className="h-3 w-3" />
                            {specializationMap[b.specialization_id]?.name ?? `Spec #${b.specialization_id}`}
                          </span>
                        ) : <span className="text-gray-300">—</span>}
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs">
                        {b.current_semester_id ? (semesterMap[b.current_semester_id]?.name ?? `Sem #${b.current_semester_id}`) : <span className="text-gray-300">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${b.is_active ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                          {b.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => openStudentsPanel(b)} title="View students" className={`p-1.5 rounded-lg transition-colors ${selectedBatch?.id === b.id ? "bg-indigo-100 text-indigo-700" : "text-gray-400 hover:text-indigo-600 hover:bg-indigo-50"}`}><Users className="h-3.5 w-3.5" /></button>
                          <button onClick={() => openEdit(b)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"><Pencil className="h-3.5 w-3.5" /></button>
                          <button onClick={() => setDeleteItem(b)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Students side panel */}
      {selectedBatch && (
        <div className="fixed right-0 top-0 h-full w-[400px] bg-white border-l border-gray-200 flex flex-col shadow-xl z-30">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <div>
              <p className="text-sm font-semibold text-gray-900">{selectedBatch.name} — Students</p>
              <p className="text-xs text-gray-400">
                {selectedBatch.current_semester_id ? (semesterMap[selectedBatch.current_semester_id]?.name ?? "—") : "No current semester"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="primary" onClick={openEnrollForm}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Enroll
              </Button>
              <button onClick={() => { setSelectedBatch(null); setShowEnrollForm(false); }} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"><X className="h-4 w-4" /></button>
            </div>
          </div>

          {/* Enroll form */}
          {showEnrollForm && (
            <div className="border-b border-indigo-100 bg-indigo-50/50 p-4 space-y-3">
              <p className="text-xs font-semibold text-indigo-700 uppercase tracking-wide">New Enrollment</p>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Student</label>
                <select
                  value={enrollForm.student_id ?? ""}
                  onChange={e => setEnrollForm(f => ({ ...f, student_id: Number(e.target.value) }))}
                  className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Select student</option>
                  {studentProfiles.map(s => (
                    <option key={s.id} value={s.id}>{s.enrollment_number}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Semester</label>
                <select
                  value={enrollForm.semester_id ?? ""}
                  onChange={e => setEnrollForm(f => ({ ...f, semester_id: Number(e.target.value), division_id: undefined }))}
                  className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Select semester</option>
                  {modalSemesters.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Division</label>
                <select
                  value={enrollForm.division_id ?? ""}
                  onChange={e => setEnrollForm(f => ({ ...f, division_id: Number(e.target.value) }))}
                  disabled={!enrollForm.semester_id}
                  className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                >
                  <option value="">Select division</option>
                  {enrollDivisions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="flex gap-2 pt-1">
                <button onClick={() => setShowEnrollForm(false)} className="flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-50">Cancel</button>
                <button
                  onClick={handleEnroll}
                  disabled={enrollSaving || !enrollForm.student_id || !enrollForm.semester_id || !enrollForm.division_id}
                  className="flex-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {enrollSaving ? "Saving…" : "Enroll"}
                </button>
              </div>
            </div>
          )}

          {/* Enrollment list */}
          <div className="flex-1 overflow-y-auto">
            {enrollmentsLoading ? (
              <div className="flex justify-center py-10"><Spinner /></div>
            ) : enrollments.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-16 text-gray-400">
                <Users className="h-8 w-8" />
                <p className="text-xs">No students enrolled in this batch.</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {enrollments.map(e => {
                  const student = studentMap[e.student_id];
                  const div = divisionMap[e.division_id];
                  const sem = semesterMap[e.semester_id];
                  return (
                    <div key={e.id} className="px-4 py-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{student?.enrollment_number ?? `#${e.student_id}`}</p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            {sem?.name ?? `Sem #${e.semester_id}`} · {div?.name ?? `Div #${e.division_id}`}
                          </p>
                        </div>
                        <span className={`text-xs rounded px-1.5 py-0.5 font-medium ${e.status === "active" ? "bg-green-50 text-green-700" :
                            e.status === "graduated" ? "bg-indigo-50 text-indigo-700" :
                              e.status === "dropped" ? "bg-red-50 text-red-700" :
                                "bg-gray-100 text-gray-500"
                          }`}>
                          {STATUS_LABELS[e.status] ?? e.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <div className="px-4 py-2 border-t border-gray-100 text-xs text-gray-400">{enrollments.length} enrollment{enrollments.length !== 1 ? "s" : ""}</div>
        </div>
      )}

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl flex flex-col" style={{ maxHeight: "90vh" }}>
            <div className="px-6 pt-6 pb-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">{editing ? "Edit Batch" : "New Batch"}</h2>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {!editing && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Course</label>
                  <select value={form.course_id || ""} onChange={e => setForm(f => ({ ...f, course_id: Number(e.target.value), specialization_id: null }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="">Select course</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              )}
              {editing && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Course</label>
                  <input value={courseMap[editing.course_id]?.name ?? `Course #${editing.course_id}`} disabled className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500" />
                </div>
              )}

              {/* Specialization selector */}
              {(form.course_id || editing) && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Specialization <span className="text-gray-400 font-normal">(optional)</span></label>
                  <select
                    value={form.specialization_id ?? ""}
                    onChange={e => setForm(f => ({ ...f, specialization_id: e.target.value ? Number(e.target.value) : null }))}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">No specialization</option>
                    {modalSpecializations.map(s => <option key={s.id} value={s.id}>{s.name}{s.code ? ` (${s.code})` : ""}</option>)}
                  </select>
                  {modalSpecializations.length === 0 && !!form.course_id && (
                    <p className="text-xs text-gray-400 mt-1">No specializations defined for this course.</p>
                  )}
                </div>
              )}

              <Input label="Batch Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. 2025 or 2025-2026" />
              <Input label="Start Year" type="number" value={form.start_year} onChange={e => setForm(f => ({ ...f, start_year: Number(e.target.value) }))} min={2000} max={2100} disabled={!!editing} />

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Current Semester</label>
                <select value={form.current_semester_id ?? ""} onChange={e => setForm(f => ({ ...f, current_semester_id: e.target.value ? Number(e.target.value) : null }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                  <option value="">None (not started)</option>
                  {modalSemesters.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>

              {/* Semester schedule — create mode only */}
              {!editing && batchSemesters.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Semester Schedule</label>
                  <div className="rounded-lg border border-gray-200 overflow-hidden">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                          <th className="px-3 py-2 text-left font-medium text-gray-500">Semester</th>
                          <th className="px-3 py-2 text-left font-medium text-gray-500">Start Date</th>
                          <th className="px-3 py-2 text-left font-medium text-gray-500">End Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {batchSemesters.map(bs => {
                          const sem = modalSemesters.find(s => s.id === bs.semester_id);
                          return (
                            <tr key={bs.semester_id}>
                              <td className="px-3 py-2 font-medium text-gray-700">{sem?.name ?? `Sem #${bs.semester_id}`}</td>
                              <td className="px-2 py-1.5">
                                <input
                                  type="date"
                                  value={bs.start_date ?? ""}
                                  onChange={e => updateBatchSemDate(bs.semester_id, "start_date", e.target.value)}
                                  className="w-full rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                />
                              </td>
                              <td className="px-2 py-1.5">
                                <input
                                  type="date"
                                  value={bs.end_date ?? ""}
                                  onChange={e => updateBatchSemDate(bs.semester_id, "end_date", e.target.value)}
                                  className="w-full rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">Dates are optional and can be updated later.</p>
                </div>
              )}

              <div className="flex items-center gap-2">
                <input type="checkbox" id="batch-active" checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} className="rounded border-gray-300 text-indigo-600" />
                <label htmlFor="batch-active" className="text-sm text-gray-700">Active</label>
              </div>
            </div>
            <div className="flex gap-3 px-6 py-4 border-t border-gray-100">
              <Button variant="secondary" onClick={() => setShowModal(false)} className="flex-1">Cancel</Button>
              <Button variant="primary" onClick={handleSave} disabled={saving || !form.name || !form.course_id} className="flex-1">{saving ? "Saving…" : editing ? "Save Changes" : "Create Batch"}</Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteItem}
        title="Delete Batch"
        message={`Delete batch "${deleteItem?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteItem(null)}
        loading={deleting}
      />
    </div>
  );
}
