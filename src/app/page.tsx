"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type RpmMessage = {
  source?: string;
  eventName?: string;
  data?: { url?: string; [key: string]: unknown };
};

const RPM_EVENT_ORIGIN = "readyplayer.me";

const parseRpmEvent = (payload: unknown): RpmMessage | null => {
  if (typeof payload === "string") {
    try {
      const parsed = JSON.parse(payload);
      return typeof parsed === "object" && parsed !== null
        ? (parsed as RpmMessage)
        : null;
    } catch (error) {
      console.warn("Failed to parse Ready Player Me message", error);
      return null;
    }
  }

  if (typeof payload === "object" && payload !== null) {
    return payload as RpmMessage;
  }

  return null;
};

export default function Home() {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);

  const rpmAppId = process.env.NEXT_PUBLIC_RPM_APP_ID;
  const rpmSubdomain = process.env.NEXT_PUBLIC_RPM_SUBDOMAIN ?? "demo";

  const creatorUrl = useMemo(() => {
    if (rpmAppId && rpmAppId.length > 0) {
      return `https://create.readyplayer.me/avatar?frameApi=1&appId=${rpmAppId}`;
    }

    return `https://${rpmSubdomain}.readyplayer.me/avatar?frameApi=1`;
  }, [rpmAppId, rpmSubdomain]);

  const pushLog = useCallback((entry: string) => {
    setLog((current) => [entry, ...current.slice(0, 4)]);
  }, []);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const payload = parseRpmEvent(event.data);
      if (!payload || payload.source !== "readyplayerme") return;
      if (!event.origin.includes(RPM_EVENT_ORIGIN)) return;

      if (payload.eventName === "v1.frame.ready") {
        pushLog("Frame ready. Subscribing to export events...");
        iframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({
            target: "readyplayerme",
            type: "subscribe",
            eventName: "v1.avatar.exported",
          }),
          "*"
        );
        iframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({
            target: "readyplayerme",
            type: "subscribe",
            eventName: "v1.user.set",
          }),
          "*"
        );
        return;
      }

      if (payload.eventName === "v1.user.set") {
        pushLog("User session active.");
        return;
      }

      if (payload.eventName === "v1.avatar.exported") {
        const url = payload.data?.url;
        if (!url) return;
        setAvatarUrl(url);
        pushLog("Avatar exported");
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [pushLog]);

  const copyUrl = async () => {
    if (!avatarUrl) return;
    await navigator.clipboard.writeText(avatarUrl);
    pushLog("Copied avatar URL");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 lg:px-10">
        <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.3em] text-indigo-300/70">
              Ready Player Me
            </p>
            <h1 className="text-3xl font-semibold sm:text-4xl">
              Ready Player Me Avatar Creator
            </h1>
            <p className="max-w-3xl text-sm text-slate-300/80 sm:text-base">
              Embed the hosted creator, capture the exported RPM URL via the
              frame API, and copy it wherever you need.
            </p>
          </div>
          <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-indigo-100">
            Creator source: {creatorUrl}
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <section className="rounded-2xl border border-white/10 bg-white/5 shadow-2xl shadow-indigo-900/40">
            <div className="flex items-center justify-between border-b border-white/5 px-5 py-3 text-xs uppercase tracking-[0.2em] text-indigo-100/80">
              <span>Avatar Creator</span>
              <span className="text-[0.65rem] text-slate-200">
                Posts v1.avatar.exported from frame API
              </span>
            </div>
            <div className="relative overflow-hidden">
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
              <iframe
                ref={iframeRef}
                title="Ready Player Me Avatar Creator"
                src={creatorUrl}
                className="h-[680px] w-full border-0 bg-slate-900/40"
                allow="camera *; microphone *; clipboard-write"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3 border-t border-white/5 px-5 py-4">
              <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-200">
                Frame API listening
              </span>
              <span className="rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-100">
                Subscribes to v1.avatar.exported & v1.user.set
              </span>
            </div>
          </section>

          <aside className="flex flex-col gap-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-xl">
              <h2 className="text-lg font-semibold text-white">
                Latest avatar
              </h2>
              <p className="text-sm text-slate-300/80">
                When the creator exports, the RPM link is captured here. Copy
                and share anywhere.
              </p>
              <div className="mt-4 space-y-2 rounded-xl border border-white/10 bg-slate-950/40 p-4 text-sm text-slate-200">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs uppercase tracking-[0.2em] text-slate-400">
                    RPM link
                  </span>
                  {avatarUrl ? (
                    <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-[0.75rem] font-semibold text-emerald-200">
                      ready
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-500/15 px-3 py-1 text-[0.75rem] font-semibold text-amber-200">
                      waiting
                    </span>
                  )}
                </div>
                <p className="break-all rounded-md bg-black/30 p-3 font-mono text-[12px] leading-5 text-indigo-50">
                  {avatarUrl ?? "No avatar exported yet."}
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    className="rounded-full bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-700"
                    onClick={copyUrl}
                    disabled={!avatarUrl}
                  >
                    Copy RPM link
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-xl">
              <h2 className="text-lg font-semibold text-white">Event log</h2>
              <p className="text-sm text-slate-300/80">
                Last few messages from the frame API.
              </p>
              <ul className="mt-3 space-y-2">
                {log.length === 0 ? (
                  <li className="text-sm text-slate-400">
                    Waiting for events...
                  </li>
                ) : (
                  log.map((entry, index) => (
                    <li
                      key={`${entry}-${index}`}
                      className="rounded-lg border border-white/10 bg-slate-950/40 px-3 py-2 text-sm text-slate-100"
                    >
                      {entry}
                    </li>
                  ))
                )}
              </ul>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-xl">
              <h2 className="text-lg font-semibold text-white">Integration tips</h2>
              <ul className="mt-3 space-y-3 text-sm text-slate-200">
                <li>
                  Set <code className="font-mono">NEXT_PUBLIC_RPM_APP_ID</code>{" "}
                  for the new creator flow (preferred) or{" "}
                  <code className="font-mono">NEXT_PUBLIC_RPM_SUBDOMAIN</code>{" "}
                  to fall back to a classic subdomain (demo by default).
                </li>
                <li>Use the Copy button to share the RPM URL wherever you need it.</li>
              </ul>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
