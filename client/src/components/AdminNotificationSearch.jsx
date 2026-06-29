import React, { useMemo } from "react";

// A compact, reusable search/filter bar for the admin notifications page.
// Expects controlled values + onChange handlers from parent.
export default function AdminNotificationSearch({
  employees = [],
  projects = [],
  employeeId,
  onEmployeeId,
  projectId,
  onProjectId,
  statusFilter,
  onStatusFilter,
  query,
  onQuery,
  onClear,
}) {
  const status = useMemo(() => {
    // statusFilter: "all" | "unread" | "read"
    if (statusFilter === "unread") return { label: "Unread", unreadOnly: true };
    if (statusFilter === "read") return { label: "Read", readOnly: true };
    return { label: "All", unreadOnly: false, readOnly: false };
  }, [statusFilter]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
      <div className="flex flex-col md:flex-row md:items-end gap-3">
        {/* Single input section (requested) */}
        <div className="flex-1">
          <label className="text-[11px] font-bold text-slate-400">Search</label>
          <input
            value={query}
            onChange={(e) => onQuery?.(e.target.value)}
            placeholder="title / message / type"
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/30"
          />
        </div>

        <div className="md:pb-1">
          <button
            onClick={onClear}
            className="mt-0 w-full md:w-auto px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200 hover:bg-slate-100 transition"
          >
            Clear
          </button>
        </div>
      </div>


      <p className="text-[11px] text-slate-500">
        Filter is active: <span className="font-semibold">{status.label}</span>
      </p>
    </div>
  );
}

