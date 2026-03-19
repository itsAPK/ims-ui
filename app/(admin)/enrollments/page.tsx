"use client";

import { ClipboardCheck, Pencil, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import type {
  Course,
  Division,
  EnrollmentCreate,
  EnrollmentStatus,
  EnrollmentUpdate,
  Institute,
  PaginatedResponse,
  Semester,
  StudentEnrollment,
  StudentProfile,
} from "@/lib/types";

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "semester_complete", label: "Semester Complete" },
  { value: "transferred", label: "Transferred" },
  { value: "dropped", label: "Dropped" },
  { value: "graduated", label: "Graduated" },
];

const STATUS_COLORS: Record<EnrollmentStatus, string> = {
  active: "bg-indigo-50 text-indigo-700",
  semester_complete: "bg-blue-50 text-blue-700",
  transferred: "bg-amber-50 text-amber-700",
  dropped: "bg-red-50 text-red-700",
  graduated: "bg-green-50 text-green-700",
};

type EnrollmentForm = {
  student_id: string;
  course_id: string;
  semester_id: string;
  division_id: string;
  enrollment_date: string;
  status: string;
  end_date: string;
  remarks: string;
  institute_id: string;
};

const EMPTY_FORM: EnrollmentForm = {
  student_id: "", course_id: "", semester_id: "", division_id: "",
  enrollment_date: "", status: "active", end_date: "", remarks: "", institute_id: "",
};

