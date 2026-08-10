export default function RoleAccessPointsCard({ roleConfig, count }) {
  const accessPoints = roleConfig?.accessPoints || [];

  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-4 py-3.5 sm:px-5">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Workspace access</h3>
          <p className="mt-0.5 text-[10.5px] text-slate-500">
            Main pages and tools available from your dashboard
          </p>
        </div>
        <span className="shrink-0 rounded-lg bg-slate-900 px-2.5 py-1 text-[10px] font-bold text-white">
          {count ?? accessPoints.length} tools
        </span>
      </div>

      {accessPoints.length > 0 ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))] gap-2.5 p-4 sm:p-5">
          {accessPoints.map((item, index) => (
            <div
              key={`${item}-${index}`}
              className="group flex min-h-14 min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-3 transition duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
              <span className="min-w-0 break-words text-[11.5px] font-semibold leading-4 text-slate-700">
                {item}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-10 text-center text-xs text-slate-400">
          No access points configured.
        </div>
      )}
    </article>
  );
}
