"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import type { AnalyzerResponse, ChannelMetrics, VideoInsight } from "@/types/channel";
import { formatNumber } from "@/lib/channel-utils";

const SAMPLE_CHANNELS = [
  "@mrbeast",
  "@veritasium",
  "@aliabdaal",
  "@jazzysidhu",
  "https://www.youtube.com/@Airrack",
];

export default function Home() {
  const [channelsInput, setChannelsInput] = useState<string>(SAMPLE_CHANNELS.slice(0, 3).join("\n"));
  const [data, setData] = useState<AnalyzerResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isSubmitting, setSubmitting] = useState(false);

  const loading = isSubmitting || isPending;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = channelsInput
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    if (!payload.length) {
      setError("Add at least one competitor channel.");
      return;
    }

    setSubmitting(true);
    setError(null);

    startTransition(async () => {
      try {
        const response = await fetch("/api/analyze", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ channels: payload }),
        });

        if (!response.ok) {
          const body = await response.json().catch(() => null);
          throw new Error(body?.error ?? "Unable to analyse channels.");
        }

        const body = (await response.json()) as AnalyzerResponse;
        setData(body);
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : "Unexpected error.");
      } finally {
        setSubmitting(false);
      }
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="absolute inset-x-0 top-0 -z-10 h-[520px] bg-gradient-to-b from-sky-500/40 via-blue-900/20 to-slate-950 blur-[80px]" />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-6 pb-32 pt-16 sm:px-10">
        <header className="space-y-6">
          <p className="inline-flex items-center gap-2 rounded-full bg-slate-900/70 px-4 py-1 text-sm text-slate-300 ring-1 ring-white/10">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            Agentic Channel Insights Engine
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Reverse engineer any YouTube channel&apos;s growth playbook.
          </h1>
          <p className="max-w-2xl text-lg text-slate-300">
            Drop competitor channels and get an actionable breakdown of their footprint—upload rhythm,
            breakout formats, velocity benchmarks, and narrative pillars you can mirror to make your channel profitable.
          </p>
        </header>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <form
            onSubmit={handleSubmit}
            className="flex h-full flex-col gap-4 rounded-2xl bg-slate-900/70 p-6 ring-1 ring-white/10"
          >
            <div>
              <label htmlFor="competitors" className="text-sm font-medium text-slate-200">
                Competitor channels
              </label>
              <p className="text-xs text-slate-400">
                Handles, URLs, or channel IDs — one per line.
              </p>
            </div>
            <textarea
              id="competitors"
              className="min-h-[180px] w-full rounded-xl border-none bg-slate-950/70 p-4 text-sm text-slate-100 shadow-inner outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-sky-400"
              placeholder="@your-competitor or https://youtube.com/@channel"
              value={channelsInput}
              onChange={(event) => setChannelsInput(event.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              {SAMPLE_CHANNELS.map((channel) => (
                <button
                  key={channel}
                  type="button"
                  onClick={() => {
                    setChannelsInput((current) => {
                      const next = new Set(
                        current
                          .split("\n")
                          .map((line) => line.trim())
                          .filter(Boolean),
                      );
                      next.add(channel);
                      return Array.from(next).join("\n");
                    });
                  }}
                  className="rounded-full border border-sky-500/30 px-3 py-1 text-xs font-medium text-sky-300 transition hover:border-sky-400 hover:text-sky-200"
                >
                  {channel}
                </button>
              ))}
            </div>
            {error ? (
              <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-200">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              className="mt-auto inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 disabled:cursor-not-allowed disabled:bg-sky-600/50 disabled:text-slate-300"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="h-2 w-2 animate-ping rounded-full bg-slate-950" />
                  Crunching signals…
                </>
              ) : (
                "Generate footprint"
              )}
            </button>
          </form>

          <aside className="flex flex-col justify-between gap-4 rounded-2xl bg-slate-900/40 p-6 ring-1 ring-white/10">
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-white">Inside the report</h2>
              <ul className="space-y-3 text-sm text-slate-300">
                <li>• Upload cadence + velocity benchmarks</li>
                <li>• Keyword &amp; narrative clusters to copy</li>
                <li>• Breakout video teardown cheatsheet</li>
                <li>• Revenue-ready execution playbook</li>
              </ul>
            </div>
            <p className="rounded-xl border border-sky-500/20 bg-sky-500/10 p-4 text-xs text-slate-300">
              Tip: paste up to 10 channels to compare. Data is scraped live—rerun after major drops for updated intel.
            </p>
          </aside>
        </section>

        {data ? (
          <section className="space-y-10">
            <AggregateView response={data} />
            <div className="space-y-8">
              {data.channels.map((channel) => (
                <ChannelCard key={`${channel.channelId ?? channel.originalInput}`} channel={channel} />
              ))}
            </div>
          </section>
        ) : (
          <EmptyState />
        )}
      </main>
    </div>
  );
}

