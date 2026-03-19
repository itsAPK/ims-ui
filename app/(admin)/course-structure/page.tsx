"use client";

import { BookOpenCheck, Pencil, Plus, Trash2 } from "lucide-react";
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
  Course,
  CourseStructureItem,
  CourseStructureItemCreate,
  CourseStructureItemUpdate,
  ElectiveGroup,
  Institute,
  PaginatedResponse,
  Semester,
  Subject,
} from "@/lib/types";

type ItemForm = {
  subject_id: string;
  elective_group_id: string;
  is_mandatory: boolean;
  display_order: string;
};
const EMPTY_FORM: ItemForm = { subject_id: "", elective_group_id: "", is_mandatory: true, display_order: "0" };

export default function CourseStructurePage() {
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [electiveGroups, setElectiveGroups] = useState<ElectiveGroup[]>([]);

  const [filterInstitute, setFilterInstitute] = useState("");
  const [filterCourse, setFilterCourse] = useState("");
  const [filterSemester, setFilterSemester] = useState("");

  const [items, setItems] = useState<CourseStructureItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<CourseStructureItem | null>(null);
  const [form, setForm] = useState<ItemForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleteItem, setDeleteItem] = useState<CourseStructureItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api.get<PaginatedResponse<Institute>>("/api/institutes?limit=200")
      .then(r => setInstitutes(r.items)).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!filterInstitute) { setCourses([]); setSemesters([]); setFilterCourse(""); return; }
    api.get<PaginatedResponse<Course>>(`/api/courses?institute_id=${filterInstitute}&limit=200`)
      .then(r => setCourses(r.items)).catch(() => undefined);
    api.get<PaginatedResponse<Subject>>("/api/subjects?limit=200")
      .then(r => setSubjects(r.items)).catch(() => undefined);
    setFilterCourse(""); setFilterSemester("");
  }, [filterInstitute]);

  useEffect(() => {
    if (!filterCourse) { setSemesters([]); setFilterSemester(""); return; }
    api.get<PaginatedResponse<Semester>>(`/api/semesters?course_id=${filterCourse}&limit=200`)
      .then(r => setSemesters(r.items)).catch(() => undefined);
    setFilterSemester("");
  }, [filterCourse]);

  useEffect(() => {
    if (!filterSemester) { setElectiveGroups([]); setItems([]); return; }
    api.get<PaginatedResponse<ElectiveGroup>>(`/api/elective-groups?semester_id=${filterSemester}&limit=200`)
      .then(r => setElectiveGroups(r.items)).catch(() => undefined);
    fetchItems();
  }, [filterSemester]); // eslint-disable-line react-hooks/exhaustive-deps

  async function fetchItems() {
    if (!filterSemester) return;
    setLoading(true);
    try {
      const data = await api.get<PaginatedResponse<CourseStructureItem>>(
        `/api/course-structure?semester_id=${filterSemester}&limit=200`
      );
      setItems(data.items);
      setTotal(data.total);
    } catch { setItems([]); } finally { setLoading(false); }
  }

  function openCreate() {
    setEditing(null); setForm(EMPTY_FORM); setError(""); setModal(true);
  }
  function openEdit(item: CourseStructureItem) {
    setEditing(item);
    setForm({
      subject_id: String(item.subject_id),
      elective_group_id: item.elective_group_id ? String(item.elective_group_id) : "",
      is_mandatory: item.is_mandatory,
      display_order: String(item.display_order),
    });
    setError(""); setModal(true);
  }

  async function handleSave() {
    setError(""); setSaving(true);
    try {
      if (editing) {
        const body: CourseStructureItemUpdate = {
          elective_group_id: form.elective_group_id ? Number(form.elective_group_id) : null,
          is_mandatory: form.is_mandatory,
          display_order: Number(form.display_order),
        };
        await api.patch(`/api/course-structure/${editing.id}`, body);
      } else {
        const body: CourseStructureItemCreate = {
          semester_id: Number(filterSemester),
          subject_id: Number(form.subject_id),
          elective_group_id: form.elective_group_id ? Number(form.elective_group_id) : null,
          is_mandatory: form.is_mandatory,
          display_order: Number(form.display_order),
        };
        await api.post("/api/course-structure", body);
      }
      setModal(false);
      fetchItems();
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Failed to save"); }
    finally { setSaving(false); }
  }

  async function handleDelete() {
    if (!deleteItem) return;
    setDeleting(true);
    try {
      await api.delete(`/api/course-structure/${deleteItem.id}`);
      setDeleteItem(null);
      fetchItems();
    } catch { /* silent */ } finally { setDeleting(false); }
  }

  const f = (k: keyof ItemForm, v: string | boolean) => setForm(p => ({ ...p, [k]: v }));

  const subjectMap = Object.fromEntries(subjects.map(s => [s.id, s]));
  const egMap = Object.fromEntries(electiveGroups.map(g => [g.id, g]));

  const subjectOptions = subjects.map(s => ({ value: String(s.id), label: `${s.name}${s.code ? ` (${s.code})` : ""}` }));
  const egOptions = electiveGroups.map(g => ({ value: String(g.id), label: g.name }));
  const courseOptions = courses.map(c => ({ value: String(c.id), label: `${c.name}${c.code ? ` (${c.code})` : ""}` }));
  const semesterOptions = semesters.map(s => ({ value: String(s.id), label: s.name }));

  const selectedSemester = semesters.find(s => String(s.id) === filterSemester);

  return (
    <div>
      <Header title="Course Structure" />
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
            <label className="text-xs font-medium text-gray-500">Course</label>
            <select value={filterCourse} onChange={e => setFilterCourse(e.target.value)} disabled={!filterInstitute} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50">
              <option value="">Select course</option>
              {courseOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">Semester</label>
            <select value={filterSemester} onChange={e => setFilterSemester(e.target.value)} disabled={!filterCourse} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50">
              <option value="">Select semester</option>
              {semesterOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          {filterSemester && (
            <Button onClick={openCreate}><Plus className="h-4 w-4 mr-1.5" />Add Subject</Button>
          )}
        </div>

        {/* Content */}
        {!filterSemester ? (
          <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
            <BookOpenCheck className="h-12 w-12" />
            <p className="text-sm">Select an institute, course, and semester to view its structure.</p>
          </div>
        ) : loading ? (
          <div className="flex justify-center py-20"><Spinner /></div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
            <BookOpenCheck className="h-12 w-12" />
            <p className="text-sm">No subjects in the structure for {selectedSemester?.name} yet.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="px-4 py-2.5 border-b border-gray-100 text-xs text-gray-500">{total} subject{total !== 1 ? "s" : ""} in structure</div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-xs font-medium text-gray-500 uppercase tracking-wide">
                  <th className="px-4 py-3 text-left">Order</th>
                  <th className="px-4 py-3 text-left">Subject</th>
                  <th className="px-4 py-3 text-left">Type</th>
                  <th className="px-4 py-3 text-left">Elective Group</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map(item => {
                  const subject = subjectMap[item.subject_id];
                  const eg = item.elective_group_id ? egMap[item.elective_group_id] : null;
                  return (
                    <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-gray-500 w-16">{item.display_order}</td>
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {subject ? subject.name : `Subject #${item.subject_id}`}
                        {subject?.code && <span className="ml-1.5 text-xs text-gray-400">({subject.code})</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${item.is_mandatory ? "bg-indigo-50 text-indigo-700" : "bg-amber-50 text-amber-700"}`}>
                          {item.is_mandatory ? "Mandatory" : "Elective"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs">{eg ? eg.name : "—"}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 justify-end">
                          <button onClick={() => openEdit(item)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"><Pencil className="h-3.5 w-3.5" /></button>
                          <button onClick={() => setDeleteItem(item)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editing ? "Edit Structure Item" : "Add Subject to Structure"}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Add"}</Button>
          </>
        }
      >
        <div className="space-y-4">
          {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

          {!editing && (
            <Select label="Subject *" value={form.subject_id} onChange={e => f("subject_id", e.target.value)} options={subjectOptions} placeholder="Select subject" />
          )}
          {editing && (
            <div className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-600">
              Subject: <span className="font-medium text-gray-900">{subjectMap[editing.subject_id]?.name ?? `#${editing.subject_id}`}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-gray-600">Type</label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.is_mandatory} onChange={e => f("is_mandatory", e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                <span className="text-sm text-gray-700">Mandatory</span>
              </label>
            </div>
            <Input label="Display order" type="number" min={0} value={form.display_order} onChange={e => f("display_order", e.target.value)} />
          </div>

          <Select
            label="Elective group"
            value={form.elective_group_id}
            onChange={e => f("elective_group_id", e.target.value)}
            options={egOptions}
            placeholder="None"
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteItem}
        title="Remove from Structure"
        message={`Remove "${deleteItem ? (subjectMap[deleteItem.subject_id]?.name ?? `Subject #${deleteItem.subject_id}`) : ""}" from this semester's structure? This cannot be undone.`}
        confirmLabel="Remove"
        onConfirm={handleDelete}
        onCancel={() => setDeleteItem(null)}
        loading={deleting}
        destructive
      />
    </div>
  );
}
