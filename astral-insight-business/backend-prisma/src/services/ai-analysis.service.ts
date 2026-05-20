import { OpenAI } from 'openai';
import { prisma } from '../config/prisma';
import { logger } from '../utils/logger';
import { ParsedRow } from './file-parser.service';

export interface BusinessInsight {
  type: string; // 'revenue', 'customer', 'product', 'trend', 'anomaly'
  title: string;
  description: string;
  metric: string;
  value: number | string;
  confidence: number; // 0-100
  recommendation?: string;
}

export interface AggregatedMetrics {
  totalRevenue?: number;
  totalOrders?: number;
  uniqueCustomers?: number;
  averageOrderValue?: number;
  productCount?: number;
  topProduct?: string;
  topRegion?: string;
  conversionRate?: number;
  revenueByRegion?: Record<string, number>;
  revenueByProduct?: Record<string, number>;
  revenueByChannel?: Record<string, number>;
  monthlyTrend?: Array<{ month: string; revenue: number }>;
  churnRate?: number;
  customerLifetimeValue?: number;
}

export class AIAnalysisService {
  private openai: OpenAI | null = null;

  constructor() {
    if (process.env.OPENAI_API_KEY) {
      this.openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });
    }
  }

  // ============================================================================
  // AGGREGATE BUSINESS METRICS FROM PARSED DATA
  // ============================================================================
  async aggregateMetrics(
    data: ParsedRow[],
    headers: string[],
    dataCategory: string
  ): Promise<AggregatedMetrics> {
    const metrics: AggregatedMetrics = {};

    // Map headers to lowercase for flexible matching
    const headerMap = this.createHeaderMap(headers);

    if (dataCategory === 'order' || this.hasOrderData(headerMap)) {
      metrics.totalOrders = data.length;
      metrics.totalRevenue = this.sumNumericColumn(data, headerMap.amount);
      metrics.averageOrderValue = metrics.totalRevenue! / metrics.totalOrders;
      metrics.uniqueCustomers = new Set(
        data.map(row => row[headerMap.customerId] || row[headerMap.customer])
      ).size;
    }

    if (dataCategory === 'customer' || this.hasCustomerData(headerMap)) {
      metrics.uniqueCustomers = data.length;
      metrics.customerLifetimeValue = this.sumNumericColumn(data, headerMap.ltv) / data.length;
    }

    if (dataCategory === 'product' || this.hasProductData(headerMap)) {
      metrics.productCount = data.length;
      metrics.topProduct = this.findTopProduct(data, headerMap);
    }

    // Revenue by region
    if (headerMap.region) {
      metrics.revenueByRegion = this.groupByDimension(data, headerMap.region, headerMap.amount);
      metrics.topRegion = Object.entries(metrics.revenueByRegion).sort(
        ([, a], [, b]) => b - a
      )[0]?.[0];
    }

    // Revenue by product
    if (headerMap.product) {
      metrics.revenueByProduct = this.groupByDimension(data, headerMap.product, headerMap.amount);
    }

    // Revenue by channel
    if (headerMap.channel) {
      metrics.revenueByChannel = this.groupByDimension(data, headerMap.channel, headerMap.amount);
    }

    // Monthly trend
    if (headerMap.date) {
      metrics.monthlyTrend = this.extractMonthlyTrend(data, headerMap.date, headerMap.amount);
    }

    // Calculate metrics
    if (metrics.totalRevenue) {
      metrics.conversionRate = (metrics.totalOrders || 0) / (metrics.uniqueCustomers || 1) * 100;
    }

    logger.info(`Aggregated metrics: ${JSON.stringify(metrics)}`);
    return metrics;
  }

  // ============================================================================
  // CREATE FLEXIBLE HEADER MAP
  // ============================================================================
  private createHeaderMap(headers: string[]): Record<string, string> {
    const map: Record<string, string> = {};
    const lower = headers.map(h => h.toLowerCase());

    map.amount = headers[lower.findIndex(h => h.includes('amount') || h.includes('revenue') || h.includes('total'))];
    map.customerId = headers[lower.findIndex(h => h.includes('customer') && h.includes('id'))];
    map.customer = headers[lower.findIndex(h => h.includes('customer') || h.includes('client'))];
    map.product = headers[lower.findIndex(h => h.includes('product'))];
    map.region = headers[lower.findIndex(h => h.includes('region') || h.includes('location') || h.includes('area'))];
    map.channel = headers[lower.findIndex(h => h.includes('channel') || h.includes('source'))];
    map.date = headers[lower.findIndex(h => h.includes('date') || h.includes('time'))];
    map.ltv = headers[lower.findIndex(h => h.includes('ltv') || h.includes('lifetime'))];
    map.status = headers[lower.findIndex(h => h.includes('status'))];

    return map;
  }

  private hasOrderData(headerMap: Record<string, string>): boolean {
    return !!(headerMap.amount && headerMap.customerId);
  }

  private hasCustomerData(headerMap: Record<string, string>): boolean {
    return !!(headerMap.customerId && headerMap.ltv);
  }

  private hasProductData(headerMap: Record<string, string>): boolean {
    return !!(headerMap.product && (headerMap.amount || headerMap.channel));
  }

  // ============================================================================
  // METRIC CALCULATION HELPERS
  // ============================================================================
  private sumNumericColumn(data: ParsedRow[], columnName?: string): number {
    if (!columnName) return 0;
    return data.reduce((sum, row) => {
      const val = parseFloat(row[columnName]);
      return sum + (isNaN(val) ? 0 : val);
    }, 0);
  }

  private findTopProduct(data: ParsedRow[], headerMap: Record<string, string>): string {
    if (!headerMap.product) return 'N/A';
    const grouped = this.groupByDimension(data, headerMap.product, headerMap.amount);
    return Object.entries(grouped).sort(([, a], [, b]) => b - a)[0]?.[0] || 'N/A';
  }

  private groupByDimension(
    data: ParsedRow[],
    dimensionCol: string,
    amountCol?: string
  ): Record<string, number> {
    const grouped: Record<string, number> = {};
    data.forEach(row => {
      const dimension = row[dimensionCol];
      const amount = amountCol ? parseFloat(row[amountCol]) : 1;
      if (dimension && !isNaN(amount)) {
        grouped[dimension] = (grouped[dimension] || 0) + amount;
      }
    });
    return grouped;
  }

  private extractMonthlyTrend(
    data: ParsedRow[],
    dateCol: string,
    amountCol?: string
  ): Array<{ month: string; revenue: number }> {
    const monthlyData: Record<string, number> = {};

    data.forEach(row => {
      try {
        const date = new Date(row[dateCol]);
        if (!isNaN(date.getTime())) {
          const month = date.toISOString().substring(0, 7); // YYYY-MM
          const amount = amountCol ? parseFloat(row[amountCol]) : 1;
          if (!isNaN(amount)) {
            monthlyData[month] = (monthlyData[month] || 0) + amount;
          }
        }
      } catch (e) {
        // Skip invalid dates
      }
    });

    return Object.entries(monthlyData)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, revenue]) => ({ month, revenue }));
  }

  // ============================================================================
  // AI-POWERED INSIGHT GENERATION
  // ============================================================================
  async generateInsights(
    fileUploadId: string,
    data: ParsedRow[],
    metrics: AggregatedMetrics,
    dataCategory: string
  ): Promise<BusinessInsight[]> {
    const insights: BusinessInsight[] = [];

    // Add automatic insights before AI
    insights.push(...this.generateAutomaticInsights(metrics, dataCategory));

    // Generate AI insights if OpenAI available
    if (this.openai) {
      try {
        const aiInsights = await this.generateAIInsights(metrics, dataCategory);
        insights.push(...aiInsights);
      } catch (error) {
        logger.warn(`Failed to generate AI insights: ${error}`);
      }
    }

    // Save insights to database
    for (const insight of insights) {
      try {
        // Save to UploadedBusinessMetric or RevenueInsight based on type
        if (insight.type === 'metric') {
          await prisma.uploadedBusinessMetric.create({
            data: {
              fileUploadId,
              metricDate: new Date(),
              metricType: insight.metric,
              metricName: insight.title,
              metricValue: parseFloat(String(insight.value)),
              aiInsight: insight.description,
            },
          });
        } else {
          await prisma.revenueInsight.create({
            data: {
              title: insight.title,
              description: insight.description,
              insightType: insight.type,
              category: insight.metric,
              confidenceScore: insight.confidence,
              severity: insight.confidence > 80 ? 'high' : insight.confidence > 60 ? 'medium' : 'low',
            },
          });
        }
      } catch (e) {
        logger.warn(`Failed to save insight: ${e}`);
      }
    }

    return insights;
  }

  private generateAutomaticInsights(metrics: AggregatedMetrics, category: string): BusinessInsight[] {
    const insights: BusinessInsight[] = [];

    if (metrics.totalRevenue) {
      insights.push({
        type: 'metric',
        title: 'Total Revenue',
        description: `Your uploaded data shows total revenue of ₹${this.formatIndianNumber(metrics.totalRevenue)}`,
        metric: 'revenue',
        value: metrics.totalRevenue,
        confidence: 95,
      });
    }

    if (metrics.averageOrderValue) {
      insights.push({
        type: 'metric',
        title: 'Average Order Value',
        description: `Average order value is ₹${this.formatIndianNumber(metrics.averageOrderValue)}. Consider upselling to increase this metric.`,
        metric: 'aov',
        value: metrics.averageOrderValue,
        confidence: 90,
        recommendation: 'Implement product bundling to increase AOV',
      });
    }

    if (metrics.uniqueCustomers) {
      insights.push({
        type: 'metric',
        title: 'Unique Customers',
        description: `Your data includes ${metrics.uniqueCustomers} unique customers.`,
        metric: 'customers',
        value: metrics.uniqueCustomers,
        confidence: 95,
      });
    }

    if (metrics.topRegion) {
      const revenue = metrics.revenueByRegion?.[metrics.topRegion] || 0;
      insights.push({
        type: 'positive',
        title: 'Top Performing Region',
        description: `${metrics.topRegion} is your strongest market with ₹${this.formatIndianNumber(revenue)} in revenue.`,
        metric: 'region',
        value: metrics.topRegion,
        confidence: 85,
        recommendation: `Allocate more resources to ${metrics.topRegion} and replicate successful strategies there.`,
      });
    }

    if (metrics.conversionRate) {
      const rate = (metrics.totalOrders || 0) / (metrics.uniqueCustomers || 1);
      if (rate < 0.5) {
        insights.push({
          type: 'warning',
          title: 'Low Conversion Rate',
          description: `Your conversion rate is ${(rate * 100).toFixed(2)}%. Industry average is 2-3%.`,
          metric: 'conversion',
          value: rate,
          confidence: 80,
          recommendation: 'Optimize checkout process, improve product descriptions, and reduce friction points.',
        });
      }
    }

    return insights;
  }

  private async generateAIInsights(metrics: AggregatedMetrics, category: string): Promise<BusinessInsight[]> {
    if (!this.openai) return [];

    const prompt = `Based on these business metrics from uploaded data, generate 3 actionable AI insights:
    
Category: ${category}
Metrics: ${JSON.stringify(metrics, null, 2)}

Respond with JSON array of 3 objects with: title, description, type (positive|warning|opportunity), metric, recommendation

Keep insights concise and actionable.`;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 1000,
      });

      const content = response.choices[0]?.message?.content || '[]';
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (!jsonMatch) return [];

      const parsed = JSON.parse(jsonMatch[0]);
      return parsed.map((insight: any) => ({
        type: insight.type || 'info',
        title: insight.title,
        description: insight.description,
        metric: insight.metric,
        value: 'AI Generated',
        confidence: 75,
        recommendation: insight.recommendation,
      }));
    } catch (error) {
      logger.warn(`AI insight generation failed: ${error}`);
      return [];
    }
  }

  // ============================================================================
  // DATABASE RECORD CREATION
  // ============================================================================
  async createCustomersFromData(fileUploadId: string, data: ParsedRow[], headerMap: Record<string, string>) {
    const customersToCreate = [];

    for (const row of data.slice(0, 100)) { // Limit to 100 for demo
      if (!headerMap.customer) continue;

      const customer = row[headerMap.customer];
      if (!customer) continue;

      customersToCreate.push({
        fullName: String(customer),
        email: `customer_${Date.now()}_${Math.random()}@uploaded.local`,
        companyName: row[headerMap.region] || 'N/A',
        region: row[headerMap.region] || 'Unknown',
        city: 'Uploaded',
        state: 'N/A',
        industry: 'Uploaded Data',
      });
    }

    try {
      await prisma.customer.createMany({
        data: customersToCreate,
        skipDuplicates: true,
      });
      logger.info(`Created ${customersToCreate.length} customers from uploaded data`);
    } catch (error) {
      logger.warn(`Failed to create customers: ${error}`);
    }
  }

  async createOrdersFromData(fileUploadId: string, data: ParsedRow[], headerMap: Record<string, string>) {
    const ordersToCreate = [];

    // Get first customer for linking
    const customer = await prisma.customer.findFirst();
    const product = await prisma.product.findFirst();

    if (!customer || !product) {
      logger.warn('No customer or product found for order creation');
      return;
    }

    for (const row of data.slice(0, 50)) {
      if (!headerMap.amount) continue;

      const amount = parseFloat(row[headerMap.amount]);
      if (isNaN(amount)) continue;

      ordersToCreate.push({
        orderId: `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        customerId: customer.id,
        productId: product.id,
        amount: amount.toString(),
        quantity: 1,
        region: row[headerMap.region] || 'Unknown',
        city: 'Uploaded',
      });
    }

    try {
      await prisma.order.createMany({
        data: ordersToCreate,
        skipDuplicates: true,
      });
      logger.info(`Created ${ordersToCreate.length} orders from uploaded data`);
    } catch (error) {
      logger.warn(`Failed to create orders: ${error}`);
    }
  }

  // ============================================================================
  // HELPER: Format Indian Numbers
  // ============================================================================
  private formatIndianNumber(num: number): string {
    if (num >= 10000000) return (num / 10000000).toFixed(2) + 'Cr';
    if (num >= 100000) return (num / 100000).toFixed(2) + 'L';
    if (num >= 1000) return (num / 1000).toFixed(2) + 'k';
    return num.toFixed(2);
  }
}
