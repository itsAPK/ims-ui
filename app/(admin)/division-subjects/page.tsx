"use client";

import { BookOpenCheck, RefreshCw, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import type {
  Course,
  Division,
  DivisionSubject,
  DivisionSubjectUpdate,
  GenerateSubjectsResponse,
  Institute,
  PaginatedResponse,
  Semester,
  Subject,
} from "@/lib/types";

export default function DivisionSubjectsPage() {
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);

  const [filterInstitute, setFilterInstitute] = useState("");
  const [filterCourse, setFilterCourse] = useState("");
  const [filterSemester, setFilterSemester] = useState("");
  const [filterDivision, setFilterDivision] = useState("");

  const [items, setItems] = useState<DivisionSubject[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generateResult, setGenerateResult] = useState<GenerateSubjectsResponse | null>(null);

  const [deleteItem, setDeleteItem] = useState<DivisionSubject | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api.get<PaginatedResponse<Institute>>("/api/institutes?limit=200")
      .then(r => setInstitutes(r.items)).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!filterInstitute) { setCourses([]); setSemesters([]); setDivisions([]); setFilterCourse(""); return; }
    api.get<PaginatedResponse<Course>>(`/api/courses?institute_id=${filterInstitute}&limit=200`)
      .then(r => setCourses(r.items)).catch(() => undefined);
    api.get<PaginatedResponse<Subject>>("/api/subjects?limit=200")
      .then(r => setSubjects(r.items)).catch(() => undefined);
    setFilterCourse(""); setFilterSemester(""); setFilterDivision("");
  }, [filterInstitute]);

  useEffect(() => {
    if (!filterCourse) { setSemesters([]); setFilterSemester(""); return; }
    api.get<PaginatedResponse<Semester>>(`/api/semesters?course_id=${filterCourse}&limit=200`)
      .then(r => setSemesters(r.items)).catch(() => undefined);
    setFilterSemester(""); setFilterDivision("");
  }, [filterCourse]);

  useEffect(() => {
    if (!filterSemester) { setDivisions([]); setFilterDivision(""); return; }
    api.get<PaginatedResponse<Division>>(`/api/divisions?semester_id=${filterSemester}&limit=200`)
      .then(r => setDivisions(r.items)).catch(() => undefined);
    setFilterDivision("");
  }, [filterSemester]);

  useEffect(() => {
    if (!filterDivision) { setItems([]); return; }
    fetchItems();
  }, [filterDivision]); // eslint-disable-line react-hooks/exhaustive-deps

  async function fetchItems() {
    if (!filterDivision) return;
    setLoading(true);
    try {
      const data = await api.get<PaginatedResponse<DivisionSubject>>(
        `/api/division-subjects?division_id=${filterDivision}&limit=200`
      );
      setItems(data.items);
      setTotal(data.total);
    } catch { setItems([]); } finally { setLoading(false); }
  }

  async function handleGenerate() {
    if (!filterDivision) return;
    setGenerating(true); setGenerateResult(null);
    try {
      const data = await api.post<GenerateSubjectsResponse>("/api/division-subjects/generate", {
        division_id: Number(filterDivision),
      });
      setGenerateResult(data);
      fetchItems();
    } catch { /* silent */ } finally { setGenerating(false); }
  }

  async function toggleActive(item: DivisionSubject) {
    const body: DivisionSubjectUpdate = { is_active: !item.is_active };
    try {
      await api.patch(`/api/division-subjects/${item.id}`, body);
      fetchItems();
    } catch { /* silent */ }
  }

  async function handleDelete() {
    if (!deleteItem) return;
    setDeleting(true);
    try {
      await api.delete(`/api/division-subjects/${deleteItem.id}`);
      setDeleteItem(null);
      fetchItems();
    } catch { /* silent */ } finally { setDeleting(false); }
  }

  const subjectMap = Object.fromEntries(subjects.map(s => [s.id, s]));
  const selectedDivision = divisions.find(d => String(d.id) === filterDivision);

  return (
    <div>
      <Header title="Division Subjects" />
      <div className="p-6">
        {/* Filters */}
        <div className="flex flex-wrap items-end gap-3 mb-6">
          {[
            { label: "Institute", value: filterInstitute, onChange: setFilterInstitute, options: institutes.map(i => ({ value: String(i.id), label: i.name })), disabled: false },
            { label: "Course", value: filterCourse, onChange: setFilterCourse, options: courses.map(c => ({ value: String(c.id), label: c.name })), disabled: !filterInstitute },
            { label: "Semester", value: filterSemester, onChange: setFilterSemester, options: semesters.map(s => ({ value: String(s.id), label: s.name })), disabled: !filterCourse },
            { label: "Division", value: filterDivision, onChange: setFilterDivision, options: divisions.map(d => ({ value: String(d.id), label: d.name })), disabled: !filterSemester },
          ].map(({ label, value, onChange, options, disabled }) => (
            <div key={label} className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-500">{label}</label>
              <select value={value} onChange={e => onChange(e.target.value)} disabled={disabled} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50">
                <option value="">Select {label.toLowerCase()}</option>
                {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          ))}
          {filterDivision && (
            <Button onClick={handleGenerate} disabled={generating} variant="secondary">
              <RefreshCw className={`h-4 w-4 mr-1.5 ${generating ? "animate-spin" : ""}`} />
              {generating ? "Generating…" : "Generate from Structure"}
            </Button>
          )}
        </div>

        {/* Generate result banner */}
        {generateResult && (
          <div className="mb-4 flex items-center justify-between rounded-lg bg-indigo-50 px-4 py-2.5 text-sm text-indigo-700">
            <span>Generated <strong>{generateResult.created}</strong> subject{generateResult.created !== 1 ? "s" : ""}, skipped <strong>{generateResult.skipped}</strong> already existing.</span>
            <button onClick={() => setGenerateResult(null)} className="text-indigo-400 hover:text-indigo-600 ml-4">✕</button>
          </div>
        )}

        {/* Content */}
        {!filterDivision ? (
          <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
            <BookOpenCheck className="h-12 w-12" />
            <p className="text-sm">Select a division to view its active subjects.</p>
          </div>
        ) : loading ? (
          <div className="flex justify-center py-20"><Spinner /></div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
            <BookOpenCheck className="h-12 w-12" />
            <p className="text-sm">No subjects for {selectedDivision?.name}. Click "Generate from Structure" to populate.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="px-4 py-2.5 border-b border-gray-100 text-xs text-gray-500">{total} subject{total !== 1 ? "s" : ""} in {selectedDivision?.name}</div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-xs font-medium text-gray-500 uppercase tracking-wide">
                  <th className="px-4 py-3 text-left">Subject</th>
                  <th className="px-4 py-3 text-left">Code</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map(item => {
                  const subject = subjectMap[item.subject_id];
                  return (
                    <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {subject ? subject.name : `Subject #${item.subject_id}`}
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs">{subject?.code ?? "—"}</td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => toggleActive(item)}
                          className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium transition-colors ${item.is_active ? "bg-indigo-50 text-indigo-700 hover:bg-indigo-100" : "bg-gray-100 text-gray-500 hover:bg-gray-200"}`}
                        >
                          {item.is_active ? "Active" : "Inactive"}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => setDeleteItem(item)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors float-right"><Trash2 className="h-3.5 w-3.5" /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteItem}
        title="Remove Division Subject"
        message={`Remove "${deleteItem ? (subjectMap[deleteItem.subject_id]?.name ?? `Subject #${deleteItem.subject_id}`) : ""}" from this division?`}
        confirmLabel="Remove"
        onConfirm={handleDelete}
        onCancel={() => setDeleteItem(null)}
        loading={deleting}
        destructive
      />
    </div>
  );
}
