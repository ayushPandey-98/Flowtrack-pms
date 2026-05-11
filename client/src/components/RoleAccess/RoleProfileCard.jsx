import React from "react";

function FieldRow({ label, value }) {
  return (
    <div className="flex justify-between items-center border-b border-slate-100 pb-2 last:border-0">
      <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
        {label}
      </span>
      <span className="text-xs font-medium text-slate-800 text-right">
        {value}
      </span>
    </div>
  );
}

export default function RoleProfileCard({ user, roleConfig }) {
  const fields = roleConfig?.profile?.fields || [];
  const badgeLabel = roleConfig?.profile?.badgeLabel;
  const title = roleConfig?.profile?.title || "Profile";

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
        <h3 className="text-sm font-bold text-slate-800">{title}</h3>
        <p className="text-xs text-slate-500 mt-1">
          Account and access information
        </p>
      </div>

      <div className="p-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center text-lg font-bold shrink-0">
            {user?.name?.charAt(0)?.toUpperCase()}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-slate-900 truncate">
              {user?.name}
            </p>
            <p className="text-xs text-slate-500 truncate">{user?.email}</p>

            {badgeLabel && (
              <span className="inline-block mt-2 text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-semibold">
                {badgeLabel}
              </span>
            )}
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {fields.map((f, i) => {
            const value =
              f.valueKey && user ? user?.[f.valueKey] : (f.value ?? "N/A");
            return <FieldRow key={i} label={f.label} value={value || "N/A"} />;
          })}
        </div>
      </div>
    </div>
  );
}
