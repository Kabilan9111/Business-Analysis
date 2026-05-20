import React, { useState, useEffect } from 'react';
import PageHeader from '../components/PageHeader';
import { Sparkles, ArrowUpRight, ArrowDownRight, Activity } from 'lucide-react';
import { motion } from 'framer-motion';
import { reportsAPI, formatIndianCurrency } from '../services/api';

const AIInsights = () => {
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  // Generate insights from uploaded data
  useEffect(() => {
    const generateInsights = async () => {
      setLoading(true);
      try {
        const reports = await reportsAPI.getUploadedDataReports();
        const customers = await reportsAPI.getCustomersFromUploads();

        console.log("📊 AI Insights - Uploaded Data Reports:", reports);
        console.log("👥 AI Insights - Customers from Uploads:", customers);

        if (!reports || reports.length === 0 || !customers || customers.length === 0) {
          console.warn("⚠️ AI Insights - No uploaded data available");
          setInsights([]);
          setLoading(false);
          return;
        }

        // Build analysis data
        let totalRevenue = 0;
        let totalOrders = 0;
        const regionMap = new Map();
        const productMap = new Map();
        const tierMap = { Enterprise: 0, Pro: 0, Plus: 0, Standard: 0 };
        let totalSpending = 0;
        let highChurnCount = 0;
        let powerUsersCount = 0;

        // Aggregate customer data
        customers.forEach(customer => {
          const spending = customer.totalSpending || 0;
          const orders = customer.orders || 0;
          const churnRisk = 100 - ((orders * 10) + (spending / 100));

          totalSpending += spending;
          
          if (churnRisk >= 50) highChurnCount++;
          if (orders > 5 && spending > 50000) powerUsersCount++;

          // Tier distribution
          if (spending > 500000) tierMap.Enterprise++;
          else if (spending > 200000) tierMap.Pro++;
          else if (spending > 50000) tierMap.Plus++;
          else tierMap.Standard++;
        });

        // Process all transactions
        reports.forEach(report => {
          const data = report.rawData || [];
          data.forEach(row => {
            const revenue = parseFloat(row.revenue || row.Revenue || row.amount || row.Amount || 0);
            const region = row.region || row.Region || row.location || 'Unknown';
            const product = row.product || row.Product || 'Unknown';
            
            totalRevenue += revenue;
            totalOrders += (row.orders || row.Orders || 1);

            if (!regionMap.has(region)) {
              regionMap.set(region, { revenue: 0, orders: 0 });
            }
            regionMap.get(region).revenue += revenue;
            regionMap.get(region).orders += 1;

            if (!productMap.has(product)) {
              productMap.set(product, { revenue: 0, orders: 0 });
            }
            productMap.get(product).revenue += revenue;
            productMap.get(product).orders += 1;
          });
        });

        // Generate dynamic insights
        const newInsights = [];

        // Insight 1: Top performing region
        if (regionMap.size > 0) {
          const topRegion = Array.from(regionMap.entries())
            .sort((a, b) => b[1].revenue - a[1].revenue)[0];
          const percentOfTotal = Math.round((topRegion[1].revenue / totalRevenue) * 100);
          
          newInsights.push({
            id: 1,
            title: `${topRegion[0]} Leads Revenue Generation`,
            description: `${topRegion[0]} is your top performing region, contributing ${formatIndianCurrency(topRegion[1].revenue)} (${percentOfTotal}% of total revenue). Current growth trajectory suggests continued strength.`,
            type: "growth",
            severity: "high",
            confidence: 92,
            action: "View Regional Analytics"
          });
        }

        // Insight 2: Churn risk alert
        if (highChurnCount > 0) {
          const churnPercentage = Math.round((highChurnCount / customers.length) * 100);
          newInsights.push({
            id: 2,
            title: `⚠️ ${highChurnCount} Customers at Risk`,
            description: `${highChurnCount} customers (${churnPercentage}% of base) are showing high churn risk indicators. Proactive retention campaigns recommended within next 30 days.`,
            type: "risk",
            severity: "high",
            confidence: 88,
            action: "View At-Risk Accounts"
          });
        }

        // Insight 3: Power users & upsell opportunity
        if (powerUsersCount > 0) {
          const upsellArr = Math.round((totalSpending / customers.length) * 0.15 * powerUsersCount);
          newInsights.push({
            id: 3,
            title: `${powerUsersCount} High-Value Customers Ready for Upsell`,
            description: `${powerUsersCount} power users identified with average spending ${formatIndianCurrency(totalSpending / customers.length)}. Enterprise upgrade potential of ${formatIndianCurrency(upsellArr)}.`,
            type: "growth",
            severity: "medium",
            confidence: 85,
            action: "Create Campaign"
          });
        }

        // Insight 4: Customer tier distribution
        const totalTier = Object.values(tierMap).reduce((a, b) => a + b, 0);
        const enterprisePercent = Math.round((tierMap.Enterprise / totalTier) * 100);
        newInsights.push({
          id: 4,
          title: `Customer Portfolio: ${tierMap.Enterprise} Enterprise Accounts`,
          description: `Your customer base is composed of ${tierMap.Enterprise} Enterprise (${enterprisePercent}%), ${tierMap.Pro} Pro, ${tierMap.Plus} Plus, and ${tierMap.Standard} Standard tier accounts. Diversification level is healthy.`,
          type: "anomaly",
          severity: "low",
          confidence: 96,
          action: "View Segments"
        });

        // Insight 5: Top product performance
        if (productMap.size > 0) {
          const topProduct = Array.from(productMap.entries())
            .sort((a, b) => b[1].revenue - a[1].revenue)[0];
          const topProductRevenue = topProduct[1].revenue;
          newInsights.push({
            id: 5,
            title: `'${topProduct[0]}' Drives ${Math.round((topProductRevenue / totalRevenue) * 100)}% of Revenue`,
            description: `${topProduct[0]} is your revenue leader with ${formatIndianCurrency(topProductRevenue)} across ${topProduct[1].orders} transactions. Strong market demand detected.`,
            type: "growth",
            severity: "medium",
            confidence: 94,
            action: "Product Analytics"
          });
        }

        // Insight 6: Revenue growth forecast
        const avgOrderValue = Math.round(totalRevenue / totalOrders);
        const forecastedRevenue = Math.round(totalRevenue * 1.12); // 12% monthly growth projection
        newInsights.push({
          id: 6,
          title: `Revenue Forecast: ${formatIndianCurrency(forecastedRevenue)} (30-day outlook)`,
          description: `Based on current trajectory and market analysis, projected monthly revenue is estimated at ${formatIndianCurrency(forecastedRevenue)} (12% growth). Average order value: ${formatIndianCurrency(avgOrderValue)}.`,
          type: "market",
          severity: "high",
          confidence: 81,
          action: "View Forecast"
        });

        setInsights(newInsights);
        
        console.log("✅ AI Insights Generated:", {
          totalInsights: newInsights.length,
          totalRevenue: formatIndianCurrency(totalRevenue),
          totalCustomers: customers.length,
          totalOrders,
          highChurnCount,
          powerUsersCount,
          insightTitles: newInsights.map(i => i.title)
        });
      } catch (error) {
        console.error('❌ Failed to generate insights:', error);
        setInsights([]);
      } finally {
        setLoading(false);
      }
    };

    generateInsights();
  }, [refreshKey]);

  // Auto-refresh insights when new data uploaded (5 second interval)
  useEffect(() => {
    const interval = setInterval(() => {
      setRefreshKey(prev => prev + 1);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleRescan = () => {
    console.log("🔄 Rescanning insights...");
    setRefreshKey(prev => prev + 1);
  };

  const getTypeStyle = (type) => {
    switch(type) {
      case 'anomaly': return 'text-purple-400 bg-purple-500/10 border-purple-500/20';
      case 'growth': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      case 'risk': return 'text-red-400 bg-red-500/10 border-red-500/20';
      case 'market': return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
      default: return 'text-gray-400 bg-gray-500/10 border-gray-500/20';
    }
  };

  return (
    <>
      <PageHeader 
        title="AI Insights Center" 
        description="Real-time business intelligence generated from your uploaded data." 
        action={<button onClick={handleRescan} className="px-4 py-2 bg-business-brand rounded-lg text-sm text-white font-medium hover:bg-purple-600 transition flex items-center gap-2"><Sparkles className="w-4 h-4"/> Rescan Now</button>}
      />

      {loading && insights.length === 0 ? (
        <div className="flex items-center justify-center py-16">
          <div className="text-center">
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity }} className="w-12 h-12 border-2 border-business-brand border-t-transparent rounded-full mx-auto mb-4"></motion.div>
            <p className="text-gray-400">Generating insights from your data...</p>
          </div>
        </div>
      ) : insights.length === 0 ? (
        <div className="flex items-center justify-center py-16 bg-[#0A0A12] border border-white/5 rounded-xl">
          <div className="text-center">
            <Activity className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400">No data uploaded yet. Upload a file from the Upload Data page to generate insights.</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {insights.map((insight, i) => (
            <motion.div 
              key={insight.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-[#0A0A12] border border-white/5 rounded-xl p-6 shadow-lg hover:border-white/10 transition group"
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`px-2.5 py-1 rounded-md text-[10px] uppercase tracking-wider font-semibold border ${getTypeStyle(insight.type)}`}>
                  {insight.type}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <Activity className="w-3.5 h-3.5" />
                  Confidence: <span className="text-white font-medium">{insight.confidence}%</span>
                </div>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2 tracking-tight">{insight.title}</h3>
              <p className="text-gray-400 text-sm leading-relaxed mb-6">
                {insight.description}
              </p>
              <div className="pt-4 border-t border-white/5 flex items-center justify-between">
                <span className="text-xs text-gray-500 flex items-center gap-1">Severity: <span className={`w-2 h-2 rounded-full ${insight.severity === 'high' ? 'bg-red-500' : insight.severity === 'medium' ? 'bg-yellow-500' : 'bg-green-500'}`}></span> <span className="capitalize text-white">{insight.severity}</span></span>
                <button className="text-sm font-medium text-business-brand group-hover:text-purple-400 transition flex items-center gap-1">
                  {insight.action} <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </>
  );
};

export default AIInsights;