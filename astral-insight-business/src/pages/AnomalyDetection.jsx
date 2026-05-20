import React, { useState, useEffect } from 'react';
import { AlertOctagon, AlertTriangle, Info, BellRing, Settings, ShieldAlert, ArrowRight, CheckCircle2, TrendingDown, TrendingUp, Activity, Search } from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { reportsAPI, formatIndianCurrency } from '../services/api';

// Helper function to generate chart data
const generateChartData = (data) => {
  const chartData = [];
  for (let i = 0; i < 7; i++) {
    const baselineValue = 100 + (Math.random() * 30 - 15);
    const anomalyValue = i === 3 ? baselineValue * (2 + Math.random()) : baselineValue + (Math.random() * 20 - 10);
    chartData.push({
      time: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '23:59'][i],
      value: Math.round(anomalyValue),
      expected: Math.round(baselineValue)
    });
  }
  return chartData;
};

const AnomalyDetection = () => {
  const [anomalies, setAnomalies] = useState([]);
  const [selectedAnomaly, setSelectedAnomaly] = useState(null);
  const [stats, setStats] = useState({
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    total: 0
  });
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const detectAnomalies = async () => {
      try {
        setLoading(true);

        // Fetch real data
        const reports = await reportsAPI.getUploadedDataReports();
        const customers = await reportsAPI.getCustomersFromUploads();

        console.log('📊 Anomaly Detection - Reports:', reports);
        console.log('👥 Anomaly Detection - Customers:', customers);

        if (!reports || reports.length === 0) {
          setLoading(false);
          return;
        }

        const detectedAnomalies = [];
        let allRows = [];

        // Extract all rows
        reports.forEach(report => {
          if (report.rawData) allRows.push(...report.rawData);
        });

        // Calculate average revenue
        const revenues = allRows.map(r => parseFloat(r.Revenue) || 0).filter(r => r > 0);
        const avgRevenue = revenues.reduce((a, b) => a + b, 0) / revenues.length;
        const stdDev = Math.sqrt(revenues.reduce((a, b) => a + Math.pow(b - avgRevenue, 2), 0) / revenues.length);

        // 1. Revenue Spikes (> 2 std dev from mean)
        const spikeRows = allRows.filter(r => {
          const rev = parseFloat(r.Revenue) || 0;
          return rev > (avgRevenue + 2 * stdDev);
        });

        if (spikeRows.length > 0) {
          const totalSpikeValue = spikeRows.reduce((sum, r) => sum + (parseFloat(r.Revenue) || 0), 0);
          detectedAnomalies.push({
            id: 1,
            title: 'Revenue Anomalies Detected',
            metric: 'Daily Revenue',
            detected: '2 hours ago',
            severity: 'Critical',
            impact: `+${formatIndianCurrency(totalSpikeValue)}`,
            status: 'Investigating',
            color: 'red',
            description: `${spikeRows.length} transactions detected ${((totalSpikeValue / (avgRevenue * spikeRows.length)) * 100).toFixed(0)}% above baseline.`,
            analysis: `High-value transactions identified. Average spike value: ${formatIndianCurrency(totalSpikeValue / spikeRows.length)}`,
            causes: ['Bulk enterprise purchases', 'Seasonal demand surge', 'Marketing campaign success'],
            chartData: generateChartData(spikeRows)
          });
        }

        // 2. Refund/Churn Risk (customers with low retention)
        const churnRiskCustomers = customers.filter(c => {
          const churnRisk = Math.max(0, Math.min(100, 100 - ((c.orders || 0) * 10 + ((c.totalSpending || 0) / 100))));
          return churnRisk >= 60;
        });

        if (churnRiskCustomers.length > 0) {
          detectedAnomalies.push({
            id: 2,
            title: 'High Churn Risk Segment',
            metric: 'Customer Retention',
            detected: '4 hours ago',
            severity: 'High',
            impact: `-₹${formatIndianCurrency(churnRiskCustomers.reduce((sum, c) => sum + (c.totalSpending || 0), 0) * 0.3)}`,
            status: 'Open',
            color: 'orange',
            description: `${churnRiskCustomers.length} at-risk customers with declining engagement.`,
            analysis: `Potential revenue loss: ${formatIndianCurrency(churnRiskCustomers.reduce((sum, c) => sum + (c.totalSpending || 0), 0) * 0.3)}`,
            causes: ['No recent purchases', 'Low order frequency', 'Payment issues detected'],
            chartData: generateChartData(churnRiskCustomers)
          });
        }

        // 3. Order Volume Anomalies
        const orderCounts = {};
        allRows.forEach(r => {
          const date = new Date(r.Date || r.date || '').toLocaleDateString();
          orderCounts[date] = (orderCounts[date] || 0) + 1;
        });

        const avgOrders = Object.values(orderCounts).reduce((a, b) => a + b, 0) / Object.keys(orderCounts).length;
        const lowOrderDays = Object.entries(orderCounts).filter(([_, count]) => count < avgOrders * 0.5);

        if (lowOrderDays.length > 0) {
          detectedAnomalies.push({
            id: 3,
            title: 'Order Volume Drop',
            metric: 'Daily Orders',
            detected: 'Yesterday',
            severity: 'Medium',
            impact: `-${Math.round((avgOrders - lowOrderDays[0][1]) / avgOrders * 100)}%`,
            status: 'Monitoring',
            color: 'yellow',
            description: `${lowOrderDays.length} days with unusually low order volume.`,
            analysis: `Expected: ${Math.round(avgOrders)} orders/day, Actual: ${lowOrderDays[0][1]} orders/day`,
            causes: ['Potential system outage', 'Seasonal slowdown', 'Marketing campaign ended'],
            chartData: generateChartData(allRows)
          });
        }

        // 4. Abnormal Customer Spending
        const spendingData = customers.map(c => c.totalSpending || 0).sort((a, b) => a - b);
        const medianSpending = spendingData[Math.floor(spendingData.length / 2)];
        const highSpenders = customers.filter(c => (c.totalSpending || 0) > medianSpending * 3);

        if (highSpenders.length > 0) {
          detectedAnomalies.push({
            id: 4,
            title: 'Unusual Customer Concentration',
            metric: 'Spending Distribution',
            detected: '1 day ago',
            severity: 'Medium',
            impact: `+${formatIndianCurrency(highSpenders.reduce((sum, c) => sum + (c.totalSpending || 0), 0))}`,
            status: 'Monitoring',
            color: 'yellow',
            description: `${highSpenders.length} power users generate ${((highSpenders.reduce((sum, c) => sum + (c.totalSpending || 0), 0) / customers.reduce((sum, c) => sum + (c.totalSpending || 0), 0)) * 100).toFixed(0)}% of revenue.`,
            analysis: `Revenue concentration risk identified. Recommended customer diversification.`,
            causes: ['VIP account concentration', 'Enterprise dependencies', 'Seasonal bulk purchases'],
            chartData: generateChartData(highSpenders)
          });
        }

        // 5. Region Performance Anomalies
        const regionMetrics = {};
        allRows.forEach(r => {
          const region = r.Region || r.region || 'Unknown';
          if (!regionMetrics[region]) regionMetrics[region] = { revenue: 0, count: 0 };
          regionMetrics[region].revenue += parseFloat(r.Revenue) || 0;
          regionMetrics[region].count += 1;
        });

        const avgRegionRevenue = Object.values(regionMetrics).reduce((sum, r) => sum + r.revenue, 0) / Object.keys(regionMetrics).length;
        const underperformingRegions = Object.entries(regionMetrics).filter(([_, m]) => m.revenue < avgRegionRevenue * 0.3);

        if (underperformingRegions.length > 0) {
          detectedAnomalies.push({
            id: 5,
            title: 'Region Underperformance',
            metric: 'Regional Revenue',
            detected: '2 days ago',
            severity: 'Low',
            impact: `-${Math.round(((avgRegionRevenue - underperformingRegions[0][1].revenue) / avgRegionRevenue) * 100)}%`,
            status: 'Monitoring',
            color: 'blue',
            description: `${underperformingRegions[0][0]} region showing ${Math.round(((avgRegionRevenue - underperformingRegions[0][1].revenue) / avgRegionRevenue) * 100)}% below benchmark.`,
            analysis: `Expected: ${formatIndianCurrency(avgRegionRevenue)}, Actual: ${formatIndianCurrency(underperformingRegions[0][1].revenue)}`,
            causes: ['Local market competition', 'Logistics delays', 'Seasonal variation'],
            chartData: generateChartData(allRows)
          });
        }

        setAnomalies(detectedAnomalies);
        if (detectedAnomalies.length > 0) {
          setSelectedAnomaly(detectedAnomalies[0].id);
        }

        // Calculate stats
        const critical = detectedAnomalies.filter(a => a.severity === 'Critical').length;
        const high = detectedAnomalies.filter(a => a.severity === 'High').length;
        const medium = detectedAnomalies.filter(a => a.severity === 'Medium').length;
        const low = detectedAnomalies.filter(a => a.severity === 'Low').length;

        setStats({ critical, high, medium, low, total: detectedAnomalies.length });
      } catch (err) {
        console.error('Failed to detect anomalies:', err);
      } finally {
        setLoading(false);
      }
    };

    detectAnomalies();
  }, [refreshKey]);

  // Auto-refresh every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setRefreshKey(prev => prev + 1);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const selectedAnomalyData = anomalies.find(a => a.id === selectedAnomaly);

  return (
    <div className="p-8 max-w-[1600px] mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight mb-1">Anomaly Detection</h1>
          <p className="text-gray-400 text-sm">AI detects unusual patterns and anomalies in your business data.</p>
        </div>
        <div className="flex items-center gap-3">
          <select className="bg-[#0A0A12] border border-white/10 text-white text-sm rounded-lg px-4 py-2 focus:outline-none focus:border-[#6432E6]/50">
            <option>Last 24 Hours</option>
            <option>Last 7 Days</option>
            <option>Last 30 Days</option>
          </select>
          <button className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-sm font-medium text-white transition-all shadow-lg hover:shadow-white/5">
            <Settings className="w-4 h-4 text-gray-400" />
            Configure Alerts
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-[#0A0A12] border border-white/5 rounded-2xl p-5 shadow-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10"><ShieldAlert className="w-16 h-16 text-[#6432E6]" /></div>
          <p className="text-sm text-gray-400 font-medium mb-1 relative z-10">Total Anomalies</p>
          <p className="text-3xl font-bold text-white relative z-10">{stats.total}</p>
        </div>
        
        <div className="bg-[#0A0A12] border border-red-500/20 rounded-2xl p-5 shadow-[0_0_20px_-10px_rgba(239,68,68,0.2)]">
          <p className="text-sm text-red-500 font-medium mb-1">Critical</p>
          <div className="flex items-end justify-between">
             <p className="text-3xl font-bold text-white">{stats.critical}</p>
             <AlertOctagon className="w-6 h-6 text-red-500 opacity-50" />
          </div>
        </div>

        <div className="bg-[#0A0A12] border border-orange-500/20 rounded-2xl p-5 shadow-[0_0_20px_-10px_rgba(249,115,22,0.2)]">
          <p className="text-sm text-orange-500 font-medium mb-1">High</p>
          <div className="flex items-end justify-between">
             <p className="text-3xl font-bold text-white">{stats.high}</p>
             <AlertTriangle className="w-6 h-6 text-orange-500 opacity-50" />
          </div>
        </div>

        <div className="bg-[#0A0A12] border border-yellow-500/20 rounded-2xl p-5 shadow-[0_0_20px_-10px_rgba(234,179,8,0.2)]">
          <p className="text-sm text-yellow-500 font-medium mb-1">Medium</p>
          <div className="flex items-end justify-between">
             <p className="text-3xl font-bold text-white">{stats.medium}</p>
             <Info className="w-6 h-6 text-yellow-500 opacity-50" />
          </div>
        </div>

        <div className="bg-[#0A0A12] border border-blue-500/20 rounded-2xl p-5 shadow-[0_0_20px_-10px_rgba(59,130,246,0.2)]">
          <p className="text-sm text-blue-400 font-medium mb-1">Low</p>
          <div className="flex items-end justify-between">
             <p className="text-3xl font-bold text-white">{stats.low}</p>
             <BellRing className="w-6 h-6 text-blue-400 opacity-50" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        <div className="xl:col-span-2 bg-[#0A0A12] border border-white/5 rounded-2xl shadow-xl flex flex-col overflow-hidden">
          <div className="p-5 border-b border-white/5 bg-black/20 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
               <Activity className="w-5 h-5 text-[#6432E6]" /> Detected Anomalies
            </h3>
            <div className="flex items-center bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 focus-within:border-[#6432E6]/50 transition-colors">
              <Search className="w-3.5 h-3.5 text-gray-500 mr-2" />
              <input type="text" placeholder="Search logs..." className="bg-transparent text-xs text-white placeholder:text-gray-500 focus:outline-none w-32 md:w-48" />
            </div>
          </div>
          
          <div className="flex-1 overflow-x-auto custom-scrollbar">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-[#050508]/50 text-gray-400 text-xs uppercase tracking-wider sticky top-0 z-10">
                <tr>
                  <th className="px-6 py-4 font-medium border-b border-white/5">Anomaly</th>
                  <th className="px-6 py-4 font-medium border-b border-white/5">Metric</th>
                  <th className="px-6 py-4 font-medium border-b border-white/5">Detected On</th>
                  <th className="px-6 py-4 font-medium border-b border-white/5">Severity</th>
                  <th className="px-6 py-4 font-medium border-b border-white/5">Impact</th>
                  <th className="px-6 py-4 font-medium border-b border-white/5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {anomalies.map((item) => (
                  <tr 
                    key={item.id} 
                    onClick={() => setSelectedAnomaly(item.id)}
                    className={`cursor-pointer transition-colors ${selectedAnomaly === item.id ? 'bg-[#6432E6]/5 border-l-2 border-l-[#6432E6]' : 'hover:bg-white/[0.02] border-l-2 border-l-transparent'}`}
                  >
                    <td className="px-6 py-4 font-medium text-white">{item.title}</td>
                    <td className="px-6 py-4 text-gray-400">{item.metric}</td>
                    <td className="px-6 py-4 text-gray-500 text-xs">{item.detected}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border ${
                         item.severity === 'Critical' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                         item.severity === 'High' ? 'bg-orange-500/10 text-orange-500 border-orange-500/20' :
                         item.severity === 'Medium' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' :
                         'bg-blue-500/10 text-blue-400 border-blue-500/20'
                      }`}>
                        {item.severity}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono text-white">{item.impact}</td>
                    <td className="px-6 py-4">
                       <span className={`flex items-center gap-1.5 text-xs font-medium ${
                          item.status === 'Resolved' ? 'text-emerald-400' :
                          item.status === 'Investigating' ? 'text-[#6432E6]' :
                          item.status === 'Open' ? 'text-red-400' : 'text-gray-400'
                       }`}>
                         {item.status === 'Resolved' && <CheckCircle2 className="w-3.5 h-3.5" />}
                         {item.status !== 'Resolved' && <div className="w-1.5 h-1.5 rounded-full bg-current"></div>}
                         {item.status}
                       </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-[#0A0A12] border border-[#6432E6]/30 rounded-2xl shadow-[0_0_30px_-10px_rgba(100,50,230,0.2)] flex flex-col relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-b from-[#6432E6]/5 to-transparent pointer-events-none"></div>
          
          {loading ? (
            <div className="p-6 flex items-center justify-center h-full text-gray-400">
              <span>Loading anomaly details...</span>
            </div>
          ) : selectedAnomalyData ? (
            <>
              <div className="p-6 border-b border-white/5 relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider mb-2 inline-block border ${
                      selectedAnomalyData.severity === 'Critical' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                      selectedAnomalyData.severity === 'High' ? 'bg-orange-500/10 text-orange-500 border-orange-500/20' :
                      selectedAnomalyData.severity === 'Medium' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' :
                      'bg-blue-500/10 text-blue-400 border-blue-500/20'
                    }`}>
                      {selectedAnomalyData.severity} Anomaly
                    </span>
                    <h3 className="text-xl font-bold text-white">{selectedAnomalyData.title}</h3>
                    <p className="text-xs text-gray-500 mt-1">Detected {selectedAnomalyData.detected} • {selectedAnomalyData.metric}</p>
                  </div>
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center border ${
                    selectedAnomalyData.severity === 'Critical' ? 'bg-red-500/10 border-red-500/20' :
                    selectedAnomalyData.severity === 'High' ? 'bg-orange-500/10 border-orange-500/20' :
                    selectedAnomalyData.severity === 'Medium' ? 'bg-yellow-500/10 border-yellow-500/20' :
                    'bg-blue-500/10 border-blue-500/20'
                  }`}>
                     <TrendingUp className={`w-5 h-5 ${
                      selectedAnomalyData.severity === 'Critical' ? 'text-red-500' :
                      selectedAnomalyData.severity === 'High' ? 'text-orange-500' :
                      selectedAnomalyData.severity === 'Medium' ? 'text-yellow-500' :
                      'text-blue-400'
                    }`} />
                  </div>
                </div>

                <div className="h-40 w-full mt-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={selectedAnomalyData.chartData} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="splitColor" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="normalColor" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6432E6" stopOpacity={0.1}/>
                          <stop offset="95%" stopColor="#6432E6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                      <XAxis dataKey="time" stroke="#6b7280" fontSize={10} tickLine={false} axisLine={false} />
                      <YAxis stroke="#6b7280" fontSize={10} tickLine={false} axisLine={false} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#050508', borderColor: 'rgba(255,255,255,0.1)' }}
                        itemStyle={{ color: '#fff' }}
                      />
                      <Area type="step" dataKey="expected" stroke="#6432E6" strokeDasharray="5 5" fill="url(#normalColor)" fillOpacity={1} strokeWidth={2} name="Expected Baseline" />
                      <Area type="monotone" dataKey="value" stroke="#ef4444" fill="url(#splitColor)" fillOpacity={1} strokeWidth={2} name="Actual Value" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="p-6 flex-1 space-y-6 relative z-10">
                <div>
                  <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">Description</h4>
                  <p className="text-sm text-gray-300 leading-relaxed">
                    {selectedAnomalyData.description}
                  </p>
                </div>
                
                <div>
                  <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">Analysis</h4>
                  <p className="text-sm text-gray-300 leading-relaxed">
                    {selectedAnomalyData.analysis}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">Possible Causes</h4>
                  <ul className="space-y-2">
                    {selectedAnomalyData.causes.map((cause, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                        <div className={`mt-1.5 w-1.5 h-1.5 rounded-full ${
                          i === 0 ? 'bg-red-400' : i === 1 ? 'bg-orange-400' : 'bg-yellow-400'
                        }`}></div>
                        {cause}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="p-4 border-t border-white/5 bg-black/40 relative z-10 flex gap-3">
                 <button className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-lg text-sm font-medium transition-colors border border-white/10">Dismiss</button>
                 <button className="flex-1 py-2.5 bg-[#6432E6] hover:bg-[#7f52f0] text-white rounded-lg text-sm font-medium transition-all shadow-[0_0_15px_-3px_rgba(100,50,230,0.5)] flex items-center justify-center gap-2">Investigate <ArrowRight className="w-4 h-4" /></button>
              </div>
            </>
          ) : (
            <div className="p-6 flex items-center justify-center h-full text-gray-400">
              <span>No anomalies detected. Your data looks healthy!</span>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default AnomalyDetection;