"use client";

import {
  Building2,
  ClipboardList,
  Eye,
  Globe,
  LayoutGrid,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Spinner from "@/components/ui/Spinner";
import { api, ApiError } from "@/lib/api";
import type {
  AuditLog,
  Institute,
  InstituteCreate,
  InstituteUpdate,
  ModuleName,
  PaginatedResponse,
  Plan,
  RoleModule,
  StaffRole,
  StaffRoleCreate,
  StaffRoleUpdate,
  User,
} from "@/lib/types";

const TABS = [
  { id: "institute", label: "My Institute", icon: Building2 },
  { id: "staff-roles", label: "Staff Roles", icon: ShieldCheck },
  { id: "audit-logs", label: "Audit Logs", icon: ClipboardList },
] as const;

type TabId = (typeof TABS)[number]["id"];

// ─── My Institute Tab ────────────────────────────────────────────────────────

function toDatetimeLocal(iso: string) {
  return iso.slice(0, 16);
}
function toIso(local: string) {
  return local ? new Date(local).toISOString() : null;
}
function slugify(v: string) {
  return v.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

const emptyInstituteForm: InstituteCreate = {
  name: "",
  slug: "",
  plan_id: 0,
  plan_starts_at: new Date().toISOString().slice(0, 16),
  plan_expires_at: null,
  address: "",
  phone: "",
  email: "",
  logo_url: "",
  is_active: true,
};

function MyInstituteTab() {
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [total, setTotal] = useState(0);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Institute | null>(null);
  const [form, setForm] = useState<InstituteCreate>(emptyInstituteForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Institute | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function fetchData() {
    setLoading(true);
    try {
      const [instData, planData] = await Promise.all([
        api.get<PaginatedResponse<Institute>>("/api/institutes?limit=100"),
        api.get<PaginatedResponse<Plan>>("/api/plans?limit=100&is_active=true"),
      ]);
      setInstitutes(instData.items);
      setTotal(instData.total);
      setPlans(planData.items);
    } catch { /* silent */ } finally { setLoading(false); }
  }

  useEffect(() => { fetchData(); }, []);

  function openCreate() {
    setEditing(null);
    setForm({ ...emptyInstituteForm, plan_starts_at: new Date().toISOString().slice(0, 16) });
    setFormError("");
    setFormOpen(true);
  }

  function openEdit(inst: Institute) {
    setEditing(inst);
    setForm({
      name: inst.name,
      slug: inst.slug,
      plan_id: inst.plan_id,
      plan_starts_at: toDatetimeLocal(inst.plan_starts_at),
      plan_expires_at: inst.plan_expires_at ? toDatetimeLocal(inst.plan_expires_at) : null,
      address: inst.address ?? "",
      phone: inst.phone ?? "",
      email: inst.email ?? "",
      logo_url: inst.logo_url ?? "",
      is_active: inst.is_active,
    });
    setFormError("");
    setFormOpen(true);
  }

  function setField(field: keyof InstituteCreate, value: unknown) {
    setForm((f) => {
      const updated = { ...f, [field]: value };
      if (field === "name" && !editing) updated.slug = slugify(String(value));
      return updated;
    });
  }

  async function handleSave() {
    setSaving(true);
    setFormError("");
    try {
      if (editing) {
        const update: InstituteUpdate = {
          name: form.name,
          plan_id: form.plan_id,
          plan_starts_at: toIso(form.plan_starts_at) ?? undefined,
          plan_expires_at: form.plan_expires_at ? toIso(form.plan_expires_at) : null,
          address: form.address || null,
          phone: form.phone || null,
          email: form.email || null,
          logo_url: form.logo_url || null,
          is_active: form.is_active,
        };
        await api.patch<Institute>(`/api/institutes/${editing.id}`, update);
      } else {
        const create: InstituteCreate = {
          ...form,
          plan_starts_at: toIso(form.plan_starts_at) ?? form.plan_starts_at,
          plan_expires_at: form.plan_expires_at ? toIso(form.plan_expires_at) : null,
          address: form.address || null,
          phone: form.phone || null,
          email: form.email || null,
          logo_url: form.logo_url || null,
        };
        await api.post<Institute>("/api/institutes", create);
      }
      setFormOpen(false);
      setEditing(null);
      fetchData();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to save institute");
    } finally { setSaving(false); }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/institutes/${deleteTarget.id}`);
      setDeleteTarget(null);
      fetchData();
    } catch { /* silent */ } finally { setDeleting(false); }
  }

  const planOptions = plans.map((p) => ({ value: p.id, label: p.name }));

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <p className="text-sm text-gray-500">{total} institute{total !== 1 ? "s" : ""} total</p>
        <Button onClick={openCreate}><Plus className="h-4 w-4" /> New Institute</Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner /></div>
      ) : institutes.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-gray-200 py-16 text-center">
          <p className="text-gray-400">No institutes yet. Create your first one.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-100">
          <table className="min-w-full divide-y divide-gray-100">
            <thead>
              <tr className="bg-gray-50">
                {["Name", "Slug", "Plan", "Starts", "Expires", "Status", ""].map((h) => (
                  <th key={h} className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {institutes.map((inst) => {
                const plan = plans.find((p) => p.id === inst.plan_id);
                return (
                  <tr key={inst.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-gray-900">{inst.name}</p>
                      {inst.email && <p className="text-xs text-gray-400">{inst.email}</p>}
                    </td>
                    <td className="px-5 py-4 text-sm font-mono text-gray-500">{inst.slug}</td>
                    <td className="px-5 py-4 text-sm text-gray-600">{plan?.name ?? `#${inst.plan_id}`}</td>
                    <td className="px-5 py-4 text-sm text-gray-600">{new Date(inst.plan_starts_at).toLocaleDateString()}</td>
                    <td className="px-5 py-4 text-sm text-gray-600">{inst.plan_expires_at ? new Date(inst.plan_expires_at).toLocaleDateString() : "—"}</td>
                    <td className="px-5 py-4"><Badge label={inst.is_active ? "Active" : "Inactive"} variant={inst.is_active ? "green" : "gray"} /></td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 justify-end">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(inst)} className="p-1.5"><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(inst)} className="p-1.5 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={formOpen} onClose={() => { setFormOpen(false); setEditing(null); }} title={editing ? "Edit Institute" : "Create Institute"} size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => { setFormOpen(false); setEditing(null); }} disabled={saving}>Cancel</Button>
            <Button onClick={handleSave} loading={saving}>{editing ? "Save changes" : "Create Institute"}</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Institute name" value={form.name} onChange={(e) => setField("name", e.target.value)} required placeholder="Sunshine Academy" />
            <Input label="Slug" value={form.slug} onChange={(e) => setField("slug", e.target.value)} required placeholder="sunshine-academy" disabled={!!editing} />
          </div>
          <Select label="Plan" value={form.plan_id || ""} onChange={(e) => setField("plan_id", Number(e.target.value))} options={planOptions} placeholder="Select a plan" required />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Plan starts at" type="datetime-local" value={form.plan_starts_at} onChange={(e) => setField("plan_starts_at", e.target.value)} required />
            <Input label="Plan expires at" type="datetime-local" value={form.plan_expires_at ?? ""} onChange={(e) => setField("plan_expires_at", e.target.value || null)} />
          </div>
          <Input label="Address" value={form.address ?? ""} onChange={(e) => setField("address", e.target.value)} placeholder="123 Main St, City" />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Phone" type="tel" value={form.phone ?? ""} onChange={(e) => setField("phone", e.target.value)} placeholder="+1 555 0000" />
            <Input label="Email" type="email" value={form.email ?? ""} onChange={(e) => setField("email", e.target.value)} placeholder="info@institute.com" />
          </div>
          <Input label="Logo URL" type="url" value={form.logo_url ?? ""} onChange={(e) => setField("logo_url", e.target.value)} placeholder="https://..." />
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setField("is_active", e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
            <span className="text-sm text-gray-700">Active</span>
          </label>
          {formError && <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600 ring-1 ring-red-200">{formError}</p>}
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} title="Delete Institute" message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={deleting} />
    </div>
  );
}

// ─── Staff Roles Tab ─────────────────────────────────────────────────────────

const EMPTY_ROLE_FORM: StaffRoleCreate = { name: "", description: "", color: "#6366F1", is_default: false };

const ALL_MODULES: { value: ModuleName; label: string }[] = [
  { value: "students", label: "Students" },
  { value: "staff_roles", label: "Staff Roles" },
  { value: "fees", label: "Fees" },
  { value: "attendance", label: "Attendance" },
  { value: "timetable", label: "Timetable" },
  { value: "reports", label: "Reports" },
];

function RoleSection({ title, icon, roles, onEdit, onDelete, onModules }: {
  title: string; icon: React.ReactNode; roles: StaffRole[];
  onEdit: (r: StaffRole) => void; onDelete: (r: StaffRole) => void; onModules: (r: StaffRole) => void;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <h3 className="text-sm font-semibold text-gray-700">{title}</h3>
        <span className="text-xs text-gray-400">({roles.length})</span>
      </div>
      {roles.length === 0 ? (
        <p className="text-sm text-gray-400 pl-6">None</p>
      ) : (
        <div className="rounded-2xl bg-white shadow-sm ring-1 ring-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Description</th>
                <th className="px-4 py-3 text-left">Flags</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {roles.map(role => (
                <tr key={role.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {role.color && <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: role.color }} />}
                      <span className="font-medium text-gray-900">{role.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-500 max-w-xs truncate">{role.description ?? "—"}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1 flex-wrap">
                      {role.is_system && <Badge label="System" variant="blue" />}
                      {role.is_default && <Badge label="Default" variant="green" />}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => onModules(role)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Manage modules">
                        <LayoutGrid className="h-4 w-4" />
                      </button>
                      {!role.is_system && (
                        <>
                          <button onClick={() => onEdit(role)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"><Pencil className="h-4 w-4" /></button>
                          <button onClick={() => onDelete(role)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="h-4 w-4" /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function StaffRolesTab() {
  const [roles, setRoles] = useState<StaffRole[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StaffRole | null>(null);
  const [form, setForm] = useState<StaffRoleCreate>(EMPTY_ROLE_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<StaffRole | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [modulesRole, setModulesRole] = useState<StaffRole | null>(null);
  const [enabledModules, setEnabledModules] = useState<Set<ModuleName>>(new Set());
  const [modulesLoading, setModulesLoading] = useState(false);
  const [modulesSaving, setModulesSaving] = useState(false);

  async function fetchRoles() {
    setLoading(true);
    try {
      const data = await api.get<PaginatedResponse<StaffRole>>("/api/staff-roles?limit=100");
      setRoles(data.items);
      setTotal(data.total);
    } catch { /* silent */ } finally { setLoading(false); }
  }

  useEffect(() => { fetchRoles(); }, []);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_ROLE_FORM);
    setFormError("");
    setModalOpen(true);
  }

  function openEdit(role: StaffRole) {
    setEditing(role);
    setForm({ name: role.name, description: role.description ?? "", color: role.color ?? "#6366F1", is_default: role.is_default });
    setFormError("");
    setModalOpen(true);
  }

  async function openModules(role: StaffRole) {
    setModulesRole(role);
    setModulesLoading(true);
    try {
      const data = await api.get<RoleModule[]>(`/api/staff-roles/${role.id}/modules`);
      setEnabledModules(new Set(data.map(m => m.module)));
    } catch { setEnabledModules(new Set()); } finally { setModulesLoading(false); }
  }

  function toggleModule(mod: ModuleName) {
    setEnabledModules(prev => {
      const next = new Set(prev);
      next.has(mod) ? next.delete(mod) : next.add(mod);
      return next;
    });
  }

  async function saveModules() {
    if (!modulesRole) return;
    setModulesSaving(true);
    try {
      await api.patch(`/api/staff-roles/${modulesRole.id}/modules`, { modules: [...enabledModules] });
      setModulesRole(null);
    } catch { /* silent */ } finally { setModulesSaving(false); }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      if (editing) {
        const payload: StaffRoleUpdate = { name: form.name, description: form.description || null, color: form.color || null, is_default: form.is_default };
        await api.patch(`/api/staff-roles/${editing.id}`, payload);
      } else {
        await api.post("/api/staff-roles", { ...form, description: form.description || null, color: form.color || null });
      }
      setModalOpen(false);
      fetchRoles();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Something went wrong");
    } finally { setSaving(false); }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/staff-roles/${deleteTarget.id}`);
      setDeleteTarget(null);
      fetchRoles();
    } catch { /* silent */ } finally { setDeleting(false); }
  }

  const globalRoles = roles.filter(r => r.institute_id === null);
  const instituteRoles = roles.filter(r => r.institute_id !== null);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <p className="text-sm text-gray-500">{total} role{total !== 1 ? "s" : ""} total</p>
        <Button onClick={openCreate} size="sm"><Plus className="h-4 w-4 mr-1" /> New Role</Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner /></div>
      ) : (
        <div className="space-y-8">
          <RoleSection title="Global Templates" icon={<Globe className="h-4 w-4 text-indigo-500" />} roles={globalRoles} onEdit={openEdit} onDelete={setDeleteTarget} onModules={openModules} />
          <RoleSection title="Institute-owned Roles" icon={<Building2 className="h-4 w-4 text-emerald-500" />} roles={instituteRoles} onEdit={openEdit} onDelete={setDeleteTarget} onModules={openModules} />
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Staff Role" : "New Staff Role"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Name" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" rows={2} value={form.description ?? ""} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </div>
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Badge Color</label>
              <div className="flex items-center gap-2">
                <input type="color" value={form.color ?? "#6366F1"} onChange={e => setForm(f => ({ ...f, color: e.target.value }))} className="h-9 w-16 rounded cursor-pointer border border-gray-300" />
                <span className="text-sm text-gray-500 font-mono">{form.color}</span>
              </div>
            </div>
            <label className="flex items-center gap-2 cursor-pointer mt-5">
              <input type="checkbox" checked={form.is_default} onChange={e => setForm(f => ({ ...f, is_default: e.target.checked }))} className="rounded" />
              <span className="text-sm text-gray-700">Default for new institutes</span>
            </label>
          </div>
          {formError && <p className="text-sm text-red-600">{formError}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? "Save Changes" : "Create Role"}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!modulesRole} onClose={() => setModulesRole(null)} title={`Modules — ${modulesRole?.name}`}>
        {modulesLoading ? (
          <div className="flex justify-center py-8"><Spinner /></div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-gray-500">Enable the modules this role can access.</p>
            <div className="grid grid-cols-2 gap-2 py-2">
              {ALL_MODULES.map(({ value, label }) => (
                <label key={value} className="flex items-center gap-3 rounded-xl border border-gray-200 px-4 py-3 cursor-pointer hover:bg-gray-50 transition-colors">
                  <input type="checkbox" checked={enabledModules.has(value)} onChange={() => toggleModule(value)} className="rounded accent-indigo-600" />
                  <span className="text-sm font-medium text-gray-700">{label}</span>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="ghost" onClick={() => setModulesRole(null)}>Cancel</Button>
              <Button onClick={saveModules} loading={modulesSaving}>Save Modules</Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!deleteTarget} title="Delete Staff Role" message={`Delete "${deleteTarget?.name}"? This cannot be undone.`} confirmLabel="Delete" loading={deleting} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
}

// ─── Audit Logs Tab ──────────────────────────────────────────────────────────

const ACTION_BADGE: Record<string, string> = {
  CREATE_STUDENT: "bg-emerald-100 text-emerald-700",
  UPDATE_STUDENT: "bg-blue-100 text-blue-700",
  DELETE_STUDENT: "bg-red-100 text-red-700",
  CREATE_STAFF: "bg-emerald-100 text-emerald-700",
  UPDATE_STAFF: "bg-blue-100 text-blue-700",
  DELETE_STAFF: "bg-red-100 text-red-700",
  CREATE_USER: "bg-emerald-100 text-emerald-700",
  UPDATE_USER: "bg-blue-100 text-blue-700",
  DELETE_USER: "bg-red-100 text-red-700",
  CREATE_PLAN: "bg-violet-100 text-violet-700",
  UPDATE_PLAN: "bg-blue-100 text-blue-700",
  DELETE_PLAN: "bg-red-100 text-red-700",
  CREATE_INSTITUTE: "bg-violet-100 text-violet-700",
  UPDATE_INSTITUTE: "bg-blue-100 text-blue-700",
  DELETE_INSTITUTE: "bg-red-100 text-red-700",
  CREATE_ROLE: "bg-amber-100 text-amber-700",
  UPDATE_ROLE: "bg-blue-100 text-blue-700",
  DELETE_ROLE: "bg-red-100 text-red-700",
  REVOKE_SESSION: "bg-orange-100 text-orange-700",
};

function actionBadge(action: string) {
  return ACTION_BADGE[action] ?? "bg-gray-100 text-gray-600";
}

function AuditDetailModal({ previous, updated, onClose }: {
  previous: Record<string, unknown> | null;
  updated: Record<string, unknown> | null;
  onClose: () => void;
}) {
  const hasContent = (previous && Object.keys(previous).length > 0) || (updated && Object.keys(updated).length > 0);
  if (!hasContent) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 shrink-0">
          <h2 className="text-sm font-semibold text-gray-900">Audit details</h2>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600 rounded-lg"><X className="h-4 w-4" /></button>
        </div>
        <div className="px-6 py-4 overflow-y-auto flex-1 space-y-4">
          {previous && Object.keys(previous).length > 0 && (
            <div>
              <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Previous</h3>
              <pre className="text-xs text-gray-700 whitespace-pre-wrap bg-gray-50 rounded-lg p-3 border border-gray-100">{JSON.stringify(previous, null, 2)}</pre>
            </div>
          )}
          {updated && Object.keys(updated).length > 0 && (
            <div>
              <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Updated</h3>
              <pre className="text-xs text-gray-700 whitespace-pre-wrap bg-gray-50 rounded-lg p-3 border border-gray-100">{JSON.stringify(updated, null, 2)}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AuditLogsTab() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [filterInstitute, setFilterInstitute] = useState("");
  const [filterEntityType, setFilterEntityType] = useState("");
  const [filterAction, setFilterAction] = useState("");
  const [detailModal, setDetailModal] = useState<{ previous: Record<string, unknown> | null; updated: Record<string, unknown> | null } | null>(null);

  async function fetchLogs() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (filterInstitute) params.set("institute_id", filterInstitute);
      if (filterEntityType) params.set("entity_type", filterEntityType);
      if (filterAction) params.set("action", filterAction);
      const res = await api.get<PaginatedResponse<AuditLog>>(`/api/audit-logs?${params}`);
      setLogs(res.items);
      setTotal(res.total);
    } catch { /* silent */ } finally { setLoading(false); }
  }

  useEffect(() => {
    Promise.all([
      api.get<PaginatedResponse<Institute>>("/api/institutes?limit=200"),
      api.get<PaginatedResponse<User>>("/api/users?limit=1000"),
    ]).then(([inst, usr]) => {
      setInstitutes(inst.items);
      setUsers(usr.items);
    }).catch(() => undefined);
  }, []);

  useEffect(() => { fetchLogs(); }, [filterInstitute, filterEntityType, filterAction]);

  function actorName(id: number) {
    const u = users.find(x => x.id === id);
    return u ? `${u.first_name} ${u.last_name}` : `#${id}`;
  }

  function instituteName(id: number | null) {
    if (!id) return <span className="text-gray-300">—</span>;
    return institutes.find(x => x.id === id)?.name ?? `#${id}`;
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <p className="text-sm text-gray-500">{total} event{total !== 1 ? "s" : ""}</p>
        <select value={filterInstitute} onChange={e => setFilterInstitute(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
          <option value="">All institutes</option>
          {institutes.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
        </select>
        <select value={filterEntityType} onChange={e => setFilterEntityType(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
          <option value="">All entities</option>
          {["student", "staff", "user", "plan", "institute", "role", "session"].map(t => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select value={filterAction} onChange={e => setFilterAction(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
          <option value="">All actions</option>
          {Object.keys(ACTION_BADGE).map(a => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner /></div>
      ) : logs.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
          <ClipboardList className="h-12 w-12" />
          <p className="text-sm">No audit events found.</p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white shadow-sm ring-1 ring-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                <th className="px-4 py-3 text-left">Time</th>
                <th className="px-4 py-3 text-left">Actor</th>
                <th className="px-4 py-3 text-left">Action</th>
                <th className="px-4 py-3 text-left">Entity</th>
                <th className="px-4 py-3 text-left">Institute</th>
                <th className="px-4 py-3 text-left w-20">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {logs.map(log => (
                <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{new Date(log.created_at).toLocaleString()}</td>
                  <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{actorName(log.actor_id)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${actionBadge(log.action)}`}>{log.action}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{log.entity_type}{log.entity_id ? ` #${log.entity_id}` : ""}</td>
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{instituteName(log.institute_id)}</td>
                  <td className="px-4 py-3">
                    {(log.old_values && Object.keys(log.old_values).length > 0) || (log.new_values && Object.keys(log.new_values).length > 0) ? (
                      <button onClick={() => setDetailModal({ previous: log.old_values ?? null, updated: log.new_values ?? null })} className="inline-flex items-center gap-1.5 text-indigo-600 hover:text-indigo-700 p-1.5 rounded-lg hover:bg-indigo-50 transition-colors" title="View details">
                        <Eye className="h-4 w-4" />
                      </button>
                    ) : (
                      <span className="text-gray-300">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {detailModal && (
        <AuditDetailModal previous={detailModal.previous} updated={detailModal.updated} onClose={() => setDetailModal(null)} />
      )}
    </div>
  );
}

// ─── Settings Page ───────────────────────────────────────────────────────────

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<TabId>("institute");

  return (
    <div>
      <Header title="Settings" />
      <div className="p-6">
        {/* Tab bar */}
        <div className="flex gap-1 border-b border-gray-200 mb-6">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={[
                "flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors",
                activeTab === id
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300",
              ].join(" ")}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {activeTab === "institute" && <MyInstituteTab />}
        {activeTab === "staff-roles" && <StaffRolesTab />}
        {activeTab === "audit-logs" && <AuditLogsTab />}
      </div>
    </div>
  );
}
