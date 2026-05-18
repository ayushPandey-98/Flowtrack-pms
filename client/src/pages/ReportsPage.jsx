import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { API } from "../services/api";
import Icons from "../components/Icons";
import { BugDetailModal } from "../components/BugComponents";


// ── Donut chart ───────────────────────────────────────────────────────────────
function Donut({ value, total, label, size = 80, stroke = "#00a21d" }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  const r = size * 0.4;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="#f1f5f9"
          strokeWidth={size * 0.1}
        />
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth={size * 0.1}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${cx} ${cy})`}
          style={{ transition: "stroke-dashoffset 0.7s ease" }}
        />
        <text
          x={cx}
          y={cy + 4}
          textAnchor="middle"
          fontSize={size * 0.16}
          fontWeight="700"
          fill="#0f172a"
        >
          {pct}%
        </text>
      </svg>
      {label && <p className="text-[10px] text-slate-400 mt-1">{label}</p>}
    </div>
  );
}

// ── Horizontal bar ────────────────────────────────────────────────────────────
function HBar({ label, value, total, color, sub }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-[11px] text-slate-600">{label}</span>
        <div className="flex items-center gap-2">
          {sub && <span className="text-[10px] text-slate-400">{sub}</span>}
          <span className="text-[11px] font-bold text-slate-800">{value}</span>
        </div>
      </div>
      <div className="w-full bg-slate-100 rounded-full h-1.5">
        <div
          className="h-1.5 rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

// ── Vertical bar chart ────────────────────────────────────────────────────────
function VBar({ data, height = 80 }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex items-end gap-2" style={{ height }}>
      {data.map((d, i) => (
        <div key={i} className="flex flex-col items-center gap-1 flex-1">
          <span className="text-[9px] font-bold text-slate-600">{d.value}</span>
          <div
            className="w-full rounded-t transition-all duration-700"
            style={{
              height: `${Math.max((d.value / max) * (height - 20), d.value > 0 ? 4 : 0)}px`,
              backgroundColor: d.color,
            }}
          />
          <span className="text-[9px] text-slate-400 text-center leading-tight">
            {d.label}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, Icon, dark, warn, ok }) {
  return (
    <div
      className={`rounded-xl p-4 border shadow-sm ${dark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}
    >
      <div className="flex items-center justify-between mb-2">
        <p
          className={`text-[10px] font-bold uppercase tracking-widest ${dark ? "text-slate-400" : "text-slate-500"}`}
        >
          {label}
        </p>
        {Icon && (
          <div
            className={`w-6 h-6 rounded flex items-center justify-center ${dark ? "bg-slate-700 text-slate-300" : warn ? "bg-red-50 text-red-500" : ok ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"}`}
          >
            <Icon />
          </div>
        )}
      </div>
      <p
        className={`text-2xl font-bold ${dark ? "text-white" : warn ? "text-red-600" : ok ? "text-emerald-600" : "text-slate-900"}`}
      >
        {value}
      </p>
      {sub && (
        <p
          className={`text-[10px] mt-0.5 ${dark ? "text-slate-400" : "text-slate-400"}`}
        >
          {sub}
        </p>
      )}
    </div>
  );
}

