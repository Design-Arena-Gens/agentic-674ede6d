import { NextResponse } from "next/server";
import { analyzeChannel } from "@/lib/analyze-channel";
import {
  collectThemes,
  formatNumber,
  summariseCadence,
} from "@/lib/channel-utils";
import type { AggregateInsights, AnalyzerResponse, ChannelMetrics } from "@/types/channel";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const inputs = Array.isArray(payload?.channels)
      ? payload.channels
      : typeof payload?.channels === "string"
        ? payload.channels.split("\n")
        : [];

    const cleanInputs = inputs
      .map((value: unknown) => (typeof value === "string" ? value.trim() : ""))
      .filter((value: string) => value.length > 0);

    if (!cleanInputs.length) {
      return NextResponse.json(
        { error: "Provide at least one competitor channel identifier." },
        { status: 400 },
      );
    }

    const analyses = await Promise.all(
      cleanInputs.map((input: string) => analyzeChannel(input)),
    );
    const aggregate = buildAggregateInsights(analyses);

    const response: AnalyzerResponse = {
      generatedAt: new Date().toISOString(),
      channels: analyses,
      aggregate,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Failed to analyse channels", error);
    return NextResponse.json(
      { error: "Unexpected error while analysing channels." },
      { status: 500 },
    );
  }
}

function buildAggregateInsights(channels: ChannelMetrics[]): AggregateInsights {
  const aggregate: AggregateInsights = {
    trendingKeywords: [],
    executionPlaybook: [],
    notes: [],
  };

  if (!channels.length) {
    aggregate.notes?.push("No channels processed.");
    return aggregate;
  }

  const bestSubscriber = pickHighest(channels, (channel) => channel.subscriberCount);
  const bestVelocity = pickHighest(channels, (channel) => channel.velocityBenchmark);
  const strongest = bestVelocity ?? bestSubscriber;

  if (strongest) {
    aggregate.strongestChannel = {
      title: strongest.title,
      handle: strongest.resolvedHandle,
      metric: bestVelocity ? "velocity" : "subscribers",
      value: bestVelocity ? strongest.velocityBenchmark ?? null : strongest.subscriberCount ?? null,
      displayValue: bestVelocity
        ? strongest.velocityBenchmark
          ? `${formatNumber(strongest.velocityBenchmark)} views/day`
          : null
        : strongest.subscriberText ?? (strongest.subscriberCount ? formatNumber(strongest.subscriberCount) : null),
    };
  }

  const cadenceValues = channels
    .map((channel) => channel.uploadCadenceDays)
    .filter((value): value is number => value !== null && value !== undefined && Number.isFinite(value));

  if (cadenceValues.length) {
    const averageCadence =
      cadenceValues.reduce((total, value) => total + value, 0) / cadenceValues.length;
    const cadenceLabel = summariseCadence(averageCadence);
    if (cadenceLabel) {
      aggregate.recommendedCadence = `${cadenceLabel} (~${averageCadence.toFixed(1)} days between uploads)`;
    }
  }

  const keywordFrequency = new Map<string, number>();
  for (const channel of channels) {
    for (const keyword of channel.contentThemes) {
      keywordFrequency.set(keyword, (keywordFrequency.get(keyword) ?? 0) + 1);
    }
  }

  aggregate.trendingKeywords = Array.from(keywordFrequency.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([keyword]) => keyword);

  if (!aggregate.trendingKeywords.length) {
    const fallback = collectThemes(
      channels.flatMap((channel) => channel.topVideos.map((video) => video.title)),
      6,
    );
    aggregate.trendingKeywords = fallback;
  }

  const avgViews = computeAverageAcross(channels, (channel) => channel.averageViews);
  const medianViews = computeAverageAcross(channels, (channel) => channel.medianViews);
  const velocity = computeAverageAcross(
    channels,
    (channel) => channel.velocityBenchmark,
  );

  const cadenceNarrative =
    aggregate.recommendedCadence ??
    (cadenceValues.length
      ? `Ship every ~${(cadenceValues.reduce((sum, value) => sum + value, 0) / cadenceValues.length).toFixed(1)} days`
      : "Establish a weekly cadence");

  const themeNarrative = aggregate.trendingKeywords.length
    ? `Lead with story angles around ${aggregate.trendingKeywords
        .slice(0, 4)
        .map((keyword) => keyword.toUpperCase())
        .join(", ")}`
    : "Mine their top titles for repeatable themes";

  const velocityNarrative = velocity
    ? `Target launch velocity >${formatNumber(Math.round(velocity))} views/day via aggressive first-hour packaging.`
    : "Monitor first 24h retention and CTR to chase algorithmic lift.";

  const averageNarrative = avgViews
    ? `Set greenlight KPI near ${formatNumber(Math.round(avgViews))} organic views per upload.`
    : "Define success metrics from competitor reach benchmarks.";

  aggregate.executionPlaybook = [
    `${themeNarrative}.`,
    `${cadenceNarrative} to stay in the recommendation cycle.`,
    `${averageNarrative}`,
    `${velocityNarrative}`,
  ];

  aggregate.notes = [
    "Data relies on publicly visible metrics—private videos or API limits may hide signals.",
    "Relative dates are approximate; re-run before major launches for fresh insights.",
  ];

  return aggregate;
}

function pickHighest(
  channels: ChannelMetrics[],
  selector: (channel: ChannelMetrics) => number | null | undefined,
): ChannelMetrics | null {
  let best: ChannelMetrics | null = null;
  let bestValue = -Infinity;
  for (const channel of channels) {
    const value = selector(channel);
    if (value !== null && value !== undefined && Number.isFinite(value) && value > bestValue) {
      best = channel;
      bestValue = value;
    }
  }
  return best;
}

function computeAverageAcross(
  channels: ChannelMetrics[],
  selector: (channel: ChannelMetrics) => number | null | undefined,
): number | null {
  const values = channels
    .map((channel) => selector(channel))
    .filter((value): value is number => value !== null && value !== undefined && Number.isFinite(value));
  if (!values.length) return null;
  const sum = values.reduce((total, value) => total + value, 0);
  return sum / values.length;
}
