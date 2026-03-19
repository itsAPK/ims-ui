"use client";

import { MonitorSmartphone, Pencil, Plus, Trash2, XCircle } from "lucide-react";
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
  Institute,
  PaginatedResponse,
  SystemRole,
  User,
  UserCreate,
  UserUpdate,
  UserSession,
} from "@/lib/types";

const ROLE_OPTIONS: { value: SystemRole; label: string }[] = [
  { value: "super_admin", label: "Super Admin" },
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

const emptyForm: UserCreate = {
  first_name: "",
  last_name: "",
  email: "",
  password: "",
  system_role: "institute_admin",
  institute_id: null,
  phone: "",
  is_active: true,
};

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [form, setForm] = useState<UserCreate>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [sessionUser, setSessionUser] = useState<User | null>(null);
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [revoking, setRevoking] = useState<string | null>(null);

  async function fetchData() {
    setLoading(true);
    try {
      const [userData, instData] = await Promise.all([
        api.get<PaginatedResponse<User>>("/api/users?limit=100"),
        api.get<PaginatedResponse<Institute>>("/api/institutes?limit=100"),
      ]);
      setUsers(userData.items);
      setTotal(userData.total);
      setInstitutes(instData.items);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setFormError("");
    setFormOpen(true);
  }

  function openEdit(user: User) {
    setEditing(user);
    setForm({
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      password: "",
      system_role: user.system_role,
      institute_id: user.institute_id,
      phone: user.phone ?? "",
      is_active: user.is_active,
    });
    setFormError("");
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
  }

  async function handleSave() {
    setSaving(true);
    setFormError("");
    try {
      if (editing) {
        const update: UserUpdate = {
          first_name: form.first_name,
          last_name: form.last_name,
          email: form.email,
          system_role: form.system_role,
          institute_id: form.institute_id,
          phone: form.phone || null,
          is_active: form.is_active,
        };
        if (form.password) update.password = form.password;
        await api.patch<User>(`/api/users/${editing.id}`, update);
      } else {
        const create: UserCreate = {
          ...form,
          phone: form.phone || null,
          institute_id: form.institute_id || null,
        };
        await api.post<User>("/api/users", create);
      }
      closeForm();
      fetchData();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to save user");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/users/${deleteTarget.id}`);
      setDeleteTarget(null);
      fetchData();
    } catch {
      // silent
    } finally {
      setDeleting(false);
    }
  }

  async function openSessions(user: User) {
    setSessionUser(user);
    setSessions([]);
    setSessionsLoading(true);
    try {
      const data = await api.get<UserSession[]>(`/api/auth/sessions?user_id=${user.id}`);
      setSessions(data);
    } catch { /* silent */ } finally { setSessionsLoading(false); }
  }

  async function handleRevoke(sessionId: string) {
    setRevoking(sessionId);
    try {
      await api.delete(`/api/auth/sessions/${sessionId}`);
      setSessions(s => s.map(x => x.id === sessionId ? { ...x, is_active: false, revoked_at: new Date().toISOString() } : x));
    } catch { /* silent */ } finally { setRevoking(null); }
  }

  function set(field: keyof UserCreate, value: unknown) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  const instituteOptions = institutes.map((i) => ({ value: i.id, label: i.name }));
  const needsInstitute = form.system_role !== "super_admin";

  return (
    <div>
      <Header title="Users" />
      <div className="p-6">
        {/* Toolbar */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">All Users</h2>
            <p className="text-sm text-gray-500">{total} user{total !== 1 ? "s" : ""} total</p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New User
          </Button>
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        ) : users.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-gray-200 py-16 text-center">
            <p className="text-gray-400">No users yet. Create your first user.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-100">
            <table className="min-w-full divide-y divide-gray-100">
              <thead>
                <tr className="bg-gray-50">
                  {["Name", "Email", "Role", "Institute", "Status", ""].map((h) => (
                    <th
                      key={h}
                      className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {users.map((user) => {
                  const role = ROLE_BADGE[user.system_role];
                  const institute = institutes.find((i) => i.id === user.institute_id);
                  return (
                    <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-gray-900">
                          {user.first_name} {user.last_name}
                        </p>
                        {user.phone && (
                          <p className="text-xs text-gray-400">{user.phone}</p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-600">{user.email}</td>
                      <td className="px-5 py-4">
                        <Badge label={role.label} variant={role.variant} />
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-600">
                        {institute?.name ?? "—"}
                      </td>
                      <td className="px-5 py-4">
                        <Badge
                          label={user.is_active ? "Active" : "Inactive"}
                          variant={user.is_active ? "green" : "gray"}
                        />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 justify-end">
                          <button
                            title="View Sessions"
                            onClick={() => openSessions(user)}
                            className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          >
                            <MonitorSmartphone className="h-4 w-4" />
                          </button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(user)}
                            className="p-1.5"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(user)}
                            className="p-1.5 text-red-500 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Create / Edit Modal */}
        <Modal
          open={formOpen}
          onClose={closeForm}
          title={editing ? "Edit User" : "Create User"}
          size="lg"
          footer={
            <>
              <Button variant="secondary" onClick={closeForm} disabled={saving}>
                Cancel
              </Button>
              <Button onClick={handleSave} loading={saving}>
                {editing ? "Save changes" : "Create User"}
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="First name"
                value={form.first_name}
                onChange={(e) => set("first_name", e.target.value)}
                required
                placeholder="John"
              />
              <Input
                label="Last name"
                value={form.last_name}
                onChange={(e) => set("last_name", e.target.value)}
                required
                placeholder="Doe"
              />
            </div>

            <Input
              label="Email address"
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              required
              placeholder="john@example.com"
            />

            <Input
              label={editing ? "New password (leave blank to keep current)" : "Password"}
              type="password"
              value={form.password}
              onChange={(e) => set("password", e.target.value)}
              required={!editing}
              placeholder="Min. 8 characters"
            />

            <div className="grid grid-cols-2 gap-4">
              <Select
                label="Role"
                value={form.system_role}
                onChange={(e) => {
                  set("system_role", e.target.value as SystemRole);
                  if (e.target.value === "super_admin") set("institute_id", null);
                }}
                options={ROLE_OPTIONS}
                required
              />
              <Input
                label="Phone"
                type="tel"
                value={form.phone ?? ""}
                onChange={(e) => set("phone", e.target.value)}
                placeholder="+1 555 0000"
              />
            </div>

            {needsInstitute && (
              <Select
                label="Institute"
                value={form.institute_id ?? ""}
                onChange={(e) =>
                  set("institute_id", e.target.value ? Number(e.target.value) : null)
                }
                options={instituteOptions}
                placeholder="Select institute (optional)"
              />
            )}

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => set("is_active", e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm text-gray-700">Active</span>
            </label>

            {formError && (
              <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600 ring-1 ring-red-200">
                {formError}
              </p>
            )}
          </div>
        </Modal>

        {/* Delete confirm */}
        <ConfirmDialog
          open={!!deleteTarget}
          title="Delete User"
          message={`Are you sure you want to delete "${deleteTarget?.first_name} ${deleteTarget?.last_name}"? This action cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
          loading={deleting}
        />

        {/* Sessions modal */}
        <Modal
          open={!!sessionUser}
          onClose={() => setSessionUser(null)}
          title={`Login Sessions — ${sessionUser?.first_name ?? ""} ${sessionUser?.last_name ?? ""}`}
          size="lg"
        >
          {sessionsLoading ? (
            <div className="flex justify-center py-10"><Spinner /></div>
          ) : sessions.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-400">No sessions found for this user.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                    <th className="px-4 py-3 text-left">IP Address</th>
                    <th className="px-4 py-3 text-left">Device / Browser</th>
                    <th className="px-4 py-3 text-left">Logged in</th>
                    <th className="px-4 py-3 text-left">Expires</th>
                    <th className="px-4 py-3 text-left">Status</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {sessions.map(s => {
                    const status = s.revoked_at
                      ? { label: "Revoked", cls: "bg-red-100 text-red-700" }
                      : s.is_active
                      ? { label: "Active", cls: "bg-green-100 text-green-700" }
                      : { label: "Expired", cls: "bg-gray-100 text-gray-500" };
                    return (
                      <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs text-gray-600">{s.ip_address ?? "—"}</td>
                        <td className="px-4 py-3 text-gray-500 max-w-[220px] truncate" title={s.user_agent ?? ""}>{s.user_agent ? s.user_agent.slice(0, 60) : "—"}</td>
                        <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{new Date(s.created_at).toLocaleString()}</td>
                        <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{new Date(s.expires_at).toLocaleString()}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${status.cls}`}>{status.label}</span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {s.is_active && (
                            <button
                              onClick={() => handleRevoke(s.id)}
                              disabled={revoking === s.id}
                              title="Revoke session"
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              {revoking === s.id ? "Revoking…" : "Revoke"}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Modal>
      </div>
    </div>
  );
}
