"use client";

import { Pencil, Plus, Tag, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Input from "@/components/ui/Input";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import type {
  Course,
  Institute,
  PaginatedResponse,
  Specialization,
  SpecializationCreate,
  SpecializationUpdate,
} from "@/lib/types";

type SpecForm = {
  name: string;
  code: string;
  description: string;
  is_active: boolean;
};

const EMPTY_FORM: SpecForm = { name: "", code: "", description: "", is_active: true };

export default function AdminSpecializationsPage() {
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [specializations, setSpecializations] = useState<Specialization[]>([]);
  const [total, setTotal] = useState(0);

  const [filterInstitute, setFilterInstitute] = useState("");
  const [filterCourse, setFilterCourse] = useState("");

  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Specialization | null>(null);
  const [form, setForm] = useState<SpecForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleteItem, setDeleteItem] = useState<Specialization | null>(null);
  const [deleting, setDeleting] = useState(false);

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
    if (!filterCourse) { setSpecializations([]); return; }
    fetchSpecializations();
  }, [filterCourse]); // eslint-disable-line react-hooks/exhaustive-deps

  async function fetchSpecializations() {
    if (!filterCourse) return;
    setLoading(true);
    try {
      const data = await api.get<PaginatedResponse<Specialization>>(
        `/api/specializations?course_id=${filterCourse}&limit=200`
      );
      setSpecializations(data.items);
      setTotal(data.total);
    } catch { setSpecializations([]); } finally { setLoading(false); }
  }

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setError("");
    setShowModal(true);
  }

  function openEdit(s: Specialization) {
    setEditing(s);
    setForm({ name: s.name, code: s.code ?? "", description: s.description ?? "", is_active: s.is_active });
    setError("");
    setShowModal(true);
  }

  async function handleSave() {
    if (!form.name.trim()) return;
    setSaving(true);
    setError("");
    try {
      if (editing) {
        const body: SpecializationUpdate = {
          name: form.name.trim(),
          code: form.code.trim() || null,
          description: form.description.trim() || null,
          is_active: form.is_active,
        };
        await api.patch(`/api/specializations/${editing.id}`, body);
      } else {
        const body: SpecializationCreate = {
          course_id: Number(filterCourse),
          name: form.name.trim(),
          code: form.code.trim() || null,
          description: form.description.trim() || null,
          is_active: form.is_active,
        };
        await api.post("/api/specializations", body);
      }
      setShowModal(false);
      fetchSpecializations();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to save specialization.");
    } finally { setSaving(false); }
  }

  async function handleDelete() {
    if (!deleteItem) return;
    setDeleting(true);
    try {
      await api.delete(`/api/specializations/${deleteItem.id}`);
      setDeleteItem(null);
      fetchSpecializations();
    } catch { /* silent */ } finally { setDeleting(false); }
  }

  return (
    <div>
      <Header title="Specializations" />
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
            <Plus className="h-4 w-4 mr-1.5" /> New Specialization
          </Button>
        </div>

        {/* Content */}
        {!filterCourse ? (
          <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
            <Tag className="h-12 w-12" />
            <p className="text-sm">Select a course to view its specializations.</p>
          </div>
        ) : loading ? (
          <div className="flex justify-center py-20"><Spinner /></div>
        ) : specializations.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
            <Tag className="h-12 w-12" />
            <p className="text-sm">No specializations yet. Create the first one.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="px-4 py-2.5 border-b border-gray-100 text-xs text-gray-500">{total} specialization{total !== 1 ? "s" : ""}</div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-xs font-medium text-gray-500 uppercase tracking-wide">
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Code</th>
                  <th className="px-4 py-3 text-left">Description</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {specializations.map(s => (
                  <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      <span className="inline-flex items-center gap-1.5">
                        <Tag className="h-3.5 w-3.5 text-indigo-400" />
                        {s.name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 font-mono text-xs">{s.code ?? <span className="text-gray-300">—</span>}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs max-w-xs truncate">{s.description ?? <span className="text-gray-300">—</span>}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${s.is_active ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                        {s.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEdit(s)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"><Pencil className="h-3.5 w-3.5" /></button>
                        <button onClick={() => setDeleteItem(s)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">{editing ? "Edit Specialization" : "New Specialization"}</h2>
            <div className="space-y-4">
              <Input label="Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Computer Science" />
              <Input label="Code (optional)" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} placeholder="e.g. CS" />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description <span className="text-gray-400 font-normal">(optional)</span></label>
                <textarea
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  rows={3}
                  placeholder="Brief description…"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="spec-active" checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} className="rounded border-gray-300 text-indigo-600" />
                <label htmlFor="spec-active" className="text-sm text-gray-700">Active</label>
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
            </div>
            <div className="flex gap-3 mt-6">
              <Button variant="secondary" onClick={() => setShowModal(false)} className="flex-1">Cancel</Button>
              <Button variant="primary" onClick={handleSave} disabled={saving || !form.name.trim()} className="flex-1">{saving ? "Saving…" : editing ? "Save Changes" : "Create"}</Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteItem}
        title="Delete Specialization"
        message={`Delete specialization "${deleteItem?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteItem(null)}
        loading={deleting}
      />
    </div>
  );
}
