"use client";

import {
  Building2,
  CalendarClock,
  ClipboardList,
  Eye,
  Globe,
  LayoutGrid,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Settings,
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
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import { getStoredUser } from "@/lib/auth";
import type {
  AuditLog,
  Institute,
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

function MyInstituteTab() {
  const [institute, setInstitute] = useState<Institute | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const currentUser = getStoredUser();
    if (!currentUser?.institute_id) { setLoading(false); return; }
    const id = currentUser.institute_id;

    async function load() {
      try {
        const inst = await api.get<Institute>(`/api/institutes/${id}`);
        setInstitute(inst);
        const p = await api.get<Plan>(`/api/plans/${inst.plan_id}`);
        setPlan(p);
      } catch { /* silent */ } finally { setLoading(false); }
    }
    load();
  }, []);

  const planStarts = institute?.plan_starts_at ? new Date(institute.plan_starts_at) : null;
  const planExpires = institute?.plan_expires_at ? new Date(institute.plan_expires_at) : null;
  const daysLeft = planExpires ? Math.ceil((planExpires.getTime() - Date.now()) / 86_400_000) : null;
  const expiryVariant = daysLeft === null ? "blue" : daysLeft < 0 ? "red" : daysLeft <= 7 ? "red" : daysLeft <= 30 ? "yellow" : "green";

  if (loading) return <div className="flex justify-center py-20"><Spinner /></div>;

  if (!institute) {
    return (
      <div className="rounded-2xl bg-amber-50 px-6 py-10 text-center ring-1 ring-amber-200">
        <p className="text-amber-700 font-medium">Your account is not linked to an institute.</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      {/* Institute identity */}
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
        <div className="flex items-start gap-5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-emerald-600">
            {institute.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={institute.logo_url} alt={institute.name} className="h-full w-full rounded-2xl object-cover" />
            ) : (
              <Building2 className="h-8 w-8 text-white" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-xl font-bold text-gray-900">{institute.name}</h2>
              <Badge label={institute.is_active ? "Active" : "Inactive"} variant={institute.is_active ? "green" : "gray"} />
            </div>
            <p className="mt-0.5 text-sm text-gray-400 font-mono">{institute.slug}</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {institute.email && (
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <Mail className="h-4 w-4 shrink-0 text-gray-400" />
              <span className="truncate">{institute.email}</span>
            </div>
          )}
          {institute.phone && (
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <Phone className="h-4 w-4 shrink-0 text-gray-400" />
              <span>{institute.phone}</span>
            </div>
          )}
          {institute.address && (
            <div className="flex items-start gap-3 text-sm text-gray-600 sm:col-span-2">
              <MapPin className="h-4 w-4 shrink-0 text-gray-400 mt-0.5" />
              <span>{institute.address}</span>
            </div>
          )}
        </div>
      </div>

      {/* Plan details */}
      {plan && (
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Subscription Plan</h3>
          <div className="flex items-center justify-between mb-5">
            <div>
              <p className="text-lg font-bold text-gray-900">{plan.name}</p>
              <p className="text-sm text-gray-500 mt-0.5">
                Base ₹{Number(plan.base_price).toLocaleString("en-IN")} + ₹{Number(plan.price_per_student).toLocaleString("en-IN")} / student
              </p>
            </div>
            {daysLeft !== null && (
              <Badge label={daysLeft < 0 ? "Expired" : `${daysLeft}d left`} variant={expiryVariant} />
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 mb-5">
            <div className="rounded-xl bg-blue-50 p-4">
              <p className="text-xs text-blue-600 font-medium">Max Students</p>
              <p className="mt-1 text-2xl font-bold text-blue-700">{plan.max_students.toLocaleString()}</p>
            </div>
            <div className="rounded-xl bg-purple-50 p-4">
              <p className="text-xs text-purple-600 font-medium">Max Staff</p>
              <p className="mt-1 text-2xl font-bold text-purple-700">{plan.max_staff.toLocaleString()}</p>
            </div>
          </div>

          {(planStarts || planExpires) && (
            <div className="border-t border-gray-100 pt-4 space-y-2">
              {planStarts && (
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <CalendarClock className="h-4 w-4 shrink-0 text-gray-400" />
                  <span>Started <span className="font-medium text-gray-800">{planStarts.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</span></span>
                </div>
              )}
              {planExpires && (
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <CalendarClock className="h-4 w-4 shrink-0 text-gray-400" />
                  <span>
                    {daysLeft !== null && daysLeft < 0 ? "Expired on" : "Expires on"}{" "}
                    <span className="font-medium text-gray-800">{planExpires.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</span>
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Staff Roles Tab ─────────────────────────────────────────────────────────

const EMPTY_ROLE_FORM: StaffRoleCreate = { name: "", description: "", color: "#10B981", is_default: false };

const ALL_MODULES: { value: ModuleName; label: string }[] = [
  { value: "students", label: "Students" },
  { value: "staff_roles", label: "Staff Roles" },
  { value: "fees", label: "Fees" },
  { value: "attendance", label: "Attendance" },
  { value: "timetable", label: "Timetable" },
  { value: "reports", label: "Reports" },
];

function RoleTable({ roles, editable = true, onEdit, onDelete, onModules }: {
  roles: StaffRole[];
  editable?: boolean;
  onEdit?: (r: StaffRole) => void;
  onDelete?: (r: StaffRole) => void;
  onModules: (r: StaffRole) => void;
}) {
  return (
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
                  <button onClick={() => onModules(role)} className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title="Manage modules">
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  {editable && !role.is_system && (
                    <>
                      <button onClick={() => onEdit?.(role)} className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => onDelete?.(role)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="h-4 w-4" /></button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StaffRolesTab() {
  const [roles, setRoles] = useState<StaffRole[]>([]);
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

  const currentUser = getStoredUser();

  async function fetchRoles() {
    setLoading(true);
    try {
      const data = await api.get<PaginatedResponse<StaffRole>>("/api/staff-roles?limit=100");
      setRoles(data.items);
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
    setForm({ name: role.name, description: role.description ?? "", color: role.color ?? "#10B981", is_default: role.is_default });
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
  const ownRoles = roles.filter(r => r.institute_id === currentUser?.institute_id);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <p className="text-sm text-gray-500">
          {ownRoles.length} custom role{ownRoles.length !== 1 ? "s" : ""} + {globalRoles.length} global template{globalRoles.length !== 1 ? "s" : ""}
        </p>
        <Button onClick={openCreate} size="sm"><Plus className="h-4 w-4 mr-1" /> New Role</Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner /></div>
      ) : (
        <div className="space-y-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Building2 className="h-4 w-4 text-emerald-500" />
              <h3 className="text-sm font-semibold text-gray-700">Your Institute&apos;s Roles</h3>
              <span className="text-xs text-gray-400">({ownRoles.length})</span>
            </div>
            {ownRoles.length === 0 ? (
              <p className="text-sm text-gray-400 pl-6">No custom roles yet — create one above.</p>
            ) : (
              <RoleTable roles={ownRoles} editable onEdit={openEdit} onDelete={r => setDeleteTarget(r)} onModules={openModules} />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2 mb-3">
              <Globe className="h-4 w-4 text-indigo-400" />
              <h3 className="text-sm font-semibold text-gray-700">Global Templates</h3>
              <span className="text-xs text-gray-400">({globalRoles.length}) — read-only</span>
            </div>
            {globalRoles.length === 0 ? (
              <p className="text-sm text-gray-400 pl-6">None available.</p>
            ) : (
              <RoleTable roles={globalRoles} editable={false} onModules={openModules} />
            )}
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Staff Role" : "New Staff Role"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Name" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" rows={2} value={form.description ?? ""} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </div>
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Badge Color</label>
              <div className="flex items-center gap-2">
                <input type="color" value={form.color ?? "#10B981"} onChange={e => setForm(f => ({ ...f, color: e.target.value }))} className="h-9 w-16 rounded cursor-pointer border border-gray-300" />
                <span className="text-sm text-gray-500 font-mono">{form.color}</span>
              </div>
            </div>
            <label className="flex items-center gap-2 cursor-pointer mt-5">
              <input type="checkbox" checked={form.is_default} onChange={e => setForm(f => ({ ...f, is_default: e.target.checked }))} className="rounded" />
              <span className="text-sm text-gray-700">Mark as default</span>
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
                  <input type="checkbox" checked={enabledModules.has(value)} onChange={() => toggleModule(value)} className="rounded accent-emerald-600" />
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
  const [users, setUsers] = useState<User[]>([]);
  const [filterEntityType, setFilterEntityType] = useState("");
  const [filterAction, setFilterAction] = useState("");
  const [detailModal, setDetailModal] = useState<{ previous: Record<string, unknown> | null; updated: Record<string, unknown> | null } | null>(null);

  async function fetchLogs() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (filterEntityType) params.set("entity_type", filterEntityType);
      if (filterAction) params.set("action", filterAction);
      const res = await api.get<PaginatedResponse<AuditLog>>(`/api/audit-logs?${params}`);
      setLogs(res.items);
      setTotal(res.total);
    } catch { /* silent */ } finally { setLoading(false); }
  }

  useEffect(() => {
    api.get<PaginatedResponse<User>>("/api/users?limit=1000")
      .then(r => setUsers(r.items))
      .catch(() => undefined);
  }, []);

  useEffect(() => { fetchLogs(); }, [filterEntityType, filterAction]);

  function actorName(id: number) {
    const u = users.find(x => x.id === id);
    return u ? `${u.first_name} ${u.last_name}` : `#${id}`;
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <p className="text-sm text-gray-500">{total} event{total !== 1 ? "s" : ""}</p>
        <select value={filterEntityType} onChange={e => setFilterEntityType(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500">
          <option value="">All entities</option>
          {["student", "staff", "user", "role", "session"].map(t => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select value={filterAction} onChange={e => setFilterAction(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500">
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
                <th className="px-4 py-3 text-left w-20">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {logs.map(log => (
                <tr key={log.id} className="hover:bg-gray-50 transition-colors align-top">
                  <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{new Date(log.created_at).toLocaleString()}</td>
                  <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{actorName(log.actor_id)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${actionBadge(log.action)}`}>{log.action}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{log.entity_type}{log.entity_id ? ` #${log.entity_id}` : ""}</td>
                  <td className="px-4 py-3">
                    {(log.old_values && Object.keys(log.old_values).length > 0) || (log.new_values && Object.keys(log.new_values).length > 0) ? (
                      <button onClick={() => setDetailModal({ previous: log.old_values ?? null, updated: log.new_values ?? null })} className="inline-flex items-center gap-1.5 text-emerald-600 hover:text-emerald-700 p-1.5 rounded-lg hover:bg-emerald-50 transition-colors" title="View details">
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

export default function InstituteSettingsPage() {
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
                  ? "border-emerald-600 text-emerald-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300",
              ].join(" ")}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        {activeTab === "institute" && <MyInstituteTab />}
        {activeTab === "staff-roles" && <StaffRolesTab />}
        {activeTab === "audit-logs" && <AuditLogsTab />}
      </div>
    </div>
  );
}
