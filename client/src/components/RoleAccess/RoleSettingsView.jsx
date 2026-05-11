import React from "react";
import RoleProfileCard from "./RoleProfileCard";
import RolePermissionsCard from "./RolePermissionsCard";
import RoleAccessPointsCard from "./RoleAccessPointsCard";

export default function RoleSettingsView({ user, roleConfig, roleSettings }) {
  const resolvedConfig = roleSettings || roleConfig || null;

  if (!resolvedConfig) {
    return (
      <div className="max-w-5xl">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 text-sm text-slate-600">
          No settings configured for this role.
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-5">
      <RoleProfileCard user={user} roleConfig={resolvedConfig} />
      <RolePermissionsCard roleConfig={resolvedConfig} />
      <RoleAccessPointsCard roleConfig={resolvedConfig} />
    </div>
  );
}
