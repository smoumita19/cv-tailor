"use client";

import { useEffect, useState } from "react";

/** "Powered by …" with whichever AI backend the server is configured for. */
export default function ProviderLabel({ className }: { className?: string }) {
  const [label, setLabel] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/provider", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((info: { label?: string } | null) => {
        if (info?.label) setLabel(info.label);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  if (!label) return null;
  return <span className={className}>Powered by {label}</span>;
}
