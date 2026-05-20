import React, { useState, useEffect } from "react";
import PageHeader from "../components/PageHeader";
import { motion } from "framer-motion";
import { Send, Sparkles, Users, MapPin } from "lucide-react";
import { reportsAPI, formatIndianCurrency } from "../services/api";

const predefinedQueries = [
  { text: "Tell me about Arjun", icon: Users },
  { text: "Who is our top customer?", icon: Users },
  { text: "Top revenue region?", icon: MapPin }
];

const initialMessages = [
  { role: "assistant", type: "text", text: "Hi! I'm your AI Data Query Assistant. Ask me about specific customers like 'Tell me about Arjun', or 'Top spending customer', regions, or products from your uploaded data." }
];

const AIAssistant = () => {
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [aiContext, setAiContext] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Build AI context from uploaded data
  useEffect(() => {
    const buildContext = async () => {
      try {
        const reports = await reportsAPI.getUploadedDataReports();
        console.log("📊 AI Assistant - Uploaded Data Reports:", reports);
        
        if (!reports || reports.length === 0) {
          console.warn("⚠️ AI Assistant - No uploaded data available");
          setAiContext(null);
          return;
        }

        const customerMap = new Map();
        const regionMap = new Map();
        const productMap = new Map();
        let totalRevenue = 0;
        let totalOrders = 0;

        // Process all transaction data
        reports.forEach(report => {
          const data = report.rawData || [];
          data.forEach(row => {
            const customerName = row.customer_name || row.Customer_Name || row.customer || 'Unknown';
            const revenue = parseFloat(row.revenue || row.Revenue || row.amount || row.Amount || 0);
            const region = row.region || row.Region || row.location || 'Unknown';
            const product = row.product || row.Product || 'Unknown';
            const orders = parseFloat(row.orders || row.Orders || 1);
            const date = row.date || row.Date || new Date().toLocaleDateString();

            totalRevenue += revenue;
            totalOrders += orders;

            // Customer data
            if (!customerMap.has(customerName.toLowerCase())) {
              customerMap.set(customerName.toLowerCase(), {
                displayName: customerName,
                spending: 0,
                orders: 0,
                regions: new Set(),
                products: new Set(),
                transactions: []
              });
            }
            const cust = customerMap.get(customerName.toLowerCase());
            cust.spending += revenue;
            cust.orders += orders;
            cust.regions.add(region);
            cust.products.add(product);
            cust.transactions.push({ product, revenue, region, date });

            // Region data
            if (!regionMap.has(region)) {
              regionMap.set(region, { revenue: 0, customers: new Set(), orders: 0 });
            }
            const reg = regionMap.get(region);
            reg.revenue += revenue;
            reg.customers.add(customerName);
            reg.orders += orders;

            // Product data
            if (!productMap.has(product)) {
              productMap.set(product, { revenue: 0, orders: 0, customers: new Set() });
            }
            const prod = productMap.get(product);
            prod.revenue += revenue;
            prod.orders += orders;
            prod.customers.add(customerName);
          });
        });

        // Convert to arrays
        const topCustomers = Array.from(customerMap.values())
          .map(c => ({
            ...c,
            regions: Array.from(c.regions),
            products: Array.from(c.products)
          }))
          .sort((a, b) => b.spending - a.spending);

        const topRegions = Array.from(regionMap.entries())
          .map(([name, data]) => ({ name, ...data, customers: Array.from(data.customers) }))
          .sort((a, b) => b.revenue - a.revenue);

        const topProducts = Array.from(productMap.entries())
          .map(([name, data]) => ({ name, ...data, customers: Array.from(data.customers) }))
          .sort((a, b) => b.revenue - a.revenue);

        setAiContext({
          topCustomers,
          topRegions,
          topProducts,
          totalRevenue,
          totalOrders
        });
        
        console.log("✅ AI Assistant Context Built:", {
          totalCustomers: topCustomers.length,
          totalRevenue: formatIndianCurrency(totalRevenue),
          totalOrders,
          topCustomer: topCustomers[0]?.displayName,
          topRegion: topRegions[0]?.name,
          topProduct: topProducts[0]?.name,
          allCustomers: topCustomers.map(c => c.displayName)
        });
      } catch (error) {
        console.error('❌ AI Assistant Context Build Error:', error);
        setAiContext(null);
      }
    };

    buildContext();
  }, [refreshKey]);

  // Auto-refresh every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => setRefreshKey(p => p + 1), 5000);
    return () => clearInterval(interval);
  }, []);

  // Find customer by name (fuzzy matching)
  const findCustomer = (query) => {
    if (!aiContext) return null;
    const q = query.toLowerCase().trim();
    const matches = [];

    aiContext.topCustomers.forEach(customer => {
      const name = customer.displayName.toLowerCase();
      if (name === q) matches.push({ customer, score: 100 });
      else if (name.includes(q)) matches.push({ customer, score: 80 });
      else if (q.split(' ').some(word => name.includes(word))) matches.push({ customer, score: 60 });
    });

    return matches.length > 0 ? matches.sort((a, b) => b.score - a.score)[0] : null;
  };

  // Get customer response
  const getCustomerCard = (customer) => {
    const churnRisk = Math.max(0, Math.min(100, 100 - ((customer.orders * 10) + ((customer.spending / 100)))));
    const avgOrderValue = Math.round(customer.spending / (customer.orders || 1));
    const lastTransactions = customer.transactions.slice(0, 3);

    return {
      type: 'customerCard',
      customer,
      churnRisk: Math.round(churnRisk),
      avgOrderValue,
      lastTransactions
    };
  };

  // Process queries
  const processQuery = (query) => {
    console.log("🔍 Processing Query:", query);
    
    if (!aiContext) {
      console.warn("⚠️ No AI context available");
      return { type: 'text', text: "Please upload data first from the Upload Data page." };
    }

    const q = query.toLowerCase();

    // Customer lookup
    const custMatch = findCustomer(query);
    if (custMatch) {
      console.log("👤 Customer Found:", custMatch.customer.displayName, custMatch.customer);
      return getCustomerCard(custMatch.customer);
    }

    // Top customer
    if ((q.includes('top') || q.includes('highest')) && q.includes('customer')) {
      const top = aiContext.topCustomers[0];
      console.log("🏆 Top Customer:", top.displayName, top.spending);
      return { type: 'text', text: `${top.displayName} is our top customer with ${formatIndianCurrency(top.spending)} spent across ${top.orders} orders in ${top.regions.join(', ')}.` };
    }

    // Top region
    if ((q.includes('top') || q.includes('highest')) && q.includes('region')) {
      const top = aiContext.topRegions[0];
      console.log("📍 Top Region:", top.name, top.revenue);
      return { type: 'text', text: `${top.name} is our top region with ${formatIndianCurrency(top.revenue)} in revenue from ${top.customers.length} customers.` };
    }

    // Top product
    if ((q.includes('top') || q.includes('highest')) && q.includes('product')) {
      const top = aiContext.topProducts[0];
      console.log("📦 Top Product:", top.name, top.revenue);
      return { type: 'text', text: `${top.name} is our top product generating ${formatIndianCurrency(top.revenue)} across ${top.orders} orders.` };
    }

    // Not found - suggest customers
    console.log("❓ Customer not found, suggesting alternatives");
    return {
      type: 'suggestions',
      message: `Customer not found. Try these: ${aiContext.topCustomers.slice(0, 5).map(c => c.displayName).join(', ')}`,
      customers: aiContext.topCustomers.slice(0, 5)
    };
  };

  const handleSend = (text = input) => {
    if (!text.trim()) return;
    console.log("💬 User Message:", text);
    setMessages(prev => [...prev, { role: "user", text }]);
    setInput("");
    setIsTyping(true);

    setTimeout(() => {
      const response = processQuery(text);
      console.log("📤 AI Response:", response);
      setIsTyping(false);
      setMessages(prev => [...prev, { role: "assistant", ...response }]);
    }, 800);
  };

  // Render customer card
  const renderCustomerCard = (msg) => {
    const { customer, churnRisk, avgOrderValue, lastTransactions } = msg;
    return (
      <div className="w-full max-w-2xl bg-gradient-to-br from-[#1a1a2e] to-[#16213e] border border-business-brand/30 rounded-xl p-5 shadow-lg">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-business-brand flex items-center justify-center text-white font-bold text-sm">
            {customer.displayName.charAt(0).toUpperCase()}
          </div>
          <div>
            <h3 className="text-white font-bold">{customer.displayName}</h3>
            <p className="text-xs text-gray-400">Customer Profile</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-4">
          <div className="bg-white/5 rounded p-2">
            <p className="text-[10px] text-gray-400">Total Spending</p>
            <p className="text-sm font-bold text-white">{formatIndianCurrency(customer.spending)}</p>
          </div>
          <div className="bg-white/5 rounded p-2">
            <p className="text-[10px] text-gray-400">Orders</p>
            <p className="text-sm font-bold text-white">{customer.orders}</p>
          </div>
          <div className="bg-white/5 rounded p-2">
            <p className="text-[10px] text-gray-400">Avg Order</p>
            <p className="text-sm font-bold text-white">{formatIndianCurrency(avgOrderValue)}</p>
          </div>
          <div className="bg-white/5 rounded p-2">
            <p className="text-[10px] text-gray-400">Churn Risk</p>
            <p className={`text-sm font-bold ${churnRisk < 30 ? 'text-green-400' : churnRisk < 60 ? 'text-yellow-400' : 'text-red-400'}`}>
              {churnRisk}%
            </p>
          </div>
        </div>

        <div className="mb-3">
          <p className="text-xs text-gray-400 mb-2">Active Regions</p>
          <p className="text-sm text-white">{customer.regions.join(', ')}</p>
        </div>

        <div className="mb-3">
          <p className="text-xs text-gray-400 mb-2">Top Products</p>
          <div className="flex flex-wrap gap-1">
            {customer.products.slice(0, 4).map((p, i) => (
              <span key={i} className="bg-business-brand/20 text-business-brand text-xs px-2 py-1 rounded">
                {p}
              </span>
            ))}
          </div>
        </div>

        {lastTransactions.length > 0 && (
          <div>
            <p className="text-xs text-gray-400 mb-2">Recent Transactions</p>
            <div className="space-y-1">
              {lastTransactions.map((txn, i) => (
                <div key={i} className="flex justify-between bg-black/30 p-2 rounded text-xs">
                  <span>{txn.product}</span>
                  <span className="text-business-brand font-bold">{formatIndianCurrency(txn.revenue)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // Render suggestions
  const renderSuggestions = (msg) => {
    return (
      <div className="w-full max-w-2xl bg-white/5 border border-business-brand/20 rounded-xl p-4">
        <p className="text-sm text-gray-300 mb-3">{msg.message}</p>
        <div className="flex flex-wrap gap-2">
          {msg.customers.map((cust, i) => (
            <button
              key={i}
              onClick={() => handleSend(`Tell me about ${cust.displayName}`)}
              className="bg-business-brand/20 hover:bg-business-brand/40 border border-business-brand/30 text-business-brand hover:text-white px-3 py-1 rounded text-xs font-medium transition"
            >
              {cust.displayName}
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)]">
      <PageHeader
        title="AI Data Query"
        description="Ask questions about your business data in natural language."
      />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex-1 bg-[#0A0A12] border border-business-brand/20 rounded-xl shadow-lg overflow-hidden flex flex-col mt-2">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {m.role === 'user' ? (
                <div className="max-w-[70%] bg-business-brand text-white rounded-2xl rounded-br-none p-3 text-sm shadow-lg">
                  {m.text}
                </div>
              ) : (
                <div className="w-full max-w-2xl">
                  <div className="flex items-center gap-2 mb-2 px-4">
                    <Sparkles className="w-4 h-4 text-business-brand" />
                    <span className="text-xs font-bold text-business-brand">AI Assistant</span>
                  </div>
                  {m.type === 'customerCard' ? (
                    renderCustomerCard(m)
                  ) : m.type === 'suggestions' ? (
                    renderSuggestions(m)
                  ) : (
                    <div className="bg-white/5 border border-white/10 rounded-2xl rounded-bl-none p-3 text-sm text-gray-200">
                      {m.text}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-white/5 rounded-2xl rounded-bl-none p-3 flex gap-1">
                <div className="w-2 h-2 bg-business-brand rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-business-brand rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-business-brand rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}
        </div>

        {messages.length === 1 && (
          <div className="px-6 py-4 border-t border-white/5">
            <div className="flex flex-wrap gap-2 justify-center">
              {predefinedQueries.map((q, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(q.text)}
                  className="flex items-center gap-2 bg-black/40 hover:bg-white/10 border border-white/10 rounded-full px-3 py-1 text-xs text-gray-400 hover:text-white transition"
                >
                  <q.icon className="w-3 h-3 text-business-brand" />
                  {q.text}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="p-4 bg-black/40 border-t border-white/5">
          <div className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
              placeholder="Ask about a customer..."
              className="w-full bg-[#0A0A12] border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-business-brand h-12 resize-none"
            />
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() || isTyping}
              className="absolute right-2 top-2 p-2 bg-business-brand text-white rounded-lg hover:bg-business-brand/80 disabled:opacity-50 transition"
            >
              <Send className="w-4 h-4 -rotate-45" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default AIAssistant;
