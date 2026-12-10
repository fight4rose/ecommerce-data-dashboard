export enum MetricCategory {
  TRAFFIC = '流量指标',
  PROMOTION = '推广指标',
  TRANSACTION = '交易指标',
  AFTERSALES = '售后指标',
}

export interface MetricDefinition {
  id: string;
  name: string;
  category: MetricCategory;
  unit: string;
  todayValue: number;
  yesterdayValue: number;
  thisMonthValue: number;
  lastMonthValue: number;
  source: 'gemini' | 'manual';
}

export interface PlatformTable {
  id: string;
  name: string;
  subLabel?: string;
  source: 'gemini' | 'manual';
  metrics: MetricDefinition[];
}

export interface PlatformUrl {
  id: string;
  platformId: string;
  platformName: string;
  url: string;
  pageTitle: string;
  status: 'idle' | 'fetching' | 'success' | 'error';
  lastFetched?: string;
  screenshotPreview?: string;
  errorReason?: string;
}

export interface ExceptionLog {
  id: string;
  timestamp: string;
  platformName: string;
  url: string;
  reason: string;
  impact: string;
  severity: 'high' | 'medium' | 'low';
}

export interface AnomalyAlert {
  id: string;
  platformName: string;
  metricName: string;
  type: 'drop' | 'spike' | 'warning';
  message: string;
  changeRate: string;
}

export type LeftTab = 'fields' | 'urls' | 'api';
export type RightTab = 'stats' | 'analysis' | 'alerts';
export type AnalysisSubTab = 'daily' | 'monthly' | 'category_daily' | 'category_monthly';
