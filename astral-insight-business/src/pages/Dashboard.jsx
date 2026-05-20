import React, { useState, useEffect } from "react";
import PageHeader from "../components/PageHeader";
import { ArrowUpRight, ArrowDownRight, Sparkles, RefreshCw, AlertCircle } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { motion } from "framer-motion";
import { reportsAPI, formatIndianCurrency } from "../services/api.js";

const KPIcard = ({ title, value, change, isPositive, delay, loading }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    className="bg-[#0A0A12] border border-white/5 rounded-xl p-5 shadow-lg relative overflow-hidden group hover:border-white/10 transition-colors"
  >
    <div className="text-sm font-medium text-gray-400 mb-1">{title}</div>
    <div className="text-2xl font-bold text-white mb-2">{loading ? "..." : value}</div>
    <div className="flex items-center gap-1.5 text-xs">
      {!loading && (
        <>
          <span className={`flex items-center px-1.5 py-0.5 rounded font-medium ${isPositive ? "text-emerald-400 bg-emerald-500/10" : "text-red-400 bg-red-500/10"}`}>
            {isPositive ? <ArrowUpRight className="w-3 h-3 mr-1" /> : <ArrowDownRight className="w-3 h-3 mr-1" />}
            {change}
          </span>
          <span className="text-gray-500">from last month</span>
        </>
      )}
      {loading && <span className="text-gray-500">Loading...</span>}
    </div>
  </motion.div>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#0A0A12] border border-white/10 p-3 rounded-lg shadow-xl">
        <p className="text-gray-400 text-xs mb-1">{label}</p>
        <p className="text-white font-bold text-lg">{formatIndianCurrency(payload[0].value)}</p>
      </div>
    );
  }
  return null;
};

