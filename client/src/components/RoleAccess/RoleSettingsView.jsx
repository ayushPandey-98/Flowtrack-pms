import RoleProfileCard from "./RoleProfileCard";
import RolePermissionsCard from "./RolePermissionsCard";
import RoleAccessPointsCard from "./RoleAccessPointsCard";
import ThemeToggle from "../ThemeToggle";

export default function RoleSettingsView({ user, roleConfig, roleSettings }) {
  const resolvedConfig = roleSettings || roleConfig || null;

  if (!resolvedConfig) {
    return (
      <div className="mx-auto w-full max-w-7xl">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm">
          No settings configured for this role.
        </div>
      </div>
    );
  }

  const permissionCount = resolvedConfig.permissions?.length || 0;
  const accessCount = resolvedConfig.accessPoints?.length || 0;
  const roleName = resolvedConfig.profile?.badgeLabel || user?.role || "Member";

  return (
    <section className="mx-auto w-full max-w-[1500px] space-y-4 pb-6">
      <header className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 px-4 py-4 text-white shadow-lg shadow-slate-900/10 sm:px-6 sm:py-5">
        <div className="absolute -right-12 -top-20 h-52 w-52 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-300">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
              Account settings
            </div>
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
              Profile &amp; access control
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-400 sm:text-sm">
              Review your account, role permissions, available workspace tools,
              and display preference.
            </p>
          </div>

          <div className="flex flex-wrap items-stretch gap-2 sm:gap-3">
            <div className="min-w-[105px] rounded-xl border border-white/10 bg-white/5 px-3 py-2">
              <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
                Role
              </p>
              <p className="mt-0.5 truncate text-xs font-bold text-white">
                {roleName}
              </p>
            </div>
            <div className="min-w-[90px] rounded-xl border border-white/10 bg-white/5 px-3 py-2">
              <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
                Permissions
              </p>
              <p className="mt-0.5 text-xs font-bold text-white">
                {permissionCount}
              </p>
            </div>
            <div className="settings-appearance flex min-w-[170px] items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
                  Appearance
                </p>
                <p className="mt-0.5 text-xs font-bold text-white">
                  Light / Dark
                </p>
              </div>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(280px,0.8fr)_minmax(0,2.2fr)]">
        <RoleProfileCard user={user} roleConfig={resolvedConfig} />
        <RolePermissionsCard roleConfig={resolvedConfig} />
      </div>

      <RoleAccessPointsCard roleConfig={resolvedConfig} count={accessCount} />
    </section>
  );
}