function AggregateView({ response }: { response: AnalyzerResponse }) {
  const { aggregate, channels } = response;

  return (
    <div className="space-y-6 rounded-3xl border border-white/10 bg-slate-900/60 p-6 shadow-xl shadow-blue-500/5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-400">Portfolio snapshot</p>
          <h2 className="text-2xl font-semibold text-white sm:text-3xl">
            Execution playbook for {channels.length} competitor{channels.length === 1 ? "" : "s"}
          </h2>
        </div>
        <div className="text-xs text-slate-400">
          Refreshed {new Date(response.generatedAt).toLocaleString()}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <MetricTile
          label="Recommended cadence"
          value={aggregate.recommendedCadence ?? "Establish a weekly rhythm"}
          tone="sky"
        />
        <MetricTile
          label="Breakout KPI"
          value={
            aggregate.strongestChannel?.displayValue ??
            "Use early velocity + retention to spot breakout content"
          }
          tone="emerald"
          caption={
            aggregate.strongestChannel?.title
              ? `Leader: ${aggregate.strongestChannel.title}`
              : undefined
          }
        />
        <MetricTile
          label="Trending pillars"
          value={
            aggregate.trendingKeywords.length
              ? aggregate.trendingKeywords.slice(0, 3).map((word) => `#${word}`).join(" / ")
              : "Need more signals"
          }
          tone="violet"
        />
      </div>

      {aggregate.trendingKeywords.length ? (
        <div className="flex flex-wrap gap-3">
          {aggregate.trendingKeywords.map((keyword) => (
            <span
              key={keyword}
              className="rounded-full border border-sky-500/20 bg-slate-900 px-3 py-1 text-xs uppercase tracking-wide text-sky-200"
            >
              #{keyword}
            </span>
          ))}
        </div>
      ) : null}

      <div>
        <h3 className="mb-3 text-sm font-semibold text-slate-200">Execution roadmap</h3>
        <ol className="grid gap-4 md:grid-cols-2">
          {aggregate.executionPlaybook.map((item, index) => (
            <li
              key={item}
              className="flex gap-3 rounded-2xl border border-white/10 bg-slate-900/70 p-4 text-sm text-slate-300"
            >
              <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-xs font-semibold text-sky-200">
                {index + 1}
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-4">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Notes
        </h4>
        <ul className="mt-2 space-y-2 text-xs text-slate-400">
          {aggregate.notes.map((note) => (
            <li key={note}>• {note}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ChannelCard({ channel }: { channel: ChannelMetrics }) {
  const topVideos = channel.topVideos.slice(0, 6);
  const headline = buildChannelHeadline(channel);

  return (
    <article className="space-y-6 rounded-3xl border border-white/10 bg-slate-900/70 p-6 shadow-lg shadow-sky-500/5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          {channel.avatarUrl ? (
            <div className="relative h-16 w-16 overflow-hidden rounded-2xl ring-2 ring-white/10">
              <Image
                src={channel.avatarUrl}
                alt={channel.title ?? channel.originalInput}
                fill
                sizes="64px"
                className="object-cover"
              />
            </div>
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-500/20 text-xl font-semibold text-sky-200">
              {(channel.title ?? channel.resolvedHandle ?? channel.originalInput).slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <h3 className="text-lg font-semibold text-white">
              {channel.title ?? channel.resolvedHandle ?? channel.originalInput}
            </h3>
            <p className="text-xs uppercase tracking-wide text-slate-400">
              {channel.resolvedHandle ?? channel.channelId ?? channel.originalInput}
            </p>
            {headline ? <p className="mt-2 text-sm text-slate-300">{headline}</p> : null}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 text-center text-xs text-slate-300 sm:grid-cols-4">
          <StatBadge label="Subscribers" value={channel.subscriberText ?? dash(channel.subscriberCount)} />
          <StatBadge label="Lifetime views" value={channel.totalViewsText ?? dash(channel.totalViews)} />
          <StatBadge
            label="Upload cadence"
            value={
              channel.uploadCadenceDays
                ? `${channel.uploadCadenceDays.toFixed(1)} days`
                : "Unknown"
            }
          />
          <StatBadge
            label="Avg views"
            value={channel.averageViews ? formatNumber(channel.averageViews) ?? "—" : "—"}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-200">Top recent uploads</h4>
            {channel.velocityBenchmark ? (
              <span className="text-xs text-sky-300">
                Peak momentum ~{formatNumber(channel.velocityBenchmark)} views/day
              </span>
            ) : null}
          </div>
            <div className="grid gap-4 md:grid-cols-2">
              {topVideos.map((video) => (
                <VideoCard key={video.url} video={video} />
              ))}
            </div>
        </div>

        <div className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-slate-950/40 p-4">
          <div>
            <h4 className="text-sm font-semibold text-slate-200">Channels to copy</h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-300">
              {channel.recommendations.map((recommendation) => (
                <li key={recommendation} className="flex gap-2">
                  <span className="mt-[3px] inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
                  <span>{recommendation}</span>
                </li>
              ))}
            </ul>
          </div>
          {channel.contentThemes.length ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Narrative pillars
              </p>
              <div className="flex flex-wrap gap-2">
                {channel.contentThemes.map((theme) => (
                  <span
                    key={theme}
                    className="rounded-full border border-sky-500/20 px-3 py-1 text-[11px] uppercase tracking-wide text-sky-200"
                  >
                    #{theme}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
          {channel.warnings.length ? (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] text-amber-200">
              {channel.warnings.join(" ")}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function VideoCard({ video }: { video: VideoInsight }) {
  return (
    <a
      href={video.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex gap-3 rounded-2xl border border-white/10 bg-slate-950/40 p-3 transition hover:border-sky-500/40 hover:bg-slate-900/60"
    >
      {video.thumbnailUrl ? (
        <div className="relative h-20 w-28 overflow-hidden rounded-xl">
          <Image
            src={video.thumbnailUrl}
            alt={video.title}
            fill
            sizes="160px"
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        </div>
      ) : null}
      <div className="flex flex-1 flex-col justify-between">
        <p className="line-clamp-2 text-sm font-medium text-white group-hover:text-sky-200">
          {video.title}
        </p>
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          {video.viewsText ? <span>{video.viewsText}</span> : null}
          {video.publishedText ? <span>• {video.publishedText}</span> : null}
          {video.velocityViewsPerDay ? (
            <span className="rounded-full bg-sky-500/10 px-2 py-0.5 text-[10px] text-sky-200">
              {formatNumber(Math.round(video.velocityViewsPerDay))} views/day
            </span>
          ) : null}
        </div>
      </div>
    </a>
  );
}

function MetricTile({
  label,
  value,
  tone,
  caption,
}: {
  label: string;
  value: string;
  tone: "sky" | "emerald" | "violet";
  caption?: string;
}) {
  const toneStyles: Record<"sky" | "emerald" | "violet", string> = {
    sky: "border-sky-500/30 bg-sky-500/10 text-sky-100",
    emerald: "border-emerald-500/30 bg-emerald-500/10 text-emerald-100",
    violet: "border-violet-500/30 bg-violet-500/10 text-violet-100",
  };

  return (
    <div className={`rounded-2xl border px-4 py-5 ${toneStyles[tone]}`}>
      <p className="text-xs uppercase tracking-wide text-white/70">{label}</p>
      <p className="mt-2 text-sm font-semibold text-white">{value}</p>
      {caption ? <p className="mt-3 text-[11px] text-white/70">{caption}</p> : null}
    </div>
  );
}

function StatBadge({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2">
      <p className="text-[11px] uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-sm font-semibold text-white">{value}</p>
    </div>
  );
}

function EmptyState() {
  return (
    <section className="rounded-3xl border border-dashed border-white/10 bg-slate-900/40 p-12 text-center text-sm text-slate-400">
      <p>
        Paste a few competitor channels to generate a profitability playbook. We&apos;ll pull
        recent uploads, velocity patterns, and strategy recommendations automatically.
      </p>
    </section>
  );
}

function dash(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return formatNumber(value) ?? "—";
}

function buildChannelHeadline(channel: ChannelMetrics): string | null {
  const parts: string[] = [];
  if (channel.subscriberText) parts.push(channel.subscriberText);
  if (channel.totalVideos) parts.push(`${channel.totalVideos} uploads`);
  if (channel.joinedText) parts.push(channel.joinedText.replace("Joined ", "since "));
  if (!parts.length) return null;
  return parts.join(" • ");
}