// ── Badge ─────────────────────────────────────────────────────────────────────
function Badge({ label, variant }) {
  const s = {
    done: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    progress: "bg-blue-50 text-blue-700 border border-blue-200",
    todo: "bg-slate-50 text-slate-600 border border-slate-200",
    high: "bg-red-50 text-red-700 border border-red-200",
    medium: "bg-amber-50 text-amber-700 border border-amber-200",
    low: "bg-green-50 text-green-700 border border-green-200",
    active: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    planning: "bg-violet-50 text-violet-700 border border-violet-200",
    completed: "bg-slate-100 text-slate-600 border border-slate-200",
    default: "bg-slate-50 text-slate-600 border border-slate-200",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold ${s[variant] || s.default}`}
    >
      {label}
    </span>
  );
}

function statusVariant(s) {
  return (
    {
      DONE: "done",
      IN_PROGRESS: "progress",
      TODO: "todo",
      QA_TESTING: "todo",
      Active: "active",
      Planning: "planning",
      Completed: "completed",
    }[s] || "default"
  );
}
function priorityVariant(p) {
  return { High: "high", Medium: "medium", Low: "low" }[p] || "default";
}

// ── Section wrapper ───────────────────────────────────────────────────────────
function Section({ title, subtitle, icon: Icon, action, children }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-slate-50">
        <div className="flex items-center gap-2.5">
          {Icon && (
            <div className="w-7 h-7 bg-slate-900 rounded-lg flex items-center justify-center text-white">
              <Icon />
            </div>
          )}
          <div>
            <p className="text-sm font-bold text-slate-800">{title}</p>
            {subtitle && (
              <p className="text-[10px] text-slate-400 mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

// ── Compute metrics from tasks ────────────────────────────────────────────────
function computeTaskMetrics(tasks = []) {
  const now = new Date(new Date().toDateString());
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === "DONE").length;
  const inProgress = tasks.filter((t) => t.status === "IN_PROGRESS").length;
  const todo = tasks.filter((t) => t.status === "TODO").length;
  const qa = tasks.filter((t) => t.status === "QA_TESTING").length;
  const overdue = tasks.filter((t) => {
    if (!t.dueDate) return false;
    return (
      new Date(new Date(t.dueDate).toDateString()) < now && t.status !== "DONE"
    );
  }).length;
  const highPri = tasks.filter((t) => t.priority === "High").length;
  const medPri = tasks.filter((t) => t.priority === "Medium").length;
  const lowPri = tasks.filter((t) => t.priority === "Low").length;
  const rate = total > 0 ? Math.round((done / total) * 100) : 0;
  return {
    total,
    done,
    inProgress,
    todo,
    qa,
    overdue,
    highPri,
    medPri,
    lowPri,
    rate,
  };
}

// ── Developer / Employee report ───────────────────────────────────────────────
function DeveloperReport({ tasks = [], projects = [], bugs = [], userName }) {
  const m = computeTaskMetrics(tasks);
  const [sortBy, setSortBy] = useState("name");

  const sortedProjects = [...projects].sort((a, b) => {
    if (sortBy === "name") return a.name.localeCompare(b.name);
    if (sortBy === "status")
      return (a.status || "").localeCompare(b.status || "");
    if (sortBy === "priority")
      return (a.priority || "").localeCompare(b.priority || "");
    return 0;
  });

  return (
    <div className="space-y-4">
      {/* Stat strip */}
      <div className="grid grid-cols-4 gap-3">
        <StatCard
          label="Total Tasks"
          value={m.total}
          sub={`${m.rate}% done`}
          Icon={Icons.Tasks}
          dark
        />
        <StatCard
          label="Completed"
          value={m.done}
          sub="tasks finished"
          Icon={Icons.Check}
          ok
        />
        <StatCard
          label="In Progress"
          value={m.inProgress}
          sub="actively working"
          Icon={Icons.TrendUp}
        />
        <StatCard
          label="Overdue"
          value={m.overdue}
          sub="past due date"
          Icon={Icons.Alert}
          warn={m.overdue > 0}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-3 gap-4">
        {/* Completion donut */}
        <Section
          title="Completion Rate"
          subtitle="Overall task progress"
          icon={Icons.BarChart}
        >
          <div className="flex items-center gap-4">
            <Donut value={m.done} total={m.total} label="done" />
            <div className="space-y-2 flex-1">
              {[
                { label: "Done", val: m.done, color: "#0f172a" },
                { label: "In Progress", val: m.inProgress, color: "#3b82f6" },
                { label: "QA Testing", val: m.qa, color: "#7c3aed" },
                { label: "Todo", val: m.todo, color: "#cbd5e1" },
                { label: "Overdue", val: m.overdue, color: "#ef4444" },
              ].map((d, i) => (
                <div key={i} className="flex items-center gap-1.5 text-[11px]">
                  <div
                    className="w-2 h-2 rounded-sm shrink-0"
                    style={{ backgroundColor: d.color }}
                  />
                  <span className="text-slate-500">{d.label}</span>
                  <span className="ml-auto font-bold text-slate-700">
                    {d.val}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Section>

        {/* Status bars */}
        <Section
          title="By Status"
          subtitle="Distribution across statuses"
          icon={Icons.Tasks}
        >
          <div className="space-y-3">
            <HBar
              label="Done"
              value={m.done}
              total={m.total}
              color="#0f172a"
              sub={`${m.total > 0 ? Math.round((m.done / m.total) * 100) : 0}%`}
            />
            <HBar
              label="In Progress"
              value={m.inProgress}
              total={m.total}
              color="#3b82f6"
              sub={`${m.total > 0 ? Math.round((m.inProgress / m.total) * 100) : 0}%`}
            />
            <HBar
              label="QA Testing"
              value={m.qa}
              total={m.total}
              color="#7c3aed"
              sub={`${m.total > 0 ? Math.round((m.qa / m.total) * 100) : 0}%`}
            />
            <HBar
              label="Todo"
              value={m.todo}
              total={m.total}
              color="#94a3b8"
              sub={`${m.total > 0 ? Math.round((m.todo / m.total) * 100) : 0}%`}
            />
            <HBar
              label="Overdue"
              value={m.overdue}
              total={m.total}
              color="#ef4444"
              sub={`${m.total > 0 ? Math.round((m.overdue / m.total) * 100) : 0}%`}
            />
          </div>
        </Section>

        {/* Priority bars */}
        <Section
          title="By Priority"
          subtitle="Task urgency breakdown"
          icon={Icons.Alert}
        >
          <VBar
            height={120}
            data={[
              { label: "High", value: m.highPri, color: "#dc2626" },
              { label: "Medium", value: m.medPri, color: "#f59e0b" },
              { label: "Low", value: m.lowPri, color: "#94a3b8" },
            ]}
          />
          <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
            <HBar
              label="High"
              value={m.highPri}
              total={m.total}
              color="#dc2626"
            />
            <HBar
              label="Medium"
              value={m.medPri}
              total={m.total}
              color="#f59e0b"
            />
            <HBar
              label="Low"
              value={m.lowPri}
              total={m.total}
              color="#94a3b8"
            />
          </div>
        </Section>
      </div>

      {/* Bug summary (if bugs provided) */}
      {bugs.length > 0 && (
        <Section
          title="Bug Reports"
          subtitle={`${bugs.length} total bugs reported`}
          icon={Icons.Bug}
        >
          <div className="grid grid-cols-4 gap-3 mb-4">
            {[
              { label: "Total", v: bugs.length, color: "#0f172a" },
              {
                label: "Open",
                v: bugs.filter((b) => b.status === "OPEN").length,
                color: "#dc2626",
              },
              {
                label: "In Progress",
                v: bugs.filter((b) => b.status === "IN_PROGRESS").length,
                color: "#3b82f6",
              },
              {
                label: "Resolved",
                v: bugs.filter((b) => b.status === "RESOLVED").length,
                color: "#059669",
              },
            ].map((d, i) => (
              <div
                key={i}
                className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center"
              >
                <p className="text-xl font-bold" style={{ color: d.color }}>
                  {d.v}
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">{d.label}</p>
              </div>
            ))}
          </div>
          <div className="space-y-2.5">
            {[
              { label: "Critical", color: "#dc2626", sev: "CRITICAL" },
              { label: "High", color: "#ea580c", sev: "HIGH" },
              { label: "Medium", color: "#f59e0b", sev: "MEDIUM" },
              { label: "Low", color: "#22c55e", sev: "LOW" },
            ].map((row) => {
              const cnt = bugs.filter((b) => b.severity === row.sev).length;
              return (
                <HBar
                  key={row.sev}
                  label={row.label}
                  value={cnt}
                  total={bugs.length}
                  color={row.color}
                />
              );
            })}
          </div>
        </Section>
      )}

      {/* Project overview */}
      <Section
        title="Project Overview"
        subtitle="Progress per project"
        icon={Icons.Folder}
        action={
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="border border-slate-200 bg-white px-2.5 py-1.5 pr-7 rounded-lg text-[11px] text-slate-600 font-semibold focus:outline-none appearance-none"
            >
              <option value="name">Sort: Name</option>
              <option value="status">Sort: Status</option>
              <option value="priority">Sort: Priority</option>
            </select>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
              <Icons.ChevronDown />
            </div>
          </div>
        }
      >
        {projects.length === 0 ? (
          <p className="text-xs text-slate-400">No projects assigned.</p>
        ) : (
          <div className="space-y-3">
            {sortedProjects.map((p) => {
              const pt = tasks.filter(
                (t) =>
                  (typeof t.projectId === "object"
                    ? t.projectId?._id
                    : t.projectId) === p._id,
              );
              const done = pt.filter((t) => t.status === "DONE").length;
              const pct =
                pt.length > 0 ? Math.round((done / pt.length) * 100) : 0;
              return (
                <div key={p._id} className="flex items-center gap-4">
                  <div
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{
                      backgroundColor:
                        p.status === "Active"
                          ? "#059669"
                          : p.status === "Planning"
                            ? "#7c3aed"
                            : "#94a3b8",
                    }}
                  />
                  <p className="text-xs font-medium text-slate-700 w-36 truncate">
                    {p.name}
                  </p>
                  <div className="flex-1 bg-slate-100 rounded-full h-1.5">
                    <div
                      className="h-1.5 rounded-full bg-slate-900 transition-all duration-700"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-slate-600 w-8 text-right">
                    {pct}%
                  </span>
                  <span className="text-[10px] text-slate-400 w-12">
                    {done}/{pt.length} tasks
                  </span>
                  <Badge label={p.status} variant={statusVariant(p.status)} />
                  <Badge
                    label={p.priority}
                    variant={priorityVariant(p.priority)}
                  />
                </div>
              );
            })}
          </div>
        )}
      </Section>
    </div>
  );
}

// ── QA Report ─────────────────────────────────────────────────────────────────
function QAReport({ tasks = [], bugs = [], projects = [] }) {
  const m = computeTaskMetrics(tasks);
  const bugCounts = {
    total: bugs.length,
    open: bugs.filter((b) => b.status === "OPEN").length,
    progress: bugs.filter((b) => b.status === "IN_PROGRESS").length,
    resolved: bugs.filter((b) => b.status === "RESOLVED").length,
    wontFix: bugs.filter((b) => b.status === "WONT_FIX").length,
  };

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        <StatCard
          label="My Tasks"
          value={m.total}
          sub={`${m.rate}% done`}
          Icon={Icons.Tasks}
          dark
        />
        <StatCard
          label="Bugs Reported"
          value={bugCounts.total}
          sub="all time"
          Icon={Icons.Bug}
        />
        <StatCard
          label="Open Bugs"
          value={bugCounts.open}
          sub="need attention"
          Icon={Icons.Alert}
          warn={bugCounts.open > 0}
        />
        <StatCard
          label="Resolved"
          value={bugCounts.resolved}
          sub="bugs fixed"
          Icon={Icons.Check}
          ok
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Task progress */}
        <Section
          title="QA Task Progress"
          subtitle="Personal task breakdown"
          icon={Icons.Tasks}
        >
          <div className="flex items-start gap-5 mb-4">
            <Donut value={m.done} total={m.total} size={88} />
            <div className="flex-1 space-y-2.5">
              <HBar
                label="Done"
                value={m.done}
                total={m.total}
                color="#0f172a"
              />
              <HBar
                label="In Progress"
                value={m.inProgress}
                total={m.total}
                color="#3b82f6"
              />
              <HBar
                label="QA Testing"
                value={m.qa}
                total={m.total}
                color="#7c3aed"
              />
              <HBar
                label="Todo"
                value={m.todo}
                total={m.total}
                color="#94a3b8"
              />
              <HBar
                label="Overdue"
                value={m.overdue}
                total={m.total}
                color="#ef4444"
              />
            </div>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center gap-2">
            <Icons.TrendUp />
            <span className="text-xs font-semibold text-emerald-700">
              {m.rate}% completion rate
            </span>
          </div>
        </Section>

        {/* Bug breakdown */}
        <Section
          title="Bug Report Summary"
          subtitle="Status and severity breakdown"
          icon={Icons.Bug}
        >
          <div className="space-y-2.5 mb-4">
            <HBar
              label="Open"
              value={bugCounts.open}
              total={bugCounts.total}
              color="#dc2626"
            />
            <HBar
              label="In Progress"
              value={bugCounts.progress}
              total={bugCounts.total}
              color="#3b82f6"
            />
            <HBar
              label="Resolved"
              value={bugCounts.resolved}
              total={bugCounts.total}
              color="#059669"
            />
            <HBar
              label="Won't Fix"
              value={bugCounts.wontFix}
              total={bugCounts.total}
              color="#94a3b8"
            />
          </div>
          <div className="border-t border-slate-100 pt-3 space-y-2">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
              Severity
            </p>
            {[
              { label: "Critical", sev: "CRITICAL", color: "#dc2626" },
              { label: "High", sev: "HIGH", color: "#ea580c" },
              { label: "Medium", sev: "MEDIUM", color: "#f59e0b" },
              { label: "Low", sev: "LOW", color: "#22c55e" },
            ].map((row) => (
              <HBar
                key={row.sev}
                label={row.label}
                value={bugs.filter((b) => b.severity === row.sev).length}
                total={bugCounts.total}
                color={row.color}
              />
            ))}
          </div>
        </Section>
      </div>

      {/* Project overview */}
      <Section
        title="Project Progress"
        subtitle="Task completion per project"
        icon={Icons.Folder}
      >
        {projects.length === 0 ? (
          <p className="text-xs text-slate-400">No projects assigned.</p>
        ) : (
          <div className="space-y-3">
            {projects.map((p) => {
              const pt = tasks.filter(
                (t) =>
                  (typeof t.projectId === "object"
                    ? t.projectId?._id
                    : t.projectId) === p._id,
              );
              const done = pt.filter((t) => t.status === "DONE").length;
              const pct =
                pt.length > 0 ? Math.round((done / pt.length) * 100) : 0;
              return (
                <div key={p._id} className="flex items-center gap-4">
                  <p className="text-xs font-medium text-slate-700 w-36 truncate">
                    {p.name}
                  </p>
                  <div className="flex-1 bg-slate-100 rounded-full h-1.5">
                    <div
                      className="h-1.5 rounded-full bg-slate-900 transition-all duration-700"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-slate-600 w-8 text-right">
                    {pct}%
                  </span>
                  <Badge label={p.status} variant={statusVariant(p.status)} />
                </div>
              );
            })}
          </div>
        )}
      </Section>
    </div>
  );
}

// ── Admin Report ──────────────────────────────────────────────────────────────
function AdminReport({
  allTasks = [],
  allBugs = [],
  allProjects = [],
  allUsers = [],
}) {
  // Normalize IDs so we can match records even when backend returns:
  // - populated objects (e.g. { _id })
  // - plain id strings
  // - alternative key names
  const toId = (v) => {
    if (!v) return null;
    if (typeof v === "string") return v;
    if (typeof v === "object") {
      if (typeof v._id === "string") return v._id;
      if (typeof v.id === "string") return v.id;
    }
    return null;
  };

  const getTaskAssigneeId = (t) => {
    const candidates = [
      t?.assignee,
      t?.assignedTo,
      t?.assigneeId,
      t?.assignedToId,
      t?.developerId,
      t?.owner,
    ];

    for (const c of candidates) {
      const id = toId(c);
      if (id) return id;
    }

    // Some backends might store assignee as `assignee` but inside an array or other shapes
    // Fall back to common alternatives if present.
    const fallback = toId(t?.assignees?.[0] ?? t?.members?.[0]);
    return fallback || null;
  };

  const getBugReporterId = (b) => {
    const candidates = [
      b?.reportedBy,
      b?.reporter,
      b?.reportedById,
      b?.reporterId,
    ];

    for (const c of candidates) {
      const id = toId(c);
      if (id) return id;
    }

    return null;
  };

  const getProjectTeamMemberIds = (p) => {
    const arr = p?.teamMembers ?? p?.members ?? p?.team ?? [];
    if (!Array.isArray(arr)) return [];
    return arr.map((m) => toId(m)).filter(Boolean);
  };

  const [empSearch, setEmpSearch] = useState("");
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [filterRole, setFilterRole] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [sortBy, setSortBy] = useState("name");

  // Keep for future filters (currently not used in UI beyond state)
  void filterStatus;

  const employees = allUsers.filter((u) =>
    ["DEVELOPER", "QA", "EMPLOYEE"].includes(u.role),
  );

  const filteredEmps = employees
    .filter((e) => {
      if (filterRole !== "ALL" && e.role !== filterRole) return false;
      if (
        empSearch &&
        !e.name.toLowerCase().includes(empSearch.toLowerCase()) &&
        !e.email?.toLowerCase().includes(empSearch.toLowerCase())
      )
        return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "role") return a.role.localeCompare(b.role);
      if (sortBy === "tasks") {
        const aTasks = allTasks.filter((t) => {
          const aid =
            typeof (t.assignee || t.assignedTo) === "object"
              ? (t.assignee || t.assignedTo)?._id
              : t.assignee || t.assignedTo;
          return aid === a._id;
        }).length;
        const bTasks = allTasks.filter((t) => {
          const bid =
            typeof (t.assignee || t.assignedTo) === "object"
              ? (t.assignee || t.assignedTo)?._id
              : t.assignee || t.assignedTo;
          return bid === b._id;
        }).length;
        return bTasks - aTasks;
      }
      return 0;
    });

  // Global metrics
  const gm = computeTaskMetrics(allTasks);
  const bugCounts = {
    total: allBugs.length,
    open: allBugs.filter((b) => b.status === "OPEN").length,
    resolved: allBugs.filter((b) => b.status === "RESOLVED").length,
    critical: allBugs.filter((b) => b.severity === "CRITICAL").length,
  };

  const empTasks = selectedEmp
    ? allTasks.filter((t) => getTaskAssigneeId(t) === selectedEmp._id)
    : [];
  const empBugs = selectedEmp
    ? allBugs.filter((b) => {
        const rid =
          typeof b.reportedBy === "object" ? b.reportedBy?._id : b.reportedBy;
        return rid === selectedEmp._id;
      })
    : [];
  const empProjects = selectedEmp
    ? allProjects.filter((p) =>
        (p.teamMembers || []).some(
          (m) => (typeof m === "object" ? m._id : m) === selectedEmp._id,
        ),
      )
    : [];
  const empM = computeTaskMetrics(empTasks);

  // Filter tasks for project filter
  const filteredTasks =
    filterStatus === "ALL"
      ? allTasks
      : allTasks.filter((t) => t.status === filterStatus);

  return (
    <div className="space-y-4">
      {/* Global overview */}
      <div className="grid grid-cols-4 gap-3">
        <StatCard
          label="Total Tasks"
          value={gm.total}
          sub={`${gm.rate}% done`}
          Icon={Icons.Tasks}
          dark
        />
        <StatCard
          label="Total Projects"
          value={allProjects.length}
          sub={`${allProjects.filter((p) => p.status === "Active").length} active`}
          Icon={Icons.Folder}
        />
        <StatCard
          label="Bug Reports"
          value={bugCounts.total}
          sub={`${bugCounts.open} open`}
          Icon={Icons.Bug}
          warn={bugCounts.open > 0}
        />
        <StatCard
          label="Team Members"
          value={employees.length}
          sub={`${allUsers.length} total users`}
          Icon={Icons.Users}
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Task status chart */}
        <Section
          title="Task Overview"
          subtitle="System-wide status"
          icon={Icons.BarChart}
        >
          <div className="flex justify-center mb-3">
            <Donut   value={gm.done} total={gm.total} size={88} />
          </div>
          <div className="space-y-2">
            <HBar
              label="Done"
              value={gm.done}
              total={gm.total}
              color="#059669"
            />
            <HBar
              label="In Progress"
              value={gm.inProgress}
              total={gm.total}
              color="#3b82f6"
            />
            <HBar
              label="QA Testing"
              value={gm.qa}
              total={gm.total}
              color="#7c3aed"
            />
            <HBar
              label="Todo"
              value={gm.todo}
              total={gm.total}
              color="#94a3b8"
            />
            <HBar
              label="Overdue"
              value={gm.overdue}
              total={gm.total}
              color="#ef4444"
            />
          </div>
        </Section>

        {/* Priority split */}
        <Section
          title="Priority Split"
          subtitle="Across all tasks"
          icon={Icons.Alert}
        >
          <VBar
            height={100}
            data={[
              { label: "High", value: gm.highPri, color: "#dc2626" },
              { label: "Medium", value: gm.medPri, color: "#f59e0b" },
              { label: "Low", value: gm.lowPri, color: "#94a3b8" },
            ]}
          />
          <div className="mt-3 space-y-2">
            <HBar
              label="High"
              value={gm.highPri}
              total={gm.total}
              color="#dc2626"
            />
            <HBar
              label="Medium"
              value={gm.medPri}
              total={gm.total}
              color="#f59e0b"
            />
            <HBar
              label="Low"
              value={gm.lowPri}
              total={gm.total}
              color="#94a3b8"
            />
          </div>
        </Section>

        {/* Bug summary */}
        <Section
          title="Bug Summary"
          subtitle="System-wide bugs"
          icon={Icons.Bug}
        >
          <div className="grid grid-cols-2 gap-2 mb-3">
            {[
              { label: "Total", v: bugCounts.total, color: "#0f172a" },
              { label: "Open", v: bugCounts.open, color: "#dc2626" },
              { label: "Resolved", v: bugCounts.resolved, color: "#059669" },
              { label: "Critical", v: bugCounts.critical, color: "#ea580c" },
            ].map((d, i) => (
              <div
                key={i}
                className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-center"
              >
                <p className="text-lg font-bold" style={{ color: d.color }}>
                  {d.v}
                </p>
                <p className="text-[10px] text-slate-400">{d.label}</p>
              </div>
            ))}
          </div>
          <div className="space-y-2">
            {[
              { label: "Critical", sev: "CRITICAL", color: "#dc2626" },
              { label: "High", sev: "HIGH", color: "#ea580c" },
              { label: "Medium", sev: "MEDIUM", color: "#f59e0b" },
              { label: "Low", sev: "LOW", color: "#22c55e" },
            ].map((row) => (
              <HBar
                key={row.sev}
                label={row.label}
                value={allBugs.filter((b) => b.severity === row.sev).length}
                total={bugCounts.total}
                color={row.color}
              />
            ))}
          </div>
        </Section>
      </div>

      {/* ── Employee section ──────────────────────────────────────────── */}
      <Section
        title="Employee Reports"
        subtitle="Search and inspect individual performance"
        icon={Icons.Users}
        action={
          <div className="flex items-center gap-2">
            {/* Role filter */}
            <div className="relative">
              <select
                value={filterRole}
                onChange={(e) => {
                  setFilterRole(e.target.value);
                  setSelectedEmp(null);
                }}
                className="border border-slate-200 bg-white px-2.5 py-1.5 pr-7 rounded-lg text-[11px] font-semibold text-slate-600 focus:outline-none appearance-none"
              >
                <option value="ALL">All Roles</option>
                <option value="DEVELOPER">Developer</option>
                <option value="QA">QA</option>
                <option value="EMPLOYEE">Employee</option>
              </select>
              <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                <Icons.ChevronDown />
              </div>
            </div>
            {/* Sort */}
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="border border-slate-200 bg-white px-2.5 py-1.5 pr-7 rounded-lg text-[11px] font-semibold text-slate-600 focus:outline-none appearance-none"
              >
                <option value="name">Sort: Name</option>
                <option value="role">Sort: Role</option>
                <option value="tasks">Sort: Tasks</option>
              </select>
              <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                <Icons.ChevronDown />
              </div>
            </div>
          </div>
        }
      >
        {/* Search bar */}
        <div className="relative mb-4">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <Icons.Search />
          </div>
          <input
            className="w-full border border-slate-200 bg-slate-50 pl-9 pr-3 py-2.5 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white focus:border-transparent placeholder-slate-400 transition-all hover:border-slate-300 hover:bg-white"
            placeholder="Search employee by name or email…"
            value={empSearch}
            onChange={(e) => {
              setEmpSearch(e.target.value);
              setSelectedEmp(null);
            }}
          />
          {empSearch && (
            <button
              onClick={() => {
                setEmpSearch("");
                setSelectedEmp(null);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition"
            >
              <Icons.X />
            </button>
          )}
        </div>

        <div
          className={`grid gap-4 ${selectedEmp ? "grid-cols-[280px_1fr]" : "grid-cols-1"}`}
        >
          {/* Employee list */}
          <div className="space-y-1.5 max-h-[400px] overflow-y-auto pr-1">
            {filteredEmps.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                No employees found
              </p>
            ) : (
              filteredEmps.map((emp) => {
                const empT = allTasks.filter(
                  (t) => getTaskAssigneeId(t) === emp._id,
                );
                const doneT = empT.filter((t) => t.status === "DONE").length;
                const rate =
                  empT.length > 0 ? Math.round((doneT / empT.length) * 100) : 0;
                const isSelected = selectedEmp?._id === emp._id;
                const roleColors = {
                  DEVELOPER: "bg-blue-100 text-blue-700",
                  QA: "bg-purple-100 text-purple-700",
                  EMPLOYEE: "bg-slate-100 text-slate-600",
                };
                return (
                  <button
                    key={emp._id}
                    onClick={() => setSelectedEmp(isSelected ? null : emp)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-all ${
                      isSelected
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${isSelected ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"}`}
                    >
                      {emp.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-xs font-semibold truncate ${isSelected ? "text-white" : "text-slate-800"}`}
                      >
                        {emp.name}
                      </p>
                      <p
                        className={`text-[10px] truncate ${isSelected ? "text-white/60" : "text-slate-400"}`}
                      >
                        {emp.email}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${isSelected ? "bg-white/20 text-white" : roleColors[emp.role] || "bg-slate-100 text-slate-600"}`}
                      >
                        {emp.role}
                      </span>
                      <p
                        className={`text-[10px] mt-0.5 font-medium ${isSelected ? "text-white/60" : "text-slate-400"}`}
                      >
                        {empT.length}t · {rate}%
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Employee detail panel */}
          {selectedEmp && (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              {/* Header */}
              <div className="flex items-center gap-3 px-4 py-3 bg-slate-50 border-b border-slate-200">
                <div className="w-9 h-9 rounded-full bg-slate-900 flex items-center justify-center text-white font-bold text-sm shrink-0">
                  {selectedEmp.name?.charAt(0)?.toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {selectedEmp.name}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {selectedEmp.email}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge label={selectedEmp.role} variant="default" />
                  <button
                    onClick={() => setSelectedEmp(null)}
                    className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-200 transition"
                  >
                    <Icons.X />
                  </button>
                </div>
              </div>

              <div className="p-4 space-y-4">
                {/* Mini stat strip */}
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: "Tasks", v: empM.total, color: "text-slate-900" },
                    { label: "Done", v: empM.done, color: "text-emerald-600" },
                    {
                      label: "Overdue",
                      v: empM.overdue,
                      color:
                        empM.overdue > 0 ? "text-red-600" : "text-slate-400",
                    },
                    {
                      label: "Rate",
                      v: `${empM.rate}%`,
                      color: "text-blue-600",
                    },
                  ].map((d, i) => (
                    <div
                      key={i}
                      className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-center"
                    >
                      <p className={`text-lg font-bold ${d.color}`}>{d.v}</p>
                      <p className="text-[10px] text-slate-400">{d.label}</p>
                    </div>
                  ))}
                </div>

                {/* Task status bars */}
                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                    Task Breakdown
                  </p>
                  <div className="space-y-2">
                    <HBar
                      label="Done"
                      value={empM.done}
                      total={empM.total}
                      color="#0f172a"
                    />
                    <HBar
                      label="In Progress"
                      value={empM.inProgress}
                      total={empM.total}
                      color="#3b82f6"
                    />
                    <HBar
                      label="Todo"
                      value={empM.todo}
                      total={empM.total}
                      color="#94a3b8"
                    />
                    <HBar
                      label="Overdue"
                      value={empM.overdue}
                      total={empM.total}
                      color="#ef4444"
                    />
                  </div>
                </div>

                {/* Bugs */}
                {empBugs.length > 0 && (
                  <div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                      Bugs Reported ({empBugs.length})
                    </p>
                    <div className="space-y-2">
                      <HBar
                        label="Open"
                        value={
                          empBugs.filter((b) => b.status === "OPEN").length
                        }
                        total={empBugs.length}
                        color="#dc2626"
                      />
                      <HBar
                        label="Resolved"
                        value={
                          empBugs.filter((b) => b.status === "RESOLVED").length
                        }
                        total={empBugs.length}
                        color="#059669"
                      />
                    </div>
                  </div>
                )}

                {/* Projects */}
                {empProjects.length > 0 && (
                  <div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                      Projects ({empProjects.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {empProjects.map((p) => (
                        <div
                          key={p._id}
                          className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1"
                        >
                          <div
                            className="w-1.5 h-1.5 rounded-full"
                            style={{
                              backgroundColor:
                                p.status === "Active"
                                  ? "#059669"
                                  : p.status === "Planning"
                                    ? "#7c3aed"
                                    : "#94a3b8",
                            }}
                          />
                          <span className="text-[11px] font-medium text-slate-700">
                            {p.name}
                          </span>
                          <Badge
                            label={p.status}
                            variant={statusVariant(p.status)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recent tasks */}
                {empTasks.length > 0 && (
                  <div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                      Recent Tasks
                    </p>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {empTasks.slice(0, 8).map((t) => (
                        <div
                          key={t._id}
                          className="flex items-center gap-2 px-2.5 py-2 bg-slate-50 border border-slate-100 rounded-lg"
                        >
                          <div
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              t.status === "DONE"
                                ? "bg-emerald-500"
                                : t.status === "IN_PROGRESS"
                                  ? "bg-blue-500"
                                  : "bg-slate-300"
                            }`}
                          />
                          <p className="text-[11px] font-medium text-slate-700 flex-1 truncate">
                            {t.title}
                          </p>
                          <Badge
                            label={t.priority}
                            variant={priorityVariant(t.priority)}
                          />
                          <Badge
                            label={t.status.replace("_", " ")}
                            variant={statusVariant(t.status)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </Section>

      {/* All projects */}
      <Section
        title="All Projects"
        subtitle="System-wide project health"
        icon={Icons.Folder}
        action={
          <div className="relative">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="border border-slate-200 bg-white px-2.5 py-1.5 pr-7 rounded-lg text-[11px] font-semibold text-slate-600 focus:outline-none appearance-none"
            >
              <option value="ALL">All Status</option>
              <option value="Active">Active</option>
              <option value="Planning">Planning</option>
              <option value="Completed">Completed</option>
            </select>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
              <Icons.ChevronDown />
            </div>
          </div>
        }
      >
        {allProjects.length === 0 ? (
          <p className="text-xs text-slate-400">No projects.</p>
        ) : (
          <div className="space-y-2.5">
            {allProjects
              .filter(
                (p) => filterStatus === "ALL" || p.status === filterStatus,
              )
              .map((p) => {
                const pt = allTasks.filter(
                  (t) =>
                    (typeof t.projectId === "object"
                      ? t.projectId?._id
                      : t.projectId) === p._id,
                );
                const done = pt.filter((t) => t.status === "DONE").length;
                const pct =
                  pt.length > 0 ? Math.round((done / pt.length) * 100) : 0;
                const members = (p.teamMembers || []).length;
                return (
                  <div key={p._id} className="flex items-center gap-4 py-1">
                    <div
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{
                        backgroundColor:
                          p.status === "Active"
                            ? "#059669"
                            : p.status === "Planning"
                              ? "#7c3aed"
                              : "#94a3b8",
                      }}
                    />
                    <p className="text-xs font-medium text-slate-700 w-40 truncate">
                      {p.name}
                    </p>
                    <div className="flex-1 bg-slate-100 rounded-full h-1.5">
                      <div
                        className="h-1.5 rounded-full bg-slate-900 transition-all duration-700"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-bold text-slate-600 w-8 text-right">
                      {pct}%
                    </span>
                    <span className="text-[10px] text-slate-400 w-16">
                      {done}/{pt.length} tasks
                    </span>
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Icons.Users />
                      {members}
                    </span>
                    <Badge label={p.status} variant={statusVariant(p.status)} />
                    <Badge
                      label={p.priority}
                      variant={priorityVariant(p.priority)}
                    />
                  </div>
                );
              })}
          </div>
        )}
      </Section>
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────
export default function ReportsPage({
  metrics,
  projects,
  tasks,
  bugs,
  allTasks,
  allBugs,
  allProjects,
  allUsers,
}) {
  const { user } = useAuth();
  const role = user?.role;

  const [adminUsers, setAdminUsers] = useState(allUsers || []);
  const [adminProjects, setAdminProjects] = useState(
    allProjects || projects || [],
  );
  const [adminTasks, setAdminTasks] = useState(allTasks || tasks || []);
  const [adminBugs, setAdminBugs] = useState(allBugs || bugs || []);
  const [adminLoading, setAdminLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadAdminData() {
      // Only needed when AdminDashboard doesn't pass the heavy collections
      const needUsers = !adminUsers || adminUsers.length === 0;
      const needTasks = !adminTasks || adminTasks.length === 0;
      const needBugs = !adminBugs || adminBugs.length === 0;
      const needProjects = !adminProjects || adminProjects.length === 0;

      if (!(needUsers || needTasks || needBugs || needProjects)) return;

      setAdminLoading(true);
      try {
        const [usersRes, projectsRes, tasksRes, bugsRes] = await Promise.all([
          API.get("/users").catch(() => ({ data: [] })),
          API.get("/projects").catch(() => ({ data: [] })),
          API.get("/tasks").catch(() => ({ data: [] })),
          API.get("/bugs").catch(() => ({ data: [] })),
        ]);

        const users = usersRes?.data || [];
        const projectsData = projectsRes?.data || [];
        const tasksData = tasksRes?.data?.data || tasksRes?.data || [];
        const bugsData = bugsRes?.data?.data || bugsRes?.data || [];

        if (cancelled) return;
        if (needUsers) setAdminUsers(users);
        if (needProjects) setAdminProjects(projectsData);
        if (needTasks) setAdminTasks(tasksData);
        if (needBugs) setAdminBugs(bugsData);
      } finally {
        if (!cancelled) setAdminLoading(false);
      }
    }

    if (
      role === "ADMIN" ||
      role === "PM" ||
      role === "MANAGER" ||
      role === "HR"
    ) {
      loadAdminData();
    }

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  if (
    role === "ADMIN" ||
    role === "PM" ||
    role === "MANAGER" ||
    role === "HR"
  ) {
    if (adminLoading && (!adminUsers || adminUsers.length === 0)) {
      return (
        <div className="flex items-center justify-center min-h-[300px] w-full">
          <div className="flex flex-col items-center gap-4">
            {/* Spinner */}
            <div className="relative">
              <div className="w-12 h-12 rounded-full border-4 border-slate-200" />
              <div className="absolute inset-0 w-12 h-12 rounded-full border-4 border-slate-900 border-t-transparent animate-spin" />
            </div>

            {/* Text */}
            <div className="text-center">
              <p className="text-sm font-semibold text-slate-700">
                Loading Reports
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Please wait while we fetch the latest data...
              </p>
            </div>
          </div>
        </div>
      );
    }

    return (
      <AdminReport
        allTasks={adminTasks || []}
        allBugs={adminBugs || []}
        allProjects={adminProjects || []}
        allUsers={adminUsers || []}
      />
    );
  }

  if (role === "QA") {
    return (
      <QAReport
        tasks={tasks || []}
        bugs={bugs || []}
        projects={projects || []}
      />
    );
  }

  // Developer / Employee
  return (
    <DeveloperReport
      metrics={metrics}
      tasks={tasks || []}
      projects={projects || []}
      bugs={bugs || []}
    />
  );
}
