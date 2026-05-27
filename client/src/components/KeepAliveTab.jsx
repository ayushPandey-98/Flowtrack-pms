import { useEffect, useState } from "react";
import { DATA_MUTATED_EVENT } from "../services/api";

export default function KeepAliveTab({ active, children }) {
  const [hasRendered, setHasRendered] = useState(active);
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    if (active) setHasRendered(true);
  }, [active]);

  useEffect(() => {
    if (!hasRendered) return undefined;

    const refreshHiddenTab = () => {
      if (!active) setRefreshVersion((version) => version + 1);
    };

    window.addEventListener(DATA_MUTATED_EVENT, refreshHiddenTab);
    return () =>
      window.removeEventListener(DATA_MUTATED_EVENT, refreshHiddenTab);
  }, [active, hasRendered]);

  if (!hasRendered) return null;

  return (
    <div
      key={refreshVersion}
      hidden={!active}
      className={active ? "contents" : undefined}
    >
      {children}
    </div>
  );
}
