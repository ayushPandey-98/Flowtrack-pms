import React from "react";

export default function RoleAccessPointsCard({ roleConfig }) {
  const accessPoints = roleConfig?.accessPoints || [];

  return (
    <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
        <h3 className="text-sm font-bold text-slate-800">Access Points</h3>
        <p className="text-xs text-slate-500 mt-1">
          Main tools available inside the dashboard
        </p>
      </div>

      <div className="p-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {accessPoints.map((item, i) => (
          <div
            key={i}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5"
          >
            <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-[10px] font-bold shrink-0">
              ✓
            </span>
            <span className="text-xs font-medium text-slate-700">{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
