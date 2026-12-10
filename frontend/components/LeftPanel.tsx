import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bot,
  Check,
  Copy,
  Database,
  Download,
  Globe,
  Layers,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Edit3,
  Upload,
} from 'lucide-react';
import { LeftTab, MetricCategory, PlatformTable, PlatformUrl } from '../types';

interface LeftPanelProps {
  activeTab: LeftTab;
  onTabChange: (tab: LeftTab) => void;
  platforms: PlatformTable[];
  urls: PlatformUrl[];
  isGeneratingFields: boolean;
  isFetchingUrls: boolean;
  onGenerateWithGemini: (query: string) => void;
  onAddPlatform: (name: string, subLabel: string) => void;
  onDeletePlatform: (platformId: string) => void;
  onMovePlatform: (index: number, direction: 'up' | 'down') => void;
  onAddMetric: (
    platformId: string,
    name: string,
    category: MetricCategory,
    unit: string,
    todayValue: number,
    yesterdayValue: number
  ) => void;
  onDeleteMetric: (platformId: string, metricId: string) => void;
  onMoveMetric: (platformId: string, index: number, direction: 'up' | 'down') => void;
  onImportTable: (file: File) => void;
  onAddUrl: (platformId: string, url: string, pageTitle: string) => void;
  onUpdateUrl: (urlId: string, url: string, pageTitle: string) => void;
  onDeleteUrl: (urlId: string) => void;
  onFetchAllUrls: () => void;
  onFetchSingleUrl: (urlId: string) => void;
  onExportJson: () => void;
  onExportCsv: () => void;
}

