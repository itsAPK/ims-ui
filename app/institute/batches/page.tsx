"use client";

import { Award, ChevronsRight, GraduationCap, Pencil, Plus, Search, Tag, Trash2, Users, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Input from "@/components/ui/Input";
import LoadingScreen from "@/components/ui/LoadingScreen";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import type {
  Batch,
  BatchCreate,
  BatchSemester,
  BatchSemesterCreate,
  BatchUpdate,
  Course,
  Division,
  DivisionCreate,
  EnrollmentCreate,
  EnrollmentUpdate,
  PaginatedResponse,
  Semester,
  Specialization,
  StudentEnrollment,
  StudentProfile,
  User,
} from "@/lib/types";

const EMPTY_FORM: BatchCreate = {
  course_id: 0,
  name: "",
  start_year: new Date().getFullYear(),
  current_semester_id: null,
  is_active: true,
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


export default function InstituteBatchesPage() {
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [total, setTotal] = useState(0);
  const [filterCourse, setFilterCourse] = useState("");
  const [loading, setLoading] = useState(false);
  const [editLoadingId, setEditLoadingId] = useState<number | null>(null);
  const [modalDataLoading, setModalDataLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Batch | null>(null);
  const [form, setForm] = useState<BatchCreate>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteItem, setDeleteItem] = useState<Batch | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [modalSemesters, setModalSemesters] = useState<Semester[]>([]);
  const [modalSpecializations, setModalSpecializations] = useState<Specialization[]>([]);
  const [batchSemesters, setBatchSemesters] = useState<BatchSemesterCreate[]>([]);
  const [editingBatchSemesters, setEditingBatchSemesters] = useState<BatchSemester[]>([]);
  // dates keyed by semester_id for the edit modal
  const [editDates, setEditDates] = useState<Record<number, { start_date: string | null; end_date: string | null }>>({});
  // divisions to create per semester (create mode) — keyed by semester_id, each entry has a local uid
  const [newDivisions, setNewDivisions] = useState<Record<number, Array<{ uid: string; name: string; code: string }>>>({});
  // existing divisions per semester (edit mode)
  const [existingDivisions, setExistingDivisions] = useState<Record<number, Division[]>>({});
  const [modalError, setModalError] = useState<string | null>(null);
  const [filterSpecializations, setFilterSpecializations] = useState<Specialization[]>([]);

  // Students popup modal
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(false);
  const [studentProfiles, setStudentProfiles] = useState<StudentProfile[]>([]);
  const [studentUsers, setStudentUsers] = useState<User[]>([]);
  const [divisionMap, setDivisionMap] = useState<Record<number, Division>>({});
  const [studentsSearch, setStudentsSearch] = useState("");
  const [studentsSemTab, setStudentsSemTab] = useState<number | "all">("all");

  // Enroll modal
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [enrollSemesterId, setEnrollSemesterId] = useState<number | undefined>();
  const [enrollDivisionId, setEnrollDivisionId] = useState<number | undefined>();
  const [enrollDivisions, setEnrollDivisions] = useState<Division[]>([]);
  const [enrollSelectedIds, setEnrollSelectedIds] = useState<number[]>([]);
  const [enrollSearch, setEnrollSearch] = useState("");
  const [enrollSaving, setEnrollSaving] = useState(false);

  // Advance Semester modal
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);
  const [advanceBatch, setAdvanceBatch] = useState<Batch | null>(null);
  const [advanceNextSemId, setAdvanceNextSemId] = useState<number | undefined>();
  const [advanceNextDivId, setAdvanceNextDivId] = useState<number | undefined>();
  const [advanceNextDivisions, setAdvanceNextDivisions] = useState<Division[]>([]);
  const [advanceReenroll, setAdvanceReenroll] = useState(true);
  const [advanceSaving, setAdvanceSaving] = useState(false);

  // Graduate batch
  const [graduateBatch, setGraduateBatch] = useState<Batch | null>(null);
  const [graduating, setGraduating] = useState(false);

  useEffect(() => {
    api.get<PaginatedResponse<Course>>("/api/courses?limit=200")
      .then(r => setCourses(r.items)).catch(() => undefined);
  }, []);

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


  useEffect(() => {
    if (!selectedBatch) { setEnrollments([]); return; }
    loadBatchStudents();
    api.get<PaginatedResponse<StudentProfile>>("/api/student-profiles?limit=500")
      .then(r => setStudentProfiles(r.items)).catch(() => undefined);
    api.get<PaginatedResponse<User>>("/api/users?system_role=student&limit=1000")
      .then(r => setStudentUsers(r.items)).catch(() => undefined);
    if (selectedBatch.current_semester_id) {
      api.get<PaginatedResponse<Division>>(`/api/divisions?semester_id=${selectedBatch.current_semester_id}&limit=200`)
        .then(r => setDivisionMap(Object.fromEntries(r.items.map(d => [d.id, d])))).catch(() => undefined);
    }
  }, [selectedBatch]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!enrollSemesterId) { setEnrollDivisions([]); setEnrollDivisionId(undefined); return; }
    api.get<PaginatedResponse<Division>>(`/api/divisions?semester_id=${enrollSemesterId}&limit=200`)
      .then(r => {
        setEnrollDivisions(r.items);
        setDivisionMap(prev => ({ ...prev, ...Object.fromEntries(r.items.map(d => [d.id, d])) }));
      }).catch(() => undefined);
  }, [enrollSemesterId]);

  useEffect(() => {
    if (!advanceNextSemId) { setAdvanceNextDivisions([]); setAdvanceNextDivId(undefined); return; }
    api.get<PaginatedResponse<Division>>(`/api/divisions?semester_id=${advanceNextSemId}&limit=200`)
      .then(r => setAdvanceNextDivisions(r.items)).catch(() => undefined);
  }, [advanceNextSemId]);

  async function loadBatchStudents() {
    if (!selectedBatch) return;
    setEnrollmentsLoading(true);
    try {
      const data = await api.get<PaginatedResponse<StudentEnrollment>>(`/api/enrollments?batch_id=${selectedBatch.id}&limit=200`);
      setEnrollments(data.items);
    } catch { setEnrollments([]); } finally { setEnrollmentsLoading(false); }
  }


  function openEnrollModal() {
    if (!selectedBatch) return;
    setEnrollSemesterId(selectedBatch.current_semester_id ?? undefined);
    setEnrollDivisionId(undefined);
    setEnrollSelectedIds([]);
    setEnrollSearch("");
    setShowEnrollModal(true);
  }

  async function handleEnroll() {
    if (!enrollSelectedIds.length || !enrollSemesterId || !enrollDivisionId || !selectedBatch) return;
    setEnrollSaving(true);
    try {
      await Promise.all(
        enrollSelectedIds.map(studentId =>
          api.post("/api/enrollments", {
            student_id: studentId,
            course_id: selectedBatch.course_id,
            batch_id: selectedBatch.id,
            semester_id: enrollSemesterId,
            division_id: enrollDivisionId,
            status: "active",
          } as EnrollmentCreate)
        )
      );
      setShowEnrollModal(false);
      loadBatchStudents();
    } catch { /* silent */ } finally { setEnrollSaving(false); }
  }

  function openAdvanceModal(b: Batch) {
    setAdvanceBatch(b);
    setAdvanceNextSemId(undefined);
    setAdvanceNextDivId(undefined);
    setAdvanceReenroll(true);
    setShowAdvanceModal(true);
  }

  async function handleAdvanceSemester() {
    if (!advanceBatch || !advanceNextSemId) return;
    setAdvanceSaving(true);
    try {
      // 1. Fetch active enrollments for current semester of this batch
      const url = `/api/enrollments?batch_id=${advanceBatch.id}&semester_id=${advanceBatch.current_semester_id}&status=active&limit=200`;
      const activeData = await api.get<PaginatedResponse<StudentEnrollment>>(url);
      const activeEnrollments = activeData.items;

      // 2. Mark all active as semester_complete
      await Promise.all(
        activeEnrollments.map(e =>
          api.patch(`/api/enrollments/${e.id}`, { status: "semester_complete" } as EnrollmentUpdate)
        )
      );

      // 3. Update batch current semester
      await api.patch(`/api/batches/${advanceBatch.id}`, { current_semester_id: advanceNextSemId } as BatchUpdate);

      // 4. Re-enroll students into next semester if checked
      if (advanceReenroll && advanceNextDivId && activeEnrollments.length > 0) {
        await Promise.all(
          activeEnrollments.map(e =>
            api.post("/api/enrollments", {
              student_id: e.student_id,
              course_id: e.course_id,
              batch_id: advanceBatch.id,
              semester_id: advanceNextSemId,
              division_id: advanceNextDivId,
              status: "active",
            } as EnrollmentCreate)
          )
        );
      }

      setShowAdvanceModal(false);
      setAdvanceBatch(null);
      fetchBatches();
      if (selectedBatch?.id === advanceBatch.id) {
        setSelectedBatch(prev => prev ? { ...prev, current_semester_id: advanceNextSemId } : null);
        loadBatchStudents();
      }
    } catch { /* silent */ } finally { setAdvanceSaving(false); }
  }

  async function handleGraduate() {
    if (!graduateBatch) return;
    setGraduating(true);
    try {
      // Fetch all active enrollments in this batch (all semesters)
      const activeData = await api.get<PaginatedResponse<StudentEnrollment>>(
        `/api/enrollments?batch_id=${graduateBatch.id}&status=active&limit=200`
      );
      const today = new Date().toISOString().split("T")[0];
      // Mark all as graduated with end_date
      await Promise.all(
        activeData.items.map(e =>
          api.patch(`/api/enrollments/${e.id}`, { status: "graduated", end_date: today } as EnrollmentUpdate)
        )
      );
      // Mark batch inactive
      await api.patch(`/api/batches/${graduateBatch.id}`, { is_active: false } as BatchUpdate);
      setGraduateBatch(null);
      fetchBatches();
      if (selectedBatch?.id === graduateBatch.id) loadBatchStudents();
    } catch { /* silent */ } finally { setGraduating(false); }
  }

  function openCreate() {
    setEditing(null);
    setBatchSemesters([]);
    setNewDivisions({});
    setExistingDivisions({});
    setModalError(null);
    setForm({ ...EMPTY_FORM, course_id: filterCourse ? Number(filterCourse) : 0 });
    setShowModal(true);
  }

  async function openEdit(b: Batch) {
    setEditLoadingId(b.id);
    setModalDataLoading(true);
    try {
      const [full, semsRes, specsRes, divsRes] = await Promise.all([
        api.get<Batch>(`/api/batches/${b.id}`),
        api.get<PaginatedResponse<Semester>>(`/api/semesters?course_id=${b.course_id}&limit=200`),
        api.get<PaginatedResponse<Specialization>>(`/api/specializations?course_id=${b.course_id}&limit=200`),
        api.get<PaginatedResponse<Division>>(`/api/divisions?batch_id=${b.id}&limit=200`),
      ]);
      setEditing(b);
      setForm({
        course_id: b.course_id,
        name: b.name,
        start_year: b.start_year,
        current_semester_id: b.current_semester_id,
        is_active: b.is_active,
        specialization_id: b.specialization_id ?? null,
        batch_semesters: [],
      });
      const batchSems = full.batch_semesters ?? [];
      const dates: Record<number, { start_date: string | null; end_date: string | null }> = {};
      for (const bs of batchSems) {
        dates[bs.semester_id] = { start_date: bs.start_date, end_date: bs.end_date };
      }
      setEditingBatchSemesters(batchSems);
      setEditDates(dates);
      setModalSemesters(semsRes.items);
      setModalSpecializations(specsRes.items);
      // group existing divisions by semester_id
      const divsBySem: Record<number, Division[]> = {};
      for (const d of divsRes.items) {
        if (!divsBySem[d.semester_id]) divsBySem[d.semester_id] = [];
        divsBySem[d.semester_id].push(d);
      }
      setExistingDivisions(divsBySem);
      setNewDivisions({});
      setModalError(null);
      setShowModal(true);
    } catch { /* silent */ } finally {
      setEditLoadingId(null);
      setModalDataLoading(false);
    }
  }

  async function handleSave() {
    if (!form.course_id || !form.name || !form.start_year) return;
    setModalError(null);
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
        // save new divisions added in edit mode
        const editDivPromises: Promise<unknown>[] = [];
        for (const [semIdStr, rows] of Object.entries(newDivisions)) {
          const semId = Number(semIdStr);
          for (const row of rows) {
            if (!row.name.trim()) continue;
            editDivPromises.push(api.post("/api/divisions", {
              semester_id: semId,
              batch_id: editing.id,
              name: row.name.trim(),
              code: row.code.trim() || null,
            } as DivisionCreate));
          }
        }
        await Promise.all(editDivPromises);
        await Promise.all(
          modalSemesters.map(s => {
            const dates = editDates[s.id] ?? { start_date: null, end_date: null };
            const existing = editingBatchSemesters.find(bs => bs.semester_id === s.id);
            if (existing) {
              return api.patch(`/api/batches/${editing.id}/semesters/${existing.id}`, {
                start_date: dates.start_date,
                end_date: dates.end_date,
              });
            }
            // Create the record if user set at least one date
            if (dates.start_date || dates.end_date) {
              return api.post(`/api/batches/${editing.id}/semesters`, {
                semester_id: s.id,
                start_date: dates.start_date,
                end_date: dates.end_date,
              });
            }
            return Promise.resolve();
          })
        );
      } else {
        const created = await api.post<Batch>("/api/batches", { ...form, batch_semesters: batchSemesters });
        // create divisions for each semester
        const divPromises: Promise<unknown>[] = [];
        for (const [semIdStr, rows] of Object.entries(newDivisions)) {
          const semId = Number(semIdStr);
          for (const row of rows) {
            if (!row.name.trim()) continue;
            divPromises.push(api.post("/api/divisions", {
              semester_id: semId,
              batch_id: created.id,
              name: row.name.trim(),
              code: row.code.trim() || null,
            } as DivisionCreate));
          }
        }
        await Promise.all(divPromises);
      }
      setShowModal(false);
      fetchBatches();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally { setSaving(false); }
  }

  function updateBatchSemDate(semesterId: number, field: "start_date" | "end_date", value: string) {
    setBatchSemesters(prev =>
      prev.map(bs => bs.semester_id === semesterId ? { ...bs, [field]: value || null } : bs)
    );
  }

  function updateEditingBatchSemDate(semesterId: number, field: "start_date" | "end_date", value: string) {
    setEditDates(prev => ({
      ...prev,
      [semesterId]: { ...prev[semesterId], [field]: value || null },
    }));
  }

  function addDivisionRow(semId: number) {
    setNewDivisions(prev => ({
      ...prev,
      [semId]: [...(prev[semId] ?? []), { uid: crypto.randomUUID(), name: "", code: "" }],
    }));
  }

  function removeDivisionRow(semId: number, uid: string) {
    setNewDivisions(prev => ({
      ...prev,
      [semId]: (prev[semId] ?? []).filter(r => r.uid !== uid),
    }));
  }

  function updateDivisionRow(semId: number, uid: string, field: "name" | "code", value: string) {
    setNewDivisions(prev => ({
      ...prev,
      [semId]: (prev[semId] ?? []).map(r => r.uid === uid ? { ...r, [field]: value } : r),
    }));
  }

  async function deleteExistingDivision(divId: number, semId: number) {
    setModalError(null);
    try {
      await api.delete(`/api/divisions/${divId}`);
      setExistingDivisions(prev => ({
        ...prev,
        [semId]: (prev[semId] ?? []).filter(d => d.id !== divId),
      }));
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Failed to delete division.");
    }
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

  const courseMap = Object.fromEntries(courses.map(c => [c.id, c]));
  const semesterMap = Object.fromEntries(semesters.map(s => [s.id, s]));
  const specializationMap = Object.fromEntries(filterSpecializations.map(s => [s.id, s]));
  const studentMap = Object.fromEntries(studentProfiles.map(s => [s.id, s]));
  const userByUserId = Object.fromEntries(studentUsers.map(u => [u.id, u]));

  const enrolledStudentIds = new Set(
    enrollments.filter(e => e.status === "active").map(e => e.student_id)
  );

  // Students panel — filter + group by semester → division
  const studentsPanelEnrollments = enrollments.filter(e => {
    const profile = studentMap[e.student_id];
    const user = profile ? userByUserId[profile.user_id] : undefined;
    const fullName = user ? `${user.first_name} ${user.last_name}`.toLowerCase() : "";
    const q = studentsSearch.toLowerCase();
    const matchesSearch = !q || fullName.includes(q) || (profile?.enrollment_number ?? "").toLowerCase().includes(q);
    const matchesSem = studentsSemTab === "all" || e.semester_id === studentsSemTab;
    return matchesSearch && matchesSem;
  });
  // unique semesters in enrollments (for tabs)
  const enrollmentSemIds = [...new Set(enrollments.map(e => e.semester_id))];
  // group filtered enrollments by semester → division
  const groupedEnrollments: Record<number, Record<number, typeof enrollments>> = {};
  for (const e of studentsPanelEnrollments) {
    if (!groupedEnrollments[e.semester_id]) groupedEnrollments[e.semester_id] = {};
    if (!groupedEnrollments[e.semester_id][e.division_id]) groupedEnrollments[e.semester_id][e.division_id] = [];
    groupedEnrollments[e.semester_id][e.division_id].push(e);
  }

  const filteredProfiles = studentProfiles.filter(p => {
    const user = userByUserId[p.user_id];
    const fullName = user ? `${user.first_name} ${user.last_name}`.toLowerCase() : "";
    const q = enrollSearch.toLowerCase();
    return fullName.includes(q) || p.enrollment_number.toLowerCase().includes(q);
  });

  // Semesters after the current one (for advance modal)
  const currentSemIndex = advanceBatch
    ? semesters.findIndex(s => s.id === advanceBatch.current_semester_id)
    : -1;
  const nextSemesters = currentSemIndex >= 0 ? semesters.slice(currentSemIndex + 1) : semesters;

  return (
    <div className="flex h-full">
      <div className="flex-1">
        <Header title="Batches" />
        <div className="p-6">
          <div className="flex flex-wrap items-end gap-3 mb-6">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-500">Course</label>
              <select value={filterCourse} onChange={e => setFilterCourse(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500">
                <option value="">Select course</option>
                {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <Button onClick={openCreate} disabled={!filterCourse} variant="primary">
              <Plus className="h-4 w-4 mr-1.5" /> New Batch
            </Button>
          </div>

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
                    <tr key={b.id} className={`hover:bg-gray-50 transition-colors ${selectedBatch?.id === b.id ? "bg-emerald-50/50" : ""}`}>
                      <td className="px-4 py-3 font-medium text-gray-900">{b.name}</td>
                      <td className="px-4 py-3 text-gray-600">{b.start_year}</td>
                      <td className="px-4 py-3 text-gray-500 text-xs">
                        {b.specialization_id ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">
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
                          <button onClick={() => router.push(`/institute/batches/${b.id}`)} title="View batch" className="p-1.5 rounded-lg transition-colors text-gray-400 hover:text-emerald-600 hover:bg-emerald-50">
                            <Users className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => openAdvanceModal(b)}
                            title="Advance to next semester"
                            disabled={!b.current_semester_id || !b.is_active}
                            className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <ChevronsRight className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => setGraduateBatch(b)}
                            title="Graduate batch"
                            disabled={!b.is_active}
                            className="p-1.5 text-gray-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <Award className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => openEdit(b)} disabled={editLoadingId === b.id} className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors disabled:opacity-50">
                            {editLoadingId === b.id
                              ? <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gray-300 border-t-emerald-600" />
                              : <Pencil className="h-3.5 w-3.5" />}
                          </button>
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

      {/* Students popup modal */}
      {selectedBatch && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl flex flex-col" style={{ maxHeight: "88vh" }}>

            {/* Header */}
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100">
              <div>
                <p className="text-base font-semibold text-gray-900">{selectedBatch.name}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {enrollments.length} student{enrollments.length !== 1 ? "s" : ""} enrolled
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="primary" onClick={openEnrollModal}>
                  <Plus className="h-3.5 w-3.5 mr-1" /> Enroll
                </Button>
                <button onClick={() => setSelectedBatch(null)} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Search + semester tabs */}
            <div className="px-6 pt-3 pb-0 border-b border-gray-100">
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
                <div className="flex gap-1 overflow-x-auto pb-0">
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

            {/* Body */}
            <div className="flex-1 overflow-y-auto">
              {enrollmentsLoading ? (
                <div className="flex justify-center py-12"><Spinner /></div>
              ) : enrollments.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-16 text-gray-400">
                  <Users className="h-8 w-8" />
                  <p className="text-sm">No students enrolled in this batch.</p>
                </div>
              ) : studentsPanelEnrollments.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-16 text-gray-400">
                  <Search className="h-8 w-8" />
                  <p className="text-sm">No students match your search.</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {Object.entries(groupedEnrollments).map(([semIdStr, divGroups]) => {
                    const semId = Number(semIdStr);
                    const semName = semesterMap[semId]?.name ?? `Sem #${semId}`;
                    return (
                      <div key={semId}>
                        {/* Semester header — only show when "All" tab */}
                        {studentsSemTab === "all" && enrollmentSemIds.length > 1 && (
                          <div className="px-6 py-2 bg-gray-50 border-b border-gray-100">
                            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{semName}</span>
                          </div>
                        )}
                        {Object.entries(divGroups).map(([divIdStr, rows]) => {
                          const divId = Number(divIdStr);
                          const div = divisionMap[divId];
                          return (
                            <div key={divId}>
                              {/* Division header */}
                              <div className="flex items-center justify-between px-6 py-2 bg-emerald-50/60 border-b border-emerald-100/80">
                                <div className="flex items-center gap-2">
                                  <div className="h-5 w-5 rounded-full bg-emerald-100 flex items-center justify-center">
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
                              {/* Students in this division */}
                              {rows.map((e, idx) => {
                                const profile = studentMap[e.student_id];
                                const user = profile ? userByUserId[profile.user_id] : undefined;
                                const displayName = user ? `${user.first_name} ${user.last_name}` : profile?.enrollment_number ?? `#${e.student_id}`;
                                const initials = user
                                  ? `${user.first_name[0] ?? ""}${user.last_name[0] ?? ""}`.toUpperCase()
                                  : "?";
                                return (
                                  <div
                                    key={e.id}
                                    onClick={() => router.push(`/institute/students/${e.student_id}`)}
                                    className="flex items-center gap-3 px-6 py-2.5 cursor-pointer hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0"
                                  >
                                    <div className="h-7 w-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-semibold text-gray-500 shrink-0">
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
                                      <span className={`text-xs rounded-full px-2 py-0.5 font-medium ${
                                        e.status === "active" ? "bg-green-50 text-green-700" :
                                        e.status === "graduated" ? "bg-emerald-50 text-emerald-700" :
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
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3 border-t border-gray-100 flex items-center justify-between">
              <span className="text-xs text-gray-400">
                {studentsPanelEnrollments.length !== enrollments.length
                  ? `${studentsPanelEnrollments.length} of ${enrollments.length} shown`
                  : `${enrollments.length} enrollment${enrollments.length !== 1 ? "s" : ""}`}
              </span>
            </div>

          </div>
        </div>
      )}

      {/* Enroll Students Modal */}
      {showEnrollModal && selectedBatch && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl flex flex-col" style={{ maxHeight: "80vh" }}>
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100">
              <div>
                <h2 className="text-base font-semibold text-gray-900">Enroll Students</h2>
                <p className="text-xs text-gray-400 mt-0.5">{selectedBatch.name}</p>
              </div>
              <button onClick={() => setShowEnrollModal(false)} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"><X className="h-4 w-4" /></button>
            </div>

            <div className="px-6 py-4 grid grid-cols-2 gap-3 border-b border-gray-100">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Semester</label>
                <select value={enrollSemesterId ?? ""} onChange={e => { setEnrollSemesterId(e.target.value ? Number(e.target.value) : undefined); setEnrollDivisionId(undefined); }} className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500">
                  <option value="">Select semester</option>
                  {semesters.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Division</label>
                <select value={enrollDivisionId ?? ""} onChange={e => setEnrollDivisionId(e.target.value ? Number(e.target.value) : undefined)} disabled={!enrollSemesterId} className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50">
                  <option value="">Select division</option>
                  {enrollDivisions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
            </div>

            <div className="px-6 pt-3 pb-2 border-b border-gray-100">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                <input type="text" placeholder="Search by name or enrollment number…" value={enrollSearch} onChange={e => setEnrollSearch(e.target.value)} className="w-full rounded-lg border border-gray-300 pl-8 pr-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div className="flex items-center justify-between mt-2">
                <span className="text-xs text-gray-400">{enrollSelectedIds.length} selected</span>
                <div className="flex items-center gap-2">
                  <button onClick={() => setEnrollSelectedIds(filteredProfiles.filter(p => !enrolledStudentIds.has(p.id)).map(p => p.id))} className="text-xs text-emerald-600 hover:text-emerald-700">Select all</button>
                  <span className="text-gray-300 text-xs">|</span>
                  <button onClick={() => setEnrollSelectedIds([])} className="text-xs text-gray-500 hover:text-gray-700">Clear</button>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-2">
              {filteredProfiles.length === 0 ? (
                <p className="text-xs text-gray-400 py-6 text-center">No students found.</p>
              ) : (
                <div className="divide-y divide-gray-100">
                  {filteredProfiles.map(profile => {
                    const user = userByUserId[profile.user_id];
                    const displayName = user ? `${user.first_name} ${user.last_name}` : profile.enrollment_number;
                    const alreadyEnrolled = enrolledStudentIds.has(profile.id);
                    const selected = enrollSelectedIds.includes(profile.id);
                    return (
                      <label key={profile.id} className={`flex items-center gap-3 py-2.5 ${alreadyEnrolled ? "opacity-40 cursor-not-allowed" : "cursor-pointer hover:bg-gray-50 rounded-lg px-1 -mx-1"}`}>
                        <input type="checkbox" checked={selected} disabled={alreadyEnrolled} onChange={() => { if (alreadyEnrolled) return; setEnrollSelectedIds(prev => prev.includes(profile.id) ? prev.filter(id => id !== profile.id) : [...prev, profile.id]); }} className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">{displayName}</p>
                          <p className="text-xs text-gray-400">#{profile.enrollment_number}{alreadyEnrolled && <span className="ml-1.5 text-amber-500">· Already enrolled</span>}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex gap-3 px-6 py-4 border-t border-gray-100">
              <Button variant="secondary" onClick={() => setShowEnrollModal(false)} className="flex-1">Cancel</Button>
              <Button variant="primary" onClick={handleEnroll} disabled={enrollSaving || !enrollSelectedIds.length || !enrollSemesterId || !enrollDivisionId} className="flex-1">
                {enrollSaving ? "Enrolling…" : `Enroll ${enrollSelectedIds.length > 0 ? enrollSelectedIds.length + " " : ""}Student${enrollSelectedIds.length !== 1 ? "s" : ""}`}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Advance Semester Modal */}
      {showAdvanceModal && advanceBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-xl p-6">
            <div className="flex items-start gap-3 mb-5">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blue-50">
                <ChevronsRight className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-gray-900">Advance Semester</h2>
                <p className="text-xs text-gray-400 mt-0.5">{advanceBatch.name}</p>
              </div>
            </div>

            <div className="rounded-lg bg-gray-50 border border-gray-200 px-4 py-3 mb-4 text-xs text-gray-600">
              <p><span className="font-medium">Current:</span> {advanceBatch.current_semester_id ? (semesterMap[advanceBatch.current_semester_id]?.name ?? `Sem #${advanceBatch.current_semester_id}`) : "None"}</p>
              <p className="mt-1 text-gray-400">All <span className="font-medium text-gray-600">active</span> enrollments in the current semester will be marked <span className="font-medium text-gray-600">Completed</span>.</p>
            </div>

            <div className="space-y-3 mb-5">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Next Semester <span className="text-red-500">*</span></label>
                <select value={advanceNextSemId ?? ""} onChange={e => setAdvanceNextSemId(e.target.value ? Number(e.target.value) : undefined)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">Select next semester</option>
                  {nextSemesters.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input type="checkbox" id="advance-reenroll" checked={advanceReenroll} onChange={e => setAdvanceReenroll(e.target.checked)} className="rounded border-gray-300 text-blue-600" />
                <label htmlFor="advance-reenroll" className="text-sm text-gray-700">Auto re-enroll all students into next semester</label>
              </div>

              {advanceReenroll && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Division for next semester <span className="text-red-500">*</span></label>
                  <select value={advanceNextDivId ?? ""} onChange={e => setAdvanceNextDivId(e.target.value ? Number(e.target.value) : undefined)} disabled={!advanceNextSemId} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50">
                    <option value="">Select division</option>
                    {advanceNextDivisions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                  <p className="text-xs text-gray-400 mt-1">Students can be moved to different divisions later via the enroll modal.</p>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setShowAdvanceModal(false)} className="flex-1">Cancel</Button>
              <Button
                onClick={handleAdvanceSemester}
                disabled={advanceSaving || !advanceNextSemId || (advanceReenroll && !advanceNextDivId)}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50"
              >
                {advanceSaving ? "Processing…" : "Advance Semester"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Full-screen loading overlay while edit data loads */}
      {modalDataLoading && <LoadingScreen message="Loading batch details..." />}

      {/* Batch create/edit modal */}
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
                      <select value={form.course_id || ""} onChange={e => setForm(f => ({ ...f, course_id: Number(e.target.value), specialization_id: null }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500">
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
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
                    <select value={form.current_semester_id ?? ""} onChange={e => setForm(f => ({ ...f, current_semester_id: e.target.value ? Number(e.target.value) : null }))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500">
                      <option value="">None (not started)</option>
                      {modalSemesters.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>

                  {/* Semester schedule */}
                  {modalSemesters.length > 0 && (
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
                            {editing
                              ? modalSemesters.map(s => {
                                  const dates = editDates[s.id] ?? { start_date: null, end_date: null };
                                  return (
                                    <tr key={s.id}>
                                      <td className="px-3 py-2 font-medium text-gray-700">{s.name}</td>
                                      <td className="px-2 py-1.5">
                                        <input
                                          type="date"
                                          value={dates.start_date ?? ""}
                                          onChange={e => updateEditingBatchSemDate(s.id, "start_date", e.target.value)}
                                          className="w-full rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                        />
                                      </td>
                                      <td className="px-2 py-1.5">
                                        <input
                                          type="date"
                                          value={dates.end_date ?? ""}
                                          onChange={e => updateEditingBatchSemDate(s.id, "end_date", e.target.value)}
                                          className="w-full rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                        />
                                      </td>
                                    </tr>
                                  );
                                })
                              : batchSemesters.map(bs => {
                                  const sem = modalSemesters.find(s => s.id === bs.semester_id);
                                  return (
                                    <tr key={bs.semester_id}>
                                      <td className="px-3 py-2 font-medium text-gray-700">{sem?.name ?? `Sem #${bs.semester_id}`}</td>
                                      <td className="px-2 py-1.5">
                                        <input
                                          type="date"
                                          value={bs.start_date ?? ""}
                                          onChange={e => updateBatchSemDate(bs.semester_id, "start_date", e.target.value)}
                                          className="w-full rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                        />
                                      </td>
                                      <td className="px-2 py-1.5">
                                        <input
                                          type="date"
                                          value={bs.end_date ?? ""}
                                          onChange={e => updateBatchSemDate(bs.semester_id, "end_date", e.target.value)}
                                          className="w-full rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                        />
                                      </td>
                                    </tr>
                                  );
                                })
                            }
                          </tbody>
                        </table>
                      </div>
                      <p className="text-xs text-gray-400 mt-1">Dates are optional and can be updated later.</p>
                    </div>
                  )}

                  {/* Divisions per semester */}
                  {modalSemesters.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Divisions</label>
                      <div className="space-y-3">
                        {modalSemesters.map(s => {
                          const existing = existingDivisions[s.id] ?? [];
                          const newRows = newDivisions[s.id] ?? [];
                          return (
                            <div key={s.id} className="rounded-lg border border-gray-200 overflow-hidden">
                              <div className="flex items-center justify-between px-3 py-2 bg-gray-50 border-b border-gray-200">
                                <span className="text-xs font-medium text-gray-600">{s.name}</span>
                                <button
                                  type="button"
                                  onClick={() => addDivisionRow(s.id)}
                                  className="flex items-center gap-1 text-xs text-emerald-600 hover:text-emerald-700 font-medium"
                                >
                                  <Plus className="h-3 w-3" /> Add Division
                                </button>
                              </div>
                              {existing.length === 0 && newRows.length === 0 ? (
                                <p className="px-3 py-2.5 text-xs text-gray-400">No divisions yet. Click Add Division.</p>
                              ) : (
                                <div className="divide-y divide-gray-100">
                                  {existing.map(d => (
                                    <div key={d.id} className="flex items-center gap-2 px-3 py-2">
                                      <span className="flex-1 text-xs text-gray-700 font-medium">{d.name}</span>
                                      {d.code && <span className="text-xs text-gray-400 bg-gray-100 rounded px-1.5 py-0.5">{d.code}</span>}
                                      <button
                                        type="button"
                                        onClick={() => deleteExistingDivision(d.id, s.id)}
                                        className="p-0.5 text-gray-300 hover:text-red-500 transition-colors"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  ))}
                                  {newRows.map(row => (
                                    <div key={row.uid} className="flex items-center gap-2 px-3 py-2">
                                      <input
                                        type="text"
                                        placeholder="Division name *"
                                        value={row.name}
                                        onChange={e => updateDivisionRow(s.id, row.uid, "name", e.target.value)}
                                        className="flex-1 rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                      />
                                      <input
                                        type="text"
                                        placeholder="Code"
                                        value={row.code}
                                        onChange={e => updateDivisionRow(s.id, row.uid, "code", e.target.value)}
                                        className="w-20 rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => removeDivisionRow(s.id, row.uid)}
                                        className="p-0.5 text-gray-300 hover:text-red-500 transition-colors"
                                      >
                                        <X className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="batch-active-inst" checked={form.is_active ?? true} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} className="rounded border-gray-300 text-emerald-600" />
                    <label htmlFor="batch-active-inst" className="text-sm text-gray-700">Active</label>
                  </div>
                </div>
                <div className="px-6 pt-3 pb-0 border-t border-gray-100">
                  {modalError && (
                    <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-sm text-red-700">
                      <span className="mt-0.5 shrink-0">⚠</span>
                      <span>{modalError}</span>
                    </div>
                  )}
                </div>
                <div className="flex gap-3 px-6 py-4">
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

      <ConfirmDialog
        open={!!graduateBatch}
        title="Graduate Batch"
        message={`Graduate all active students in "${graduateBatch?.name}"? This will mark their enrollments as Graduated and deactivate the batch.`}
        confirmLabel="Graduate"
        onConfirm={handleGraduate}
        onCancel={() => setGraduateBatch(null)}
        loading={graduating}
      />
    </div>
  );
}
