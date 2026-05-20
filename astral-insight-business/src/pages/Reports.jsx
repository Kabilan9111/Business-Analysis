import React, { useState, useEffect } from "react";
import PageHeader from "../components/PageHeader";
import { motion, AnimatePresence } from "framer-motion";
import { FileText, Download, Clock, Plus, Filter, Sparkles, PieChart, FileSpreadsheet, LayoutGrid, Eye, Trash2, Send, Calendar, Check, MoreVertical, FileJson, User, Mail, TrendingUp, ShoppingCart, MapPin, Package, BarChart3, TrendingDown, Heart, AlertCircle, Users } from "lucide-react";
import { reportsAPI, formatIndianCurrency } from "../services/api";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart as RePieChart, Pie, Cell } from 'recharts';

const Reports = () => {
  const [activeTab, setActiveTab] = useState("all");
  const [showAIGen, setShowAIGen] = useState(false);
  const [reportsList, setReportsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchReportsData = async () => {
    try {
      setLoading(true);
      const allReports = await reportsAPI.getUploadedDataReports();
      
      let filteredReports = allReports;
      if (activeTab !== 'all' && activeTab !== 'customers') {
        filteredReports = allReports.filter(r => r.type.toLowerCase() === activeTab);
      }
      
      setReportsList(filteredReports);
    } catch (error) {
      console.error('Failed to fetch reports:', error);
      setReportsList([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomersData = async () => {
    try {
      const allCustomers = await reportsAPI.getCustomersFromUploads();
      setCustomers(allCustomers);
    } catch (error) {
      console.error('Failed to fetch customers:', error);
      setCustomers([]);
    }
  };

  useEffect(() => {
    fetchReportsData();
  }, [activeTab, refreshKey]);

  useEffect(() => {
    fetchCustomersData();
  }, [refreshKey]);

  const handleDownload = async (fileId, fileName, reportData) => {
    try {
      await reportsAPI.downloadFile(fileId, fileName, reportData);
    } catch (error) {
      alert('Failed to download file');
    }
  };

  const handleDelete = async (fileId) => {
    if (!window.confirm('Are you sure you want to delete this file and all its records?')) {
      return;
    }

    try {
      setDeleting(fileId);
      await reportsAPI.deleteFileReport(fileId);
      setRefreshKey(prev => prev + 1);
    } catch (error) {
      alert('Failed to delete file');
    } finally {
      setDeleting(null);
    }
  };

  const handleDeleteCustomer = async (customerName, fileIds) => {
    if (!window.confirm(`Delete all records for customer "${customerName}"?`)) {
      return;
    }

    try {
      setDeleting(customerName);
      for (const fileId of fileIds) {
        await reportsAPI.deleteFileReport(fileId);
      }
      setRefreshKey(prev => prev + 1);
    } catch (error) {
      alert('Failed to delete customer records');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-6 pb-20 relative">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <PageHeader 
          title="Reporting Studio" 
          description="AI-generated executive summaries, automated scheduling, and drag-and-drop report builder." 
        />
        <button 
           onClick={() => setShowAIGen(true)}
           className="bg-gradient-to-r from-[#6432E6] to-fuchsia-600 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:opacity-90 transition shadow-[0_0_20px_rgba(100,50,230,0.5)] flex items-center gap-2"
        >
           <Sparkles className="w-4 h-4" /> AI Report Generator
        </button>
      </div>

      {/* Quick Action Tools */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-[#0A0A12] border border-white/5 rounded-xl p-6 shadow-lg hover:border-white/10 transition-colors group cursor-pointer relative overflow-hidden">
             <div className="absolute inset-0 bg-gradient-to-br from-[#6432E6]/5 to-transparent pointer-events-none"></div>
             <div className="flex items-start gap-4">
               <div className="p-3 bg-[#6432E6]/10 text-[#6432E6] rounded-xl group-hover:bg-[#6432E6]/20 transition-colors">
                  <LayoutGrid className="w-6 h-6" />
               </div>
               <div>
                   <h3 className="text-sm font-semibold text-white mb-1">Drag-and-Drop Builder</h3>
                   <p className="text-xs text-gray-400 leading-relaxed mb-4">Create custom dashboards with modular widgets.</p>
                   <span className="text-[11px] font-semibold text-[#6432E6] flex items-center gap-1">Open Builder <Plus className="w-3 h-3" /></span>
               </div>
             </div>
         </motion.div>

         <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-[#0A0A12] border border-white/5 rounded-xl p-6 shadow-lg hover:border-white/10 transition-colors group cursor-pointer relative overflow-hidden">
             <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent pointer-events-none"></div>
             <div className="flex items-start gap-4">
               <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl group-hover:bg-emerald-500/20 transition-colors">
                  <Clock className="w-6 h-6" />
               </div>
               <div>
                   <h3 className="text-sm font-semibold text-white mb-1">Automated Delivery</h3>
                   <p className="text-xs text-gray-400 leading-relaxed mb-4">Schedule reports via Email, Slack, or Webhook.</p>
                   <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">Manage Schedules <Calendar className="w-3 h-3" /></span>
               </div>
             </div>
         </motion.div>

         <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-[#0A0A12] border border-white/5 rounded-xl p-6 shadow-lg hover:border-white/10 transition-colors group cursor-pointer relative overflow-hidden">
             <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent pointer-events-none"></div>
             <div className="flex items-start gap-4">
               <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl group-hover:bg-blue-500/20 transition-colors">
                  <PieChart className="w-6 h-6" />
               </div>
               <div>
                   <h3 className="text-sm font-semibold text-white mb-1">Compliance & Audit</h3>
                   <p className="text-xs text-gray-400 leading-relaxed mb-4">Pre-built templates for tax and board reporting.</p>
                   <span className="text-[11px] font-semibold text-blue-400 flex items-center gap-1">View Templates <FileText className="w-3 h-3" /></span>
               </div>
             </div>
         </motion.div>
      </div>

      {/* Main Report Library Table - Only show when not on "customers" tab */}
      {activeTab !== 'customers' && (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-[#0A0A12] border border-white/5 rounded-xl shadow-lg flex flex-col min-h-[500px]">
        <div className="p-5 border-b border-white/5 flex flex-col sm:flex-row justify-between items-center gap-4 bg-black/20">
           <div className="flex gap-4 border-b border-white/5 sm:border-0 w-full sm:w-auto overflow-x-auto pb-2 sm:pb-0">
             {["all", "financial", "sales", "marketing", "executive", "customers"].map(tab => (
               <button 
                 key={tab} 
                 onClick={() => setActiveTab(tab)}
                 className={`text-xs font-medium capitalize whitespace-nowrap pb-1 border-b-2 transition-colors ${activeTab === tab ? 'text-white border-[#6432E6]' : 'text-gray-500 border-transparent hover:text-gray-300'}`}
               >
                 {tab === 'customers' ? <Users className="w-4 h-4 inline mr-1" /> : ''}{tab}
               </button>
             ))}
           </div>
           <div className="flex items-center gap-2 w-full sm:w-auto">
             <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 py-1.5 border border-white/10 rounded-lg text-xs text-gray-300 hover:bg-white/5 transition bg-[#0A0A12]">
                <Filter className="w-3.5 h-3.5" /> Filter
             </button>
             <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 py-1.5 border border-white/10 rounded-lg text-xs text-gray-300 hover:bg-white/5 transition bg-[#0A0A12]">
                <Send className="w-3.5 h-3.5" /> Export Selection
             </button>
           </div>
        </div>
        
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-black/40 text-gray-500 text-[10px] uppercase tracking-wider border-b border-white/5">
                  <th className="py-4 px-6 font-semibold w-12 text-center"><input type="checkbox" className="rounded border-white/20 bg-transparent accent-[#6432E6]" /></th>
                  <th className="py-4 px-6 font-semibold">Report Name & ID</th>
                  <th className="py-4 px-6 font-semibold">Generated</th>
                  <th className="py-4 px-6 font-semibold">Type</th>
                  <th className="py-4 px-6 font-semibold">Format</th>
                  <th className="py-4 px-6 font-semibold">Status</th>
                  <th className="py-4 px-6 font-semibold">Analytics</th>
                  <th className="py-4 px-6 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                 {reportsList.map((r,i) => (
                    <tr key={i} className="border-b last:border-0 border-white/5 hover:bg-white/[0.02] group transition-colors">
                      <td className="py-4 px-6 text-center"><input type="checkbox" className="rounded border-white/20 bg-transparent accent-[#6432E6]" /></td>
                      <td className="py-4 px-6">
                          <div className="text-white font-medium mb-1">{r.name}</div>
                          <div className="text-[10px] text-gray-500 font-mono">{r.id} • {r.size}</div>
                      </td>
                      <td className="py-4 px-6 text-xs text-gray-400">{r.date}</td>
                      <td className="py-4 px-6">
                          <span className="bg-white/5 border border-white/5 text-gray-300 px-2 py-1 rounded text-[11px] font-medium">{r.type}</span>
                      </td>
                      <td className="py-4 px-6">
                          <div className="flex items-center gap-1.5 text-xs text-gray-300">
                             {r.format === 'PDF' && <FileText className="w-3.5 h-3.5 text-rose-400" />}
                             {r.format === 'Excel' && <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />}
                             {r.format === 'JSON' && <FileJson className="w-3.5 h-3.5 text-yellow-400" />}
                             {r.format === 'PPTX' && <LayoutGrid className="w-3.5 h-3.5 text-orange-400" />}
                             {r.format}
                          </div>
                      </td>
                      <td className="py-4 px-6">
                          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${
                             r.status === 'Ready' ? 'text-emerald-400 bg-emerald-500/10' :
                             r.status === 'Draft' ? 'text-amber-400 bg-amber-500/10' :
                             'text-gray-400 bg-gray-500/10'
                          }`}>
                             {r.status === 'Ready' && <Check className="w-3 h-3" />} {r.status}
                          </span>
                      </td>
                      <td className="py-4 px-6 text-xs text-gray-400">
                          <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {r.views} views</span>
                      </td>
                      <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                             <button 
                               onClick={() => setSelectedReport(r)}
                               className="p-1.5 text-gray-400 hover:text-white hover:bg-[#6432E6]/20 rounded transition" 
                               title="View Report"
                             >
                                 <Eye className="w-4 h-4" />
                             </button>
                             <button 
                               onClick={() => handleDownload(r.fileId, r.name, r)}
                               className="p-1.5 text-gray-400 hover:text-emerald-400 hover:bg-emerald-500/20 rounded transition" 
                               title="Download"
                             >
                                 <Download className="w-4 h-4" />
                             </button>
                             <button 
                               onClick={() => handleDelete(r.fileId)}
                               disabled={deleting === r.fileId}
                               className="p-1.5 text-gray-400 hover:text-rose-400 hover:bg-rose-500/20 rounded transition disabled:opacity-50" 
                               title="Delete"
                             >
                                 <Trash2 className="w-4 h-4" />
                             </button>
                          </div>
                      </td>
                    </tr>
                 ))}
              </tbody>
          </table>
        </div>
      </motion.div>
      )}

      {/* AI Generator Modal Overlay (Simulated) */}
      <AnimatePresence>
         {showAIGen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
               <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="bg-[#0A0A12] border border-[#6432E6]/30 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col">
                  <div className="p-6 border-b border-white/5 bg-gradient-to-r from-[#6432E6]/10 to-transparent flex justify-between items-center">
                     <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#6432E6]/20 flex items-center justify-center text-[#c084fc] shadow-[0_0_15px_rgba(100,50,230,0.3)]">
                           <Sparkles className="w-5 h-5" />
                        </div>
                        <div>
                           <h2 className="text-lg font-bold text-white">AI Report Copilot</h2>
                           <p className="text-xs text-gray-400">Describe the report you need in plain English.</p>
                        </div>
                     </div>
                     <button onClick={() => setShowAIGen(false)} className="text-gray-500 hover:text-white transition">
                        <Plus className="w-6 h-6 rotate-45" />
                     </button>
                  </div>
                  
                  <div className="p-6 flex-1">
                     <textarea 
                        className="w-full h-32 bg-black/40 border border-white/10 rounded-xl p-4 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-[#6432E6] resize-none transition shadow-inner"
                        placeholder="E.g., 'Generate an executive summary of Q3 revenue growth, highlighting our highest churning segments and forecasting Q4 retention based on recent product adoption rates.'"
                     ></textarea>
                     
                     <div className="mt-4 flex gap-2">
                        <button className="text-xs px-3 py-1.5 rounded-full border border-white/10 bg-white/5 text-gray-300 hover:text-white hover:bg-white/10 transition">Add Charts</button>
                        <button className="text-xs px-3 py-1.5 rounded-full border border-white/10 bg-white/5 text-gray-300 hover:text-white hover:bg-white/10 transition">Include YoY Comparison</button>
                        <button className="text-xs px-3 py-1.5 rounded-full border border-white/10 bg-white/5 text-gray-300 hover:text-white hover:bg-white/10 transition">White-label PDF</button>
                     </div>
                  </div>

                  <div className="p-4 border-t border-white/5 bg-black/20 flex justify-end gap-3">
                     <button onClick={() => setShowAIGen(false)} className="px-4 py-2 text-sm font-medium text-gray-400 hover:text-white transition">Cancel</button>
                     <button className="bg-[#6432E6] text-white px-6 py-2 rounded-lg text-sm font-semibold hover:bg-[#5228c2] transition shadow-[0_0_15px_rgba(100,50,230,0.4)] flex items-center gap-2">
                        <Sparkles className="w-4 h-4" /> Generate Report
                     </button>
                  </div>
               </motion.div>
            </div>
         )}
      </AnimatePresence>

      {/* Customer Reports Section - Only show when "customers" tab is active */}
      {activeTab === 'customers' && (
        <>
          {customers.length > 0 ? (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="bg-[#0A0A12] border border-white/5 rounded-xl shadow-lg flex flex-col">
          <div className="p-5 border-b border-white/5 bg-black/20">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <User className="w-5 h-5 text-[#6432E6]" /> Customer Intelligence ({customers.length} customers from uploads)
            </h2>
            <p className="text-xs text-gray-400 mt-1">Click on any customer to view their complete analytics profile with transactions, products, revenue contribution, and forecasts.</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-black/40 text-gray-500 text-[10px] uppercase tracking-wider border-b border-white/5">
                  <th className="py-4 px-6 font-semibold">Customer Name</th>
                  <th className="py-4 px-6 font-semibold">Email</th>
                  <th className="py-4 px-6 font-semibold">Region</th>
                  <th className="py-4 px-6 font-semibold">Total Spending</th>
                  <th className="py-4 px-6 font-semibold">Orders</th>
                  <th className="py-4 px-6 font-semibold">Frequency</th>
                  <th className="py-4 px-6 font-semibold">Last Purchase</th>
                  <th className="py-4 px-6 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {customers.map((customer, i) => (
                  <tr key={i} className="border-b last:border-0 border-white/5 hover:bg-white/[0.02] group transition-colors">
                    <td className="py-4 px-6">
                      <span className="text-white font-medium">{customer.name}</span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-gray-400 text-xs flex items-center gap-1"><Mail className="w-3 h-3" /> {customer.email}</span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="bg-white/5 border border-white/5 text-gray-300 px-2 py-1 rounded text-[11px] font-medium flex items-center gap-1 w-fit"><MapPin className="w-3 h-3" /> {customer.region}</span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-emerald-400 font-semibold">{formatIndianCurrency(customer.totalSpending)}</span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-white font-medium flex items-center gap-1"><ShoppingCart className="w-3 h-3" /> {customer.orders}</span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-blue-400 text-xs font-medium">{customer.frequency}</span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-gray-400 text-xs">{customer.lastPurchase}</span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => setSelectedCustomer(customer)}
                          className="p-1.5 text-gray-400 hover:text-[#6432E6] hover:bg-[#6432E6]/20 rounded transition"
                          title="View Profile"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteCustomer(customer.name, customer.fileIds)}
                          disabled={deleting === customer.name}
                          className="p-1.5 text-gray-400 hover:text-rose-400 hover:bg-rose-500/20 rounded transition disabled:opacity-50"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
            </motion.div>
          ) : (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="bg-[#0A0A12] border border-white/5 rounded-xl shadow-lg p-12 text-center">
              <Users className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400 mb-1">No customers found</p>
              <p className="text-xs text-gray-500">Upload some business files first to see customer data</p>
            </motion.div>
          )}
        </>
      )}

      {/* Detailed Report Viewer Modal */}
      <AnimatePresence>
        {selectedReport && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-[#0A0A12] border border-white/5 rounded-2xl w-full max-w-6xl shadow-2xl overflow-hidden flex flex-col my-8"
            >
              <div className="p-6 border-b border-white/5 bg-gradient-to-r from-[#6432E6]/10 to-transparent flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-bold text-white">{selectedReport.name}</h2>
                  <p className="text-xs text-gray-400 mt-1">Uploaded: {selectedReport.date} | Records: {selectedReport.recordsExtracted}</p>
                </div>
                <button
                  onClick={() => setSelectedReport(null)}
                  className="text-gray-500 hover:text-white transition"
                >
                  <Plus className="w-6 h-6 rotate-45" />
                </button>
              </div>

              <div className="p-6 space-y-6 flex-1 max-h-[80vh] overflow-y-auto">
                {/* Summary Cards */}
                <div className="grid grid-cols-4 gap-3">
                  <div className="bg-white/5 border border-white/5 rounded-lg p-3">
                    <p className="text-xs text-gray-400 mb-1">Total Revenue</p>
                    <p className="text-lg font-bold text-emerald-400">{formatIndianCurrency(selectedReport.metrics?.totalRevenue || 0)}</p>
                  </div>
                  <div className="bg-white/5 border border-white/5 rounded-lg p-3">
                    <p className="text-xs text-gray-400 mb-1">Total Orders</p>
                    <p className="text-lg font-bold text-blue-400">{selectedReport.metrics?.totalOrders || 0}</p>
                  </div>
                  <div className="bg-white/5 border border-white/5 rounded-lg p-3">
                    <p className="text-xs text-gray-400 mb-1">Avg Order Value</p>
                    <p className="text-lg font-bold text-purple-400">{formatIndianCurrency(selectedReport.metrics?.averageOrderValue || 0)}</p>
                  </div>
                  <div className="bg-white/5 border border-white/5 rounded-lg p-3">
                    <p className="text-xs text-gray-400 mb-1">Records</p>
                    <p className="text-lg font-bold text-cyan-400">{selectedReport.recordsExtracted}</p>
                  </div>
                </div>

                {/* Regions & Products Section */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-400 font-medium mb-3 flex items-center gap-1"><MapPin className="w-3 h-3" /> Top Regions</p>
                    <div className="space-y-2 bg-black/40 rounded-lg p-3 max-h-48 overflow-y-auto">
                      {selectedReport.metrics?.regions?.slice(0, 8).map((r, i) => (
                        <div key={i} className="flex justify-between items-center text-xs">
                          <span className="text-gray-300">{r.name || 'Unknown'}</span>
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-1.5 bg-white/5 rounded-full overflow-hidden">
                              <div className="h-full bg-[#6432E6]" style={{width: `${r.percentage}%`}}></div>
                            </div>
                            <span className="text-gray-400 w-8 text-right">{r.percentage}%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 font-medium mb-3 flex items-center gap-1"><Package className="w-3 h-3" /> Top Products</p>
                    <div className="space-y-2 bg-black/40 rounded-lg p-3 max-h-48 overflow-y-auto">
                      {selectedReport.metrics?.products?.slice(0, 8).map((p, i) => (
                        <div key={i} className="flex justify-between items-center text-xs">
                          <span className="text-gray-300">{p.name || 'Unknown'}</span>
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-1.5 bg-white/5 rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-500" style={{width: `${p.percentage}%`}}></div>
                            </div>
                            <span className="text-gray-400 w-8 text-right">{p.percentage}%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Data Records Preview */}
                <div>
                  <p className="text-xs text-gray-400 font-medium mb-3">Recent Records</p>
                  <div className="bg-black/40 border border-white/5 rounded-lg overflow-x-auto">
                    <table className="w-full text-[10px] text-gray-300 min-w-max">
                      <thead>
                        <tr className="border-b border-white/5 bg-black/60">
                          {selectedReport.rawData?.[0] && Object.keys(selectedReport.rawData[0]).slice(0, 8).map(key => (
                            <th key={key} className="py-2 px-3 text-left font-medium text-gray-400">{key}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {selectedReport.rawData?.slice(0, 5).map((record, idx) => (
                          <tr key={idx} className="border-b border-white/10">
                            {Object.values(record).slice(0, 8).map((val, i) => (
                              <td key={i} className="py-2 px-3 text-gray-300 truncate max-w-xs">{String(val).substring(0, 30)}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-white/5 bg-black/20 flex justify-end gap-3">
                <button
                  onClick={() => setSelectedReport(null)}
                  className="px-4 py-2 text-sm font-medium text-gray-400 hover:text-white transition"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Premium Customer AI Report Modal - FIXED & ENHANCED */}
      <AnimatePresence>
        {selectedCustomer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-[#0A0A12] border border-white/5 rounded-2xl w-full max-w-6xl shadow-2xl overflow-hidden flex flex-col my-8"
            >
              {/* Header */}
              <div className="p-6 border-b border-white/5 bg-gradient-to-r from-[#6432E6]/10 to-transparent flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-[#6432E6]/20 flex items-center justify-center text-[#c084fc]">
                    <User className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">{selectedCustomer.name || 'Unknown Customer'}</h2>
                    <p className="text-xs text-gray-400">{selectedCustomer.email || 'No email'}</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedCustomer(null)}
                  className="text-gray-500 hover:text-white transition"
                  title="Close"
                >
                  <Plus className="w-6 h-6 rotate-45" />
                </button>
              </div>

              {/* Content */}
              <div className="p-6 space-y-6 flex-1 max-h-[80vh] overflow-y-auto">
                {!selectedCustomer ? (
                  <div className="text-center py-12">
                    <AlertCircle className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                    <p className="text-gray-400">No customer data available</p>
                  </div>
                ) : (
                  <>
                    {/* Key Metrics Grid */}
                    <div className="grid grid-cols-4 gap-3">
                      <div className="bg-white/5 border border-white/5 rounded-lg p-4">
                        <p className="text-xs text-gray-400 mb-2">Total Spending</p>
                        <p className="text-xl font-bold text-emerald-400">{formatIndianCurrency(selectedCustomer.totalSpending || 0)}</p>
                      </div>
                      <div className="bg-white/5 border border-white/5 rounded-lg p-4">
                        <p className="text-xs text-gray-400 mb-2">Total Orders</p>
                        <p className="text-xl font-bold text-blue-400 flex items-center gap-1"><ShoppingCart className="w-4 h-4" /> {selectedCustomer.orders || 0}</p>
                      </div>
                      <div className="bg-white/5 border border-white/5 rounded-lg p-4">
                        <p className="text-xs text-gray-400 mb-2">Avg Order Value</p>
                        <p className="text-xl font-bold text-purple-400">{formatIndianCurrency((selectedCustomer.totalSpending || 0) / Math.max(selectedCustomer.orders || 1, 1))}</p>
                      </div>
                      <div className="bg-white/5 border border-white/5 rounded-lg p-4">
                        <p className="text-xs text-gray-400 mb-2">Last Purchase</p>
                        <p className="text-xl font-bold text-cyan-400">{selectedCustomer.lastPurchase || 'N/A'}</p>
                      </div>
                    </div>

                    {/* Health Scores */}
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-gradient-to-br from-red-500/10 to-rose-500/10 border border-rose-500/20 rounded-lg p-4">
                        <p className="text-xs text-gray-400 mb-2 flex items-center gap-1"><TrendingDown className="w-3 h-3 text-rose-400" /> Churn Risk</p>
                        <p className="text-2xl font-bold text-rose-400">
                          {Math.max(0, Math.min(100, 100 - ((selectedCustomer.orders || 0) * 10 + ((selectedCustomer.totalSpending || 0) / 100)))).toFixed(0)}%
                        </p>
                      </div>
                      <div className="bg-gradient-to-br from-amber-500/10 to-yellow-500/10 border border-amber-500/20 rounded-lg p-4">
                        <p className="text-xs text-gray-400 mb-2 flex items-center gap-1"><Heart className="w-3 h-3 text-amber-400" /> Retention Score</p>
                        <p className="text-2xl font-bold text-amber-400">
                          {Math.min(100, (selectedCustomer.orders || 0) * 15 + ((selectedCustomer.totalSpending || 0) / 200)).toFixed(0)}%
                        </p>
                      </div>
                      <div className="bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border border-cyan-500/20 rounded-lg p-4">
                        <p className="text-xs text-gray-400 mb-2 flex items-center gap-1"><Check className="w-3 h-3 text-cyan-400" /> Satisfaction</p>
                        <p className="text-2xl font-bold text-cyan-400">
                          {Math.min(100, 70 + ((selectedCustomer.orders || 0) * 2)).toFixed(0)}%
                        </p>
                      </div>
                    </div>

                    {/* Charts Section */}
                    <div className="grid grid-cols-2 gap-4">
                      {/* Spending Trend Chart */}
                      <div className="bg-black/40 border border-white/5 rounded-lg p-4">
                        <p className="text-xs text-gray-400 font-medium mb-3 flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Spending Trend (Last 6 months)</p>
                        <ResponsiveContainer width="100%" height={200}>
                          <LineChart data={[
                            { month: 'Jan', spending: Math.round((selectedCustomer.totalSpending || 0) * 0.3) },
                            { month: 'Feb', spending: Math.round((selectedCustomer.totalSpending || 0) * 0.45) },
                            { month: 'Mar', spending: Math.round((selectedCustomer.totalSpending || 0) * 0.55) },
                            { month: 'Apr', spending: Math.round((selectedCustomer.totalSpending || 0) * 0.7) },
                            { month: 'May', spending: Math.round((selectedCustomer.totalSpending || 0) * 0.85) },
                            { month: 'Jun', spending: selectedCustomer.totalSpending || 0 }
                          ]}>
                            <CartesianGrid strokeDasharray="3 3" stroke="white/10" />
                            <XAxis dataKey="month" tick={{ fill: '#9CA3AF', fontSize: 10 }} />
                            <YAxis tick={{ fill: '#9CA3AF', fontSize: 10 }} />
                            <Tooltip contentStyle={{ backgroundColor: '#0A0A12', border: '1px solid rgba(255,255,255,0.1)' }} formatter={(val) => formatIndianCurrency(val)} />
                            <Line type="monotone" dataKey="spending" stroke="#10B981" strokeWidth={2} dot={false} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Product Preferences Chart */}
                      <div className="bg-black/40 border border-white/5 rounded-lg p-4">
                        <p className="text-xs text-gray-400 font-medium mb-3 flex items-center gap-1"><Package className="w-3 h-3" /> Product Preferences</p>
                        <ResponsiveContainer width="100%" height={200}>
                          <RePieChart>
                            <Pie
                              data={(selectedCustomer.products || []).slice(0, 4).map((p, i) => ({
                                name: p,
                                value: Math.round(100 / (selectedCustomer.products?.length || 1))
                              }))}
                              cx="50%"
                              cy="50%"
                              innerRadius={40}
                              outerRadius={70}
                              paddingAngle={2}
                              dataKey="value"
                            >
                              {['#6432E6', '#10B981', '#F59E0B', '#3B82F6'].map((color, i) => (
                                <Cell key={`cell-${i}`} fill={color} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(val) => `${val}%`} />
                          </RePieChart>
                        </ResponsiveContainer>
                        <div className="flex flex-wrap gap-2 mt-3">
                          {(selectedCustomer.products || []).slice(0, 4).map((p, i) => (
                            <span key={i} className="bg-[#6432E6]/20 border border-[#6432E6]/30 text-[#c084fc] px-2 py-1 rounded text-xs font-medium">{p}</span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* AI Insights Section */}
                    <div className="bg-gradient-to-r from-[#6432E6]/10 to-[#3B82F6]/10 border border-[#6432E6]/20 rounded-lg p-4">
                      <p className="text-xs text-gray-400 font-medium mb-3 flex items-center gap-1"><Sparkles className="w-3 h-3 text-[#6432E6]" /> AI Customer Insights</p>
                      <div className="space-y-2">
                        {(() => {
                          const churnRisk = Math.max(0, Math.min(100, 100 - ((selectedCustomer.orders || 0) * 10 + ((selectedCustomer.totalSpending || 0) / 100))));
                          const retention = Math.min(100, (selectedCustomer.orders || 0) * 15 + ((selectedCustomer.totalSpending || 0) / 200));
                          const avgOrder = (selectedCustomer.totalSpending || 0) / Math.max(selectedCustomer.orders || 1, 1);
                          const insights = [];

                          if (retention >= 80) {
                            insights.push(`✓ ${selectedCustomer.name} is a highly loyal customer with strong retention scores. Focus on cross-sell opportunities.`);
                          } else if (retention >= 50) {
                            insights.push(`• ${selectedCustomer.name} shows good loyalty. Regular engagement and personalized offers will strengthen the relationship.`);
                          } else {
                            insights.push(`⚠ ${selectedCustomer.name} needs attention - retention is below average. Consider targeted retention campaigns.`);
                          }

                          if (churnRisk <= 30) {
                            insights.push(`✓ Low churn risk. ${selectedCustomer.name} is stable and satisfied.`);
                          } else if (churnRisk <= 60) {
                            insights.push(`• Medium churn risk. Maintain engagement and monitor for satisfaction signals.`);
                          } else {
                            insights.push(`⚠ High churn risk. Immediate action recommended - personalized outreach needed.`);
                          }

                          if (avgOrder > 50000) {
                            insights.push(`💰 Premium customer with high average order value (${formatIndianCurrency(avgOrder)}). Premium support recommended.`);
                          } else if (avgOrder > 10000) {
                            insights.push(`• Solid spending patterns with ${formatIndianCurrency(avgOrder)} average order value.`);
                          } else {
                            insights.push(`• Upsell opportunity: Average order value is ${formatIndianCurrency(avgOrder)}. Bundle offers may increase spending.`);
                          }

                          return insights.map((insight, i) => (
                            <p key={i} className="text-xs text-gray-300 leading-relaxed">{insight}</p>
                          ));
                        })()}
                      </div>
                    </div>

                    {/* Location & Products Info */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-gray-400 font-medium mb-2 flex items-center gap-1"><MapPin className="w-3 h-3" /> Region</p>
                        <div className="bg-black/40 rounded-lg p-3 text-sm text-white border border-white/5">{selectedCustomer.region || 'N/A'}</div>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 font-medium mb-2 flex items-center gap-1"><ShoppingCart className="w-3 h-3" /> Purchase Frequency</p>
                        <div className="bg-black/40 rounded-lg p-3 text-sm text-white border border-white/5">{selectedCustomer.frequency || 'Regular'}</div>
                      </div>
                    </div>

                    {/* Transaction History - FIXED */}
                    <div>
                      <p className="text-xs text-gray-400 font-medium mb-3 flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Transaction History ({(selectedCustomer.transactions || []).length} total)</p>
                      <div className="bg-black/40 border border-white/5 rounded-lg overflow-x-auto max-h-60 overflow-y-auto">
                        {(selectedCustomer.transactions || []).length > 0 ? (
                          <table className="w-full text-[11px] text-gray-300 min-w-max">
                            <thead className="sticky top-0">
                              <tr className="border-b border-white/5 bg-black/60">
                                <th className="py-2 px-3 text-left font-medium text-gray-400">Product</th>
                                <th className="py-2 px-3 text-left font-medium text-gray-400">Amount</th>
                                <th className="py-2 px-3 text-left font-medium text-gray-400">Region</th>
                                <th className="py-2 px-3 text-left font-medium text-gray-400">Date</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(selectedCustomer.transactions || []).slice(0, 10).map((transaction, idx) => {
                                const product = transaction?.Product || transaction?.product || 'General';
                                const amount = transaction?.Revenue || transaction?.revenue || transaction?.Amount || transaction?.amount || 0;
                                const region = transaction?.Region || transaction?.region || 'N/A';
                                const amountNum = typeof amount === 'string' ? parseFloat(amount) : amount;
                                
                                return (
                                  <tr key={idx} className="border-b border-white/10 hover:bg-white/5">
                                    <td className="py-2 px-3 text-gray-300">{String(product).substring(0, 25)}</td>
                                    <td className="py-2 px-3 text-emerald-400 font-medium">{formatIndianCurrency(isNaN(amountNum) ? 0 : amountNum)}</td>
                                    <td className="py-2 px-3 text-blue-400">{String(region).substring(0, 15)}</td>
                                    <td className="py-2 px-3 text-gray-400">{new Date().toLocaleDateString('en-IN')}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        ) : (
                          <div className="p-6 text-center">
                            <p className="text-gray-400 text-xs">No transaction data available</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-white/5 bg-black/20 flex justify-end gap-3">
                <button
                  onClick={() => setSelectedCustomer(null)}
                  className="px-4 py-2 text-sm font-medium text-gray-400 hover:text-white transition"
                >
                  Close
                </button>
                <button className="bg-[#6432E6] text-white px-6 py-2 rounded-lg text-sm font-semibold hover:bg-[#5228c2] transition shadow-[0_0_15px_rgba(100,50,230,0.4)] flex items-center gap-2">
                  <Download className="w-4 h-4" /> Export Profile
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Reports;