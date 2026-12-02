import { useEffect, useState } from "react";

// Charge une donnée, ignore les réponses périmées, et expose retry() pour relancer cette section seule.
export function useStat(load, deps) {
  const [attempt, setAttempt] = useState(0);
  const [st, setSt] = useState({ state: "loading" });

  useEffect(() => {
    const ctrl = new AbortController();
    setSt({ state: "loading" });
    load(ctrl.signal)
      .then((res) => {
        if (ctrl.signal.aborted) return;
        if (res && res.status === "pending") setSt({ state: "pending" });
        else setSt({ state: "ok", data: res });
      })
      .catch((e) => {
        if (ctrl.signal.aborted || (e && e.name === "AbortError")) return;
        setSt({ state: (e && e.kind) || "http" });
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);

  return { ...st, retry: () => setAttempt((n) => n + 1) };
}
