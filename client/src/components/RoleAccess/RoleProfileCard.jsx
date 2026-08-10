import Icons from "../Icons";

function FieldRow({ label, value }) {
  return (
    <div className="grid min-w-0 grid-cols-[88px_minmax(0,1fr)] items-center gap-3 border-b border-slate-100 py-3 last:border-0">
      <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
        {label}
      </span>
      <span className="min-w-0 break-words text-right text-xs font-semibold text-slate-700">
        {value || "—"}
      </span>
    </div>
  );
}

export default function RoleProfileCard({ user, roleConfig }) {
  const fields = roleConfig?.profile?.fields || [];
  const badgeLabel = roleConfig?.profile?.badgeLabel;
  const title = roleConfig?.profile?.title || "Profile";
  const badgeColor = roleConfig?.profile?.badgeColor || "blue";
  const badgeCls =
    {
      blue: "border-blue-200 bg-blue-50 text-blue-700",
      violet: "border-violet-200 bg-violet-50 text-violet-700",
      emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
      red: "border-red-200 bg-red-50 text-red-700",
      amber: "border-amber-200 bg-amber-50 text-amber-700",
    }[badgeColor] || "border-blue-200 bg-blue-50 text-blue-700";

  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:sticky lg:top-4">
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Icons.Shield />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-slate-900">
              {title}
            </h3>
            <p className="mt-0.5 text-[10px] text-slate-400">
              Account identity
            </p>
          </div>
        </div>
        <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Active
        </span>
      </div>

      <div className="p-4 sm:p-5">
        <div className="relative overflow-hidden rounded-2xl bg-slate-900 p-4 text-white">
          <div className="absolute -right-8 -top-10 h-28 w-28 rounded-full bg-indigo-500/20 blur-2xl" />
          <div className="relative flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-lg font-black shadow-lg">
              {user?.name?.charAt(0)?.toUpperCase() || "?"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold sm:text-base">
                {user?.name || "—"}
              </p>
              <p
                className="mt-0.5 truncate text-[10.5px] text-slate-400"
                title={user?.email}
              >
                {user?.email || "—"}
              </p>
              {badgeLabel && (
                <span
                  className={`mt-2 inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[9.5px] font-bold ${badgeCls}`}
                >
                  <Icons.Check /> {badgeLabel}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="mt-3">
          {fields.map((field, index) => {
            const value =
              field.valueKey && user ? user?.[field.valueKey] : field.value;
            return (
              <FieldRow
                key={`${field.label}-${index}`}
                label={field.label}
                value={value}
              />
            );
          })}
        </div>
      </div>
    </article>
  );
}
