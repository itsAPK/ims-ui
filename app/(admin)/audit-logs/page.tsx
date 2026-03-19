"use client";

import { ClipboardList, Eye, X } from "lucide-react";
import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Spinner from "@/components/ui/Spinner";
import { api } from "@/lib/api";
import type { AuditLog, Institute, PaginatedResponse, User } from "@/lib/types";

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
  CREATE_PLAN: "bg-violet-100 text-violet-700",
  UPDATE_PLAN: "bg-blue-100 text-blue-700",
  DELETE_PLAN: "bg-red-100 text-red-700",
  CREATE_INSTITUTE: "bg-violet-100 text-violet-700",
  UPDATE_INSTITUTE: "bg-blue-100 text-blue-700",
  DELETE_INSTITUTE: "bg-red-100 text-red-700",
  CREATE_ROLE: "bg-amber-100 text-amber-700",
  UPDATE_ROLE: "bg-blue-100 text-blue-700",
  DELETE_ROLE: "bg-red-100 text-red-700",
  REVOKE_SESSION: "bg-orange-100 text-orange-700",
};

function actionBadge(action: string) {
  return ACTION_BADGE[action] ?? "bg-gray-100 text-gray-600";
}

function AuditDetailModal({
  previous,
  updated,
  onClose,
}: {
  previous: Record<string, unknown> | null;
  updated: Record<string, unknown> | null;
  onClose: () => void;
}) {
  const hasContent = previous && Object.keys(previous).length > 0 || updated && Object.keys(updated).length > 0;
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
              <pre className="text-xs text-gray-700 whitespace-pre-wrap bg-gray-50 rounded-lg p-3 border border-gray-100">
                {JSON.stringify(previous, null, 2)}
              </pre>
            </div>
          )}
          {updated && Object.keys(updated).length > 0 && (
            <div>
              <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Updated</h3>
              <pre className="text-xs text-gray-700 whitespace-pre-wrap bg-gray-50 rounded-lg p-3 border border-gray-100">
                {JSON.stringify(updated, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const [filterInstitute, setFilterInstitute] = useState("");
  const [filterEntityType, setFilterEntityType] = useState("");
  const [filterAction, setFilterAction] = useState("");

  const [detailModal, setDetailModal] = useState<{ previous: Record<string, unknown> | null; updated: Record<string, unknown> | null } | null>(null);

  async function fetchLogs() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (filterInstitute) params.set("institute_id", filterInstitute);
      if (filterEntityType) params.set("entity_type", filterEntityType);
      if (filterAction) params.set("action", filterAction);

      const res = await api.get<PaginatedResponse<AuditLog>>(`/api/audit-logs?${params}`);
      setLogs(res.items);
      setTotal(res.total);
    } catch { /* silent */ } finally { setLoading(false); }
  }

  useEffect(() => {
    Promise.all([
      api.get<PaginatedResponse<Institute>>("/api/institutes?limit=200"),
      api.get<PaginatedResponse<User>>("/api/users?limit=1000"),
    ]).then(([inst, usr]) => {
      setInstitutes(inst.items);
      setUsers(usr.items);
    }).catch(() => undefined);
  }, []);

  useEffect(() => { fetchLogs(); }, [filterInstitute, filterEntityType, filterAction]);

  function actorName(id: number) {
    const u = users.find(x => x.id === id);
    return u ? `${u.first_name} ${u.last_name}` : `#${id}`;
  }

  function instituteName(id: number | null) {
    if (!id) return <span className="text-gray-300">—</span>;
    return institutes.find(x => x.id === id)?.name ?? `#${id}`;
  }

  return (
    <div>
      <Header title="Audit Logs" />
      <div className="p-6">
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <p className="text-sm text-gray-500">{total} event{total !== 1 ? "s" : ""}</p>
          <select
            value={filterInstitute}
            onChange={e => setFilterInstitute(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All institutes</option>
            {institutes.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
          <select
            value={filterEntityType}
            onChange={e => setFilterEntityType(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All entities</option>
            {["student", "staff", "user", "plan", "institute", "role", "session"].map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select
            value={filterAction}
            onChange={e => setFilterAction(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All actions</option>
            {Object.keys(ACTION_BADGE).map(a => (
              <option key={a} value={a}>{a}</option>
            ))}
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
                  <th className="px-4 py-3 text-left">Institute</th>
                  <th className="px-4 py-3 text-left w-20">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {logs.map(log => (
                  <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{actorName(log.actor_id)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${actionBadge(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                      {log.entity_type}{log.entity_id ? ` #${log.entity_id}` : ""}
                    </td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{instituteName(log.institute_id)}</td>
                    <td className="px-4 py-3">
                      {(log.old_values && Object.keys(log.old_values).length > 0) || (log.new_values && Object.keys(log.new_values).length > 0) ? (
                        <button
                          onClick={() => setDetailModal({ previous: log.old_values ?? null, updated: log.new_values ?? null })}
                          className="inline-flex items-center gap-1.5 text-indigo-600 hover:text-indigo-700 p-1.5 rounded-lg hover:bg-indigo-50 transition-colors"
                          title="View details"
                        >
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
      </div>

      {detailModal && (
        <AuditDetailModal
          previous={detailModal.previous}
          updated={detailModal.updated}
          onClose={() => setDetailModal(null)}
        />
      )}
    </div>
  );
}
