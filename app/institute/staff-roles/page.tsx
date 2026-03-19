"use client";

import { Building2, Globe, LayoutGrid, Pencil, Plus, Trash2 } from "lucide-react";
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
import type { ModuleName, PaginatedResponse, RoleModule, StaffRole, StaffRoleCreate, StaffRoleUpdate } from "@/lib/types";

const EMPTY_FORM: StaffRoleCreate = { name: "", description: "", color: "#10B981", is_default: false };

const ALL_MODULES: { value: ModuleName; label: string }[] = [
  { value: "students", label: "Students" },
  { value: "staff_roles", label: "Staff Roles" },
  { value: "fees", label: "Fees" },
  { value: "attendance", label: "Attendance" },
  { value: "timetable", label: "Timetable" },
  { value: "reports", label: "Reports" },
];

export default function InstituteStaffRolesPage() {
  const [roles, setRoles] = useState<StaffRole[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StaffRole | null>(null);
  const [form, setForm] = useState<StaffRoleCreate>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<StaffRole | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Modules modal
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
    setForm(EMPTY_FORM);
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
      <Header title="Staff Roles" />
      <div className="p-6">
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
                <RoleTable roles={ownRoles} editable onEdit={openEdit} onDelete={r => setDeleteTarget(r)} onModules={openModules} accentColor="emerald" />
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
                <RoleTable roles={globalRoles} editable={false} onModules={openModules} accentColor="emerald" />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit modal */}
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

      {/* Modules modal */}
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

function RoleTable({ roles, editable = true, onEdit, onDelete, onModules, accentColor }: {
  roles: StaffRole[];
  editable?: boolean;
  onEdit?: (r: StaffRole) => void;
  onDelete?: (r: StaffRole) => void;
  onModules: (r: StaffRole) => void;
  accentColor: string;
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
                  <button onClick={() => onModules(role)} className={`p-1.5 text-gray-400 hover:text-${accentColor}-600 hover:bg-${accentColor}-50 rounded-lg transition-colors`} title="Manage modules">
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  {editable && !role.is_system && (
                    <>
                      <button onClick={() => onEdit?.(role)} className={`p-1.5 text-gray-400 hover:text-${accentColor}-600 hover:bg-${accentColor}-50 rounded-lg transition-colors`}><Pencil className="h-4 w-4" /></button>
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
