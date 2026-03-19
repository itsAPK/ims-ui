"use client";

import { BookText, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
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
  Institute, PaginatedResponse,
  Subject, SyllabusNode, SyllabusNodeCreate, SyllabusNodeType, SyllabusNodeUpdate,
} from "@/lib/types";

const NODE_TYPE_OPTIONS = [
  { value: "unit", label: "Unit" },
  { value: "topic", label: "Topic" },
  { value: "subtopic", label: "Sub-topic" },
];

const NODE_TYPE_COLORS: Record<SyllabusNodeType, string> = {
  unit: "bg-indigo-50 text-indigo-700",
  topic: "bg-purple-50 text-purple-700",
  subtopic: "bg-gray-100 text-gray-600",
};

const NODE_INDENT: Record<SyllabusNodeType, string> = {
  unit: "pl-0",
  topic: "pl-6",
  subtopic: "pl-12",
};

type NodeForm = {
  parent_id: string; title: string; description: string;
  node_type: string; display_order: string; lecture_hours: string; is_active: boolean;
};
const EMPTY_NODE: NodeForm = {
  parent_id: "", title: "", description: "",
  node_type: "unit", display_order: "0", lecture_hours: "", is_active: true,
};

// Build a depth-ordered list from a flat array using DFS
function buildOrderedTree(nodes: SyllabusNode[]): { node: SyllabusNode; depth: number }[] {
  const childrenOf: Record<number, SyllabusNode[]> = {};
  const roots: SyllabusNode[] = [];
  for (const n of nodes) {
    if (n.parent_id === null) {
      roots.push(n);
    } else {
      (childrenOf[n.parent_id] ??= []).push(n);
    }
  }
  const result: { node: SyllabusNode; depth: number }[] = [];
  function walk(n: SyllabusNode, depth: number) {
    result.push({ node: n, depth });
    (childrenOf[n.id] ?? []).forEach(c => walk(c, depth + 1));
  }
  roots.forEach(r => walk(r, 0));
  return result;
}

