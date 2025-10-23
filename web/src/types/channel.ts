export interface VideoInsight {
  title: string;
  url: string;
  thumbnailUrl?: string;
  views: number | null;
  viewsText: string | null;
  publishedText: string | null;
  publishedAt: string | null;
  velocityViewsPerDay: number | null;
}

export interface ChannelMetrics {
  originalInput: string;
  resolvedHandle?: string;
  channelId?: string;
  title?: string | null;
  description?: string | null;
  subscriberCount: number | null;
  subscriberText: string | null;
  totalViews: number | null;
  totalViewsText: string | null;
  totalVideos: number | null;
  joinedText?: string | null;
  country?: string | null;
  keywords?: string[];
  aboutSummary?: string | null;
  avatarUrl?: string | null;
  bannerUrl?: string | null;
  topVideos: VideoInsight[];
  uploadCadenceDays?: number | null;
  averageViews?: number | null;
  medianViews?: number | null;
  velocityBenchmark?: number | null;
  contentThemes: string[];
  recommendations: string[];
  warnings: string[];
}

export interface AggregateInsights {
  strongestChannel?: {
    title?: string | null;
    handle?: string;
    metric: "subscribers" | "views" | "velocity" | "consistency";
    value: number | null;
    displayValue: string | null;
  };
  recommendedCadence?: string;
  trendingKeywords: string[];
  executionPlaybook: string[];
  notes: string[];
}

export interface AnalyzerResponse {
  generatedAt: string;
  channels: ChannelMetrics[];
  aggregate: AggregateInsights;
}