export default function EnrollmentsPage() {
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [students, setStudents] = useState<StudentProfile[]>([]);

  // Filter state
  const [filterInstitute, setFilterInstitute] = useState("");
  const [filterSemester, setFilterSemester] = useState("");
  const [filterDivision, setFilterDivision] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<StudentEnrollment | null>(null);
  const [form, setForm] = useState<EnrollmentForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Form-level cascades
  const [formSemesters, setFormSemesters] = useState<Semester[]>([]);
  const [formDivisions, setFormDivisions] = useState<Division[]>([]);

  useEffect(() => {
    api.get<PaginatedResponse<Institute>>("/api/institutes?limit=200")
      .then(r => setInstitutes(r.items)).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!filterInstitute) { setCourses([]); setSemesters([]); setDivisions([]); setEnrollments([]); return; }
    api.get<PaginatedResponse<Course>>(`/api/courses?institute_id=${filterInstitute}&limit=200`)
      .then(r => setCourses(r.items)).catch(() => undefined);
    api.get<PaginatedResponse<Semester>>(`/api/semesters?institute_id=${filterInstitute}&limit=200`)
      .then(r => setSemesters(r.items)).catch(() => undefined);
    api.get<PaginatedResponse<StudentProfile>>("/api/student-profiles?limit=200")
      .then(r => setStudents(r.items)).catch(() => undefined);
    setFilterSemester(""); setFilterDivision("");
  }, [filterInstitute]);

  useEffect(() => {
    if (!filterSemester) { setDivisions([]); setFilterDivision(""); return; }
    api.get<PaginatedResponse<Division>>(`/api/divisions?semester_id=${filterSemester}&limit=200`)
      .then(r => setDivisions(r.items)).catch(() => undefined);
    setFilterDivision("");
  }, [filterSemester]);

  async function fetchEnrollments() {
    setLoading(true);
    const params = new URLSearchParams({ limit: "100", offset: "0" });
    if (filterSemester) params.set("semester_id", filterSemester);
    if (filterDivision) params.set("division_id", filterDivision);
    if (filterStatus) params.set("status", filterStatus);
    try {
      const data = await api.get<PaginatedResponse<StudentEnrollment>>(`/api/enrollments?${params}`);
      setEnrollments(data.items);
      setTotal(data.total);
    } catch { setEnrollments([]); } finally { setLoading(false); }
  }

  useEffect(() => { fetchEnrollments(); }, [filterSemester, filterDivision, filterStatus]); // eslint-disable-line react-hooks/exhaustive-deps

  // Form cascade: when form course changes, load semesters
  useEffect(() => {
    if (!form.course_id) { setFormSemesters([]); setFormDivisions([]); return; }
    api.get<PaginatedResponse<Semester>>(`/api/semesters?course_id=${form.course_id}&limit=200`)
      .then(r => setFormSemesters(r.items)).catch(() => undefined);
    setForm(p => ({ ...p, semester_id: "", division_id: "" }));
    setFormDivisions([]);
  }, [form.course_id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!form.semester_id) { setFormDivisions([]); return; }
    api.get<PaginatedResponse<Division>>(`/api/divisions?semester_id=${form.semester_id}&limit=200`)
      .then(r => setFormDivisions(r.items)).catch(() => undefined);
    setForm(p => ({ ...p, division_id: "" }));
  }, [form.semester_id]); // eslint-disable-line react-hooks/exhaustive-deps

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, institute_id: filterInstitute });
    setError(""); setModal(true);
  }

  function openEdit(e: StudentEnrollment) {
    setEditing(e);
    setForm({
      ...EMPTY_FORM,
      student_id: String(e.student_id),
      course_id: String(e.course_id),
      semester_id: String(e.semester_id),
      division_id: String(e.division_id),
      enrollment_date: e.enrollment_date,
      status: e.status,
      end_date: e.end_date ?? "",
      remarks: e.remarks ?? "",
      institute_id: String(e.institute_id),
    });
    setError(""); setModal(true);
  }

  async function handleSave() {
    setError(""); setSaving(true);
    try {
      if (editing) {
        const body: EnrollmentUpdate = {
          division_id: form.division_id ? Number(form.division_id) : undefined,
          status: form.status as EnrollmentStatus || undefined,
          end_date: form.end_date || null,
          remarks: form.remarks || null,
        };
        await api.patch(`/api/enrollments/${editing.id}`, body);
      } else {
        const body: EnrollmentCreate = {
          student_id: Number(form.student_id),
          course_id: Number(form.course_id),
          semester_id: Number(form.semester_id),
          division_id: Number(form.division_id),
          enrollment_date: form.enrollment_date || null,
          status: form.status as EnrollmentStatus,
          end_date: form.end_date || null,
          remarks: form.remarks || null,
          institute_id: form.institute_id ? Number(form.institute_id) : null,
        };
        await api.post("/api/enrollments", body);
      }
      setModal(false);
      fetchEnrollments();
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Failed to save"); }
    finally { setSaving(false); }
  }

  const f = (k: keyof EnrollmentForm, v: string) => setForm(p => ({ ...p, [k]: v }));

  const courseOptions = courses.map(c => ({ value: String(c.id), label: `${c.name}${c.code ? ` (${c.code})` : ""}` }));
  const formSemesterOptions = formSemesters.map(s => ({ value: String(s.id), label: s.name }));
  const formDivisionOptions = formDivisions.map(d => ({ value: String(d.id), label: `${d.name}${d.code ? ` (${d.code})` : ""}` }));
  const studentOptions = students.map(s => ({ value: String(s.id), label: `#${s.enrollment_number}` }));
  const semesterOptions = semesters.map(s => ({ value: String(s.id), label: s.name }));
  const divisionOptions = divisions.map(d => ({ value: String(d.id), label: `${d.name}${d.code ? ` (${d.code})` : ""}` }));

  return (
    <div>
      <Header title="Enrollments" />
      <div className="p-6">
        {/* Filters */}
        <div className="flex flex-wrap items-end gap-3 mb-6">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">Institute</label>
            <select value={filterInstitute} onChange={e => setFilterInstitute(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
              <option value="">Select institute</option>
              {institutes.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">Semester</label>
            <select value={filterSemester} onChange={e => setFilterSemester(e.target.value)} disabled={!filterInstitute} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50">
              <option value="">All semesters</option>
              {semesterOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">Division</label>
            <select value={filterDivision} onChange={e => setFilterDivision(e.target.value)} disabled={!filterSemester} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50">
              <option value="">All divisions</option>
              {divisionOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">Status</label>
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          {filterInstitute && (
            <Button onClick={openCreate}><Plus className="h-4 w-4 mr-1.5" />Enroll Student</Button>
          )}
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex justify-center py-20"><Spinner /></div>
        ) : enrollments.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
            <ClipboardCheck className="h-12 w-12" />
            <p className="text-sm">{filterInstitute ? "No enrollments found for the selected filters." : "Select an institute to view enrollments."}</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="px-4 py-2.5 border-b border-gray-100 text-xs text-gray-500">{total} enrollment{total !== 1 ? "s" : ""}</div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-xs font-medium text-gray-500 uppercase tracking-wide">
                  <th className="px-4 py-3 text-left">Student ID</th>
                  <th className="px-4 py-3 text-left">Semester</th>
                  <th className="px-4 py-3 text-left">Division</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Enrolled</th>
                  <th className="px-4 py-3 text-left">End Date</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {enrollments.map(e => (
                  <tr key={e.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900">{e.student_id}</td>
                    <td className="px-4 py-3 text-gray-600">{e.semester_id}</td>
                    <td className="px-4 py-3 text-gray-600">{e.division_id}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium capitalize ${STATUS_COLORS[e.status as EnrollmentStatus]}`}>
                        {e.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{e.enrollment_date}</td>
                    <td className="px-4 py-3 text-gray-500">{e.end_date ?? "—"}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => openEdit(e)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"><Pencil className="h-3.5 w-3.5" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editing ? "Edit Enrollment" : "Enroll Student"}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Enroll"}</Button>
          </>
        }
      >
        <div className="space-y-4">
          {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

          {!editing && (
            <>
              <Select label="Student *" value={form.student_id} onChange={e => f("student_id", e.target.value)} options={studentOptions} placeholder="Select student" />
              <Select label="Course *" value={form.course_id} onChange={e => f("course_id", e.target.value)} options={courseOptions} placeholder="Select course" />
              <div className="grid grid-cols-2 gap-4">
                <Select label="Semester *" value={form.semester_id} onChange={e => f("semester_id", e.target.value)} options={formSemesterOptions} placeholder={form.course_id ? "Select semester" : "Select course first"} />
                <Select label="Division *" value={form.division_id} onChange={e => f("division_id", e.target.value)} options={formDivisionOptions} placeholder={form.semester_id ? "Select division" : "Select semester first"} />
              </div>
              <Input label="Enrollment date" type="date" value={form.enrollment_date} onChange={e => f("enrollment_date", e.target.value)} />
            </>
          )}

          {editing && (
            <Select label="Division" value={form.division_id} onChange={e => f("division_id", e.target.value)} options={formDivisionOptions.length ? formDivisionOptions : [{ value: String(editing.division_id), label: `Division ${editing.division_id}` }]} />
          )}

          <div className="grid grid-cols-2 gap-4">
            <Select label="Status" value={form.status} onChange={e => f("status", e.target.value)} options={STATUS_OPTIONS} />
            <Input label="End date" type="date" value={form.end_date} onChange={e => f("end_date", e.target.value)} />
          </div>
          <Input label="Remarks" value={form.remarks} onChange={e => f("remarks", e.target.value)} placeholder="Optional notes…" />
        </div>
      </Modal>
    </div>
  );
}
