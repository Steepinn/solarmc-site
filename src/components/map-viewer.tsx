"use client";

import { useCallback, useEffect, useState } from "react";

const mapUrl = "/bluemap";

export function MapViewer() {
  const [ready, setReady] = useState<boolean | null>(null);
  const [snapshot, setSnapshot] = useState(false);

  const check = useCallback(async () => {
    setReady(null);
    try {
      const response = await fetch("/api/map/health", { cache: "no-store" });
      const status = await response.json();
      setSnapshot(status.source === "snapshot");
      setReady(response.ok && status.ok === true);
    } catch {
      setReady(false);
    }
  }, []);

  useEffect(() => {
    void check();
  }, [check]);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <p className="text-sm text-muted-foreground">BlueMap · {snapshot ? "Снимок мира" : "3D-карта мира"}</p>
        {ready && (
          <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-solar-gold hover:underline">
            Открыть в новой вкладке
          </a>
        )}
      </div>

      {ready === null ? (
        <div className="flex h-[min(75vh,720px)] items-center justify-center text-sm text-muted-foreground">
          Проверяем карту…
        </div>
      ) : !ready ? (
        <div className="flex min-h-[min(75vh,720px)] flex-col items-center justify-center gap-4 px-6 py-16 text-center">
          <p className="font-display text-xl font-semibold">Карта временно недоступна</p>
          <button type="button" className="btn-secondary" onClick={check}>Проверить снова</button>
        </div>
      ) : (
        <div
          data-solar-map-frame
          className="relative"
          onMouseEnter={() => window.dispatchEvent(new Event("solar-map-cursor-enter"))}
          onMouseLeave={() => window.dispatchEvent(new Event("solar-map-cursor-leave"))}
        >
          <iframe src={mapUrl} title="SolarMC BlueMap" className="h-[min(75vh,720px)] w-full bg-[#0b1220]" allowFullScreen />
        </div>
      )}
    </div>
  );
}
