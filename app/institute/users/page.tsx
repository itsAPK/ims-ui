"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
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
import { getStoredUser } from "@/lib/auth";
import type { PaginatedResponse, SystemRole, User, UserCreate, UserUpdate } from "@/lib/types";

const ROLE_OPTIONS: { value: SystemRole; label: string }[] = [
  { value: "institute_admin", label: "Institute Admin" },
  { value: "staff", label: "Staff" },
  { value: "student", label: "Student" },
];

const ROLE_BADGE: Record<SystemRole, { label: string; variant: "purple" | "blue" | "yellow" | "gray" }> = {
  super_admin: { label: "Super Admin", variant: "purple" },
  institute_admin: { label: "Inst. Admin", variant: "blue" },
  staff: { label: "Staff", variant: "yellow" },
  student: { label: "Student", variant: "gray" },
};

const emptyForm = (instituteId: number | null): UserCreate => ({
  first_name: "", last_name: "", email: "", password: "",
  system_role: "student", institute_id: instituteId, phone: "", is_active: true,
});

export default function InstituteUsersPage() {
  const currentUser = getStoredUser();
  const instituteId = currentUser?.institute_id ?? null;

  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [form, setForm] = useState<UserCreate>(emptyForm(instituteId));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function fetchUsers() {
    if (!instituteId) { setLoading(false); return; }
    setLoading(true);
    try {
      const data = await api.get<PaginatedResponse<User>>(
        `/api/users?institute_id=${instituteId}&limit=100`,
      );
      setUsers(data.items);
      setTotal(data.total);
    } catch { /* silent */ } finally { setLoading(false); }
  }

  useEffect(() => { fetchUsers(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function openCreate() {
    setEditing(null); setForm(emptyForm(instituteId)); setFormError(""); setFormOpen(true);
  }

  function openEdit(user: User) {
    setEditing(user);
    setForm({
      first_name: user.first_name, last_name: user.last_name, email: user.email,
      password: "", system_role: user.system_role, institute_id: user.institute_id,
      phone: user.phone ?? "", is_active: user.is_active,
    });
    setFormError(""); setFormOpen(true);
  }

  function closeForm() { setFormOpen(false); setEditing(null); }

  async function handleSave() {
    setSaving(true); setFormError("");
    try {
      if (editing) {
        const update: UserUpdate = {
          first_name: form.first_name, last_name: form.last_name, email: form.email,
          system_role: form.system_role, institute_id: instituteId,
          phone: form.phone || null, is_active: form.is_active,
        };
        if (form.password) update.password = form.password;
        await api.patch<User>(`/api/users/${editing.id}`, update);
      } else {
        await api.post<User>("/api/users", { ...form, institute_id: instituteId, phone: form.phone || null });
      }
      closeForm(); fetchUsers();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to save user");
    } finally { setSaving(false); }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/users/${deleteTarget.id}`);
      setDeleteTarget(null); fetchUsers();
    } catch { /* silent */ } finally { setDeleting(false); }
  }

  function set(field: keyof UserCreate, value: unknown) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  if (!instituteId) {
    return (
      <div>
        <Header title="Users" />
        <div className="p-6">
          <div className="rounded-2xl bg-amber-50 px-6 py-10 text-center ring-1 ring-amber-200">
            <p className="text-amber-700 font-medium">Your account is not linked to an institute.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Header title="Users" />
      <div className="p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Institute Users</h2>
            <p className="text-sm text-gray-500">{total} user{total !== 1 ? "s" : ""} in your institute</p>
          </div>
          <Button onClick={openCreate}><Plus className="h-4 w-4" />New User</Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Spinner /></div>
        ) : users.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-gray-200 py-16 text-center">
            <p className="text-gray-400">No users yet. Add your first staff member or student.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-100">
            <table className="min-w-full divide-y divide-gray-100">
              <thead>
                <tr className="bg-gray-50">
                  {["Name", "Email", "Role", "Phone", "Status", ""].map((h) => (
                    <th key={h} className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {users.map((user) => {
                  const role = ROLE_BADGE[user.system_role];
                  return (
                    <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-4 text-sm font-medium text-gray-900">{user.first_name} {user.last_name}</td>
                      <td className="px-5 py-4 text-sm text-gray-600">{user.email}</td>
                      <td className="px-5 py-4"><Badge label={role.label} variant={role.variant} /></td>
                      <td className="px-5 py-4 text-sm text-gray-600">{user.phone ?? "—"}</td>
                      <td className="px-5 py-4">
                        <Badge label={user.is_active ? "Active" : "Inactive"} variant={user.is_active ? "green" : "gray"} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 justify-end">
                          <Button variant="ghost" size="sm" onClick={() => openEdit(user)} className="p-1.5"><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(user)} className="p-1.5 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <Modal
          open={formOpen} onClose={closeForm}
          title={editing ? "Edit User" : "Add User"} size="lg"
          footer={
            <>
              <Button variant="secondary" onClick={closeForm} disabled={saving}>Cancel</Button>
              <Button onClick={handleSave} loading={saving}>{editing ? "Save changes" : "Add User"}</Button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input label="First name" value={form.first_name} onChange={(e) => set("first_name", e.target.value)} required placeholder="John" />
              <Input label="Last name" value={form.last_name} onChange={(e) => set("last_name", e.target.value)} required placeholder="Doe" />
            </div>
            <Input label="Email address" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required placeholder="john@institute.com" />
            <Input label={editing ? "New password (leave blank to keep)" : "Password"} type="password" value={form.password} onChange={(e) => set("password", e.target.value)} required={!editing} placeholder="Min. 8 characters" />
            <div className="grid grid-cols-2 gap-4">
              <Select label="Role" value={form.system_role} onChange={(e) => set("system_role", e.target.value as SystemRole)} options={ROLE_OPTIONS} required />
              <Input label="Phone" type="tel" value={form.phone ?? ""} onChange={(e) => set("phone", e.target.value)} placeholder="+91 98765 43210" />
            </div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={form.is_active} onChange={(e) => set("is_active", e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500" />
              <span className="text-sm text-gray-700">Active</span>
            </label>
            {formError && <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600 ring-1 ring-red-200">{formError}</p>}
          </div>
        </Modal>

        <ConfirmDialog
          open={!!deleteTarget} title="Remove User"
          message={`Are you sure you want to remove "${deleteTarget?.first_name} ${deleteTarget?.last_name}"?`}
          confirmLabel="Remove" onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={deleting}
        />
      </div>
    </div>
  );
}
