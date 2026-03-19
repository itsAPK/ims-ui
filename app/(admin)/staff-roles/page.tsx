"use client";

import { Globe, Building2, LayoutGrid, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import type { ModuleName, PaginatedResponse, RoleModule, StaffRole, StaffRoleCreate, StaffRoleUpdate } from "@/lib/types";

const EMPTY_FORM: StaffRoleCreate = { name: "", description: "", color: "#6366F1", is_default: false };

const ALL_MODULES: { value: ModuleName; label: string }[] = [
  { value: "students", label: "Students" },
  { value: "staff_roles", label: "Staff Roles" },
  { value: "fees", label: "Fees" },
  { value: "attendance", label: "Attendance" },
  { value: "timetable", label: "Timetable" },
  { value: "reports", label: "Reports" },
];

export default function StaffRolesPage() {
  const [roles, setRoles] = useState<StaffRole[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // Role CRUD modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StaffRole | null>(null);
  const [form, setForm] = useState<StaffRoleCreate>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<StaffRole | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Modules modal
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
    setForm(EMPTY_FORM);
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
      <Header title="Staff Roles" />
      <div className="p-6">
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
      </div>

      {/* Create / Edit modal */}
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
                  <input
                    type="checkbox"
                    checked={enabledModules.has(value)}
                    onChange={() => toggleModule(value)}
                    className="rounded accent-indigo-600"
                  />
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
