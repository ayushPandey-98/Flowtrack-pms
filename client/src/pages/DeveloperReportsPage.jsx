import Icons from "../components/Icons";

function DonutChart({ completed, total }) {
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const r = 36,
    cx = 44,
    cy = 44;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;

  return (
    <div className="flex items-center gap-4">
      <svg width="88" height="88" viewBox="0 0 88 88">
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="#f1f5f9"
          strokeWidth="10"
        />
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="#0f172a"
          strokeWidth="10"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 44 44)"
          style={{ transition: "stroke-dashoffset 0.6s ease" }}
        />

        <text
          x={cx}
          y={cy + 5}
          textAnchor="middle"
          fontSize="14"
          fontWeight="700"
          fill="#0f172a"
        >
          {pct}%
        </text>
      </svg>

      <div>
        <p className="text-xs text-slate-500 mb-1">Completion</p>
        <p className="text-sm font-semibold text-slate-800">
          {completed} / {total} done
        </p>
      </div>
    </div>
  );
}

function Badge({ label, variant }) {
  const styles = {
    done: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    progress: "bg-blue-50 text-blue-700 border border-blue-200",
    todo: "bg-slate-50 text-slate-600 border border-slate-200",
    high: "bg-red-50 text-red-700 border border-red-200",
    medium: "bg-amber-50 text-amber-700 border border-amber-200",
    low: "bg-green-50 text-green-700 border border-green-200",
    active: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    planning: "bg-violet-50 text-violet-700 border border-violet-200",
    default: "bg-slate-50 text-slate-600 border border-slate-200",
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
        styles[variant] || styles.default
      }`}
    >
      {label}
    </span>
  );
}

function getStatusVariant(s) {
  if (!s) return "default";
  const m = {
    DONE: "done",
    IN_PROGRESS: "progress",
    TODO: "todo",
    Active: "active",
    Planning: "planning",
  };
  return m[s] || "default";
}

export default function DeveloperReportsPage({
  metrics,
  projects,
  tasks,
}) {
  return (
    <div className="space-y-4 max-w-6xl">
      {/* Summary report cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <p className="text-xs font-bold text-slate-700 mb-4">
            Performance Summary
          </p>

          <div className="space-y-3">
            {[
              {
                label: "Tasks Completed",
                value: metrics.done,
                max: metrics.total,
                color: "#059669",
              },
              {
                label: "In Progress",
                value: metrics.inProgress,
                max: metrics.total,
                color: "#3b82f6",
              },
              {
                label: "Pending",
                value: metrics.todo,
                max: metrics.total,
                color: "#94a3b8",
              },
            ].map((row, i) => (
              <div key={i}>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-slate-500">{row.label}</span>
                  <span className="font-bold text-slate-700">
                    {row.value} / {row.max}
                  </span>
                </div>

                <div className="w-full bg-slate-100 rounded-full h-1.5">
                  <div
                    className="h-1.5 rounded-full transition-all duration-700"
                    style={{
                      width: `${row.max > 0 ? (row.value / row.max) * 100 : 0}%`,
                      backgroundColor: row.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-1.5 text-xs text-emerald-600 font-semibold">
            <Icons.TrendUp />
            <span>{metrics.rate}% completion rate</span>
          </div>
        </div>

        {/* Task Distribution */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <p className="text-xs font-bold text-slate-700 mb-4">
            Task Distribution
          </p>

          <div className="flex justify-center">
            <DonutChart completed={metrics.done} total={metrics.total} />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            {[
              {
                label: "Done",
                val: metrics.done,
                color: "#0f172a",
              },
              {
                label: "Progress",
                val: metrics.inProgress,
                color: "#3b82f6",
              },
              {
                label: "Todo",
                val: metrics.todo,
                color: "#cbd5e1",
              },
              {
                label: "Overdue",
                val: metrics.overdue,
                color: "#ef4444",
              },
            ].map((d, i) => (
              <div
                key={i}
                className="flex items-center gap-1.5 text-[11px]"
              >
                <div
                  className="w-2 h-2 rounded-sm shrink-0"
                  style={{ backgroundColor: d.color }}
                />
                <span className="text-slate-500">{d.label}</span>
                <span className="font-bold text-slate-700 ml-auto">{d.val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Projects report */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <p className="text-xs font-bold text-slate-700 mb-3">Project Overview</p>

        {projects.length === 0 ? (
          <p className="text-xs text-slate-400">No projects assigned yet.</p>
        ) : (
          <div className="space-y-3">
            {projects.map((project) => {
              const pt = tasks.filter((t) => {
                const projectId =
                  typeof t.projectId === "object" ? t.projectId?._id : t.projectId;
                return projectId === project._id;
              });

              const pct =
                pt.length > 0
                  ? Math.round(
                      (pt.filter((t) => t.status === "DONE").length / pt.length) *
                        100,
                    )
                  : 0;

              return (
                <div key={project._id} className="flex items-center gap-4">
                  <p className="text-xs font-medium text-slate-700 w-40 truncate">
                    {project.name}
                  </p>

                  <div className="flex-1 bg-slate-100 rounded-full h-1.5">
                    <div
                      className="h-1.5 rounded-full bg-slate-900 transition-all duration-700"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <span className="text-[11px] font-bold text-slate-600 w-9 text-right">
                    {pct}%
                  </span>

                  <Badge
                    label={project.status}
                    variant={getStatusVariant(project.status)}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center text-xs text-slate-400">
        <div className="flex justify-center">
          <Icons.Reports />
        </div>
        <p className="mt-2 font-medium text-slate-500">Detailed report export</p>
        <p className="mt-0.5">
          Coming soon —jsadfhasjkdfhkj.
        </p>
      </div>
    </div>
  );
}