const Dashboard = () => {
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [dashboardData, setDashboardData] = useState({
    totalRevenue: 0,
    activeCustomers: 0,
    churnRate: 0,
    predictedGrowth: 0,
    revenueByMonth: [],
    recentTransactions: [],
    aiInsights: [],
    prevMonthRevenue: 0
  });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const reports = await reportsAPI.getUploadedDataReports();
        const customers = await reportsAPI.getCustomersFromUploads();

        if (!reports || reports.length === 0) {
          setDashboardData({
            totalRevenue: 0,
            activeCustomers: 0,
            churnRate: 0,
            predictedGrowth: 0,
            revenueByMonth: [],
            recentTransactions: [],
            aiInsights: [],
            prevMonthRevenue: 0
          });
          setLoading(false);
          return;
        }

        // Calculate total revenue and collect all transactions
        let totalRevenue = 0;
        let allTransactions = [];
        const monthlyRevenue = {};

        reports.forEach(report => {
          if (report.rawData && Array.isArray(report.rawData)) {
            report.rawData.forEach(row => {
              // Get revenue amount
              const revenueKey = Object.keys(row).find(k => 
                k.toLowerCase().includes('revenue') || 
                k.toLowerCase().includes('amount') || 
                k.toLowerCase().includes('final_amount')
              );
              const revenue = parseFloat(row[revenueKey]) || 0;
              totalRevenue += revenue;

              // Get date for monthly grouping
              const dateKey = Object.keys(row).find(k => 
                k.toLowerCase().includes('date') || 
                k.toLowerCase().includes('order_date')
              );
              const dateStr = row[dateKey];
              
              if (dateStr) {
                try {
                  const date = new Date(dateStr);
                  const monthName = date.toLocaleDateString('en-US', { month: 'short' });
                  monthlyRevenue[monthName] = (monthlyRevenue[monthName] || 0) + revenue;
                } catch (e) {
                  // Skip invalid dates
                }
              }

              // Get customer name
              const customerKey = Object.keys(row).find(k => 
                k.toLowerCase().includes('customer') || 
                k.toLowerCase().includes('name')
              );
              const customerName = row[customerKey] || 'Unknown';

              allTransactions.push({
                id: Math.random(),
                customerName,
                amount: revenue,
                status: "Success",
                date: dateStr ? new Date(dateStr).toLocaleDateString() : "N/A",
                region: row[Object.keys(row).find(k => k.toLowerCase().includes('region'))] || "N/A"
              });
            });
          }
        });

        // Sort transactions by date (newest first) and get top 5
        const recentTransactions = allTransactions
          .sort((a, b) => new Date(b.date) - new Date(a.date))
          .slice(0, 5);

        // Create revenue by month chart data (last 12 months)
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const revenueByMonth = months.map(month => ({
          name: month,
          revenue: Math.round(monthlyRevenue[month] || 0)
        }));

        // Calculate churn rate and AI insights
        const totalCustomers = customers.length;
        const churnRiskCustomers = customers.filter(c => {
          const churnRisk = Math.max(0, Math.min(100, 100 - ((c.orders || 0) * 10 + ((c.totalSpending || 0) / 100))));
          return churnRisk >= 50;
        }).length;
        const churnRate = totalCustomers > 0 ? ((churnRiskCustomers / totalCustomers) * 100) : 0;

        // Calculate predicted growth based on revenue trend
        const currentMonthRevenue = revenueByMonth[new Date().getMonth()]?.revenue || 0;
        const prevMonthRevenue = revenueByMonth[new Date().getMonth() - 1]?.revenue || currentMonthRevenue;
        const predictedGrowth = prevMonthRevenue > 0 ? 
          Math.round(((currentMonthRevenue - prevMonthRevenue) / prevMonthRevenue) * 100) : 0;

        // Generate AI insights
        const aiInsights = [
          {
            type: "opportunity",
            title: "Revenue Growth Opportunity",
            description: `Top spending customers contribute ₹${formatIndianCurrency(customers.slice(0, 5).reduce((sum, c) => sum + (c.totalSpending || 0), 0))} (${Math.round((customers.slice(0, 5).reduce((sum, c) => sum + (c.totalSpending || 0), 0) / totalRevenue) * 100)}% of total). Upsell opportunities available.`
          },
          {
            type: "success",
            title: "Healthy Customer Portfolio",
            description: `${customers.filter(c => (c.orders || 0) > 5).length} high-engagement customers identified. Avg order value: ${formatIndianCurrency(totalRevenue / (allTransactions.length || 1))}.`
          },
          {
            type: "warning",
            title: "Churn Risk Monitoring",
            description: `${churnRiskCustomers} customers at risk. Churn rate: ${churnRate.toFixed(1)}%. Recommended retention strategy needed.`
          }
        ];

        setDashboardData({
          totalRevenue,
          activeCustomers: totalCustomers,
          churnRate: churnRate.toFixed(1),
          predictedGrowth,
          revenueByMonth,
          recentTransactions,
          aiInsights,
          prevMonthRevenue
        });
      } catch (error) {
        console.error("Dashboard fetch error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [refreshKey]);

  // Auto-refresh every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setRefreshKey(prev => prev + 1);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const isEmpty = dashboardData.totalRevenue === 0 && dashboardData.activeCustomers === 0;

  return (
    <div className="space-y-6">
      {isEmpty && (
        <motion.div 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }}
          className="bg-[#0A0A12] border border-amber-500/30 rounded-xl p-6 flex items-start gap-4"
        >
          <AlertCircle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="text-white font-semibold mb-1">No Data Available</h3>
            <p className="text-gray-400 text-sm">Upload your first Excel/CSV file in the Upload Data page to see real-time analytics on this dashboard.</p>
          </div>
        </motion.div>
      )}
      
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPIcard 
          title="Total Revenue" 
          value={formatIndianCurrency(dashboardData.totalRevenue)} 
          change={dashboardData.predictedGrowth > 0 ? `+${dashboardData.predictedGrowth}%` : `${dashboardData.predictedGrowth}%`}
          isPositive={dashboardData.predictedGrowth >= 0}
          delay={0.1}
          loading={loading}
        />
        <KPIcard 
          title="Active Customers" 
          value={dashboardData.activeCustomers}
          change={`${Math.round((dashboardData.activeCustomers / Math.max(1, dashboardData.activeCustomers - 5)) * 100) - 100}%`}
          isPositive={true}
          delay={0.2}
          loading={loading}
        />
        <KPIcard 
          title="Churn Rate" 
          value={`${dashboardData.churnRate}%`}
          change="0.5%"
          isPositive={false}
          delay={0.3}
          loading={loading}
        />
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.4 }}
          className="bg-[#0A0A12] border border-white/5 rounded-xl p-5 shadow-lg relative overflow-hidden group"
        >
          <div className="absolute inset-0 bg-business-brand/5 group-hover:bg-business-brand/10 transition-colors"></div>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-1">
              <div className="text-sm font-medium text-business-brand">AI Predicted Growth</div>
              <Sparkles className="w-4 h-4 text-business-brand" />
            </div>
            <div className="text-2xl font-bold text-white mb-2">{loading ? "..." : `${dashboardData.predictedGrowth > 0 ? "+" : ""}${dashboardData.predictedGrowth}%`}</div>
            <div className="text-xs text-purple-200/50">{dashboardData.predictedGrowth > 10 ? "Excellent growth" : dashboardData.predictedGrowth > 0 ? "Steady growth" : "Monitor trends"}</div>
          </div>
        </motion.div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Revenue Chart */}
        <motion.div 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          transition={{ delay: 0.5 }} 
          className="lg:col-span-2 bg-[#0A0A12] border border-white/5 rounded-xl p-5 shadow-lg flex flex-col h-[400px]"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-base font-semibold text-white tracking-tight">Revenue Overview</h3>
            <button 
              onClick={() => setRefreshKey(prev => prev + 1)}
              className="p-2 hover:bg-white/5 rounded-lg transition"
            >
              <RefreshCw className="w-4 h-4 text-gray-400" />
            </button>
          </div>
          <div className="flex-1 w-full min-h-0">
            {loading ? (
              <div className="flex items-center justify-center h-full text-gray-500">Loading...</div>
            ) : dashboardData.revenueByMonth.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dashboardData.revenueByMonth} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6432E6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#6432E6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff0a" vertical={false} />
                  <XAxis dataKey="name" stroke="#ffffff55" fontSize={11} tickLine={false} axisLine={false} dy={10} />
                  <YAxis stroke="#ffffff55" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(value) => formatIndianCurrency(value)} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="revenue" stroke="#6432E6" strokeWidth={3} dot={{ r: 0 }} activeDot={{ r: 6, fill: "#6432E6", stroke: "#000", strokeWidth: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-500">No revenue data available</div>
            )}
          </div>
        </motion.div>

        {/* AI Insights Panel */}
        <motion.div 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          transition={{ delay: 0.6 }} 
          className="bg-[#0A0A12] border border-white/5 rounded-xl p-5 shadow-lg flex flex-col"
        >
          <div className="flex items-center gap-2 mb-6">
            <Sparkles className="w-5 h-5 text-business-brand" />
            <h3 className="text-base font-semibold text-white tracking-tight">AI Insights</h3>
          </div>
          <div className="space-y-4 flex-1 overflow-y-auto">
            {loading ? (
              <div className="text-gray-500 text-sm">Loading insights...</div>
            ) : dashboardData.aiInsights.length > 0 ? (
              dashboardData.aiInsights.map((insight, idx) => (
                <div 
                  key={idx}
                  className={`p-3 rounded-lg border ${
                    insight.type === "opportunity" 
                      ? "bg-business-brand/10 border-business-brand/20" 
                      : insight.type === "success"
                      ? "border-emerald-500/20 bg-emerald-500/10"
                      : "border-amber-500/20 bg-amber-500/10"
                  }`}
                >
                  <div className={`text-[11px] uppercase tracking-wider font-semibold mb-1 ${
                    insight.type === "opportunity" 
                      ? "text-purple-400" 
                      : insight.type === "success"
                      ? "text-emerald-400"
                      : "text-amber-400"
                  }`}>
                    {insight.title}
                  </div>
                  <p className="text-xs text-white/90 leading-relaxed">{insight.description}</p>
                </div>
              ))
            ) : (
              <div className="text-gray-500 text-sm">No insights yet</div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Transactions Table */}
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        transition={{ delay: 0.7 }} 
        className="bg-[#0A0A12] border border-white/5 rounded-xl shadow-lg overflow-hidden"
      >
        <div className="p-5 border-b border-white/5 flex items-center justify-between">
          <h3 className="text-base font-semibold text-white tracking-tight">Recent Transactions</h3>
          <span className="text-xs text-gray-500">{dashboardData.recentTransactions.length} transactions</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-black/20 text-gray-500 text-[11px] uppercase tracking-wider">
                <th className="py-3 px-5 font-semibold">Customer</th>
                <th className="py-3 px-5 font-semibold">Amount</th>
                <th className="py-3 px-5 font-semibold">Region</th>
                <th className="py-3 px-5 font-semibold">Status</th>
                <th className="py-3 px-5 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {loading ? (
                <tr>
                  <td colSpan="5" className="py-3 px-5 text-center text-gray-500">Loading transactions...</td>
                </tr>
              ) : dashboardData.recentTransactions.length > 0 ? (
                dashboardData.recentTransactions.map((tx) => {
                  const initials = tx.customerName.substring(0, 2).toUpperCase();
                  const colors = ['blue', 'purple', 'emerald', 'amber', 'rose'];
                  const color = colors[Math.floor(Math.random() * colors.length)];
                  
                  return (
                    <tr key={tx.id} className="border-b border-white/5 hover:bg-white/[0.02] transition">
                      <td className="py-3 px-5 flex items-center gap-3">
                        <div className={`w-6 h-6 rounded-full bg-${color}-500/20 flex items-center justify-center text-[10px] text-${color}-400 font-bold border border-${color}-500/30`}>
                          {initials}
                        </div>
                        <span className="text-white font-medium">{tx.customerName}</span>
                      </td>
                      <td className="py-3 px-5 text-white font-medium">{formatIndianCurrency(tx.amount)}</td>
                      <td className="py-3 px-5 text-gray-400">{tx.region}</td>
                      <td className="py-3 px-5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium border bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                          {tx.status}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-gray-500 text-xs">{tx.date}</td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="5" className="py-3 px-5 text-center text-gray-500">No transactions available</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
};

export default Dashboard;

