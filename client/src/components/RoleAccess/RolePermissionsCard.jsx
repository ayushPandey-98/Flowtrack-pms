import React from "react";

export default function RolePermissionsCard({ roleConfig }) {
  const permissions = roleConfig?.permissions || [];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
        <h3 className="text-sm font-bold text-slate-800">Role Permissions</h3>
        <p className="text-xs text-slate-500 mt-1">
          Access rights available for your account
        </p>
      </div>

      <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {permissions.map((p, i) => (
          <div
            key={i}
            className={`rounded-xl border p-3 transition-all ${
              p.allowed
                ? "bg-emerald-50 border-emerald-100"
                : "bg-slate-50 border-slate-200 opacity-70"
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                  p.allowed
                    ? "bg-emerald-500 text-white"
                    : "bg-slate-300 text-white"
                }`}
              >
                {p.allowed ? "✓" : "✕"}
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-800">
                  {p.label}
                </p>
                <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                  {p.desc}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
