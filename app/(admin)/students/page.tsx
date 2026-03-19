"use client";

import { GraduationCap, Pencil, Plus, Trash2 } from "lucide-react";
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
  Gender,
  Institute,
  PaginatedResponse,
  StudentCreateFull,
  StudentProfile,
  StudentUpdateFull,
  User,
} from "@/lib/types";

const GENDER_OPTIONS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

type FormState = {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone: string;
  institute_id: string;
  enrollment_number: string;
  date_of_birth: string;
  gender: string;
  guardian_name: string;
  guardian_phone: string;
  guardian_email: string;
  class_grade: string;
  admission_date: string;
};

const EMPTY_FORM: FormState = {
  first_name: "", last_name: "", email: "", password: "", phone: "",
  institute_id: "", enrollment_number: "", date_of_birth: "", gender: "",
  guardian_name: "", guardian_phone: "", guardian_email: "", class_grade: "", admission_date: "",
};

function initials(name: string) {
  return name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
}

function avatarColor(id: number) {
  const colors = ["bg-indigo-500", "bg-emerald-500", "bg-violet-500", "bg-amber-500", "bg-rose-500", "bg-sky-500"];
  return colors[id % colors.length];
}

export default function StudentsPage() {
  const [profiles, setProfiles] = useState<StudentProfile[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [filterInstitute, setFilterInstitute] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudentProfile | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<StudentProfile | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function fetchAll() {
    setLoading(true);
    try {
      const [profilesRes, usersRes, institutesRes] = await Promise.all([
        api.get<PaginatedResponse<StudentProfile>>("/api/student-profiles?limit=200"),
        api.get<PaginatedResponse<User>>("/api/users?limit=1000"),
        api.get<PaginatedResponse<Institute>>("/api/institutes?limit=200"),
      ]);
      setProfiles(profilesRes.items);
      setTotal(profilesRes.total);
      setAllUsers(usersRes.items);
      setInstitutes(institutesRes.items);
    } catch { /* silent */ } finally { setLoading(false); }
  }

  useEffect(() => { fetchAll(); }, []);

  function getUser(uid: number) { return allUsers.find(x => x.id === uid); }
  function getUserName(uid: number) {
    const u = getUser(uid);
    return u ? `${u.first_name} ${u.last_name}` : `User #${uid}`;
  }
  function instituteName(iid: number) { return institutes.find(x => x.id === iid)?.name ?? `Institute #${iid}`; }

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setModalOpen(true);
  }

  function openEdit(p: StudentProfile) {
    setEditing(p);
    const u = getUser(p.user_id);
    setForm({
      ...EMPTY_FORM,
      first_name: u?.first_name ?? "",
      last_name: u?.last_name ?? "",
      email: u?.email ?? "",
      phone: u?.phone ?? "",
      institute_id: String(p.institute_id),
      enrollment_number: p.enrollment_number,
      date_of_birth: p.date_of_birth ?? "",
      gender: p.gender ?? "",
      guardian_name: p.guardian_name ?? "",
      guardian_phone: p.guardian_phone ?? "",
      guardian_email: p.guardian_email ?? "",
      class_grade: p.class_grade ?? "",
      admission_date: p.admission_date ?? "",
    });
    setFormError("");
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      if (editing) {
        const payload: StudentUpdateFull = {
          first_name: form.first_name || undefined,
          last_name: form.last_name || undefined,
          email: form.email || undefined,
          phone: form.phone || null,
          password: form.password || undefined,
          enrollment_number: form.enrollment_number || undefined,
          date_of_birth: form.date_of_birth || null,
          gender: (form.gender as Gender) || null,
          guardian_name: form.guardian_name || null,
          guardian_phone: form.guardian_phone || null,
          guardian_email: form.guardian_email || null,
          class_grade: form.class_grade || null,
          admission_date: form.admission_date || null,
        };
        await api.patch(`/api/student-profiles/${editing.id}`, payload);
      } else {
        const payload: StudentCreateFull = {
          first_name: form.first_name,
          last_name: form.last_name,
          email: form.email,
          password: form.password,
          phone: form.phone || null,
          institute_id: form.institute_id ? Number(form.institute_id) : null,
          enrollment_number: form.enrollment_number,
          date_of_birth: form.date_of_birth || null,
          gender: (form.gender as Gender) || null,
          guardian_name: form.guardian_name || null,
          guardian_phone: form.guardian_phone || null,
          guardian_email: form.guardian_email || null,
          class_grade: form.class_grade || null,
          admission_date: form.admission_date || null,
        };
        await api.post("/api/student-profiles", payload);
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
      await api.delete(`/api/student-profiles/${deleteTarget.id}`);
      setDeleteTarget(null);
      fetchAll();
    } catch { /* silent */ } finally { setDeleting(false); }
  }

  const displayedProfiles = filterInstitute
    ? profiles.filter(p => p.institute_id === Number(filterInstitute))
    : profiles;

  return (
    <div>
      <Header title="Students" />
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <p className="text-sm text-gray-500">{total} student{total !== 1 ? "s" : ""}</p>
            <select
              value={filterInstitute}
              onChange={e => setFilterInstitute(e.target.value)}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All institutes</option>
              {institutes.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
          </div>
          <Button onClick={openCreate} size="sm"><Plus className="h-4 w-4 mr-1" /> Add Student</Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Spinner /></div>
        ) : displayedProfiles.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-24 text-gray-400">
            <GraduationCap className="h-12 w-12" />
            <p className="text-sm">{filterInstitute ? "No students for this institute." : "No students yet."}</p>
          </div>
        ) : (
          <div className="rounded-2xl bg-white shadow-sm ring-1 ring-gray-100 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                  <th className="px-4 py-3 text-left">Student</th>
                  <th className="px-4 py-3 text-left">Enrollment #</th>
                  <th className="px-4 py-3 text-left">Institute</th>
                  <th className="px-4 py-3 text-left">Class / Grade</th>
                  <th className="px-4 py-3 text-left">Guardian</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {displayedProfiles.map(p => {
                  const name = getUserName(p.user_id);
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
                      <td className="px-4 py-3 font-mono text-xs text-gray-600">{p.enrollment_number}</td>
                      <td className="px-4 py-3 text-gray-600">{instituteName(p.institute_id)}</td>
                      <td className="px-4 py-3 text-gray-500">{p.class_grade ?? <span className="text-gray-300">—</span>}</td>
                      <td className="px-4 py-3 text-gray-500">{p.guardian_name ?? <span className="text-gray-300">—</span>}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button onClick={() => openEdit(p)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"><Pencil className="h-4 w-4" /></button>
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Student" : "Add Student"} size="lg">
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

          {!editing && (
            <Select
              label="Institute"
              required
              value={form.institute_id}
              onChange={e => setForm(f => ({ ...f, institute_id: e.target.value }))}
              options={institutes.map(i => ({ value: String(i.id), label: i.name }))}
              placeholder="Select institute"
            />
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input label="Enrollment Number" required value={form.enrollment_number} onChange={e => setForm(f => ({ ...f, enrollment_number: e.target.value }))} placeholder="STU-2024-001" />
            <Input label="Class / Grade" value={form.class_grade} onChange={e => setForm(f => ({ ...f, class_grade: e.target.value }))} placeholder="Grade 10" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Date of Birth" type="date" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
            <Input label="Admission Date" type="date" value={form.admission_date} onChange={e => setForm(f => ({ ...f, admission_date: e.target.value }))} />
          </div>
          <Select
            label="Gender"
            value={form.gender}
            onChange={e => setForm(f => ({ ...f, gender: e.target.value }))}
            options={GENDER_OPTIONS}
            placeholder="Select gender"
          />

          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide pt-1">Guardian / Parent</p>
          <Input label="Guardian Name" value={form.guardian_name} onChange={e => setForm(f => ({ ...f, guardian_name: e.target.value }))} placeholder="Parent or guardian full name" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Guardian Phone" value={form.guardian_phone} onChange={e => setForm(f => ({ ...f, guardian_phone: e.target.value }))} placeholder="+91 9000000000" />
            <Input label="Guardian Email" type="email" value={form.guardian_email} onChange={e => setForm(f => ({ ...f, guardian_email: e.target.value }))} placeholder="parent@example.com" />
          </div>

          {formError && <p className="text-sm text-red-600">{formError}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? "Save Changes" : "Create Student"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Student"
        message={`Delete student "${deleteTarget ? getUserName(deleteTarget.user_id) : ""}"? Records are soft-deleted and history is preserved.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