export default function SyllabusPage() {
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [filterInstitute, setFilterInstitute] = useState("");
  const [filterSubject, setFilterSubject] = useState("");

  const [nodes, setNodes] = useState<SyllabusNode[]>([]);
  const [loading, setLoading] = useState(false);

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<SyllabusNode | null>(null);
  const [form, setForm] = useState<NodeForm>(EMPTY_NODE);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleteNode, setDeleteNode] = useState<SyllabusNode | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api.get<PaginatedResponse<Institute>>("/api/institutes?limit=200")
      .then(r => setInstitutes(r.items)).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!filterInstitute) { setSubjects([]); setFilterSubject(""); return; }
    api.get<{ total: number; offset: number; limit: number; items: Subject[] }>(
      `/api/subjects?institute_id=${filterInstitute}&limit=200`
    ).then(r => setSubjects(r.items)).catch(() => undefined);
    setFilterSubject("");
  }, [filterInstitute]);

  async function fetchNodes(subjectId: string) {
    if (!subjectId) { setNodes([]); return; }
    setLoading(true);
    try {
      const data = await api.get<SyllabusNode[]>(`/api/syllabus?subject_id=${subjectId}`);
      setNodes(Array.isArray(data) ? data : []);
    } catch { setNodes([]); } finally { setLoading(false); }
  }

  useEffect(() => { fetchNodes(filterSubject); }, [filterSubject]);

  function openCreate() {
    setEditing(null); setForm(EMPTY_NODE); setError(""); setModal(true);
  }
  function openCreateChild(parent: SyllabusNode) {
    const childType: SyllabusNodeType = parent.node_type === "unit" ? "topic" : "subtopic";
    setEditing(null);
    setForm({ ...EMPTY_NODE, parent_id: String(parent.id), node_type: childType });
    setError(""); setModal(true);
  }
  function openEdit(n: SyllabusNode) {
    setEditing(n);
    setForm({
      parent_id: n.parent_id ? String(n.parent_id) : "",
      title: n.title,
      description: n.description ?? "",
      node_type: n.node_type,
      display_order: String(n.display_order),
      lecture_hours: n.lecture_hours ?? "",
      is_active: n.is_active,
    });
    setError(""); setModal(true);
  }
  async function handleSave() {
    setError(""); setSaving(true);
    try {
      if (editing) {
        const body: SyllabusNodeUpdate = {
          parent_id: form.parent_id ? Number(form.parent_id) : null,
          title: form.title || undefined,
          description: form.description || null,
          node_type: (form.node_type as SyllabusNodeType) || undefined,
          display_order: form.display_order !== "" ? Number(form.display_order) : undefined,
          lecture_hours: form.lecture_hours ? Number(form.lecture_hours) : null,
          is_active: form.is_active,
        };
        await api.patch(`/api/syllabus/${editing.id}`, body);
      } else {
        const body: SyllabusNodeCreate = {
          subject_id: Number(filterSubject),
          parent_id: form.parent_id ? Number(form.parent_id) : null,
          title: form.title,
          description: form.description || null,
          node_type: form.node_type as SyllabusNodeType,
          display_order: Number(form.display_order),
          lecture_hours: form.lecture_hours ? Number(form.lecture_hours) : null,
          is_active: form.is_active,
        };
        await api.post("/api/syllabus", body);
      }
      setModal(false);
      fetchNodes(filterSubject);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Failed to save"); }
    finally { setSaving(false); }
  }
  async function handleDelete() {
    if (!deleteNode) return;
    setDeleting(true);
    try {
      await api.delete(`/api/syllabus/${deleteNode.id}`);
      setDeleteNode(null);
      fetchNodes(filterSubject);
    } catch { /* silent */ } finally { setDeleting(false); }
  }

  const f = (k: keyof NodeForm, v: string | boolean) => setForm(p => ({ ...p, [k]: v }));

  const ordered = buildOrderedTree(nodes);
  const selectedSubject = subjects.find(s => String(s.id) === filterSubject);

  // Nodes eligible as parents (non-subtopics, exclude self when editing)
  const parentOptions = nodes
    .filter(n => n.node_type !== "subtopic" && (!editing || n.id !== editing.id))
    .map(n => ({ value: String(n.id), label: `[${n.node_type}] ${n.title}` }));

  return (
    <div>
      <Header title="Syllabus" />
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
            <label className="text-xs font-medium text-gray-500">Subject</label>
            <select value={filterSubject} onChange={e => setFilterSubject(e.target.value)} disabled={!filterInstitute} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50">
              <option value="">Select subject</option>
              {subjects.map(s => <option key={s.id} value={s.id}>{s.name}{s.code ? ` (${s.code})` : ""}</option>)}
            </select>
          </div>
          {filterSubject && (
            <Button onClick={openCreate}><Plus className="h-4 w-4 mr-1.5" />Add Node</Button>
          )}
        </div>

        {/* Tree */}
        {!filterSubject ? (
          <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
            <BookText className="h-12 w-12" />
            <p className="text-sm">Select a subject to view its syllabus.</p>
          </div>
        ) : loading ? (
          <div className="flex justify-center py-20"><Spinner /></div>
        ) : ordered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
            <BookText className="h-12 w-12" />
            <p className="text-sm">No syllabus nodes yet for {selectedSubject?.name}.</p>
          </div>
        ) : (
          <div className="space-y-1">
            {ordered.map(({ node: n, depth }) => (
              <div
                key={n.id}
                className={`flex items-center gap-3 rounded-xl bg-white px-4 py-2.5 shadow-sm ring-1 ring-gray-100 ${
                  depth === 1 ? "ml-6" : depth >= 2 ? "ml-12" : ""
                }`}
              >
                {depth > 0 && <ChevronRight className="h-3.5 w-3.5 text-gray-300 shrink-0" />}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-900">{n.title}</span>
                    <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium capitalize ${NODE_TYPE_COLORS[n.node_type as SyllabusNodeType]}`}>{n.node_type}</span>
                    {!n.is_active && <span className="inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium bg-gray-100 text-gray-400">Inactive</span>}
                  </div>
                  <p className="text-xs text-gray-400">
                    Order: {n.display_order}
                    {n.lecture_hours ? ` · ${n.lecture_hours}h` : ""}
                    {n.description ? ` · ${n.description.slice(0, 60)}${n.description.length > 60 ? "…" : ""}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {n.node_type !== "subtopic" && (
                    <button
                      onClick={() => openCreateChild(n)}
                      title={`Add ${n.node_type === "unit" ? "topic" : "sub-topic"}`}
                      className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button onClick={() => openEdit(n)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"><Pencil className="h-3.5 w-3.5" /></button>
                  <button onClick={() => setDeleteNode(n)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Node modal */}
      <Modal open={modal} onClose={() => setModal(false)} title={editing ? "Edit Syllabus Node" : "Add Syllabus Node"} size="md"
        footer={<><Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button onClick={handleSave} disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Create"}</Button></>}>
        <div className="space-y-4">
          {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
          <Input label="Title *" value={form.title} onChange={e => f("title", e.target.value)} placeholder="e.g. Unit 1: Introduction to DBMS" />
          <div className="grid grid-cols-2 gap-4">
            <Select label="Node type *" value={form.node_type} onChange={e => f("node_type", e.target.value)} options={NODE_TYPE_OPTIONS} />
            <Input label="Display order" type="number" min={0} value={form.display_order} onChange={e => f("display_order", e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Parent node"
              value={form.parent_id}
              onChange={e => f("parent_id", e.target.value)}
              options={parentOptions}
              placeholder="None (top-level)"
            />
            <Input label="Lecture hours" type="number" min={0} step={0.5} value={form.lecture_hours} onChange={e => f("lecture_hours", e.target.value)} placeholder="optional" />
          </div>
          <Input label="Description" value={form.description} onChange={e => f("description", e.target.value)} placeholder="Learning objectives or notes…" />
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.is_active} onChange={e => f("is_active", e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
            <span className="text-sm text-gray-700">Active</span>
          </label>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteNode} title="Delete Syllabus Node" message={`Delete "${deleteNode?.title}"? This cannot be undone.`} confirmLabel="Delete" onConfirm={handleDelete} onCancel={() => setDeleteNode(null)} loading={deleting} destructive />
    </div>
  );
}
