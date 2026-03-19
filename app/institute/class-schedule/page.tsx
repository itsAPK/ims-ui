"use client";

import { Clock, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Modal from "@/components/ui/Modal";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import type {
  Batch,
  ClassSchedule,
  ClassScheduleCreate,
  DayOfWeek,
  Division,
  DivisionSubject,
  PaginatedResponse,
  Semester,
  Subject,
} from "@/lib/types";

const DAYS: { value: DayOfWeek; label: string }[] = [
  { value: "monday", label: "Monday" },
  { value: "tuesday", label: "Tuesday" },
  { value: "wednesday", label: "Wednesday" },
  { value: "thursday", label: "Thursday" },
  { value: "friday", label: "Friday" },
  { value: "saturday", label: "Saturday" },
  { value: "sunday", label: "Sunday" },
];

const DAY_ORDER: Record<DayOfWeek, number> = {
  monday: 0, tuesday: 1, wednesday: 2, thursday: 3,
  friday: 4, saturday: 5, sunday: 6,
};

function fmt(time: string) {
  // "09:00:00" → "09:00 AM"
  const [h, m] = time.split(":");
  const hour = parseInt(h);
  const ampm = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 || 12;
  return `${h12}:${m} ${ampm}`;
}

const EMPTY_FORM: ClassScheduleCreate = {
  division_id: 0,
  subject_id: 0,
  staff_id: null,
  semester_id: 0,
  batch_id: null,
  day_of_week: "monday",
  start_time: "09:00",
  end_time: "10:00",
  room_number: "",
  is_active: true,
};

export default function ClassSchedulePage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [divisionSubjects, setDivisionSubjects] = useState<DivisionSubject[]>([]);
  const [schedules, setSchedules] = useState<ClassSchedule[]>([]);

  const [filterBatch, setFilterBatch] = useState("");
  const [filterDivision, setFilterDivision] = useState("");

  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ClassSchedule | null>(null);
  const [form, setForm] = useState<ClassScheduleCreate>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ClassSchedule | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get<PaginatedResponse<Batch>>("/api/batches?limit=200"),
      api.get<PaginatedResponse<Subject>>("/api/subjects?limit=200"),
    ]).then(([b, s]) => {
      setBatches(b.items.filter(x => x.is_active));
      setSubjects(s.items);
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!filterBatch) { setDivisions([]); setFilterDivision(""); return; }
    const batch = batches.find(b => b.id === Number(filterBatch));
    if (!batch?.current_semester_id) { setDivisions([]); return; }
    api.get<PaginatedResponse<Division>>(
      `/api/divisions?semester_id=${batch.current_semester_id}&limit=100`
    ).then(r => setDivisions(r.items)).catch(() => undefined);
    setFilterDivision("");
  }, [filterBatch, batches]);

  useEffect(() => {
    if (!filterDivision) { setSchedules([]); setDivisionSubjects([]); return; }
    fetchSchedules();
    api.get<PaginatedResponse<DivisionSubject>>(
      `/api/division-subjects?division_id=${filterDivision}&limit=200`
    ).then(r => setDivisionSubjects(r.items)).catch(() => undefined);
  }, [filterDivision]); // eslint-disable-line react-hooks/exhaustive-deps

  async function fetchSchedules() {
    if (!filterDivision) return;
    setLoading(true);
    try {
      const data = await api.get<PaginatedResponse<ClassSchedule>>(
        `/api/class-schedules?division_id=${filterDivision}&limit=200`
      );
      setSchedules(data.items);
    } catch { setSchedules([]); } finally { setLoading(false); }
  }

  function openAdd() {
    const batch = batches.find(b => b.id === Number(filterBatch));
    setEditTarget(null);
    setForm({
      ...EMPTY_FORM,
      division_id: Number(filterDivision),
      semester_id: batch?.current_semester_id ?? 0,
      batch_id: batch?.id ?? null,
    });
    setModalOpen(true);
  }

  function openEdit(s: ClassSchedule) {
    setEditTarget(s);
    setForm({
      division_id: s.division_id,
      subject_id: s.subject_id,
      staff_id: s.staff_id,
      semester_id: s.semester_id,
      batch_id: s.batch_id,
      day_of_week: s.day_of_week as DayOfWeek,
      start_time: s.start_time.slice(0, 5),
      end_time: s.end_time.slice(0, 5),
      room_number: s.room_number ?? "",
      is_active: s.is_active,
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, room_number: form.room_number || null };
      if (editTarget) {
        await api.patch(`/api/class-schedules/${editTarget.id}`, {
          staff_id: payload.staff_id,
          day_of_week: payload.day_of_week,
          start_time: payload.start_time,
          end_time: payload.end_time,
          room_number: payload.room_number,
          is_active: payload.is_active,
        });
      } else {
        await api.post("/api/class-schedules", payload);
      }
      setModalOpen(false);
      fetchSchedules();
    } catch { /* silent */ } finally { setSaving(false); }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/class-schedules/${deleteTarget.id}`);
      setDeleteTarget(null);
      fetchSchedules();
    } catch { /* silent */ } finally { setDeleting(false); }
  }

  const subjectMap = Object.fromEntries(subjects.map(s => [s.id, s]));
  const divSubjectIds = new Set(divisionSubjects.map(ds => ds.subject_id));
  const availableSubjects = subjects.filter(s => divSubjectIds.has(s.id));

  // Group schedules by day
  const byDay = DAYS.map(d => ({
    ...d,
    slots: schedules
      .filter(s => s.day_of_week === d.value)
      .sort((a, b) => a.start_time.localeCompare(b.start_time)),
  })).filter(d => d.slots.length > 0);

  const selectedDivision = divisions.find(d => d.id === Number(filterDivision));

  return (
    <div>
      <Header title="Class Schedule" />
      <div className="p-6 space-y-5">
        {/* Filters */}
        <div className="rounded-2xl bg-white shadow-sm ring-1 ring-gray-100 p-5">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-500">Batch</label>
              <select
                value={filterBatch}
                onChange={e => setFilterBatch(e.target.value)}
                className="h-9 rounded-lg border border-gray-200 px-3 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">Select batch</option>
                {batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-500">Division</label>
              <select
                value={filterDivision}
                onChange={e => setFilterDivision(e.target.value)}
                disabled={!filterBatch || divisions.length === 0}
                className="h-9 rounded-lg border border-gray-200 px-3 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50"
              >
                <option value="">Select division</option>
                {divisions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            {filterDivision && (
              <Button onClick={openAdd} size="sm">
                <Plus className="h-4 w-4 mr-1" /> Add Slot
              </Button>
            )}
          </div>
        </div>

        {/* Timetable */}
        {!filterDivision ? (
          <div className="flex flex-col items-center gap-2 py-20 text-gray-300">
            <Clock className="h-12 w-12" />
            <p className="text-sm">Select a batch and division to view the schedule.</p>
          </div>
        ) : loading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : schedules.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-gray-400">
            <Clock className="h-10 w-10" />
            <p className="text-sm">No schedule for {selectedDivision?.name} yet.</p>
            <Button onClick={openAdd} size="sm"><Plus className="h-4 w-4 mr-1" /> Add First Slot</Button>
          </div>
        ) : (
          <div className="space-y-4">
            {byDay.map(day => (
              <div key={day.value} className="rounded-2xl bg-white shadow-sm ring-1 ring-gray-100 overflow-hidden">
                <div className="px-5 py-3 bg-gray-50 border-b border-gray-100">
                  <h3 className="text-sm font-semibold text-gray-700 capitalize">{day.label}</h3>
                </div>
                <div className="divide-y divide-gray-50">
                  {day.slots.map(slot => {
                    const sub = subjectMap[slot.subject_id];
                    return (
                      <div key={slot.id} className="flex items-center gap-4 px-5 py-3">
                        <div className="w-28 flex-shrink-0">
                          <p className="text-xs font-medium text-gray-700">{fmt(slot.start_time)}</p>
                          <p className="text-xs text-gray-400">{fmt(slot.end_time)}</p>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">{sub?.name ?? `Subject #${slot.subject_id}`}</p>
                          <p className="text-xs text-gray-400">
                            {sub?.code && <span className="font-mono mr-2">{sub.code}</span>}
                            {slot.room_number && <span>Room {slot.room_number}</span>}
                          </p>
                        </div>
                        <span className={`text-xs px-2 py-0.5 rounded font-medium ${slot.is_active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-400"}`}>
                          {slot.is_active ? "Active" : "Inactive"}
                        </span>
                        <div className="flex gap-1 flex-shrink-0">
                          <button onClick={() => openEdit(slot)} className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"><Pencil className="h-3.5 w-3.5" /></button>
                          <button onClick={() => setDeleteTarget(slot)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editTarget ? "Edit Schedule Slot" : "Add Schedule Slot"}>
        <form onSubmit={handleSave} className="space-y-4">
          {!editTarget && (
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-600">Subject</label>
              <select
                required
                value={form.subject_id || ""}
                onChange={e => setForm(f => ({ ...f, subject_id: Number(e.target.value) }))}
                className="h-9 rounded-lg border border-gray-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">Select subject…</option>
                {availableSubjects.map(s => (
                  <option key={s.id} value={s.id}>{s.name}{s.code ? ` (${s.code})` : ""}</option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-600">Day</label>
              <select
                value={form.day_of_week}
                onChange={e => setForm(f => ({ ...f, day_of_week: e.target.value as DayOfWeek }))}
                className="h-9 rounded-lg border border-gray-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {DAYS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-600">Room</label>
              <input
                type="text"
                placeholder="e.g. 101"
                value={form.room_number ?? ""}
                onChange={e => setForm(f => ({ ...f, room_number: e.target.value }))}
                className="h-9 rounded-lg border border-gray-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-600">Start Time</label>
              <input
                type="time"
                required
                value={form.start_time}
                onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))}
                className="h-9 rounded-lg border border-gray-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-600">End Time</label>
              <input
                type="time"
                required
                value={form.end_time}
                onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))}
                className="h-9 rounded-lg border border-gray-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))}
              className="rounded"
            />
            <span className="text-sm text-gray-600">Active</span>
          </label>
          <div className="flex justify-end gap-3 pt-1">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editTarget ? "Save Changes" : "Add Slot"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Schedule Slot"
        message={`Delete this ${deleteTarget?.day_of_week} slot for ${subjectMap[deleteTarget?.subject_id ?? 0]?.name ?? "this subject"}?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </div>
  );
}
