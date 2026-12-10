import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bot,
  Calculator,
  CheckCircle2,
  FileSpreadsheet,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AnalysisSubTab,
  AnomalyAlert,
  ExceptionLog,
  MetricCategory,
  MetricDefinition,
  PlatformTable,
  RightTab,
} from '../types';

interface RightPanelProps {
  activeTab: RightTab;
  onTabChange: (tab: RightTab) => void;
  platforms: PlatformTable[];
  alerts: AnomalyAlert[];
  exceptions: ExceptionLog[];
  isAnalyzingAnomalies: boolean;
  onRunAnomalyAnalysis: () => void;
}

const CATEGORY_ORDER: MetricCategory[] = [
  MetricCategory.TRAFFIC,
  MetricCategory.PROMOTION,
  MetricCategory.TRANSACTION,
  MetricCategory.AFTERSALES,
];

function formatNumber(val: number, unit: string): string {
  if (unit === '%' || unit === '倍') {
    return `${val.toFixed(2)}${unit}`;
  }
  return `${val.toLocaleString('zh-CN')}${unit ? ` ${unit}` : ''}`;
}

function calcChangeRate(current: number, previous: number): { text: string; isPositive: boolean; isZero: boolean } {
  if (previous === 0) {
    return { text: current > 0 ? '+100.00%' : '0.00%', isPositive: current > 0, isZero: current === 0 };
  }
  const rate = ((current - previous) / previous) * 100;
  const sign = rate > 0 ? '+' : '';
  return {
    text: `${sign}${rate.toFixed(2)}%`,
    isPositive: rate >= 0,
    isZero: Math.abs(rate) < 0.005,
  };
}

