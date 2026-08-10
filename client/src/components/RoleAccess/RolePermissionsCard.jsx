export default function RolePermissionsCard({ roleConfig }) {
  const permissions = roleConfig?.permissions || [];
  const allowedCount = permissions.filter(
    (permission) => permission.allowed,
  ).length;

  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-2 border-b border-slate-100 bg-slate-50/80 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Role permissions</h3>
          <p className="mt-0.5 text-[10.5px] text-slate-500">
            Actions available to this account across FlowTrack
          </p>
        </div>
        <span className="w-fit rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
          {allowedCount} of {permissions.length} enabled
        </span>
      </div>

      {permissions.length > 0 ? (
        <div className="grid auto-rows-fr grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-2.5 p-4 sm:p-5">
          {permissions.map((permission, index) => (
            <div
              key={`${permission.label}-${index}`}
              className={`group relative flex h-full min-h-[92px] min-w-0 gap-3 overflow-hidden rounded-xl border p-3.5 transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                permission.allowed
                  ? "border-slate-200 bg-white hover:border-emerald-300"
                  : "border-slate-200 bg-slate-50 opacity-75"
              }`}
            >
              <span
                className={`absolute inset-y-0 left-0 w-1 ${permission.allowed ? "bg-emerald-500" : "bg-slate-300"}`}
              />
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
                  permission.allowed
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-slate-200 text-slate-500"
                }`}
              >
                {permission.allowed ? "✓" : "×"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="break-words text-[11.5px] font-bold leading-4 text-slate-800">
                  {permission.label}
                </p>
                <p className="mt-1.5 break-words text-[10px] leading-[1.45] text-slate-500">
                  {permission.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-10 text-center text-xs text-slate-400">
          No permissions configured.
        </div>
      )}
    </article>
  );
}
