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
import type {
  Institute,
  InstituteCreate,
  InstituteUpdate,
  PaginatedResponse,
  Plan,
} from "@/lib/types";

function toDatetimeLocal(iso: string) {
  return iso.slice(0, 16);
}

function toIso(local: string) {
  return local ? new Date(local).toISOString() : null;
}

const emptyForm: InstituteCreate = {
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

function slugify(v: string) {
  return v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function InstitutesPage() {
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [total, setTotal] = useState(0);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Institute | null>(null);
  const [form, setForm] = useState<InstituteCreate>(emptyForm);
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
    setForm({ ...emptyForm, plan_starts_at: new Date().toISOString().slice(0, 16) });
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

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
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
      closeForm();
      fetchData();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to save institute");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/institutes/${deleteTarget.id}`);
      setDeleteTarget(null);
      fetchData();
    } catch {
      // silent
    } finally {
      setDeleting(false);
    }
  }

  function set(field: keyof InstituteCreate, value: unknown) {
    setForm((f) => {
      const updated = { ...f, [field]: value };
      if (field === "name" && !editing) {
        updated.slug = slugify(String(value));
      }
      return updated;
    });
  }

  const planOptions = plans.map((p) => ({ value: p.id, label: p.name }));

  return (
    <div>
      <Header title="Institutes" />
      <div className="p-6">
        {/* Toolbar */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">All Institutes</h2>
            <p className="text-sm text-gray-500">{total} institute{total !== 1 ? "s" : ""} total</p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Institute
          </Button>
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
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
                {institutes.map((inst) => {
                  const plan = plans.find((p) => p.id === inst.plan_id);
                  return (
                    <tr key={inst.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-gray-900">{inst.name}</p>
                        {inst.email && (
                          <p className="text-xs text-gray-400">{inst.email}</p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-sm font-mono text-gray-500">
                        {inst.slug}
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-600">
                        {plan?.name ?? `#${inst.plan_id}`}
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-600">
                        {new Date(inst.plan_starts_at).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-600">
                        {inst.plan_expires_at
                          ? new Date(inst.plan_expires_at).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="px-5 py-4">
                        <Badge
                          label={inst.is_active ? "Active" : "Inactive"}
                          variant={inst.is_active ? "green" : "gray"}
                        />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 justify-end">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(inst)}
                            className="p-1.5"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(inst)}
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
          title={editing ? "Edit Institute" : "Create Institute"}
          size="lg"
          footer={
            <>
              <Button variant="secondary" onClick={closeForm} disabled={saving}>
                Cancel
              </Button>
              <Button onClick={handleSave} loading={saving}>
                {editing ? "Save changes" : "Create Institute"}
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Institute name"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                required
                placeholder="Sunshine Academy"
              />
              <Input
                label="Slug"
                value={form.slug}
                onChange={(e) => set("slug", e.target.value)}
                required
                placeholder="sunshine-academy"
                disabled={!!editing}
              />
            </div>

            <Select
              label="Plan"
              value={form.plan_id || ""}
              onChange={(e) => set("plan_id", Number(e.target.value))}
              options={planOptions}
              placeholder="Select a plan"
              required
            />

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Plan starts at"
                type="datetime-local"
                value={form.plan_starts_at}
                onChange={(e) => set("plan_starts_at", e.target.value)}
                required
              />
              <Input
                label="Plan expires at"
                type="datetime-local"
                value={form.plan_expires_at ?? ""}
                onChange={(e) => set("plan_expires_at", e.target.value || null)}
              />
            </div>

            <Input
              label="Address"
              value={form.address ?? ""}
              onChange={(e) => set("address", e.target.value)}
              placeholder="123 Main St, City"
            />

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Phone"
                type="tel"
                value={form.phone ?? ""}
                onChange={(e) => set("phone", e.target.value)}
                placeholder="+1 555 0000"
              />
              <Input
                label="Email"
                type="email"
                value={form.email ?? ""}
                onChange={(e) => set("email", e.target.value)}
                placeholder="info@institute.com"
              />
            </div>

            <Input
              label="Logo URL"
              type="url"
              value={form.logo_url ?? ""}
              onChange={(e) => set("logo_url", e.target.value)}
              placeholder="https://..."
            />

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
          title="Delete Institute"
          message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
          loading={deleting}
        />
      </div>
    </div>
  );
}
