"use client";

import { useEffect, useState } from "react";
import { CloudOff, Database } from "lucide-react";
import { Dashboard } from "@/components/dashboard/dashboard";
import { Button } from "@/components/ui/button";
import type { UsageData } from "@/lib/normalize";

export default function Home() {
  const [data, setData] = useState<UsageData>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/usage`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Usage unavailable");
        return response.json();
      })
      .then((result) => {
        if (!Array.isArray(result?.rows) || !Array.isArray(result?.issues)) {
          throw new Error("Invalid response");
        }
        if (!controller.signal.aborted) setData(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [attempt]);

  if (failed || data?.rows.length === 0) {
    return (
      <main className="grid min-h-screen place-items-center p-5">
        <div className="panel flex max-w-sm flex-col items-center gap-4 p-8 text-center" role="alert">
          {failed ? <CloudOff /> : <Database />}
          <h1 className="section-title">
            {failed ? "Couldn’t load service usage" : "No service records available"}
          </h1>
          <Button
            onClick={() => {
              setFailed(false);
              setData(undefined);
              setAttempt(attempt + 1);
            }}
          >
            Try again
          </Button>
        </div>
      </main>
    );
  }

  if (!data)
    return (
      <main className="shell mt-24 space-y-5 motion-safe:animate-pulse" role="status">
        <span className="sr-only">Loading service usage…</span>
        <div className="h-10 w-60 rounded-lg bg-border" />
        <div className="grid gap-5 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div className="panel h-40" key={i} />
          ))}
        </div>
        <div className="panel h-80" />
        <div className="panel h-48" />
      </main>
    );

  return <Dashboard data={data} />;
}
