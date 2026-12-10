import React, { useState } from 'react';
import { Activity, Layers, LogOut } from 'lucide-react';
import { LoginGate } from './components/LoginGate';
import {
  INITIAL_ALERTS,
  INITIAL_EXCEPTIONS,
  INITIAL_PLATFORMS,
  INITIAL_URLS,
} from './constants';
import { LeftPanel } from './components/LeftPanel';
import { RightPanel } from './components/RightPanel';
import {
  analyzeUrlAndSimulateCapture,
  discoverEcommerceMetrics,
  generateAnomalyInsights,
} from './services/geminiService';
import {
  AnomalyAlert,
  ExceptionLog,
  LeftTab,
  MetricCategory,
  PlatformTable,
  PlatformUrl,
  RightTab,
} from './types';

const AUTH_STORAGE_KEY = 'ecommerce_analytics_auth';

function getConfiguredPassword(): string {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return (env?.VITE_APP_PASSWORD ?? '').trim();
}

export function App() {
  const configuredPassword = getConfiguredPassword();
  const isPasswordEnabled = configuredPassword.length > 0;

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (!isPasswordEnabled) return true;
    return sessionStorage.getItem(AUTH_STORAGE_KEY) === 'true';
  });

  const [leftTab, setLeftTab] = useState<LeftTab>('fields');
  const [rightTab, setRightTab] = useState<RightTab>('stats');

  const [platforms, setPlatforms] = useState<PlatformTable[]>(INITIAL_PLATFORMS);
  const [urls, setUrls] = useState<PlatformUrl[]>(INITIAL_URLS);
  const [exceptions, setExceptions] = useState<ExceptionLog[]>(INITIAL_EXCEPTIONS);
  const [alerts, setAlerts] = useState<AnomalyAlert[]>(INITIAL_ALERTS);

  const [isGeneratingFields, setIsGeneratingFields] = useState(false);
  const [isFetchingUrls, setIsFetchingUrls] = useState(false);
  const [isAnalyzingAnomalies, setIsAnalyzingAnomalies] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const handleLogout = () => {
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    setIsAuthenticated(false);
  };

  const showBanner = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(null), 4000);
  };

  // 1. Gemini AI Field Generation
  const handleGenerateWithGemini = async (query: string) => {
    setIsGeneratingFields(true);
    try {
      const { platforms: aiPlatforms, note } = await discoverEcommerceMetrics(query);
      if (aiPlatforms.length > 0) {
        setPlatforms(aiPlatforms);
        showBanner(note);
      }
    } catch (err) {
      showBanner('AI 生成字段失败，请检查网络或稍后重试。');
    } finally {
      setIsGeneratingFields(false);
    }
  };

  // 2. Manual Platform CRUD & Reorder
  const handleAddPlatform = (name: string, subLabel: string) => {
    const newPlat: PlatformTable = {
      id: `plat-manual-${Date.now()}`,
      name,
      subLabel,
      source: 'manual',
      metrics: [
        {
          id: `m-man-${Date.now()}-1`,
          name: '访客数 (UV)',
          category: MetricCategory.TRAFFIC,
          unit: '人',
          todayValue: 12000,
          yesterdayValue: 11200,
          thisMonthValue: 340000,
          lastMonthValue: 310000,
          source: 'manual',
        },
        {
          id: `m-man-${Date.now()}-2`,
          name: '浏览量 (PV)',
          category: MetricCategory.TRAFFIC,
          unit: '次',
          todayValue: 38000,
          yesterdayValue: 35000,
          thisMonthValue: 1050000,
          lastMonthValue: 980000,
          source: 'manual',
        },
        {
          id: `m-man-${Date.now()}-3`,
          name: '推广花费',
          category: MetricCategory.PROMOTION,
          unit: '元',
          todayValue: 3200,
          yesterdayValue: 3000,
          thisMonthValue: 92000,
          lastMonthValue: 85000,
          source: 'manual',
        },
        {
          id: `m-man-${Date.now()}-4`,
          name: '推广ROI',
          category: MetricCategory.PROMOTION,
          unit: '倍',
          todayValue: 3.9,
          yesterdayValue: 3.7,
          thisMonthValue: 3.85,
          lastMonthValue: 3.65,
          source: 'manual',
        },
        {
          id: `m-man-${Date.now()}-5`,
          name: '支付金额 (GMV)',
          category: MetricCategory.TRANSACTION,
          unit: '元',
          todayValue: 45000,
          yesterdayValue: 41000,
          thisMonthValue: 1280000,
          lastMonthValue: 1150000,
          source: 'manual',
        },
      ],
    };
    setPlatforms((prev) => [...prev, newPlat]);
    showBanner(`已新增平台「${name}」，并自动同步通用指标至分析表。`);
  };

  const handleDeletePlatform = (platformId: string) => {
    setPlatforms((prev) => prev.filter((p) => p.id !== platformId));
  };

  const handleMovePlatform = (index: number, direction: 'up' | 'down') => {
    setPlatforms((prev) => {
      const next = [...prev];
      const targetIdx = direction === 'up' ? index - 1 : index + 1;
      if (targetIdx < 0 || targetIdx >= next.length) return prev;
      [next[index], next[targetIdx]] = [next[targetIdx], next[index]];
      return next;
    });
  };

  // 3. Manual Metric CRUD & Reorder
  const handleAddMetric = (
    platformId: string,
    name: string,
    category: MetricCategory,
    unit: string,
    todayValue: number,
    yesterdayValue: number
  ) => {
    setPlatforms((prev) =>
      prev.map((p) => {
        if (p.id !== platformId) return p;
        return {
          ...p,
          metrics: [
            ...p.metrics,
            {
              id: `m-man-${Date.now()}`,
              name,
              category,
              unit,
              todayValue,
              yesterdayValue,
              thisMonthValue: todayValue * 28,
              lastMonthValue: yesterdayValue * 28,
              source: 'manual',
            },
          ],
        };
      })
    );
    showBanner(`已添加指标「${name}」。`);
  };

  const handleDeleteMetric = (platformId: string, metricId: string) => {
    setPlatforms((prev) =>
      prev.map((p) =>
        p.id === platformId
          ? { ...p, metrics: p.metrics.filter((m) => m.id !== metricId) }
          : p
      )
    );
  };

  const handleMoveMetric = (platformId: string, index: number, direction: 'up' | 'down') => {
    setPlatforms((prev) =>
      prev.map((p) => {
        if (p.id !== platformId) return p;
        const nextMetrics = [...p.metrics];
        const targetIdx = direction === 'up' ? index - 1 : index + 1;
        if (targetIdx < 0 || targetIdx >= nextMetrics.length) return p;
        [nextMetrics[index], nextMetrics[targetIdx]] = [
          nextMetrics[targetIdx],
          nextMetrics[index],
        ];
        return { ...p, metrics: nextMetrics };
      })
    );
  };

  // 3.5 Import Table (CSV / TSV / JSON)
  const handleImportTable = async (file: File) => {
    try {
      const rawText = await file.text();
      const text = rawText.replace(/^\uFEFF/, '').trim();
      if (!text) {
        showBanner('上传的文件内容为空，请检查后重试。');
        return;
      }

      const validCategories = Object.values(MetricCategory) as string[];
      const normalizeCategory = (cat?: string): MetricCategory => {
        if (!cat) return MetricCategory.TRAFFIC;
        const trimmed = cat.trim();
        if (validCategories.includes(trimmed)) return trimmed as MetricCategory;
        if (trimmed.includes('流量')) return MetricCategory.TRAFFIC;
        if (trimmed.includes('推广')) return MetricCategory.PROMOTION;
        if (trimmed.includes('交易') || trimmed.includes('成交')) return MetricCategory.TRANSACTION;
        if (trimmed.includes('售后') || trimmed.includes('退款')) return MetricCategory.AFTERSALES;
        return MetricCategory.TRAFFIC;
      };

      const importedMap = new Map<string, PlatformTable>();

      if (file.name.toLowerCase().endsWith('.json') || text.startsWith('{') || text.startsWith('[')) {
        const parsed = JSON.parse(text);
        const list = Array.isArray(parsed) ? parsed : parsed.platforms || [];
        list.forEach((p: any, pIdx: number) => {
          const pName = String(p.name || p.platform || `导入平台-${pIdx + 1}`).trim();
          const metrics = (p.metrics || []).map((m: any, mIdx: number) => ({
            id: `m-imp-${Date.now()}-${pIdx}-${mIdx}`,
            name: String(m.name || m.metricName || '未命名指标').trim(),
            category: normalizeCategory(m.category),
            unit: String(m.unit || ''),
            todayValue: Number(m.todayValue ?? m.today ?? 0) || 0,
            yesterdayValue: Number(m.yesterdayValue ?? m.yesterday ?? 0) || 0,
            thisMonthValue: Number(m.thisMonthValue ?? m.thisMonth ?? 0) || 0,
            lastMonthValue: Number(m.lastMonthValue ?? m.lastMonth ?? 0) || 0,
            source: 'manual' as const,
          }));
          importedMap.set(pName, {
            id: `plat-imp-${Date.now()}-${pIdx}`,
            name: pName,
            subLabel: p.subLabel || '表格导入',
            source: 'manual',
            metrics,
          });
        });
      } else {
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        if (lines.length < 2) {
          showBanner('表格至少需要包含表头与一行数据。');
          return;
        }
        const delimiter = lines[0].includes('\t') ? '\t' : ',';
        const headers = lines[0].split(delimiter).map((h) => h.trim().replace(/^"|"$/g, ''));

        const findCol = (keywords: string[]) =>
          headers.findIndex((h) => keywords.some((k) => h.toLowerCase().includes(k.toLowerCase())));

        const idxPlat = findCol(['平台', 'platform']);
        const idxCat = findCol(['大类', '分类', 'category']);
        const idxName = findCol(['指标名称', '指标', 'metric', 'name']);
        const idxUnit = findCol(['单位', 'unit']);
        const idxToday = findCol(['今日', 'today']);
        const idxYesterday = findCol(['昨日', 'yesterday']);
        const idxThisMonth = findCol(['本月', 'thisMonth']);
        const idxLastMonth = findCol(['上月', 'lastMonth']);

        if (idxPlat === -1 || idxName === -1) {
          showBanner('未识别到「平台」或「指标名称」列，请使用标准导出格式。');
          return;
        }

        lines.slice(1).forEach((line, rowIdx) => {
          const cols = line.split(delimiter).map((c) => c.trim().replace(/^"|"$/g, ''));
          const pName = cols[idxPlat];
          const mName = cols[idxName];
          if (!pName || !mName) return;

          if (!importedMap.has(pName)) {
            importedMap.set(pName, {
              id: `plat-imp-${Date.now()}-${rowIdx}`,
              name: pName,
              subLabel: '表格导入',
              source: 'manual',
              metrics: [],
            });
          }

          const todayVal = idxToday !== -1 ? Number(cols[idxToday]) || 0 : 0;
          const yesterdayVal = idxYesterday !== -1 ? Number(cols[idxYesterday]) || 0 : 0;
          const thisMonthVal = idxThisMonth !== -1 ? Number(cols[idxThisMonth]) || 0 : todayVal * 28;
          const lastMonthVal = idxLastMonth !== -1 ? Number(cols[idxLastMonth]) || 0 : yesterdayVal * 28;

          importedMap.get(pName)!.metrics.push({
            id: `m-imp-${Date.now()}-${rowIdx}`,
            name: mName,
            category: normalizeCategory(idxCat !== -1 ? cols[idxCat] : undefined),
            unit: idxUnit !== -1 ? cols[idxUnit] : '',
            todayValue: todayVal,
            yesterdayValue: yesterdayVal,
            thisMonthValue: thisMonthVal,
            lastMonthValue: lastMonthVal,
            source: 'manual',
          });
        });
      }

      if (importedMap.size === 0) {
        showBanner('未能从表格中解析出有效数据，请检查表格格式。');
        return;
      }

      let totalMetricsCount = 0;
      importedMap.forEach((p) => {
        totalMetricsCount += p.metrics.length;
      });

      setPlatforms((prev) => {
        const next = [...prev];
        importedMap.forEach((impPlat, pName) => {
          const existingIdx = next.findIndex((p) => p.name === pName);
          if (existingIdx !== -1) {
            const existing = next[existingIdx];
            const mergedMetrics = [...existing.metrics];
            impPlat.metrics.forEach((im) => {
              const mIdx = mergedMetrics.findIndex((em) => em.name === im.name);
              if (mIdx !== -1) {
                mergedMetrics[mIdx] = { ...mergedMetrics[mIdx], ...im, id: mergedMetrics[mIdx].id };
              } else {
                mergedMetrics.push(im);
              }
            });
            next[existingIdx] = { ...existing, metrics: mergedMetrics };
          } else {
            next.push(impPlat);
          }
        });
        return next;
      });

      showBanner(`已成功读取表格：导入 ${importedMap.size} 个平台、共 ${totalMetricsCount} 项指标。`);
    } catch {
      showBanner('表格解析失败，请确认文件为有效的 CSV、TSV 或 JSON 格式。');
    }
  };

  // 4. URL Management & Autonomous Capture
  const handleAddUrl = (platformId: string, url: string, pageTitle: string) => {
    const plat = platforms.find((p) => p.id === platformId);
    const newUrl: PlatformUrl = {
      id: `url-${Date.now()}`,
      platformId,
      platformName: plat?.name || '未知平台',
      url,
      pageTitle,
      status: 'idle',
    };
    setUrls((prev) => [...prev, newUrl]);
  };

  const handleUpdateUrl = (urlId: string, url: string, pageTitle: string) => {
    setUrls((prev) =>
      prev.map((u) => (u.id === urlId ? { ...u, url, pageTitle, status: 'idle' } : u))
    );
  };

  const handleDeleteUrl = (urlId: string) => {
    setUrls((prev) => prev.filter((u) => u.id !== urlId));
  };

  const executeCaptureForUrl = async (target: PlatformUrl) => {
    setUrls((prev) =>
      prev.map((u) => (u.id === target.id ? { ...u, status: 'fetching', errorReason: undefined } : u))
    );
    const plat = platforms.find((p) => p.id === target.platformId);
    const expectedMetrics = plat ? plat.metrics.map((m) => m.name) : [];

    const result = await analyzeUrlAndSimulateCapture(
      target.url,
      target.platformName,
      expectedMetrics
    );

    const nowStr = new Date().toLocaleString('zh-CN', { hour12: false });

    if (!result.success) {
      setUrls((prev) =>
        prev.map((u) =>
          u.id === target.id
            ? { ...u, status: 'error', lastFetched: nowStr, errorReason: result.errorReason }
            : u
        )
      );
      setExceptions((prev) => [
        {
          id: `exc-${Date.now()}`,
          timestamp: nowStr,
          platformName: target.platformName,
          url: target.url,
          reason: result.errorReason || '页面打开失败',
          impact: result.impact || '本周期数据未能更新',
          severity: 'high',
        },
        ...prev,
      ]);
    } else {
      setUrls((prev) =>
        prev.map((u) =>
          u.id === target.id ? { ...u, status: 'success', lastFetched: nowStr } : u
        )
      );
      if (result.extractedValues && plat) {
        setPlatforms((prev) =>
          prev.map((p) => {
            if (p.id !== plat.id) return p;
            return {
              ...p,
              metrics: p.metrics.map((m) => {
                const newVal = result.extractedValues?.[m.name];
                return typeof newVal === 'number' && !Number.isNaN(newVal)
                  ? { ...m, todayValue: newVal }
                  : m;
              }),
            };
          })
        );
      }
    }
  };

  const handleFetchSingleUrl = async (urlId: string) => {
    const target = urls.find((u) => u.id === urlId);
    if (!target) return;
    await executeCaptureForUrl(target);
    showBanner(`已完成「${target.platformName}」网址采集与截图分析。`);
  };

  const handleFetchAllUrls = async () => {
    setIsFetchingUrls(true);
    for (const item of urls) {
      await executeCaptureForUrl(item);
    }
    setIsFetchingUrls(false);
    showBanner('已完成全部网址的自主采集、截图分析与异常检测。');
  };

  // 5. AI Anomaly Analysis
  const handleRunAnomalyAnalysis = async () => {
    setIsAnalyzingAnomalies(true);
    try {
      const newAlerts = await generateAnomalyInsights(platforms);
      if (newAlerts.length > 0) {
        setAlerts(newAlerts);
        showBanner('已根据最新统计表与分析表更新异常预警。');
      }
    } catch {
      showBanner('AI 异常诊断失败，请稍后重试。');
    } finally {
      setIsAnalyzingAnomalies(false);
    }
  };

  // 6. Export JSON / CSV for ERP & Inventory Systems
  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), platforms }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ecommerce-analytics-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const rows = [['平台', '指标大类', '指标名称', '单位', '今日数值', '昨日数值', '本月累计', '上月累计']];
    platforms.forEach((p) => {
      p.metrics.forEach((m) => {
        rows.push([
          p.name,
          m.category,
          m.name,
          m.unit,
          String(m.todayValue),
          String(m.yesterdayValue),
          String(m.thisMonthValue),
          String(m.lastMonthValue),
        ]);
      });
    });
    const csvContent = '\uFEFF' + rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ecommerce-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isPasswordEnabled && !isAuthenticated) {
    return (
      <LoginGate
        expectedPassword={configuredPassword}
        onLoginSuccess={() => {
          setIsAuthenticated(true);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Header Bar */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 sticky top-0 z-20">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
                电商多平台数据汇总及分析表
              </h1>
              <p className="text-xs text-slate-500">
                多平台指标统一口径 · 自主网址采集与截图分析 · ERP/库存/发货系统数据互通
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {statusBanner && (
              <span className="text-xs px-3 py-1 rounded-full bg-slate-900 text-white font-medium">
                {statusBanner}
              </span>
            )}
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md">
              <Activity className="w-3.5 h-3.5 text-emerald-600" />
              <span>已接入 {platforms.length} 个平台</span>
            </div>
            {isPasswordEnabled && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>退出登录</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Split Layout: Left 40% + Right 60% on desktop, stacked on mobile */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto p-4 sm:p-6">
        <div className="flex flex-col lg:flex-row gap-5 items-stretch">
          {/* Left Input Panel (40%) */}
          <div className="w-full lg:w-[40%] shrink-0">
            <LeftPanel
              activeTab={leftTab}
              onTabChange={setLeftTab}
              platforms={platforms}
              urls={urls}
              isGeneratingFields={isGeneratingFields}
              isFetchingUrls={isFetchingUrls}
              onGenerateWithGemini={handleGenerateWithGemini}
              onAddPlatform={handleAddPlatform}
              onDeletePlatform={handleDeletePlatform}
              onMovePlatform={handleMovePlatform}
              onAddMetric={handleAddMetric}
              onDeleteMetric={handleDeleteMetric}
              onMoveMetric={handleMoveMetric}
              onImportTable={handleImportTable}
              onAddUrl={handleAddUrl}
              onUpdateUrl={handleUpdateUrl}
              onDeleteUrl={handleDeleteUrl}
              onFetchAllUrls={handleFetchAllUrls}
              onFetchSingleUrl={handleFetchSingleUrl}
              onExportJson={handleExportJson}
              onExportCsv={handleExportCsv}
            />
          </div>

          {/* Right Result Display Panel (60%) */}
          <div className="w-full lg:w-[60%] min-w-0">
            <RightPanel
              activeTab={rightTab}
              onTabChange={setRightTab}
              platforms={platforms}
              alerts={alerts}
              exceptions={exceptions}
              isAnalyzingAnomalies={isAnalyzingAnomalies}
              onRunAnomalyAnalysis={handleRunAnomalyAnalysis}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