export const RightPanel: React.FC<RightPanelProps> = ({
  activeTab,
  onTabChange,
  platforms,
  alerts,
  exceptions,
  isAnalyzingAnomalies,
  onRunAnomalyAnalysis,
}) => {
  const [analysisSubTab, setAnalysisSubTab] = useState<AnalysisSubTab>('daily');
  const [selectedSheetId, setSelectedSheetId] = useState<string>(platforms[0]?.id || '');

  // Identify metrics that exist in EVERY platform (common metrics)
  const commonMetricNames = useMemo(() => {
    if (platforms.length === 0) return new Set<string>();
    const firstNames = new Set(platforms[0].metrics.map((m) => m.name));
    for (let i = 1; i < platforms.length; i++) {
      const currentNames = new Set(platforms[i].metrics.map((m) => m.name));
      for (const name of Array.from(firstNames)) {
        if (!currentNames.has(name)) {
          firstNames.delete(name);
        }
      }
    }
    return firstNames;
  }, [platforms]);

  // Sort metrics within each platform:
  // 1. Common metrics first (grouped by category)
  // 2. Platform-specific metrics after (grouped by category)
  const sortedPlatforms = useMemo(() => {
    return platforms.map((plat) => {
      const sorted = [...plat.metrics].sort((a, b) => {
        const aCommon = commonMetricNames.has(a.name) ? 0 : 1;
        const bCommon = commonMetricNames.has(b.name) ? 0 : 1;
        if (aCommon !== bCommon) return aCommon - bCommon;
        const aCatIdx = CATEGORY_ORDER.indexOf(a.category);
        const bCatIdx = CATEGORY_ORDER.indexOf(b.category);
        return aCatIdx - bCatIdx;
      });
      return { ...plat, metrics: sorted };
    });
  }, [platforms, commonMetricNames]);

  // Build Analysis Table rows for common metrics
  const analysisMetrics = useMemo(() => {
    if (platforms.length === 0) return [];
    const baseMetrics = platforms[0].metrics.filter((m) => commonMetricNames.has(m.name));
    const filtered =
      analysisSubTab === 'category_daily' || analysisSubTab === 'category_monthly'
        ? baseMetrics.filter(
            (m) => m.category === MetricCategory.TRAFFIC || m.category === MetricCategory.PROMOTION
          )
        : baseMetrics;

    const isMonthly = analysisSubTab === 'monthly' || analysisSubTab === 'category_monthly';

    return filtered.map((baseM) => {
      let totalCurrent = 0;
      let totalPrevious = 0;
      const perPlatform = platforms.map((p) => {
        const found = p.metrics.find((pm) => pm.name === baseM.name);
        const cur = found ? (isMonthly ? found.thisMonthValue : found.todayValue) : 0;
        const prev = found ? (isMonthly ? found.lastMonthValue : found.yesterdayValue) : 0;
        totalCurrent += cur;
        totalPrevious += prev;
        return {
          platformId: p.id,
          platformName: p.name,
          current: cur,
          previous: prev,
          change: calcChangeRate(cur, prev),
        };
      });

      // For ratio metrics like ROI or %, average is more meaningful than sum
      const isRatio = baseM.unit === '倍' || baseM.unit === '%';
      const aggCurrent = isRatio && platforms.length > 0 ? totalCurrent / platforms.length : totalCurrent;
      const aggPrevious = isRatio && platforms.length > 0 ? totalPrevious / platforms.length : totalPrevious;

      return {
        name: baseM.name,
        category: baseM.category,
        unit: baseM.unit,
        isRatio,
        aggCurrent,
        aggPrevious,
        aggChange: calcChangeRate(aggCurrent, aggPrevious),
        perPlatform,
      };
    });
  }, [platforms, commonMetricNames, analysisSubTab]);

  // Chart data for GMV & Traffic comparison
  const chartData = useMemo(() => {
    return platforms.map((p) => {
      const gmv = p.metrics.find((m) => m.name.includes('GMV') || m.name.includes('支付金额'));
      const uv = p.metrics.find((m) => m.name.includes('UV') || m.name.includes('访客'));
      return {
        name: p.name,
        今日GMV: gmv ? gmv.todayValue : 0,
        昨日GMV: gmv ? gmv.yesterdayValue : 0,
        今日访客: uv ? uv.todayValue : 0,
      };
    });
  }, [platforms]);

  return (
    <section className="flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Right Panel Navigation Tabs */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-2">
        <div className="flex">
          <button
            type="button"
            onClick={() => onTabChange('stats')}
            className={`flex items-center gap-1.5 py-3 px-4 text-xs sm:text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'stats'
                ? 'border-slate-900 text-slate-900 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>统计表（分平台）</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('analysis')}
            className={`flex items-center gap-1.5 py-3 px-4 text-xs sm:text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'analysis'
                ? 'border-slate-900 text-slate-900 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>分析表（日/月汇总）</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('alerts')}
            className={`flex items-center gap-1.5 py-3 px-4 text-xs sm:text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'alerts'
                ? 'border-slate-900 text-slate-900 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            <span>异常预警与日志 ({alerts.length + exceptions.length})</span>
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="p-4 sm:p-5 space-y-6 overflow-y-auto max-h-[calc(100vh-11rem)]">
        {activeTab === 'stats' && (() => {
          const activeSheet =
            sortedPlatforms.find((p) => p.id === selectedSheetId) || sortedPlatforms[0];

          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs text-slate-600">
                <span>
                  各平台独立成 Sheet 子表；<strong className="text-slate-900">跨平台通用指标</strong>已自动置顶排列，同大类指标紧邻展示。
                </span>
                <span className="font-mono text-slate-500">
                  共 {platforms.length} 个平台 Sheet · {commonMetricNames.size} 个通用指标
                </span>
              </div>

              {/* Platform Sheet Tabs */}
              {sortedPlatforms.length > 0 ? (
                <>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
                    {sortedPlatforms.map((plat, idx) => {
                      const isActive = activeSheet?.id === plat.id;
                      return (
                        <button
                          key={plat.id}
                          type="button"
                          onClick={() => setSelectedSheetId(plat.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-t-md border border-b-0 whitespace-nowrap transition-colors ${
                            isActive
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                        >
                          <span className="text-[10px] opacity-70">Sheet {idx + 1}</span>
                          <span>{plat.name}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                              isActive ? 'bg-slate-700 text-slate-100' : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {plat.metrics.length}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {activeSheet && (
                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                      <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-semibold">{activeSheet.name}</h3>
                          {activeSheet.subLabel && (
                            <span className="text-xs text-slate-300">{activeSheet.subLabel}</span>
                          )}
                        </div>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-200">
                          {activeSheet.metrics.length} 项指标
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs sm:text-sm">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                              <th className="py-2 px-3 font-medium">指标大类</th>
                              <th className="py-2 px-3 font-medium">细分指标</th>
                              <th className="py-2 px-3 font-medium text-right">今日数值</th>
                              <th className="py-2 px-3 font-medium text-right">昨日数值</th>
                              <th className="py-2 px-3 font-medium text-right">本月累计</th>
                              <th className="py-2 px-3 font-medium text-right">上月累计</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {activeSheet.metrics.map((m: MetricDefinition) => {
                              const isCommon = commonMetricNames.has(m.name);
                              return (
                                <tr key={m.id} className="hover:bg-slate-50/80">
                                  <td className="py-2 px-3 whitespace-nowrap">
                                    <span className="inline-block px-2 py-0.5 text-[11px] font-medium rounded bg-slate-100 text-slate-700">
                                      {m.category}
                                    </span>
                                  </td>
                                  <td className="py-2 px-3 font-medium text-slate-900 whitespace-nowrap">
                                    <div className="flex items-center gap-1.5">
                                      <span>{m.name}</span>
                                      {isCommon && (
                                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-white font-normal">
                                          通用
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900 font-semibold">
                                    {formatNumber(m.todayValue, m.unit)}
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-500">
                                    {formatNumber(m.yesterdayValue, m.unit)}
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900">
                                    {formatNumber(m.thisMonthValue, m.unit)}
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-500">
                                    {formatNumber(m.lastMonthValue, m.unit)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-slate-300 rounded-lg">
                  暂无平台数据，请在左侧新增平台、使用 AI 生成或上传表格。
                </div>
              )}
            </div>
          );
        })()}

        {activeTab === 'analysis' && (
          <div className="space-y-5">
            {/* Sub-tabs for the 4 Analysis Tables */}
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'daily', label: '日汇总（全通用指标）' },
                { id: 'monthly', label: '月汇总（全通用指标）' },
                { id: 'category_daily', label: '指标大类日汇总（流量+推广）' },
                { id: 'category_monthly', label: '指标大类月汇总（流量+推广）' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAnalysisSubTab(tab.id as AnalysisSubTab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                    analysisSubTab === tab.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Formula Explanation Banner */}
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-center justify-between flex-wrap gap-2">
              <span>
                <strong>周期变动计算公式：</strong>
                <code className="ml-1 px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-slate-900">
                  {analysisSubTab.includes('monthly')
                    ? '(本月累计 - 上月累计) / 上月累计 × 100%'
                    : '(今日数值 - 昨日数值) / 昨日数值 × 100%'}
                </code>
              </span>
              <span className="text-slate-500">
                仅汇总所有平台共有指标（共 {analysisMetrics.length} 项）
              </span>
            </div>

            {/* Analysis Summary Table */}
            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="py-2.5 px-3 font-medium">大类</th>
                    <th className="py-2.5 px-3 font-medium">通用指标</th>
                    <th className="py-2.5 px-3 font-medium text-right">
                      {analysisSubTab.includes('monthly') ? '全平台本月汇总' : '全平台今日汇总'}
                    </th>
                    <th className="py-2.5 px-3 font-medium text-right">周期变动 (公式计算)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {analysisMetrics.map((row) => (
                    <tr key={row.name} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 text-[11px] rounded bg-slate-100 text-slate-700 font-medium">
                          {row.category}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">
                        {row.name}
                        {row.isRatio && (
                          <span className="ml-1.5 text-[10px] text-slate-500 font-normal">(均值)</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatNumber(row.aggCurrent, row.unit)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${
                            row.aggChange.isZero
                              ? 'bg-slate-100 text-slate-600'
                              : row.aggChange.isPositive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {!row.aggChange.isZero &&
                            (row.aggChange.isPositive ? (
                              <TrendingUp className="w-3 h-3" />
                            ) : (
                              <TrendingDown className="w-3 h-3" />
                            ))}
                          {row.aggChange.text}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {analysisMetrics.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-500 text-xs">
                        当前平台间暂无共同指标，请在左侧为各平台添加相同名称的通用指标。
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Visual Comparison Chart */}
            <div className="border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-slate-900" />
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  各平台今日 vs 昨日 GMV 对比
                </h4>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#334155' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#cbd5e1',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="今日GMV" fill="#0f172a" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="昨日GMV" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'alerts' && (
          <div className="space-y-6">
            {/* Anomaly Alerts Section */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  数据异常预警（基于统计与分析表自动计算）
                </h3>
                <button
                  type="button"
                  onClick={onRunAnomalyAnalysis}
                  disabled={isAnalyzingAnomalies}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50"
                >
                  <Bot className="w-3.5 h-3.5" />
                  {isAnalyzingAnomalies ? 'AI 分析中...' : 'AI 重新诊断预警'}
                </button>
              </div>

              <div className="space-y-2.5">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="p-3.5 rounded-lg border border-slate-200 bg-white flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            alert.type === 'drop'
                              ? 'bg-rose-600'
                              : alert.type === 'spike'
                              ? 'bg-amber-500'
                              : 'bg-amber-600'
                          }`}
                        />
                        <span className="text-xs font-semibold text-slate-900">
                          {alert.platformName} · {alert.metricName}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{alert.message}</p>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-mono font-semibold px-2 py-0.5 rounded ${
                        alert.changeRate.startsWith('-')
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {alert.changeRate}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* URL Capture Exception Logs */}
            <section className="space-y-3 pt-4 border-t border-slate-200">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                网址采集异常反馈与影响记录
              </h3>
              {exceptions.length === 0 ? (
                <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-600 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>所有已配置网址采集正常，暂无异常记录。</span>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {exceptions.map((exc) => (
                    <div
                      key={exc.id}
                      className="p-3.5 rounded-lg border border-rose-200 bg-rose-50/40 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-rose-900">
                          {exc.platformName} · 采集异常
                        </span>
                        <span className="text-[11px] font-mono text-rose-700">{exc.timestamp}</span>
                      </div>
                      <p className="text-[11px] font-mono text-slate-600 truncate">{exc.url}</p>
                      <p className="text-xs text-slate-800">
                        <strong>异常原因：</strong>
                        {exc.reason}
                      </p>
                      <p className="text-xs text-rose-800">
                        <strong>业务影响：</strong>
                        {exc.impact}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </section>
  );
};
