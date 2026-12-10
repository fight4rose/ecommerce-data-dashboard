import { GoogleGenAI, Type } from '@google/genai';
import { AnomalyAlert, MetricCategory, PlatformTable } from '../types';

const getAiClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY, vertexai: true });
};

export async function discoverEcommerceMetrics(
  platformNames: string
): Promise<{ platforms: PlatformTable[]; note: string }> {
  const ai = getAiClient();
  const prompt = `你是一位资深电商数据分析专家。请为以下电商平台生成标准化的后台数据统计表结构及模拟基准数据：${platformNames}。
要求：
1. 每个平台独立成表。
2. 指标必须归类到以下四个大类之一：'流量指标'、'推广指标'、'交易指标'、'售后指标'。
3. 所有平台都必须包含以下核心通用指标，以便汇总：'访客数 (UV)'（流量指标，人）、'浏览量 (PV)'（流量指标，次）、'推广花费'（推广指标，元）、'推广ROI'（推广指标，倍）、'支付金额 (GMV)'（交易指标，元）。
4. 除此之外，可为每个平台补充1-2个该平台特有的典型指标（如淘宝的'手淘搜索占比'、抖音的'直播间成交占比'、京东的'京东快车花费'等）。
5. 为每个指标提供合理的今日(todayValue)、昨日(yesterdayValue)、本月累计(thisMonthValue)、上月累计(lastMonthValue)数值。`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: {
      role: 'user',
      parts: [{ text: prompt }],
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          note: {
            type: Type.STRING,
            description: '简短说明本次生成的指标体系特点',
          },
          platforms: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                subLabel: { type: Type.STRING },
                metrics: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      category: { type: Type.STRING },
                      unit: { type: Type.STRING },
                      todayValue: { type: Type.NUMBER },
                      yesterdayValue: { type: Type.NUMBER },
                      thisMonthValue: { type: Type.NUMBER },
                      lastMonthValue: { type: Type.NUMBER },
                    },
                    required: [
                      'name',
                      'category',
                      'unit',
                      'todayValue',
                      'yesterdayValue',
                      'thisMonthValue',
                      'lastMonthValue',
                    ],
                  },
                },
              },
              required: ['name', 'subLabel', 'metrics'],
            },
          },
        },
        required: ['note', 'platforms'],
      },
    },
  });

  const parsed = JSON.parse(response.text?.trim() || '{}');
  const validCategories = Object.values(MetricCategory) as string[];

  const platforms: PlatformTable[] = (parsed.platforms || []).map((p: any, pIdx: number) => ({
    id: `plat-ai-${Date.now()}-${pIdx}`,
    name: p.name,
    subLabel: p.subLabel || 'AI 自动识别后台',
    source: 'gemini' as const,
    metrics: (p.metrics || []).map((m: any, mIdx: number) => ({
      id: `m-ai-${Date.now()}-${pIdx}-${mIdx}`,
      name: m.name,
      category: validCategories.includes(m.category)
        ? (m.category as MetricCategory)
        : MetricCategory.TRAFFIC,
      unit: m.unit || '',
      todayValue: Number(m.todayValue) || 0,
      yesterdayValue: Number(m.yesterdayValue) || 0,
      thisMonthValue: Number(m.thisMonthValue) || 0,
      lastMonthValue: Number(m.lastMonthValue) || 0,
      source: 'gemini' as const,
    })),
  }));

  return {
    platforms,
    note: parsed.note || '已通过 Gemini 电商知识库生成最新多平台统计字段。',
  };
}

export async function analyzeUrlAndSimulateCapture(
  url: string,
  platformName: string,
  expectedMetrics: string[]
): Promise<{
  success: boolean;
  extractedValues?: Record<string, number>;
  errorReason?: string;
  impact?: string;
}> {
  // Basic URL validation
  try {
    new URL(url);
  } catch {
    return {
      success: false,
      errorReason: '网址格式无效，无法建立页面连接。',
      impact: `${platformName} 今日数据未更新，需人工修正后台网址。`,
    };
  }

  const ai = getAiClient();
  const prompt = `模拟电商后台页面自动打开与截图OCR数据提取：
目标平台：${platformName}
目标网址：${url}
需要提取的字段：${expectedMetrics.join('、')}

请判断该网址是否属于常见电商后台域名。如果网址包含 "error"、"test" 或明显非正常后台地址，请返回 success: false 并给出合理的异常原因（如登录态失效、页面未更新、字段缺失）及业务影响。否则返回 success: true，并为每个需要提取的字段生成一份合理的今日最新波动数值。`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: {
      role: 'user',
      parts: [{ text: prompt }],
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          success: { type: Type.BOOLEAN },
          errorReason: { type: Type.STRING },
          impact: { type: Type.STRING },
          metricsData: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                metricName: { type: Type.STRING },
                value: { type: Type.NUMBER },
              },
              required: ['metricName', 'value'],
            },
          },
        },
        required: ['success'],
      },
    },
  });

  const parsed = JSON.parse(response.text?.trim() || '{}');
  if (!parsed.success) {
    return {
      success: false,
      errorReason: parsed.errorReason || '页面响应超时或登录态失效，未能截取有效数据看板。',
      impact: parsed.impact || `${platformName} 本周期统计数据暂缺，汇总表将沿用上一周期缓存。`,
    };
  }

  const extractedValues: Record<string, number> = {};
  for (const item of parsed.metricsData || []) {
    extractedValues[item.metricName] = Number(item.value);
  }

  return {
    success: true,
    extractedValues,
  };
}

export async function generateAnomalyInsights(
  platforms: PlatformTable[]
): Promise<AnomalyAlert[]> {
  const ai = getAiClient();
  const summaryData = platforms.map((p) => ({
    platform: p.name,
    metrics: p.metrics.map((m) => ({
      name: m.name,
      category: m.category,
      today: m.todayValue,
      yesterday: m.yesterdayValue,
      thisMonth: m.thisMonthValue,
      lastMonth: m.lastMonthValue,
    })),
  }));

  const prompt = `作为电商数据分析专家，请根据以下多平台实时汇总数据，识别出最值得关注的 2-4 条数据异常预警（如某平台ROI大幅下滑、访客骤降、推广花费激增但成交未涨等）：
${JSON.stringify(summaryData)}`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: {
      role: 'user',
      parts: [{ text: prompt }],
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            platformName: { type: Type.STRING },
            metricName: { type: Type.STRING },
            type: { type: Type.STRING, description: 'drop | spike | warning' },
            message: { type: Type.STRING },
            changeRate: { type: Type.STRING },
          },
          required: ['platformName', 'metricName', 'type', 'message', 'changeRate'],
        },
      },
    },
  });

  const parsed = JSON.parse(response.text?.trim() || '[]');
  return parsed.map((item: any, idx: number) => ({
    id: `alert-ai-${Date.now()}-${idx}`,
    platformName: item.platformName,
    metricName: item.metricName,
    type: item.type === 'drop' || item.type === 'spike' ? item.type : 'warning',
    message: item.message,
    changeRate: item.changeRate,
  }));
}
