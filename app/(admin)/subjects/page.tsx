"use client";

import { BookMarked, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import type { Institute, PaginatedResponse, Subject, SubjectCreate, SubjectType, SubjectUpdate } from "@/lib/types";

const SUBJECT_TYPE_OPTIONS = [
  { value: "theory", label: "Theory" },
  { value: "practical", label: "Practical" },
  { value: "tutorial", label: "Tutorial" },
  { value: "project", label: "Project" },
  { value: "elective", label: "Elective" },
  { value: "seminar", label: "Seminar" },
];

const TYPE_COLORS: Record<string, string> = {
  theory: "bg-blue-50 text-blue-700",
  practical: "bg-purple-50 text-purple-700",
  tutorial: "bg-yellow-50 text-yellow-700",
  project: "bg-orange-50 text-orange-700",
  elective: "bg-pink-50 text-pink-700",
  seminar: "bg-teal-50 text-teal-700",
};

type FormState = {
  name: string; code: string; short_name: string; description: string;
  subject_type: string; credit_hours: string;
  max_marks: string; passing_marks: string;
  theory_marks: string; practical_marks: string; internal_marks: string;
  is_active: boolean; institute_id: string;
};

const EMPTY_FORM: FormState = {
  name: "", code: "", short_name: "", description: "",
  subject_type: "theory", credit_hours: "",
  max_marks: "100", passing_marks: "35",
  theory_marks: "", practical_marks: "", internal_marks: "",
  is_active: true, institute_id: "",
};

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [filterInstitute, setFilterInstitute] = useState("");
  const [filterType, setFilterType] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function fetchSubjects() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "200" });
      if (filterInstitute) params.set("institute_id", filterInstitute);
      if (filterType) params.set("subject_type", filterType);
      const res = await api.get<PaginatedResponse<Subject>>(`/api/subjects?${params}`);
      setSubjects(res.items); setTotal(res.total);
    } catch { /* silent */ } finally { setLoading(false); }
  }

  useEffect(() => {
    api.get<PaginatedResponse<Institute>>("/api/institutes?limit=200")
      .then(r => setInstitutes(r.items)).catch(() => undefined);
  }, []);

  useEffect(() => { fetchSubjects(); }, [filterInstitute, filterType]);

  function openCreate() {
    setEditing(null); setForm(EMPTY_FORM); setError(""); setModalOpen(true);
  }
  function openEdit(s: Subject) {
    setEditing(s);
    setForm({
      name: s.name, code: s.code ?? "", short_name: s.short_name ?? "",
      description: s.description ?? "", subject_type: s.subject_type,
      credit_hours: s.credit_hours ?? "",
      max_marks: String(s.max_marks), passing_marks: String(s.passing_marks),
      theory_marks: s.theory_marks != null ? String(s.theory_marks) : "",
      practical_marks: s.practical_marks != null ? String(s.practical_marks) : "",
      internal_marks: s.internal_marks != null ? String(s.internal_marks) : "",
      is_active: s.is_active, institute_id: String(s.institute_id),
    });
    setError(""); setModalOpen(true);
  }

  async function handleSave() {
    setError(""); setSaving(true);
    try {
      if (editing) {
        const body: SubjectUpdate = {
          name: form.name || undefined,
          code: form.code || null,
          short_name: form.short_name || null,
          description: form.description || null,
          subject_type: form.subject_type as SubjectType || undefined,
          credit_hours: form.credit_hours ? Number(form.credit_hours) : null,
          max_marks: form.max_marks ? Number(form.max_marks) : undefined,
          passing_marks: form.passing_marks ? Number(form.passing_marks) : undefined,
          theory_marks: form.theory_marks ? Number(form.theory_marks) : null,
          practical_marks: form.practical_marks ? Number(form.practical_marks) : null,
          internal_marks: form.internal_marks ? Number(form.internal_marks) : null,
          is_active: form.is_active,
        };
        await api.patch(`/api/subjects/${editing.id}`, body);
      } else {
        const body: SubjectCreate = {
          name: form.name,
          code: form.code || null,
          short_name: form.short_name || null,
          description: form.description || null,
          subject_type: form.subject_type as SubjectType,
          credit_hours: form.credit_hours ? Number(form.credit_hours) : null,
          max_marks: Number(form.max_marks),
          passing_marks: Number(form.passing_marks),
          theory_marks: form.theory_marks ? Number(form.theory_marks) : null,
          practical_marks: form.practical_marks ? Number(form.practical_marks) : null,
          internal_marks: form.internal_marks ? Number(form.internal_marks) : null,
          is_active: form.is_active,
          institute_id: form.institute_id ? Number(form.institute_id) : null,
        };
        await api.post("/api/subjects", body);
      }
      setModalOpen(false); fetchSubjects();
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Failed to save subject"); }
    finally { setSaving(false); }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try { await api.delete(`/api/subjects/${deleteTarget.id}`); setDeleteTarget(null); fetchSubjects(); }
    catch { /* silent */ } finally { setDeleting(false); }
  }

  const f = (k: keyof FormState, v: string | boolean) => setForm(p => ({ ...p, [k]: v }));
  function instituteName(id: number) { return institutes.find(i => i.id === id)?.name ?? `#${id}`; }

  return (
    <div>
      <Header title="Subjects" />
      <div className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <p className="text-sm text-gray-500">{total} subject{total !== 1 ? "s" : ""}</p>
            <select value={filterInstitute} onChange={e => setFilterInstitute(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
              <option value="">All institutes</option>
              {institutes.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
            <select value={filterType} onChange={e => setFilterType(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
              <option value="">All types</option>
              {SUBJECT_TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <Button onClick={openCreate}><Plus className="h-4 w-4 mr-1.5" />Add Subject</Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Spinner /></div>
        ) : subjects.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
            <BookMarked className="h-12 w-12" />
            <p className="text-sm">No subjects yet.</p>
          </div>
        ) : (
          <div className="rounded-2xl bg-white shadow-sm ring-1 ring-gray-100 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Code</th>
                  <th className="px-4 py-3 text-left">Institute</th>
                  <th className="px-4 py-3 text-left">Type</th>
                  <th className="px-4 py-3 text-left">Marks</th>
                  <th className="px-4 py-3 text-left">Credits</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {subjects.map(s => (
                  <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{s.name}</p>
                      {s.short_name && <p className="text-xs text-gray-400">{s.short_name}</p>}
                    </td>
                    <td className="px-4 py-3 text-gray-500 font-mono text-xs">{s.code ?? <span className="text-gray-300">—</span>}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{instituteName(s.institute_id)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium capitalize ${TYPE_COLORS[s.subject_type] ?? "bg-gray-100 text-gray-500"}`}>
                        {s.subject_type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {s.passing_marks}/{s.max_marks}
                      {(s.theory_marks != null || s.practical_marks != null || s.internal_marks != null) && (
                        <span className="text-gray-400 block">
                          {[s.theory_marks != null && `T:${s.theory_marks}`, s.practical_marks != null && `P:${s.practical_marks}`, s.internal_marks != null && `I:${s.internal_marks}`].filter(Boolean).join(" ")}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{s.credit_hours ?? <span className="text-gray-300">—</span>}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${s.is_active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
                        {s.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(s)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"><Pencil className="h-4 w-4" /></button>
                        <button onClick={() => setDeleteTarget(s)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Subject" : "Add Subject"} size="md"
        footer={<><Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={handleSave} disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Create"}</Button></>}>
        <div className="space-y-4">
          {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
          <Input label="Subject name *" value={form.name} onChange={e => f("name", e.target.value)} placeholder="e.g. Engineering Mathematics II" />
          <div className="grid grid-cols-3 gap-3">
            <Input label="Code" value={form.code} onChange={e => f("code", e.target.value)} placeholder="e.g. MA201" />
            <Input label="Short name" value={form.short_name} onChange={e => f("short_name", e.target.value)} placeholder="e.g. EM-II" />
            <Select label="Type *" value={form.subject_type} onChange={e => f("subject_type", e.target.value)} options={SUBJECT_TYPE_OPTIONS} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Max marks *" type="number" min={1} value={form.max_marks} onChange={e => f("max_marks", e.target.value)} />
            <Input label="Passing marks *" type="number" min={1} value={form.passing_marks} onChange={e => f("passing_marks", e.target.value)} />
            <Input label="Credit hours" type="number" min={0} step={0.5} value={form.credit_hours} onChange={e => f("credit_hours", e.target.value)} placeholder="e.g. 3.0" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Theory marks" type="number" min={0} value={form.theory_marks} onChange={e => f("theory_marks", e.target.value)} placeholder="optional" />
            <Input label="Practical marks" type="number" min={0} value={form.practical_marks} onChange={e => f("practical_marks", e.target.value)} placeholder="optional" />
            <Input label="Internal marks" type="number" min={0} value={form.internal_marks} onChange={e => f("internal_marks", e.target.value)} placeholder="optional" />
          </div>
          {form.theory_marks && form.practical_marks && form.internal_marks && (
            <p className="text-xs text-gray-500">
              Split sum: {Number(form.theory_marks) + Number(form.practical_marks) + Number(form.internal_marks)}
              {Number(form.theory_marks) + Number(form.practical_marks) + Number(form.internal_marks) !== Number(form.max_marks) && (
                <span className="text-red-500"> (must equal max marks {form.max_marks})</span>
              )}
            </p>
          )}
          <Input label="Description" value={form.description} onChange={e => f("description", e.target.value)} placeholder="Subject overview, objectives, prerequisites…" />
          {!editing && <Select label="Institute *" value={form.institute_id} onChange={e => f("institute_id", e.target.value)} options={institutes.map(i => ({ value: String(i.id), label: i.name }))} placeholder="Select institute" />}
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.is_active} onChange={e => f("is_active", e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
            <span className="text-sm text-gray-700">Active (can be added to course structures)</span>
          </label>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Subject"
        message={`Delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
        destructive
      />
    </div>
  );
}
