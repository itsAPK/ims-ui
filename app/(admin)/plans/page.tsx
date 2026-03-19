"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Spinner from "@/components/ui/Spinner";
import { api, ApiError } from "@/lib/api";
import type { Plan, PlanCreate, PlanUpdate, PaginatedResponse } from "@/lib/types";

const emptyForm: PlanCreate = {
  name: "",
  max_students: 100,
  max_staff: 10,
  price_per_student: "0.00",
  base_price: "0.00",
  is_active: true,
};

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Plan | null>(null);
  const [form, setForm] = useState<PlanCreate>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Plan | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function fetchPlans() {
    setLoading(true);
    try {
      const data = await api.get<PaginatedResponse<Plan>>("/api/plans?limit=100");
      setPlans(data.items);
      setTotal(data.total);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchPlans();
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setFormError("");
    setFormOpen(true);
  }

  function openEdit(plan: Plan) {
    setEditing(plan);
    setForm({
      name: plan.name,
      max_students: plan.max_students,
      max_staff: plan.max_staff,
      price_per_student: plan.price_per_student,
      base_price: plan.base_price,
      is_active: plan.is_active,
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
        const update: PlanUpdate = { ...form };
        await api.patch<Plan>(`/api/plans/${editing.id}`, update);
      } else {
        await api.post<Plan>("/api/plans", form);
      }
      closeForm();
      fetchPlans();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to save plan");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/plans/${deleteTarget.id}`);
      setDeleteTarget(null);
      fetchPlans();
    } catch {
      // silent
    } finally {
      setDeleting(false);
    }
  }

  function set(field: keyof PlanCreate, value: unknown) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  return (
    <div>
      <Header title="Plans" />
      <div className="p-6">
        {/* Toolbar */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">All Plans</h2>
            <p className="text-sm text-gray-500">{total} plan{total !== 1 ? "s" : ""} total</p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Plan
          </Button>
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        ) : plans.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-gray-200 py-16 text-center">
            <p className="text-gray-400">No plans yet. Create your first plan.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-100">
            <table className="min-w-full divide-y divide-gray-100">
              <thead>
                <tr className="bg-gray-50">
                  {["Name", "Max Students", "Max Staff", "Price/Student", "Base Price", "Status", ""].map((h) => (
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
                {plans.map((plan) => (
                  <tr key={plan.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-4 text-sm font-medium text-gray-900">
                      {plan.name}
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-600">
                      {plan.max_students.toLocaleString()}
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-600">
                      {plan.max_staff.toLocaleString()}
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-600">
                      ${Number(plan.price_per_student).toFixed(2)}
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-600">
                      ${Number(plan.base_price).toFixed(2)}
                    </td>
                    <td className="px-5 py-4">
                      <Badge
                        label={plan.is_active ? "Active" : "Inactive"}
                        variant={plan.is_active ? "green" : "gray"}
                      />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 justify-end">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(plan)}
                          className="p-1.5"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteTarget(plan)}
                          className="p-1.5 text-red-500 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Create / Edit Modal */}
        <Modal
          open={formOpen}
          onClose={closeForm}
          title={editing ? "Edit Plan" : "Create Plan"}
          footer={
            <>
              <Button variant="secondary" onClick={closeForm} disabled={saving}>
                Cancel
              </Button>
              <Button onClick={handleSave} loading={saving}>
                {editing ? "Save changes" : "Create Plan"}
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <Input
              label="Plan name"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              required
              placeholder="e.g. Starter, Pro, Enterprise"
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Max students"
                type="number"
                min={1}
                value={form.max_students}
                onChange={(e) => set("max_students", Number(e.target.value))}
                required
              />
              <Input
                label="Max staff"
                type="number"
                min={1}
                value={form.max_staff}
                onChange={(e) => set("max_staff", Number(e.target.value))}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Price per student ($)"
                type="number"
                min={0}
                step="0.01"
                value={form.price_per_student}
                onChange={(e) => set("price_per_student", e.target.value)}
                required
              />
              <Input
                label="Base price ($)"
                type="number"
                min={0}
                step="0.01"
                value={form.base_price}
                onChange={(e) => set("base_price", e.target.value)}
                required
              />
            </div>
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
          title="Delete Plan"
          message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
          loading={deleting}
        />
      </div>
    </div>
  );
}
