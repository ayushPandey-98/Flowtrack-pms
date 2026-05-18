import React from "react";

// ── Icons ─────────────────────────────────────────────────────────────────────
const Icon = {
  Check: () => (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  Shield: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    </svg>
  ),
};

function FieldRow({ label, value }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-slate-50 last:border-0">
      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</span>
      <span className="text-xs font-semibold text-slate-800 text-right max-w-[60%] truncate">{value || "—"}</span>
    </div>
  );
}

export default function RoleProfileCard({ user, roleConfig }) {
  const fields      = roleConfig?.profile?.fields   || [];
  const badgeLabel  = roleConfig?.profile?.badgeLabel;
  const title       = roleConfig?.profile?.title    || "Profile";
  const badgeColor  = roleConfig?.profile?.badgeColor || "blue";

  const badgeCls = {
    blue:   "bg-blue-50 text-blue-700 border-blue-200",
    violet: "bg-violet-50 text-violet-700 border-violet-200",
    emerald:"bg-emerald-50 text-emerald-700 border-emerald-200",
    red:    "bg-red-50 text-red-700 border-red-200",
    amber:  "bg-amber-50 text-amber-700 border-amber-200",
  }[badgeColor] || "bg-blue-50 text-blue-700 border-blue-200";

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
      style={{ fontFamily: "'DM Sans','Helvetica Neue',sans-serif" }}>

      {/* Header */}
      <div className="flex items-center gap-2.5 px-5 py-3.5 border-b border-slate-100 bg-slate-50">
        <div className="w-7 h-7 bg-slate-900 rounded-lg flex items-center justify-center text-white shrink-0">
          <Icon.Shield/>
        </div>
        <div>
          <p className="text-sm font-bold text-slate-800">{title}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Account and access information</p>
        </div>
      </div>

      <div className="p-5">
        {/* User identity block */}
        <div className="flex items-center gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl mb-5">
          {/* Avatar */}
          <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center text-lg font-bold shrink-0 shadow-sm">
            {user?.name?.charAt(0)?.toUpperCase() || "?"}
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-slate-900 truncate">{user?.name || "—"}</p>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">{user?.email || "—"}</p>
            {badgeLabel && (
              <span className={`inline-flex items-center gap-1 mt-2 text-[10px] font-bold px-2 py-0.5 rounded-full border ${badgeCls}`}>
                <Icon.Check/>
                {badgeLabel}
              </span>
            )}
          </div>
        </div>

        {/* Field rows */}
        <div className="space-y-0 divide-y divide-slate-50">
          {fields.map((f, i) => {
            const value = f.valueKey && user ? user?.[f.valueKey] : (f.value ?? "—");
            return <FieldRow key={i} label={f.label} value={value || "—"}/>;
          })}
        </div>
      </div>
    </div>
  );
}