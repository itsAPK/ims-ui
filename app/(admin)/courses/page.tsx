"use client";

import { BookOpen, BookOpenCheck, ChevronDown, ChevronRight, Layers, ListChecks, Pencil, Plus, Star, Tag, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import type {
  Course, CourseCreate, CourseType, CourseUpdate,
  Division, DivisionCreate, DivisionUpdate,
  ElectiveGroup, ElectiveGroupCreate, ElectiveGroupUpdate,
  Institute, PaginatedResponse,
  Semester, SemesterCreate, SemesterUpdate,
  Specialization, SpecializationCreate, SpecializationUpdate,
} from "@/lib/types";

const COURSE_TYPE_OPTIONS = [
  { value: "degree", label: "Degree" },
  { value: "diploma", label: "Diploma" },
  { value: "certificate", label: "Certificate" },
  { value: "coaching", label: "Coaching" },
  { value: "professional", label: "Professional" },
];

// ─── Course form ──────────────────────────────────────────────────────────────

type CourseForm = {
  name: string; code: string; description: string; course_type: string;
  total_semesters: string; duration_months: string; is_active: boolean; institute_id: string;
};
const EMPTY_COURSE: CourseForm = {
  name: "", code: "", description: "", course_type: "degree",
  total_semesters: "1", duration_months: "", is_active: true, institute_id: "",
};

// ─── Semester form ────────────────────────────────────────────────────────────

type SemForm = { name: string; semester_number: string; year_number: string; is_current: boolean; is_active: boolean; };
const EMPTY_SEM: SemForm = { name: "", semester_number: "1", year_number: "1", is_current: false, is_active: true };

// ─── Division form ────────────────────────────────────────────────────────────

type DivForm = {
  name: string; code: string; capacity: string;
  class_teacher_id: string; room_number: string; is_active: boolean;
};
const EMPTY_DIV: DivForm = {
  name: "", code: "", capacity: "", class_teacher_id: "", room_number: "", is_active: true,
};

// ─── Elective group form ──────────────────────────────────────────────────────

type EGForm = { name: string; description: string; min_choices: string; max_choices: string; };
const EMPTY_EG: EGForm = { name: "", description: "", min_choices: "1", max_choices: "1" };

// ─── Specialization form ──────────────────────────────────────────────────────

type SpecForm = { name: string; code: string; description: string; is_active: boolean; };
const EMPTY_SPEC: SpecForm = { name: "", code: "", description: "", is_active: true };

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [filterInstitute, setFilterInstitute] = useState("");
  const [filterType, setFilterType] = useState("");

  // Expanded course → semesters
  const [expandedCourse, setExpandedCourse] = useState<number | null>(null);
  const [semesters, setSemesters] = useState<Record<number, Semester[]>>({});
  const [semLoading, setSemLoading] = useState(false);

  // Expanded semester → divisions
  const [expandedSem, setExpandedSem] = useState<number | null>(null);
  const [divisions, setDivisions] = useState<Record<number, Division[]>>({});
  const [divLoading, setDivLoading] = useState(false);

  // Specializations per course
  const [specializations, setSpecializations] = useState<Record<number, Specialization[]>>({});
  const [specLoading, setSpecLoading] = useState(false);

  // Course modal
  const [courseModal, setCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [courseForm, setCourseForm] = useState<CourseForm>(EMPTY_COURSE);
  const [courseSaving, setCourseSaving] = useState(false);
  const [courseError, setCourseError] = useState("");
  const [deleteCourse, setDeleteCourse] = useState<Course | null>(null);
  const [deletingCourse, setDeletingCourse] = useState(false);

  // Semester modal
  const [semModal, setSemModal] = useState(false);
  const [editingSem, setEditingSem] = useState<Semester | null>(null);
  const [semForm, setSemForm] = useState<SemForm>(EMPTY_SEM);
  const [semCourseId, setSemCourseId] = useState<number | null>(null);
  const [semSaving, setSemSaving] = useState(false);
  const [semError, setSemError] = useState("");
  const [deleteSem, setDeleteSem] = useState<Semester | null>(null);
  const [deletingSem, setDeletingSem] = useState(false);

  // Division modal
  const [divModal, setDivModal] = useState(false);
  const [editingDiv, setEditingDiv] = useState<Division | null>(null);
  const [divForm, setDivForm] = useState<DivForm>(EMPTY_DIV);
  const [divSemId, setDivSemId] = useState<number | null>(null);
  const [divSaving, setDivSaving] = useState(false);
  const [divError, setDivError] = useState("");
  const [deleteDiv, setDeleteDiv] = useState<Division | null>(null);
  const [deletingDiv, setDeletingDiv] = useState(false);

  // Elective group state
  const [electiveGroups, setElectiveGroups] = useState<Record<number, ElectiveGroup[]>>({});
  const [egLoading, setEgLoading] = useState(false);
  const [egModal, setEgModal] = useState(false);
  const [editingEG, setEditingEG] = useState<ElectiveGroup | null>(null);
  const [egForm, setEgForm] = useState<EGForm>(EMPTY_EG);
  const [egSemId, setEgSemId] = useState<number | null>(null);
  const [egSaving, setEgSaving] = useState(false);
  const [egError, setEgError] = useState("");
  const [deleteEG, setDeleteEG] = useState<ElectiveGroup | null>(null);
  const [deletingEG, setDeletingEG] = useState(false);

  // Specialization modal
  const [specModal, setSpecModal] = useState(false);
  const [editingSpec, setEditingSpec] = useState<Specialization | null>(null);
  const [specForm, setSpecForm] = useState<SpecForm>(EMPTY_SPEC);
  const [specCourseId, setSpecCourseId] = useState<number | null>(null);
  const [specSaving, setSpecSaving] = useState(false);
  const [specError, setSpecError] = useState("");
  const [deleteSpec, setDeleteSpec] = useState<Specialization | null>(null);
  const [deletingSpec, setDeletingSpec] = useState(false);

  async function fetchCourses() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "200" });
      if (filterInstitute) params.set("institute_id", filterInstitute);
      if (filterType) params.set("course_type", filterType);
      const res = await api.get<PaginatedResponse<Course>>(`/api/courses?${params}`);
      setCourses(res.items); setTotal(res.total);
    } catch { /* silent */ } finally { setLoading(false); }
  }

  async function fetchSemesters(courseId: number) {
    setSemLoading(true);
    try {
      const res = await api.get<PaginatedResponse<Semester>>(`/api/semesters?course_id=${courseId}&limit=100`);
      setSemesters(prev => ({ ...prev, [courseId]: res.items }));
    } catch { /* silent */ } finally { setSemLoading(false); }
  }

  async function fetchDivisions(semesterId: number) {
    setDivLoading(true);
    try {
      const res = await api.get<PaginatedResponse<Division>>(`/api/divisions?semester_id=${semesterId}&limit=100`);
      setDivisions(prev => ({ ...prev, [semesterId]: res.items }));
    } catch { /* silent */ } finally { setDivLoading(false); }
  }

  async function fetchElectiveGroups(semesterId: number) {
    setEgLoading(true);
    try {
      const res = await api.get<PaginatedResponse<ElectiveGroup>>(`/api/elective-groups?semester_id=${semesterId}&limit=100`);
      setElectiveGroups(prev => ({ ...prev, [semesterId]: res.items }));
    } catch { /* silent */ } finally { setEgLoading(false); }
  }

  async function fetchSpecializations(courseId: number) {
    setSpecLoading(true);
    try {
      const res = await api.get<PaginatedResponse<Specialization>>(`/api/specializations?course_id=${courseId}&limit=100`);
      setSpecializations(prev => ({ ...prev, [courseId]: res.items }));
    } catch { /* silent */ } finally { setSpecLoading(false); }
  }

  useEffect(() => {
    api.get<PaginatedResponse<Institute>>("/api/institutes?limit=200")
      .then(r => setInstitutes(r.items)).catch(() => undefined);
  }, []);

  useEffect(() => { fetchCourses(); }, [filterInstitute, filterType]); // eslint-disable-line react-hooks/exhaustive-deps

  function toggleCourse(id: number) {
    if (expandedCourse === id) { setExpandedCourse(null); setExpandedSem(null); return; }
    setExpandedCourse(id);
    setExpandedSem(null);
    if (!semesters[id]) fetchSemesters(id);
    if (!specializations[id]) fetchSpecializations(id);
  }

  function toggleSem(id: number) {
    if (expandedSem === id) { setExpandedSem(null); return; }
    setExpandedSem(id);
    if (!divisions[id]) fetchDivisions(id);
    if (!electiveGroups[id]) fetchElectiveGroups(id);
  }

  // Course handlers
  function openCreateCourse() {
    setEditingCourse(null); setCourseForm(EMPTY_COURSE); setCourseError(""); setCourseModal(true);
  }
  function openEditCourse(c: Course) {
    setEditingCourse(c);
    setCourseForm({
      name: c.name, code: c.code ?? "", description: c.description ?? "",
      course_type: c.course_type, total_semesters: String(c.total_semesters),
      duration_months: c.duration_months ? String(c.duration_months) : "",
      is_active: c.is_active, institute_id: String(c.institute_id),
    });
    setCourseError(""); setCourseModal(true);
  }
  async function saveCourse() {
    setCourseError(""); setCourseSaving(true);
    try {
      if (editingCourse) {
        const body: CourseUpdate = {
          name: courseForm.name || undefined,
          code: courseForm.code || null,
          description: courseForm.description || null,
          course_type: (courseForm.course_type as CourseType) || undefined,
          total_semesters: courseForm.total_semesters ? Number(courseForm.total_semesters) : undefined,
          duration_months: courseForm.duration_months ? Number(courseForm.duration_months) : null,
          is_active: courseForm.is_active,
        };
        await api.patch(`/api/courses/${editingCourse.id}`, body);
      } else {
        const body: CourseCreate = {
          name: courseForm.name, code: courseForm.code || null,
          description: courseForm.description || null,
          course_type: courseForm.course_type as CourseType,
          total_semesters: Number(courseForm.total_semesters),
          duration_months: courseForm.duration_months ? Number(courseForm.duration_months) : null,
          is_active: courseForm.is_active,
          institute_id: courseForm.institute_id ? Number(courseForm.institute_id) : null,
        };
        await api.post("/api/courses", body);
      }
      setCourseModal(false); fetchCourses();
    } catch (e: unknown) { setCourseError(e instanceof Error ? e.message : "Failed to save"); }
    finally { setCourseSaving(false); }
  }
  async function handleDeleteCourse() {
    if (!deleteCourse) return;
    setDeletingCourse(true);
    try { await api.delete(`/api/courses/${deleteCourse.id}`); setDeleteCourse(null); fetchCourses(); }
    catch { /* silent */ } finally { setDeletingCourse(false); }
  }

  // Semester handlers
  function openCreateSem(courseId: number) {
    setSemCourseId(courseId); setEditingSem(null); setSemForm(EMPTY_SEM); setSemError(""); setSemModal(true);
  }
  function openEditSem(s: Semester) {
    setSemCourseId(s.course_id); setEditingSem(s);
    setSemForm({ name: s.name, semester_number: String(s.semester_number), year_number: String(s.year_number), is_current: s.is_current, is_active: s.is_active });
    setSemError(""); setSemModal(true);
  }
  async function saveSem() {
    setSemError(""); setSemSaving(true);
    try {
      if (editingSem) {
        const body: SemesterUpdate = {
          name: semForm.name || undefined,
          semester_number: semForm.semester_number ? Number(semForm.semester_number) : undefined,
          year_number: semForm.year_number ? Number(semForm.year_number) : undefined,
          is_current: semForm.is_current,
          is_active: semForm.is_active,
        };
        await api.patch(`/api/semesters/${editingSem.id}`, body);
      } else if (semCourseId) {
        const body: SemesterCreate = {
          course_id: semCourseId,
          name: semForm.name,
          semester_number: Number(semForm.semester_number),
          year_number: Number(semForm.year_number),
          is_current: semForm.is_current,
          is_active: semForm.is_active,
        };
        await api.post("/api/semesters", body);
      }
      setSemModal(false);
      if (semCourseId) fetchSemesters(semCourseId);
    } catch (e: unknown) { setSemError(e instanceof Error ? e.message : "Failed to save"); }
    finally { setSemSaving(false); }
  }
  async function handleDeleteSem() {
    if (!deleteSem) return;
    setDeletingSem(true);
    try {
      await api.delete(`/api/semesters/${deleteSem.id}`);
      setDeleteSem(null);
      fetchSemesters(deleteSem.course_id);
    } catch { /* silent */ } finally { setDeletingSem(false); }
  }

  // Division handlers
  function openCreateDiv(semesterId: number) {
    setDivSemId(semesterId); setEditingDiv(null); setDivForm(EMPTY_DIV); setDivError(""); setDivModal(true);
  }
  function openEditDiv(d: Division) {
    setDivSemId(d.semester_id); setEditingDiv(d);
    setDivForm({
      name: d.name, code: d.code ?? "", capacity: d.capacity ? String(d.capacity) : "",
      class_teacher_id: d.class_teacher_id ? String(d.class_teacher_id) : "",
      room_number: d.room_number ?? "", is_active: d.is_active,
    });
    setDivError(""); setDivModal(true);
  }
  async function saveDiv() {
    setDivError(""); setDivSaving(true);
    try {
      if (editingDiv) {
        const body: DivisionUpdate = {
          name: divForm.name || undefined, code: divForm.code || null,
          capacity: divForm.capacity ? Number(divForm.capacity) : null,
          class_teacher_id: divForm.class_teacher_id ? Number(divForm.class_teacher_id) : null,
          room_number: divForm.room_number || null, is_active: divForm.is_active,
        };
        await api.patch(`/api/divisions/${editingDiv.id}`, body);
      } else if (divSemId) {
        const body: DivisionCreate = {
          semester_id: divSemId, name: divForm.name, code: divForm.code || null,
          capacity: divForm.capacity ? Number(divForm.capacity) : null,
          class_teacher_id: divForm.class_teacher_id ? Number(divForm.class_teacher_id) : null,
          room_number: divForm.room_number || null, is_active: divForm.is_active,
        };
        await api.post("/api/divisions", body);
      }
      setDivModal(false);
      if (divSemId) fetchDivisions(divSemId);
    } catch (e: unknown) { setDivError(e instanceof Error ? e.message : "Failed to save"); }
    finally { setDivSaving(false); }
  }
  async function handleDeleteDiv() {
    if (!deleteDiv) return;
    setDeletingDiv(true);
    try { await api.delete(`/api/divisions/${deleteDiv.id}`); setDeleteDiv(null); fetchDivisions(deleteDiv.semester_id); }
    catch { /* silent */ } finally { setDeletingDiv(false); }
  }

  // Elective group handlers
  function openCreateEG(semesterId: number) {
    setEgSemId(semesterId); setEditingEG(null); setEgForm(EMPTY_EG); setEgError(""); setEgModal(true);
  }
  function openEditEG(g: ElectiveGroup) {
    setEgSemId(g.semester_id); setEditingEG(g);
    setEgForm({ name: g.name, description: g.description ?? "", min_choices: String(g.min_choices), max_choices: String(g.max_choices) });
    setEgError(""); setEgModal(true);
  }
  async function saveEG() {
    setEgError(""); setEgSaving(true);
    try {
      if (editingEG) {
        const body: ElectiveGroupUpdate = { name: egForm.name || undefined, description: egForm.description || null, min_choices: egForm.min_choices ? Number(egForm.min_choices) : undefined, max_choices: egForm.max_choices ? Number(egForm.max_choices) : undefined };
        await api.patch(`/api/elective-groups/${editingEG.id}`, body);
      } else if (egSemId) {
        const body: ElectiveGroupCreate = { semester_id: egSemId, name: egForm.name, description: egForm.description || null, min_choices: Number(egForm.min_choices), max_choices: Number(egForm.max_choices) };
        await api.post("/api/elective-groups", body);
      }
      setEgModal(false);
      if (egSemId) fetchElectiveGroups(egSemId);
    } catch (e: unknown) { setEgError(e instanceof Error ? e.message : "Failed to save"); }
    finally { setEgSaving(false); }
  }
  async function handleDeleteEG() {
    if (!deleteEG) return;
    setDeletingEG(true);
    try { await api.delete(`/api/elective-groups/${deleteEG.id}`); setDeleteEG(null); fetchElectiveGroups(deleteEG.semester_id); }
    catch { /* silent */ } finally { setDeletingEG(false); }
  }

  // Specialization handlers
  function openCreateSpec(courseId: number) {
    setSpecCourseId(courseId); setEditingSpec(null); setSpecForm(EMPTY_SPEC); setSpecError(""); setSpecModal(true);
  }
  function openEditSpec(s: Specialization) {
    setSpecCourseId(s.course_id); setEditingSpec(s);
    setSpecForm({ name: s.name, code: s.code ?? "", description: s.description ?? "", is_active: s.is_active });
    setSpecError(""); setSpecModal(true);
  }
  async function saveSpec() {
    setSpecError(""); setSpecSaving(true);
    try {
      if (editingSpec) {
        const body: SpecializationUpdate = { name: specForm.name || undefined, code: specForm.code || null, description: specForm.description || null, is_active: specForm.is_active };
        await api.patch(`/api/specializations/${editingSpec.id}`, body);
      } else if (specCourseId) {
        const body: SpecializationCreate = { course_id: specCourseId, name: specForm.name, code: specForm.code || null, description: specForm.description || null, is_active: specForm.is_active };
        await api.post("/api/specializations", body);
      }
      setSpecModal(false);
      if (specCourseId) fetchSpecializations(specCourseId);
    } catch (e: unknown) { setSpecError(e instanceof Error ? e.message : "Failed to save"); }
    finally { setSpecSaving(false); }
  }
  async function handleDeleteSpec() {
    if (!deleteSpec) return;
    setDeletingSpec(true);
    try { await api.delete(`/api/specializations/${deleteSpec.id}`); setDeleteSpec(null); fetchSpecializations(deleteSpec.course_id); }
    catch { /* silent */ } finally { setDeletingSpec(false); }
  }

  const cf = (k: keyof CourseForm, v: string | boolean) => setCourseForm(p => ({ ...p, [k]: v }));
  const sf = (k: keyof SemForm, v: string | boolean) => setSemForm(p => ({ ...p, [k]: v }));
  const df = (k: keyof DivForm, v: string | boolean) => setDivForm(p => ({ ...p, [k]: v }));
  const ef = (k: keyof EGForm, v: string) => setEgForm(p => ({ ...p, [k]: v }));
  const pf = (k: keyof SpecForm, v: string | boolean) => setSpecForm(p => ({ ...p, [k]: v }));
  function instituteName(id: number) { return institutes.find(i => i.id === id)?.name ?? `#${id}`; }

  return (
    <div>
      <Header title="Courses" />
      <div className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <p className="text-sm text-gray-500">{total} course{total !== 1 ? "s" : ""}</p>
            <select value={filterInstitute} onChange={e => setFilterInstitute(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
              <option value="">All institutes</option>
              {institutes.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
            <select value={filterType} onChange={e => setFilterType(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
              <option value="">All types</option>
              {COURSE_TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <Button onClick={openCreateCourse}><Plus className="h-4 w-4 mr-1.5" />Add Course</Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Spinner /></div>
        ) : courses.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
            <BookOpenCheck className="h-12 w-12" />
            <p className="text-sm">No courses yet.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {courses.map(c => (
              <div key={c.id} className="rounded-2xl bg-white shadow-sm ring-1 ring-gray-100 overflow-hidden">
                {/* Course row */}
                <div
                  className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => toggleCourse(c.id)}
                >
                  <span className="text-gray-400">
                    {expandedCourse === c.id ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900 text-sm">{c.name}</span>
                      {c.code && <span className="text-xs text-gray-400 font-mono">{c.code}</span>}
                    </div>
                    <p className="text-xs text-gray-400">{instituteName(c.institute_id)} · {c.total_semesters} semesters{c.duration_months ? ` · ${c.duration_months}mo` : ""}</p>
                  </div>
                  <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium capitalize ${c.is_active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>{c.is_active ? "Active" : "Inactive"}</span>
                  <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 capitalize">{c.course_type}</span>
                  <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                    <button onClick={() => openEditCourse(c)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => setDeleteCourse(c)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>

                {/* Expanded panel */}
                {expandedCourse === c.id && (
                  <div className="border-t border-gray-100 bg-gray-50/50 px-4 py-3 space-y-4">
                    {/* Specializations */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="flex items-center gap-1 text-xs font-medium text-gray-500 uppercase tracking-wide"><Tag className="h-3 w-3" />Specializations</span>
                        <button onClick={() => openCreateSpec(c.id)} className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700 font-medium">
                          <Plus className="h-3 w-3" />Add Specialization
                        </button>
                      </div>
                      {specLoading ? (
                        <div className="py-2 flex justify-center"><Spinner /></div>
                      ) : !specializations[c.id] || specializations[c.id].length === 0 ? (
                        <p className="text-xs text-gray-400 py-1">No specializations yet. (e.g. CS, IT, EE)</p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {specializations[c.id].map(s => (
                            <div key={s.id} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 ring-1 ring-gray-200">
                              <Tag className="h-3 w-3 text-indigo-400 shrink-0" />
                              <span className="text-xs font-medium text-gray-800">{s.name}</span>
                              {s.code && <span className="text-xs text-gray-400 font-mono">({s.code})</span>}
                              <span className={`inline-flex items-center rounded px-1 py-0.5 text-xs font-medium ${s.is_active ? "bg-emerald-50 text-emerald-600" : "bg-gray-100 text-gray-400"}`}>{s.is_active ? "Active" : "Inactive"}</span>
                              <button onClick={() => openEditSpec(s)} className="p-0.5 text-gray-400 hover:text-indigo-600 rounded transition-colors"><Pencil className="h-3 w-3" /></button>
                              <button onClick={() => setDeleteSpec(s)} className="p-0.5 text-gray-400 hover:text-red-500 rounded transition-colors"><Trash2 className="h-3 w-3" /></button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Semesters */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Semesters</span>
                        <button onClick={() => openCreateSem(c.id)} className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700 font-medium">
                          <Plus className="h-3 w-3" />Add Semester
                        </button>
                      </div>
                      {semLoading ? (
                        <div className="py-4 flex justify-center"><Spinner /></div>
                      ) : !semesters[c.id] || semesters[c.id].length === 0 ? (
                        <p className="text-xs text-gray-400 py-2">No semesters yet.</p>
                      ) : (
                        <div className="space-y-1">
                          {semesters[c.id].map(s => (
                            <div key={s.id} className="rounded-lg bg-white ring-1 ring-gray-100 overflow-hidden">
                              {/* Semester row */}
                              <div
                                className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-50 transition-colors"
                                onClick={() => toggleSem(s.id)}
                              >
                                <span className="text-gray-300">
                                  {expandedSem === s.id ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                                </span>
                                <BookOpen className="h-4 w-4 text-gray-300 shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium text-gray-800">{s.name}</span>
                                    {s.is_current && <span className="inline-flex items-center gap-0.5 text-xs text-amber-600 font-medium"><Star className="h-3 w-3 fill-amber-400 text-amber-400" />Current</span>}
                                  </div>
                                  <p className="text-xs text-gray-400">Sem {s.semester_number} · Year {s.year_number}</p>
                                </div>
                                <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium ${s.is_active ? "bg-emerald-50 text-emerald-600" : "bg-gray-100 text-gray-400"}`}>{s.is_active ? "Active" : "Inactive"}</span>
                                <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                                  <button onClick={() => openEditSem(s)} className="p-1 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"><Pencil className="h-3.5 w-3.5" /></button>
                                  <button onClick={() => setDeleteSem(s)} className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"><Trash2 className="h-3.5 w-3.5" /></button>
                                </div>
                              </div>

                              {/* Divisions + Elective Groups sub-panel */}
                              {expandedSem === s.id && (
                                <div className="border-t border-gray-100 bg-indigo-50/30 px-4 py-2 space-y-3">
                                  {/* Divisions */}
                                  <div>
                                    <div className="flex items-center justify-between mb-2">
                                      <span className="flex items-center gap-1 text-xs font-medium text-gray-400 uppercase tracking-wide"><Layers className="h-3 w-3" />Divisions</span>
                                      <button onClick={() => openCreateDiv(s.id)} className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700 font-medium">
                                        <Plus className="h-3 w-3" />Add Division
                                      </button>
                                    </div>
                                    {divLoading ? (
                                      <div className="py-3 flex justify-center"><Spinner /></div>
                                    ) : !divisions[s.id] || divisions[s.id].length === 0 ? (
                                      <p className="text-xs text-gray-400 py-1">No divisions yet.</p>
                                    ) : (
                                      <div className="space-y-1">
                                        {divisions[s.id].map(d => (
                                          <div key={d.id} className="flex items-center gap-2 rounded-md bg-white px-3 py-1.5 ring-1 ring-gray-100">
                                            <Layers className="h-3.5 w-3.5 text-gray-300 shrink-0" />
                                            <div className="flex-1 min-w-0">
                                              <div className="flex items-center gap-2">
                                                <span className="text-xs font-medium text-gray-800">{d.name}</span>
                                                {d.code && <span className="text-xs text-gray-400 font-mono">{d.code}</span>}
                                              </div>
                                              <p className="text-xs text-gray-400">{d.capacity ? `Cap: ${d.capacity}` : "No cap"}{d.room_number ? ` · ${d.room_number}` : ""}</p>
                                            </div>
                                            <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium ${d.is_active ? "bg-emerald-50 text-emerald-600" : "bg-gray-100 text-gray-400"}`}>{d.is_active ? "Active" : "Inactive"}</span>
                                            <div className="flex items-center gap-1">
                                              <button onClick={() => openEditDiv(d)} className="p-1 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"><Pencil className="h-3 w-3" /></button>
                                              <button onClick={() => setDeleteDiv(d)} className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"><Trash2 className="h-3 w-3" /></button>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                  {/* Elective Groups */}
                                  <div className="border-t border-indigo-100 pt-3">
                                    <div className="flex items-center justify-between mb-2">
                                      <span className="flex items-center gap-1 text-xs font-medium text-gray-400 uppercase tracking-wide"><ListChecks className="h-3 w-3" />Elective Groups</span>
                                      <button onClick={() => openCreateEG(s.id)} className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700 font-medium">
                                        <Plus className="h-3 w-3" />Add Group
                                      </button>
                                    </div>
                                    {egLoading ? (
                                      <div className="py-3 flex justify-center"><Spinner /></div>
                                    ) : !electiveGroups[s.id] || electiveGroups[s.id].length === 0 ? (
                                      <p className="text-xs text-gray-400 py-1">No elective groups yet.</p>
                                    ) : (
                                      <div className="space-y-1">
                                        {electiveGroups[s.id].map(g => (
                                          <div key={g.id} className="flex items-center gap-2 rounded-md bg-white px-3 py-1.5 ring-1 ring-gray-100">
                                            <ListChecks className="h-3.5 w-3.5 text-gray-300 shrink-0" />
                                            <div className="flex-1 min-w-0">
                                              <span className="text-xs font-medium text-gray-800">{g.name}</span>
                                              <p className="text-xs text-gray-400">Choose {g.min_choices}–{g.max_choices}</p>
                                            </div>
                                            <div className="flex items-center gap-1">
                                              <button onClick={() => openEditEG(g)} className="p-1 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"><Pencil className="h-3 w-3" /></button>
                                              <button onClick={() => setDeleteEG(g)} className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"><Trash2 className="h-3 w-3" /></button>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Course modal */}
      <Modal open={courseModal} onClose={() => setCourseModal(false)} title={editingCourse ? "Edit Course" : "Add Course"} size="md"
        footer={<><Button variant="secondary" onClick={() => setCourseModal(false)}>Cancel</Button><Button onClick={saveCourse} disabled={courseSaving}>{courseSaving ? "Saving…" : editingCourse ? "Save changes" : "Create"}</Button></>}>
        <div className="space-y-4">
          {courseError && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{courseError}</p>}
          <Input label="Course name *" value={courseForm.name} onChange={e => cf("name", e.target.value)} placeholder="e.g. Bachelor of Computer Science" />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Code" value={courseForm.code} onChange={e => cf("code", e.target.value)} placeholder="e.g. BCS" />
            <Select label="Course type *" value={courseForm.course_type} onChange={e => cf("course_type", e.target.value)} options={COURSE_TYPE_OPTIONS} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Total semesters *" type="number" min={1} value={courseForm.total_semesters} onChange={e => cf("total_semesters", e.target.value)} />
            <Input label="Duration (months)" type="number" min={1} value={courseForm.duration_months} onChange={e => cf("duration_months", e.target.value)} placeholder="optional" />
          </div>
          <Input label="Description" value={courseForm.description} onChange={e => cf("description", e.target.value)} placeholder="Programme overview…" />
          {!editingCourse && <Select label="Institute *" value={courseForm.institute_id} onChange={e => cf("institute_id", e.target.value)} options={institutes.map(i => ({ value: String(i.id), label: i.name }))} placeholder="Select institute" />}
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={courseForm.is_active} onChange={e => cf("is_active", e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
            <span className="text-sm text-gray-700">Active (accepts new enrollments)</span>
          </label>
        </div>
      </Modal>

      {/* Semester modal */}
      <Modal open={semModal} onClose={() => setSemModal(false)} title={editingSem ? "Edit Semester" : "Add Semester"} size="sm"
        footer={<><Button variant="secondary" onClick={() => setSemModal(false)}>Cancel</Button><Button onClick={saveSem} disabled={semSaving}>{semSaving ? "Saving…" : editingSem ? "Save changes" : "Create"}</Button></>}>
        <div className="space-y-4">
          {semError && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{semError}</p>}
          <Input label="Name *" value={semForm.name} onChange={e => sf("name", e.target.value)} placeholder="e.g. Semester 1" />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Semester number *" type="number" min={1} value={semForm.semester_number} onChange={e => sf("semester_number", e.target.value)} />
            <Input label="Year number *" type="number" min={1} value={semForm.year_number} onChange={e => sf("year_number", e.target.value)} />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={semForm.is_active} onChange={e => sf("is_active", e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
            <span className="text-sm text-gray-700">Active</span>
          </label>
        </div>
      </Modal>

      {/* Division modal */}
      <Modal open={divModal} onClose={() => setDivModal(false)} title={editingDiv ? "Edit Division" : "Add Division"} size="sm"
        footer={<><Button variant="secondary" onClick={() => setDivModal(false)}>Cancel</Button><Button onClick={saveDiv} disabled={divSaving}>{divSaving ? "Saving…" : editingDiv ? "Save changes" : "Create"}</Button></>}>
        <div className="space-y-4">
          {divError && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{divError}</p>}
          <Input label="Name *" value={divForm.name} onChange={e => df("name", e.target.value)} placeholder="e.g. Division A" />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Code" value={divForm.code} onChange={e => df("code", e.target.value)} placeholder="e.g. A" />
            <Input label="Capacity" type="number" min={1} value={divForm.capacity} onChange={e => df("capacity", e.target.value)} placeholder="optional" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Room number" value={divForm.room_number} onChange={e => df("room_number", e.target.value)} placeholder="e.g. Room 101" />
            <Input label="Class teacher ID" type="number" min={1} value={divForm.class_teacher_id} onChange={e => df("class_teacher_id", e.target.value)} placeholder="User ID" />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={divForm.is_active} onChange={e => df("is_active", e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
            <span className="text-sm text-gray-700">Active</span>
          </label>
        </div>
      </Modal>

      {/* Elective Group modal */}
      <Modal open={egModal} onClose={() => setEgModal(false)} title={editingEG ? "Edit Elective Group" : "Add Elective Group"} size="sm"
        footer={<><Button variant="secondary" onClick={() => setEgModal(false)}>Cancel</Button><Button onClick={saveEG} disabled={egSaving}>{egSaving ? "Saving…" : editingEG ? "Save changes" : "Create"}</Button></>}>
        <div className="space-y-4">
          {egError && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{egError}</p>}
          <Input label="Name *" value={egForm.name} onChange={e => ef("name", e.target.value)} placeholder="e.g. Language Electives" />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Min choices" type="number" min={1} value={egForm.min_choices} onChange={e => ef("min_choices", e.target.value)} />
            <Input label="Max choices" type="number" min={1} value={egForm.max_choices} onChange={e => ef("max_choices", e.target.value)} />
          </div>
          <Input label="Description" value={egForm.description} onChange={e => ef("description", e.target.value)} placeholder="optional" />
        </div>
      </Modal>

      {/* Specialization modal */}
      <Modal open={specModal} onClose={() => setSpecModal(false)} title={editingSpec ? "Edit Specialization" : "Add Specialization"} size="sm"
        footer={<><Button variant="secondary" onClick={() => setSpecModal(false)}>Cancel</Button><Button onClick={saveSpec} disabled={specSaving}>{specSaving ? "Saving…" : editingSpec ? "Save changes" : "Create"}</Button></>}>
        <div className="space-y-4">
          {specError && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{specError}</p>}
          <Input label="Name *" value={specForm.name} onChange={e => pf("name", e.target.value)} placeholder="e.g. Computer Science" />
          <Input label="Code" value={specForm.code} onChange={e => pf("code", e.target.value)} placeholder="e.g. CS" />
          <Input label="Description" value={specForm.description} onChange={e => pf("description", e.target.value)} placeholder="optional" />
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={specForm.is_active} onChange={e => pf("is_active", e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
            <span className="text-sm text-gray-700">Active</span>
          </label>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteCourse} title="Delete Course" message={`Delete "${deleteCourse?.name}"? This cannot be undone.`} confirmLabel="Delete" onConfirm={handleDeleteCourse} onCancel={() => setDeleteCourse(null)} loading={deletingCourse} />
      <ConfirmDialog open={!!deleteSem} title="Delete Semester" message={`Delete "${deleteSem?.name}"? This cannot be undone.`} confirmLabel="Delete" onConfirm={handleDeleteSem} onCancel={() => setDeleteSem(null)} loading={deletingSem} />
      <ConfirmDialog open={!!deleteDiv} title="Delete Division" message={`Delete "${deleteDiv?.name}"? This cannot be undone.`} confirmLabel="Delete" onConfirm={handleDeleteDiv} onCancel={() => setDeleteDiv(null)} loading={deletingDiv} />
      <ConfirmDialog open={!!deleteEG} title="Delete Elective Group" message={`Delete "${deleteEG?.name}"? This cannot be undone.`} confirmLabel="Delete" onConfirm={handleDeleteEG} onCancel={() => setDeleteEG(null)} loading={deletingEG} />
      <ConfirmDialog open={!!deleteSpec} title="Delete Specialization" message={`Delete "${deleteSpec?.name}"? This cannot be undone.`} confirmLabel="Delete" onConfirm={handleDeleteSpec} onCancel={() => setDeleteSpec(null)} loading={deletingSpec} />
    </div>
  );
}
