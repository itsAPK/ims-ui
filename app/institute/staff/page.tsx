"use client";

import { MonitorSmartphone, Pencil, Plus, Trash2, UserCog, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import { getStoredUser } from "@/lib/auth";
import type {
  PaginatedResponse,
  StaffCreateFull,
  StaffProfile,
  StaffUpdateFull,
  StaffRole,
  User,
  UserSession,
} from "@/lib/types";

type FormState = {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone: string;
  role_id: string;
  employee_id: string;
  department: string;
  joining_date: string;
  qualification: string;
};

const EMPTY_FORM: FormState = {
  first_name: "", last_name: "", email: "", password: "", phone: "",
  role_id: "", employee_id: "", department: "", joining_date: "", qualification: "",
};

function initials(name: string) {
  return name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
}

function avatarColor(id: number) {
  const colors = ["bg-emerald-500", "bg-indigo-500", "bg-violet-500", "bg-amber-500", "bg-rose-500", "bg-sky-500"];
  return colors[id % colors.length];
}

export default function InstituteStaffPage() {
  const [profiles, setProfiles] = useState<StaffProfile[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<StaffRole[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StaffProfile | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<StaffProfile | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [sessionUserId, setSessionUserId] = useState<number | null>(null);
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [revoking, setRevoking] = useState<string | null>(null);

  const currentUser = getStoredUser();
  const instituteId = currentUser?.institute_id;

  async function fetchAll() {
    if (!instituteId) return;
    setLoading(true);
    try {
      const [profilesRes, usersRes, rolesRes] = await Promise.all([
        api.get<PaginatedResponse<StaffProfile>>("/api/staff-profiles?limit=200"),
        api.get<PaginatedResponse<User>>(`/api/users?institute_id=${instituteId}&limit=200`),
        api.get<PaginatedResponse<StaffRole>>("/api/staff-roles?limit=200"),
      ]);
      setProfiles(profilesRes.items);
      setTotal(profilesRes.total);
      setAllUsers(usersRes.items);
      setRoles(rolesRes.items.filter(r => r.institute_id === instituteId || r.institute_id === null));
    } catch { /* silent */ } finally { setLoading(false); }
  }

  useEffect(() => { fetchAll(); }, []);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setModalOpen(true);
  }

  function openEdit(p: StaffProfile) {
    setEditing(p);
    const u = getUser(p.user_id);
    setForm({
      ...EMPTY_FORM,
      first_name: u?.first_name ?? "",
      last_name: u?.last_name ?? "",
      email: u?.email ?? "",
      phone: u?.phone ?? "",
      role_id: String(p.role_id),
      employee_id: p.employee_id,
      department: p.department ?? "",
      joining_date: p.joining_date ?? "",
      qualification: p.qualification ?? "",
    });
    setFormError("");
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!instituteId) return;
    setSaving(true);
    setFormError("");
    try {
      if (editing) {
        const payload: StaffUpdateFull = {
          first_name: form.first_name || undefined,
          last_name: form.last_name || undefined,
          email: form.email || undefined,
          phone: form.phone || null,
          password: form.password || undefined,
          role_id: form.role_id ? Number(form.role_id) : undefined,
          employee_id: form.employee_id || undefined,
          department: form.department || null,
          joining_date: form.joining_date || null,
          qualification: form.qualification || null,
        };
        await api.patch(`/api/staff-profiles/${editing.id}`, payload);
      } else {
        const payload: StaffCreateFull = {
          first_name: form.first_name,
          last_name: form.last_name,
          email: form.email,
          password: form.password,
          phone: form.phone || null,
          // institute_id omitted — resolved server-side from caller's institute
          role_id: Number(form.role_id),
          employee_id: form.employee_id,
          department: form.department || null,
          joining_date: form.joining_date || null,
          qualification: form.qualification || null,
        };
        await api.post("/api/staff-profiles", payload);
      }
      setModalOpen(false);
      fetchAll();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Something went wrong");
    } finally { setSaving(false); }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/staff-profiles/${deleteTarget.id}`);
      setDeleteTarget(null);
      fetchAll();
    } catch { /* silent */ } finally { setDeleting(false); }
  }

  async function openSessions(userId: number) {
    setSessionUserId(userId);
    setSessions([]);
    setSessionsLoading(true);
    try {
      const data = await api.get<UserSession[]>(`/api/auth/sessions?user_id=${userId}`);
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

  function getUser(uid: number) { return allUsers.find(x => x.id === uid); }
  function getUserName(uid: number) {
    const u = getUser(uid);
    return u ? `${u.first_name} ${u.last_name}` : `User #${uid}`;
  }
  function getRole(rid: number) { return roles.find(x => x.id === rid); }

  return (
    <div>
      <Header title="Staff Profiles" />
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <p className="text-sm text-gray-500">{total} profile{total !== 1 ? "s" : ""}</p>
          <Button onClick={openCreate} size="sm"><Plus className="h-4 w-4 mr-1" /> Add Staff</Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Spinner /></div>
        ) : profiles.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
            <UserCog className="h-12 w-12" />
            <p className="text-sm">No staff profiles yet. Add one to get started.</p>
          </div>
        ) : (
          <div className="rounded-2xl bg-white shadow-sm ring-1 ring-gray-100 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                  <th className="px-4 py-3 text-left">Employee</th>
                  <th className="px-4 py-3 text-left">Emp. ID</th>
                  <th className="px-4 py-3 text-left">Role</th>
                  <th className="px-4 py-3 text-left">Department</th>
                  <th className="px-4 py-3 text-left">Joined</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {profiles.map(p => {
                  const name = getUserName(p.user_id);
                  const role = getRole(p.role_id);
                  return (
                    <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${avatarColor(p.user_id)}`}>
                            {initials(name)}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{name}</p>
                            <p className="text-xs text-gray-400">{getUser(p.user_id)?.email ?? ""}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-600">{p.employee_id}</td>
                      <td className="px-4 py-3">
                        {role ? (
                          <div className="flex items-center gap-1.5">
                            {role.color && <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: role.color }} />}
                            <span className="text-gray-700">{role.name}</span>
                          </div>
                        ) : `Role #${p.role_id}`}
                      </td>
                      <td className="px-4 py-3 text-gray-500">{p.department ?? <span className="text-gray-300">—</span>}</td>
                      <td className="px-4 py-3 text-gray-500">{p.joining_date ?? <span className="text-gray-300">—</span>}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button onClick={() => openSessions(p.user_id)} title="View Sessions" className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"><MonitorSmartphone className="h-4 w-4" /></button>
                          <button onClick={() => openEdit(p)} className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"><Pencil className="h-4 w-4" /></button>
                          <button onClick={() => setDeleteTarget(p)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="h-4 w-4" /></button>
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Staff Profile" : "Add Staff Member"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!editing && <p className="text-xs text-gray-500 -mt-1 mb-1">A login account will be created automatically.</p>}
          <div className="grid grid-cols-2 gap-3">
            <Input label="First Name" required value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} placeholder="Jane" />
            <Input label="Last Name" required value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} placeholder="Doe" />
          </div>
          <Input label="Email" type="email" required value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="jane@school.com" />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={editing ? "New Password" : "Password"}
              type="password"
              required={!editing}
              value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              placeholder={editing ? "Leave blank to keep current" : "Min. 8 characters"}
            />
            <Input label="Phone" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+91 9000000000" />
          </div>
          <Select
            label="Staff Role"
            required
            value={form.role_id}
            onChange={e => setForm(f => ({ ...f, role_id: e.target.value }))}
            options={roles.map(r => ({ value: String(r.id), label: r.institute_id === null ? `${r.name} (global)` : r.name }))}
            placeholder="Select role"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Employee ID" required value={form.employee_id} onChange={e => setForm(f => ({ ...f, employee_id: e.target.value }))} placeholder="EMP-2024-001" />
            <Input label="Department" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} placeholder="e.g. Science" />
          </div>
          <Input label="Joining Date" type="date" value={form.joining_date} onChange={e => setForm(f => ({ ...f, joining_date: e.target.value }))} />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Qualification</label>
            <textarea
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              rows={2}
              placeholder="B.Ed., M.Sc., etc."
              value={form.qualification}
              onChange={e => setForm(f => ({ ...f, qualification: e.target.value }))}
            />
          </div>
          {formError && <p className="text-sm text-red-600">{formError}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? "Save Changes" : "Create Staff"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Staff Profile"
        message={`Delete profile for "${deleteTarget ? getUserName(deleteTarget.user_id) : ""}"? Records are soft-deleted and history is preserved.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <Modal
        open={sessionUserId !== null}
        onClose={() => setSessionUserId(null)}
        title={`Login Sessions — ${sessionUserId ? getUserName(sessionUserId) : ""}`}
        size="lg"
      >
        {sessionsLoading ? (
          <div className="flex justify-center py-10"><Spinner /></div>
        ) : sessions.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-400">No sessions found for this staff member.</p>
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
                  const badge = s.revoked_at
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
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${badge.cls}`}>{badge.label}</span>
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
  );
}