export const LeftPanel: React.FC<LeftPanelProps> = ({
  activeTab,
  onTabChange,
  platforms,
  urls,
  isGeneratingFields,
  isFetchingUrls,
  onGenerateWithGemini,
  onAddPlatform,
  onDeletePlatform,
  onMovePlatform,
  onAddMetric,
  onDeleteMetric,
  onMoveMetric,
  onImportTable,
  onAddUrl,
  onUpdateUrl,
  onDeleteUrl,
  onFetchAllUrls,
  onFetchSingleUrl,
  onExportJson,
  onExportCsv,
}) => {
  // Gemini field generation state
  const [aiQuery, setAiQuery] = useState('淘宝（含天猫）、抖音电商、拼多多、京东');

  // Manual add platform state
  const [newPlatName, setNewPlatName] = useState('');
  const [newPlatSub, setNewPlatSub] = useState('');

  // Manual add metric state
  const [targetPlatId, setTargetPlatId] = useState<string>(platforms[0]?.id || '');
  const [newMetricName, setNewMetricName] = useState('');
  const [newMetricCat, setNewMetricCat] = useState<MetricCategory>(MetricCategory.TRAFFIC);
  const [newMetricUnit, setNewMetricUnit] = useState('元');
  const [newMetricToday, setNewMetricToday] = useState('0');
  const [newMetricYesterday, setNewMetricYesterday] = useState('0');

  // URL form state
  const [urlPlatId, setUrlPlatId] = useState<string>(platforms[0]?.id || '');
  const [urlInput, setUrlInput] = useState('');
  const [urlTitle, setUrlTitle] = useState('');
  const [editingUrlId, setEditingUrlId] = useState<string | null>(null);

  // API copy state
  const [copiedApi, setCopiedApi] = useState(false);

  const handleAddPlatformSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlatName.trim()) return;
    onAddPlatform(newPlatName.trim(), newPlatSub.trim() || '自定义平台后台');
    setNewPlatName('');
    setNewPlatSub('');
  };

  const handleAddMetricSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pid = targetPlatId || platforms[0]?.id;
    if (!pid || !newMetricName.trim()) return;
    onAddMetric(
      pid,
      newMetricName.trim(),
      newMetricCat,
      newMetricUnit.trim() || '个',
      Number(newMetricToday) || 0,
      Number(newMetricYesterday) || 0
    );
    setNewMetricName('');
    setNewMetricToday('0');
    setNewMetricYesterday('0');
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    if (editingUrlId) {
      onUpdateUrl(editingUrlId, urlInput.trim(), urlTitle.trim() || '后台数据看板');
      setEditingUrlId(null);
    } else {
      const pid = urlPlatId || platforms[0]?.id;
      if (!pid) return;
      onAddUrl(pid, urlInput.trim(), urlTitle.trim() || '后台数据看板');
    }
    setUrlInput('');
    setUrlTitle('');
  };

  const startEditUrl = (item: PlatformUrl) => {
    setEditingUrlId(item.id);
    setUrlPlatId(item.platformId);
    setUrlInput(item.url);
    setUrlTitle(item.pageTitle);
  };

  const apiEndpointSample = `https://api.internal-erp.company.com/v1/ecommerce/sync`;
  const handleCopyApi = () => {
    navigator.clipboard.writeText(apiEndpointSample);
    setCopiedApi(true);
    setTimeout(() => setCopiedApi(false), 2000);
  };

  return (
    <aside className="flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Left Panel Navigation Tabs */}
      <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50/70">
        <button
          type="button"
          onClick={() => onTabChange('fields')}
          className={`flex items-center justify-center gap-1.5 py-3 px-2 text-xs sm:text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'fields'
              ? 'border-slate-900 text-slate-900 bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>统计字段设定</span>
        </button>
        <button
          type="button"
          onClick={() => onTabChange('urls')}
          className={`flex items-center justify-center gap-1.5 py-3 px-2 text-xs sm:text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'urls'
              ? 'border-slate-900 text-slate-900 bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Globe className="w-4 h-4" />
          <span>网址采集 ({urls.length})</span>
        </button>
        <button
          type="button"
          onClick={() => onTabChange('api')}
          className={`flex items-center justify-center gap-1.5 py-3 px-2 text-xs sm:text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'api'
              ? 'border-slate-900 text-slate-900 bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>数据接口</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="p-4 sm:p-5 space-y-6 overflow-y-auto max-h-[calc(100vh-11rem)]">
        {activeTab === 'fields' && (
          <>
            {/* 1. Gemini AI Field Discovery */}
            <section className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Bot className="w-4 h-4 text-slate-900" />
                  Gemini 智能生成统计表与字段
                </h3>
                <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-medium">
                  gemini-2.5-flash
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                依据电商知识库自动构建各平台独立子表、分类指标及跨平台通用汇总指标。
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  placeholder="输入电商平台，如：淘宝、抖音、京东"
                  className="flex-1 min-w-0 px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                <button
                  type="button"
                  onClick={() => onGenerateWithGemini(aiQuery)}
                  disabled={isGeneratingFields}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingFields ? 'animate-spin' : ''}`} />
                  {isGeneratingFields ? '生成中...' : 'AI 生成'}
                </button>
              </div>
            </section>

            {/* 2. Manual Add Platform */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                手动新增电商平台（自动新建子表并同步至分析表）
              </h3>
              <form onSubmit={handleAddPlatformSubmit} className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                <input
                  type="text"
                  value={newPlatName}
                  onChange={(e) => setNewPlatName(e.target.value)}
                  placeholder="平台名称（如：京东）"
                  className="sm:col-span-2 px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                <input
                  type="text"
                  value={newPlatSub}
                  onChange={(e) => setNewPlatSub(e.target.value)}
                  placeholder="后台简称（如：京准通）"
                  className="sm:col-span-2 px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  新增
                </button>
              </form>
            </section>

            {/* 2.5 Upload Table to Import Fields & Data */}
            <section className="p-3.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/50 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Upload className="w-4 h-4 text-slate-900" />
                  上传表格导入字段与数据
                </h3>
                <span className="text-[11px] text-slate-500">支持 CSV / TSV / JSON</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                直接读取本地导出的运营表格（需包含「平台」「指标名称」列），自动新建或合并到右侧统计表与分析表中。
              </p>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-100 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>选择表格文件上传</span>
                <input
                  type="file"
                  accept=".csv,.tsv,.txt,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onImportTable(file);
                      e.target.value = '';
                    }
                  }}
                />
              </label>
            </section>

            {/* 3. Manual Add Metric */}
            <section className="space-y-2.5 pt-2 border-t border-slate-200">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                手动新增具体数据指标
              </h3>
              <form onSubmit={handleAddMetricSubmit} className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={targetPlatId || platforms[0]?.id || ''}
                    onChange={(e) => setTargetPlatId(e.target.value)}
                    className="px-2.5 py-1.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    {platforms.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newMetricCat}
                    onChange={(e) => setNewMetricCat(e.target.value as MetricCategory)}
                    className="px-2.5 py-1.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    {Object.values(MetricCategory).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={newMetricName}
                    onChange={(e) => setNewMetricName(e.target.value)}
                    placeholder="指标名称（如：加购率）"
                    className="col-span-2 px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  <input
                    type="text"
                    value={newMetricUnit}
                    onChange={(e) => setNewMetricUnit(e.target.value)}
                    placeholder="单位（如：%）"
                    className="px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    step="any"
                    value={newMetricToday}
                    onChange={(e) => setNewMetricToday(e.target.value)}
                    placeholder="今日数值"
                    className="px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  <input
                    type="number"
                    step="any"
                    value={newMetricYesterday}
                    onChange={(e) => setNewMetricYesterday(e.target.value)}
                    placeholder="昨日数值"
                    className="px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    添加指标
                  </button>
                </div>
              </form>
            </section>

            {/* 4. Manage Existing Platforms & Order */}
            <section className="space-y-2.5 pt-2 border-t border-slate-200">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                平台与字段顺序管理（支持删改与排序）
              </h3>
              <div className="space-y-2">
                {platforms.map((plat, pIndex) => (
                  <div key={plat.id} className="border border-slate-200 rounded-lg p-2.5 bg-slate-50/40">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">{plat.name}</span>
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                          {plat.source === 'gemini' ? 'AI' : '手动'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onMovePlatform(pIndex, 'up')}
                          disabled={pIndex === 0}
                          title="上移平台"
                          className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMovePlatform(pIndex, 'down')}
                          disabled={pIndex === platforms.length - 1}
                          title="下移平台"
                          className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePlatform(plat.id)}
                          title="删除平台"
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1">
                      {plat.metrics.map((m, mIndex) => (
                        <div
                          key={m.id}
                          className="flex items-center justify-between text-xs bg-white px-2 py-1 rounded border border-slate-200/80"
                        >
                          <div className="flex items-center gap-1.5 truncate">
                            <span className="text-[10px] px-1 py-0.5 rounded bg-slate-100 text-slate-600">
                              {m.category.replace('指标', '')}
                            </span>
                            <span className="font-medium text-slate-800 truncate">{m.name}</span>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onMoveMetric(plat.id, mIndex, 'up')}
                              disabled={mIndex === 0}
                              className="p-0.5 text-slate-400 hover:text-slate-900 disabled:opacity-30"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onMoveMetric(plat.id, mIndex, 'down')}
                              disabled={mIndex === plat.metrics.length - 1}
                              className="p-0.5 text-slate-400 hover:text-slate-900 disabled:opacity-30"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteMetric(plat.id, m.id)}
                              className="p-0.5 text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {activeTab === 'urls' && (
          <>
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  {editingUrlId ? '编辑采集网址' : '添加电商后台网址'}
                </h3>
                <button
                  type="button"
                  onClick={onFetchAllUrls}
                  disabled={isFetchingUrls || urls.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5" />
                  {isFetchingUrls ? '采集中...' : '一键自主采集与截图分析'}
                </button>
              </div>
              <form onSubmit={handleUrlSubmit} className="space-y-2 p-3 border border-slate-200 rounded-lg bg-slate-50/50">
                {!editingUrlId && (
                  <select
                    value={urlPlatId || platforms[0]?.id || ''}
                    onChange={(e) => setUrlPlatId(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    {platforms.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="url"
                  required
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://sycm.taobao.com/..."
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={urlTitle}
                    onChange={(e) => setUrlTitle(e.target.value)}
                    placeholder="页面说明（如：生意参谋实时看板）"
                    className="flex-1 px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800"
                  >
                    {editingUrlId ? '保存' : '添加'}
                  </button>
                  {editingUrlId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingUrlId(null);
                        setUrlInput('');
                        setUrlTitle('');
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
                    >
                      取消
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                已配置采集网址列表
              </h3>
              <div className="space-y-2">
                {urls.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 border border-slate-200 rounded-lg bg-white space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        {item.platformName} · {item.pageTitle}
                      </span>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                          item.status === 'success'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : item.status === 'error'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : item.status === 'fetching'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {item.status === 'success'
                          ? '采集成功'
                          : item.status === 'error'
                          ? '异常中断'
                          : item.status === 'fetching'
                          ? '采集中...'
                          : '待采集'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate font-mono">{item.url}</p>
                    {item.errorReason && (
                      <p className="text-xs text-rose-600 bg-rose-50 px-2 py-1 rounded">
                        {item.errorReason}
                      </p>
                    )}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-400">
                        {item.lastFetched ? `上次更新: ${item.lastFetched}` : '尚未采集'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onFetchSingleUrl(item.id)}
                          disabled={item.status === 'fetching'}
                          className="text-xs px-2 py-1 rounded border border-slate-200 hover:bg-slate-50 text-slate-700"
                        >
                          单条采集
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditUrl(item)}
                          className="p-1 text-slate-400 hover:text-slate-900"
                          title="编辑"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteUrl(item.id)}
                          className="p-1 text-slate-400 hover:text-rose-600"
                          title="删除"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {activeTab === 'api' && (
          <div className="space-y-4">
            <section className="p-3.5 border border-slate-200 rounded-lg bg-slate-50/60 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                ERP / 库存系统 / 发货系统数据互通接口
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                支持通过标准 RESTful Webhook 或定时拉取方式，将多平台汇总后的 GMV、访客及退款率等核心字段实时同步至公司内部 ERP、库存预警及智能发货系统。
              </p>
              <div className="flex items-center gap-2 pt-1">
                <code className="flex-1 text-xs bg-white border border-slate-300 px-2.5 py-1.5 rounded font-mono text-slate-800 truncate">
                  POST {apiEndpointSample}
                </code>
                <button
                  type="button"
                  onClick={handleCopyApi}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded hover:bg-slate-50"
                >
                  {copiedApi ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedApi ? '已复制' : '复制'}
                </button>
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                标准数据导出（可直接导入财务/ERP系统）
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onExportJson}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800"
                >
                  <Download className="w-3.5 h-3.5" />
                  导出 JSON 数据包
                </button>
                <button
                  type="button"
                  onClick={onExportCsv}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  导出 CSV 汇总表
                </button>
              </div>
            </section>

            <section className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                实时推送 Payload 预览
              </h3>
              <pre className="p-3 rounded-lg bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto max-h-60">
                {JSON.stringify(
                  {
                    timestamp: new Date().toISOString(),
                    platformCount: platforms.length,
                    platforms: platforms.map((p) => ({
                      platform: p.name,
                      metrics: p.metrics.slice(0, 3).map((m) => ({
                        name: m.name,
                        category: m.category,
                        today: m.todayValue,
                        unit: m.unit,
                      })),
                    })),
                  },
                  null,
                  2
                )}
              </pre>
            </section>
          </div>
        )}
      </div>
    </aside>
  );
};
