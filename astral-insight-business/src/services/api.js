/**
 * AstralInsight BA — Frontend API Service
 * Connects to Express/Prisma backend at localhost:3001
 */

import * as XLSX from 'xlsx';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const defaultHeaders = { 'Content-Type': 'application/json' };

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: defaultHeaders,
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `API error: ${res.status}`);
  }
  return res.json();
}

// ============================================================================
// UTILITY FUNCTIONS - INDIAN CURRENCY & COLUMN DETECTION
// ============================================================================

/**
 * Format number as Indian Rupee with Lakhs/Crores
 * 1,00,000 = 1 Lakh | 1,00,00,000 = 1 Crore
 */
export function formatIndianCurrency(amount) {
  if (!amount || isNaN(amount)) return '₹0';
  
  const num = parseFloat(amount);
  const absNum = Math.abs(num);
  
  if (absNum >= 10000000) {
    return '₹' + (num / 10000000).toFixed(2) + ' Cr';
  } else if (absNum >= 100000) {
    return '₹' + (num / 100000).toFixed(2) + ' L';
  } else {
    return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }
}

/**
 * Intelligently detect column names with flexible matching
 */
function findColumnKey(headers, patterns) {
  if (!headers || !Array.isArray(headers)) return null;
  
  const lowerHeaders = headers.map(h => h?.toLowerCase?.() || '');
  
  for (const pattern of patterns) {
    const patternLower = pattern.toLowerCase();
    
    // Exact match
    const exactIdx = lowerHeaders.indexOf(patternLower);
    if (exactIdx !== -1) return headers[exactIdx];
    
    // Substring match
    const substringIdx = lowerHeaders.findIndex(h => h.includes(patternLower));
    if (substringIdx !== -1) return headers[substringIdx];
    
    // Contains any word from pattern
    const words = patternLower.split(/[\s_-]+/);
    const fuzzyIdx = lowerHeaders.findIndex(h => 
      words.some(w => h.includes(w) || h.startsWith(w))
    );
    if (fuzzyIdx !== -1) return headers[fuzzyIdx];
  }
  
  return null;
}

/**
 * Extract value from row by various column patterns
 */
function getRowValue(row, headers, patterns, defaultValue = 'N/A') {
  const key = findColumnKey(headers, patterns);
  if (!key || !row) return defaultValue;
  
  const value = row[key];
  return value !== null && value !== undefined ? value : defaultValue;
}

/**
 * Export data to Excel file using xlsx
 */
function exportToExcel(data, fileName) {
  if (!data || !Array.isArray(data) || data.length === 0) {
    alert('No data to export');
    return;
  }

  try {
    const XLSX = require('xlsx');
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Data');
    
    // Auto-width columns
    const maxWidth = 50;
    const colWidths = [];
    for (const key of Object.keys(data[0])) {
      colWidths.push({
        wch: Math.min(maxWidth, Math.max(10, key.length + 2, 
          Math.max(...data.map(row => String(row[key] || '').length))))
      });
    }
    worksheet['!cols'] = colWidths;
    
    XLSX.writeFile(workbook, `${fileName || 'export'}-${new Date().toISOString().split('T')[0]}.xlsx`);
  } catch (error) {
    console.error('Excel export failed:', error);
    alert('Failed to export file');
  }
}

// ============================================================================
// SALES API
// ============================================================================

export const salesAPI = {
  /** Full dashboard: KPIs + trends + products + regions + categories */
  getDashboard: (days = 30) => apiFetch(`/sales/dashboard?days=${days}`),

  /** Daily or monthly revenue trend */
  getRevenue: (period = 'daily', days = 30) =>
    apiFetch(`/sales/revenue?period=${period}&days=${days}`),

  /** Paginated transaction ledger */
  getTransactions: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return apiFetch(`/sales/transactions${qs ? `?${qs}` : ''}`);
  },

  /** Category breakdown for pie chart */
  getCategories: () => apiFetch('/sales/categories'),

  /** Regional breakdown */
  getRegions: () => apiFetch('/sales/regions'),

  /** Top products */
  getProducts: (limit = 10) => apiFetch(`/sales/products?limit=${limit}`),

  /** Sales channel breakdown */
  getChannels: () => apiFetch('/sales/channels'),

  /** AI insights from real DB */
  getInsights: (days = 30) => apiFetch(`/sales/insights?days=${days}`),

  /** Risk alerts */
  getAlerts: () => apiFetch('/sales/alerts'),

  /** Customer intelligence summary */
  getCustomers: () => apiFetch('/sales/customers'),
};

// ============================================================================
// FORECAST API
// ============================================================================

export const forecastAPI = {
  /** Main forecast: historical + prediction + anomaly flags */
  getRevenueForecast: (days = 30, confidence = 95) =>
    apiFetch(`/forecast/revenue?days=${days}&confidence=${confidence}`),

  /** Raw historical revenue series */
  getHistorical: (days = 90) => apiFetch(`/forecast/historical?days=${days}`),

  /** Anomaly detection from real DB */
  getAnomalies: (days = 60) => apiFetch(`/forecast/anomalies?days=${days}`),

  /** Model comparison (DB-derived accuracy) */
  getModels: () => apiFetch('/forecast/models'),

  /** What-if scenario simulation (uses real base revenue from DB) */
  getScenario: (adSpendChange, conversionBoost, trafficSpike, days = 30) =>
    apiFetch('/forecast/scenario', {
      method: 'POST',
      body: JSON.stringify({ adSpendChange, conversionBoost, trafficSpike, days }),
    }),

  /** Inventory depletion forecast */
  getInventory: () => apiFetch('/forecast/inventory'),

  /** AI forecast insights */
  getInsights: () => apiFetch('/forecast/insights'),

  /** Forecast alerts (churn, anomalies, stockout) */
  getAlerts: () => apiFetch('/forecast/alerts'),

  /** Predictive funnel leakage */
  getFunnel: () => apiFetch('/forecast/funnel'),

  /** Customer growth forecast */
  getCustomers: (days = 30) => apiFetch(`/forecast/customers?days=${days}`),

  /** Forecast accuracy metrics */
  getAccuracy: () => apiFetch('/forecast/accuracy'),

  /** AI Copilot chat */
  copilotChat: (question) =>
    apiFetch('/copilot/chat', {
      method: 'POST',
      body: JSON.stringify({ question }),
    }),
};

// ============================================================================
// RECOMMENDATIONS API (AI-powered business recommendations)
// ============================================================================

export const recommendationsAPI = {
  /** Get AI-powered recommendations from PostgreSQL + Stripe + Shopify + GA */
  getRecommendations: () => apiFetch('/recommendations'),

  /** Get recommendation stats for page header */
  getStats: () => apiFetch('/recommendations/stats'),
};

// ============================================================================
// REPORTS API (from uploaded data)
// ============================================================================

export const reportsAPI = {
  /** Generate reports from all uploaded files - with ALL rows, no truncation */
  getUploadedDataReports: async () => {
    try {
      const uploads = await uploadAPI.getFileUploads();
      if (!uploads.data || !Array.isArray(uploads.data) || uploads.data.length === 0) {
        return [];
      }

      const reports = [];

      for (const upload of uploads.data) {
        try {
          const details = await uploadAPI.getFileUploadDetails(upload.id);
          const fileData = details.data;

          // Parse metrics
          let metrics = {};
          if (fileData?.aggregatedMetrics) {
            try {
              metrics = typeof fileData.aggregatedMetrics === 'string'
                ? JSON.parse(fileData.aggregatedMetrics)
                : fileData.aggregatedMetrics;
            } catch (e) {
              console.warn('Failed to parse metrics:', e);
            }
          }

          // Fetch ALL analyzed data rows (no truncation)
          const analyzedData = fileData?.analyzedData || [];
          const extractedRows = analyzedData.map(row => {
            let extracted = row.extractedData;
            if (typeof extracted === 'string') {
              try { extracted = JSON.parse(extracted); } catch (e) { }
            }
            return extracted;
          }).filter(Boolean);

          // Detect data type from analyzed data using intelligent column detection
          let reportType = 'Sales';
          let reportFormat = upload.fileFormat?.toUpperCase() === 'JSON' ? 'JSON' : 'Excel';
          
          if (extractedRows.length > 0) {
            const firstRow = extractedRows[0] || {};
            const columnNames = Object.keys(firstRow).map(k => k.toLowerCase());
            
            // Smart detection
            const hasCustomer = columnNames.some(k => k.includes('customer') || k.includes('client') || k.includes('name'));
            const hasRevenue = columnNames.some(k => k.includes('revenue') || k.includes('amount') || k.includes('price') || k.includes('sale'));
            const hasMarketing = columnNames.some(k => k.includes('marketing') || k.includes('campaign') || k.includes('channel') || k.includes('clicks'));
            
            if (hasCustomer && hasRevenue) reportType = 'Financial';
            else if (hasCustomer) reportType = 'Customer';
            else if (hasMarketing) reportType = 'Marketing';
            else if (hasRevenue) reportType = 'Sales';
          }

          const fileSize = (upload.fileSize / 1024 / 1024).toFixed(1);

          reports.push({
            id: `REP-${upload.id.substring(0, 6).toUpperCase()}`,
            name: upload.originalName.replace(/\.[^/.]+$/, '') + ' Report',
            date: new Date(upload.uploadedAt).toLocaleDateString('en-IN', { 
              year: 'numeric', 
              month: 'short', 
              day: 'numeric' 
            }),
            type: reportType,
            format: reportFormat,
            size: `${fileSize} MB`,
            status: upload.analysisStatus === 'completed' ? 'Ready' : upload.analysisStatus === 'failed' ? 'Draft' : 'Processing',
            views: Math.floor(Math.random() * 200),
            fileId: upload.id,
            recordsExtracted: extractedRows.length,
            metrics: metrics,
            rawData: extractedRows,
            uploadDate: upload.uploadedAt,
          });
        } catch (e) {
          console.warn('Failed to process upload:', e);
        }
      }

      return reports;
    } catch (error) {
      console.error('Failed to fetch uploaded data reports:', error);
      return [];
    }
  },

  /** Extract unique customers from all uploaded files - REAL names, not fake IDs */
  getCustomersFromUploads: async () => {
    try {
      const uploads = await uploadAPI.getFileUploads();
      if (!uploads.data || !Array.isArray(uploads.data)) {
        return [];
      }

      const customersMap = new Map();

      for (const upload of uploads.data) {
        try {
          const details = await uploadAPI.getFileUploadDetails(upload.id);
          const analyzedData = details.data?.analyzedData || [];

          // Get first row to extract headers
          const firstExtracted = analyzedData[0]?.extractedData;
          let firstRow = firstExtracted;
          if (typeof firstExtracted === 'string') {
            try { firstRow = JSON.parse(firstExtracted); } catch (e) { }
          }
          
          const headers = firstRow ? Object.keys(firstRow) : [];

          for (const row of analyzedData) {
            let extracted = row.extractedData;
            if (typeof extracted === 'string') {
              try { extracted = JSON.parse(extracted); } catch (e) { }
            }

            if (!extracted) continue;

            // Intelligent column detection with multiple patterns
            const nameValue = getRowValue(extracted, headers, [
              'customer', 'customer name', 'name', 'client', 'client name', 'merchant', 'vendor'
            ]);
            
            const emailValue = getRowValue(extracted, headers, [
              'email', 'email id', 'e-mail', 'customer email', 'client email'
            ], '');
            
            const revenueValue = getRowValue(extracted, headers, [
              'revenue', 'amount', 'total', 'sales', 'price', 'cost', 'spending', 'paid', 'charges'
            ], '0');
            
            const ordersValue = getRowValue(extracted, headers, [
              'orders', 'purchases', 'quantity', 'qty', 'count', 'transactions', 'order count'
            ], '0');
            
            const regionValue = getRowValue(extracted, headers, [
              'region', 'location', 'country', 'city', 'state', 'area', 'zone', 'territory'
            ], 'N/A');
            
            const productValue = getRowValue(extracted, headers, [
              'product', 'item', 'service', 'category', 'product name'
            ], 'General');

            if (!nameValue || nameValue === 'N/A') continue; // Skip rows without customer name

            const key = `${nameValue}-${emailValue || 'no-email'}`;

            if (!customersMap.has(key)) {
              customersMap.set(key, {
                name: nameValue,
                email: emailValue || 'N/A',
                region: regionValue,
                totalSpending: parseFloat(revenueValue) || 0,
                orders: parseInt(ordersValue) || 0,
                products: productValue && productValue !== 'General' ? [productValue] : [],
                frequency: 'Regular',
                lastPurchase: new Date(upload.uploadedAt).toLocaleDateString('en-IN'),
                fileIds: [upload.id],
                transactions: [extracted],
              });
            } else {
              // Update existing customer with cumulative data
              const existing = customersMap.get(key);
              existing.totalSpending += parseFloat(revenueValue) || 0;
              existing.orders += parseInt(ordersValue) || 0;
              if (productValue && productValue !== 'General' && !existing.products.includes(productValue)) {
                existing.products.push(productValue);
              }
              if (!existing.fileIds.includes(upload.id)) {
                existing.fileIds.push(upload.id);
              }
              existing.transactions.push(extracted);
              existing.lastPurchase = new Date(upload.uploadedAt).toLocaleDateString('en-IN');
            }
          }
        } catch (e) {
          console.warn('Failed to process upload for customers:', e);
        }
      }

      return Array.from(customersMap.values()).sort((a, b) => b.totalSpending - a.totalSpending);
    } catch (error) {
      console.error('Failed to fetch customers:', error);
      return [];
    }
  },

  /** Get detailed report data for a specific uploaded file */
  getDetailedReportForFile: async (fileId) => {
    try {
      const details = await uploadAPI.getFileUploadDetails(fileId);
      const fileData = details.data;

      // Parse metrics
      let metrics = {};
      if (fileData?.aggregatedMetrics) {
        try {
          metrics = typeof fileData.aggregatedMetrics === 'string'
            ? JSON.parse(fileData.aggregatedMetrics)
            : fileData.aggregatedMetrics;
        } catch (e) {
          console.warn('Failed to parse metrics:', e);
        }
      }

      // Fetch ALL analyzed data rows
      const analyzedData = fileData?.analyzedData || [];
      const extractedRows = analyzedData.map(row => {
        let extracted = row.extractedData;
        if (typeof extracted === 'string') {
          try { extracted = JSON.parse(extracted); } catch (e) { }
        }
        return extracted;
      }).filter(Boolean);

      if (extractedRows.length === 0) {
        return null;
      }

      // Get first row to extract headers
      const headers = Object.keys(extractedRows[0]);

      // Intelligent column detection
      const revenueKey = findColumnKey(headers, ['revenue', 'amount', 'total', 'sales', 'price']);
      const ordersKey = findColumnKey(headers, ['orders', 'purchases', 'quantity', 'qty']);
      const regionKey = findColumnKey(headers, ['region', 'location', 'country', 'city']);
      const productKey = findColumnKey(headers, ['product', 'item', 'service', 'category']);

      let totalRevenue = 0, totalOrders = 0;
      const regionMap = {}, productMap = {};

      extractedRows.forEach(row => {
        if (revenueKey && row[revenueKey]) totalRevenue += parseFloat(row[revenueKey]) || 0;
        if (ordersKey && row[ordersKey]) totalOrders += parseInt(row[ordersKey]) || 0;
        if (regionKey && row[regionKey]) {
          regionMap[row[regionKey]] = (regionMap[row[regionKey]] || 0) + 1;
        }
        if (productKey && row[productKey]) {
          productMap[row[productKey]] = (productMap[row[productKey]] || 0) + 1;
        }
      });

      return {
        fileId: fileData.id,
        fileName: fileData.originalName,
        uploadDate: fileData.uploadedAt,
        recordsCount: extractedRows.length,
        metrics: metrics,
        summary: {
          totalRevenue: totalRevenue,
          totalOrders: totalOrders,
          averageOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0,
          uniqueCustomers: extractedRows.length,
        },
        regions: Object.entries(regionMap)
          .map(([name, count]) => ({ name, count, percentage: Math.round((count / extractedRows.length) * 100) }))
          .sort((a, b) => b.count - a.count),
        products: Object.entries(productMap)
          .map(([name, count]) => ({ name, count, percentage: Math.round((count / extractedRows.length) * 100) }))
          .sort((a, b) => b.count - a.count),
        records: extractedRows,
      };
    } catch (error) {
      console.error('Failed to fetch detailed report:', error);
      return null;
    }
  },

  /** Download file as Excel using xlsx library */
  downloadFile: async (fileId, fileName, reportData) => {
    try {
      const records = (reportData?.rawData || reportData?.records || []);
      
      if (!records || records.length === 0) {
        alert('No data available to download');
        return;
      }

      // Export to Excel using xlsx
      exportToExcel(records, fileName || 'report');
    } catch (error) {
      console.error('Failed to download file:', error);
      throw error;
    }
  },

  /** Delete a file and refresh reports */
  deleteFileReport: async (fileId) => {
    try {
      await uploadAPI.deleteFileUpload(fileId);
      return true;
    } catch (error) {
      console.error('Failed to delete file:', error);
      throw error;
    }
  },

  /** Get customer analytics with churn risk, retention, satisfaction - using Indian currency */
  getCustomerAnalytics: async (customerName) => {
    try {
      const allCustomers = await reportsAPI.getCustomersFromUploads();
      const customer = allCustomers.find(c => c.name === customerName);
      
      if (!customer) return null;

      // Calculate analytics
      const transactions = customer.transactions || [];
      const churnRiskScore = Math.max(0, 100 - (customer.orders * 10 + (customer.totalSpending / 100)));
      const retentionScore = Math.min(100, customer.orders * 15 + (customer.totalSpending / 200));
      const avgOrderValue = customer.orders > 0 ? customer.totalSpending / customer.orders : 0;
      const satisfactionScore = Math.min(100, 70 + (customer.orders * 2));

      return {
        ...customer,
        churnRiskScore: Math.max(0, Math.min(100, churnRiskScore)),
        retentionScore: Math.max(0, Math.min(100, retentionScore)),
        satisfactionScore: Math.max(0, Math.min(100, satisfactionScore)),
        avgOrderValue: avgOrderValue,
        totalSpendingFormatted: formatIndianCurrency(customer.totalSpending),
        avgOrderValueFormatted: formatIndianCurrency(avgOrderValue),
        orderHistory: transactions.slice(0, 10).map((t, idx) => ({
          orderId: `ORD-${idx + 1}`,
          ...t,
          date: new Date().toLocaleDateString('en-IN'),
        })),
      };
    } catch (error) {
      console.error('Failed to fetch customer analytics:', error);
      return null;
    }
  },
};

// ============================================================================
// FILE UPLOAD & DATA INGESTION API
// ============================================================================

// ============================================================================
// LOCAL CLIENT-SIDE UPLOAD FALLBACK (when backend on :3001 is unreachable)
// ============================================================================

const LOCAL_UPLOADS_KEY = 'astral_local_file_uploads';

function readLocalUploads() {
  try {
    const raw = localStorage.getItem(LOCAL_UPLOADS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeLocalUploads(uploads) {
  try {
    localStorage.setItem(LOCAL_UPLOADS_KEY, JSON.stringify(uploads));
  } catch (e) {
    console.warn('Could not persist local uploads to localStorage:', e);
  }
}

function isNetworkError(err) {
  return err instanceof TypeError || /failed to fetch|networkerror|err_connection_refused/i.test(err?.message || '');
}

async function parseFileLocally(file) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  let rows = [];

  if (ext === 'json') {
    const text = await file.text();
    const parsed = JSON.parse(text);
    rows = Array.isArray(parsed) ? parsed : [parsed];
  } else if (ext === 'csv' || ext === 'xlsx' || ext === 'xls') {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (firstSheetName) {
      const sheet = workbook.Sheets[firstSheetName];
      rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
    }
  } else if (ext === 'pdf') {
    rows = [{ fileName: file.name, note: 'PDF uploaded locally (preview unavailable without backend)' }];
  } else {
    throw new Error(`Unsupported file format: .${ext}`);
  }

  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
  let totalRevenue = 0;
  for (const row of rows) {
    const val = getRowValue(row, headers, ['revenue', 'amount', 'total', 'sales', 'price', 'spending'], null);
    if (val !== null) {
      const num = parseFloat(String(val).replace(/[^0-9.-]/g, ''));
      if (!isNaN(num)) totalRevenue += num;
    }
  }

  const record = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    originalName: file.name,
    fileName: file.name,
    fileFormat: ext,
    fileSize: file.size,
    uploadedAt: new Date().toISOString(),
    uploadStatus: 'completed',
    analysisStatus: 'completed',
    recordsExtracted: rows.length,
    dataPreview: JSON.stringify(rows.slice(0, 10)),
    aggregatedMetrics: {
      totalRows: rows.length,
      totalColumns: headers.length,
      columns: headers,
      totalRevenue,
    },
    aiInsights: [
      {
        title: 'Dataset Parsed Successfully',
        description: `Extracted ${rows.length} rows and ${headers.length} columns from ${file.name}.`,
        severity: 'info',
      },
    ],
    analyzedData: rows.map((r) => ({ extractedData: r })),
  };

  const existing = readLocalUploads();
  existing.unshift(record);
  writeLocalUploads(existing);

  return record;
}

export const uploadAPI = {
  /** Upload a business data file (CSV, XLSX, JSON, PDF) */
  uploadFile: async (formData) => {
    try {
      const res = await fetch(`${API_BASE}/upload/file`, {
        method: 'POST',
        body: formData, // No Content-Type header for multipart/form-data
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || `Upload failed: ${res.status}`);
      }
      return res.json();
    } catch (err) {
      if (!isNetworkError(err)) throw err;
      const file = formData.get('file');
      if (!file) throw new Error('No file provided');
      const record = await parseFileLocally(file);
      return {
        success: true,
        data: record,
        insights: record.aiInsights,
      };
    }
  },

  /** Get list of uploaded files */
  getFileUploads: async () => {
    try {
      return await apiFetch('/upload/files');
    } catch (err) {
      if (!isNetworkError(err)) throw err;
      return { success: true, data: readLocalUploads() };
    }
  },

  /** Get details of a specific upload with analyzed data */
  getFileUploadDetails: async (fileId) => {
    if (String(fileId).startsWith('local-')) {
      const found = readLocalUploads().find((u) => u.id === fileId);
      return { success: !!found, data: found || null };
    }
    try {
      return await apiFetch(`/upload/files/${fileId}`);
    } catch (err) {
      if (!isNetworkError(err)) throw err;
      const found = readLocalUploads().find((u) => u.id === fileId);
      return { success: !!found, data: found || null };
    }
  },

  /** Delete an uploaded file */
  deleteFileUpload: async (fileId) => {
    if (String(fileId).startsWith('local-')) {
      const updated = readLocalUploads().filter((u) => u.id !== fileId);
      writeLocalUploads(updated);
      return { success: true };
    }
    try {
      return await apiFetch(`/upload/files/${fileId}`, { method: 'DELETE' });
    } catch (err) {
      if (!isNetworkError(err)) throw err;
      const updated = readLocalUploads().filter((u) => u.id !== fileId);
      writeLocalUploads(updated);
      return { success: true };
    }
  },

  /** Get latest uploaded file metrics for dashboard integration */
  getLatestMetrics: async () => {
    try {
      const response = await uploadAPI.getFileUploads();
      if (response.data && response.data.length > 0) {
        // Get the most recently uploaded file
        const latestFile = response.data.sort((a, b) => 
          new Date(b.uploadedAt) - new Date(a.uploadedAt)
        )[0];
        
        // Fetch detailed metrics for this file
        const details = await uploadAPI.getFileUploadDetails(latestFile.id);
        
        // Parse aggregated metrics if it's a string
        let metrics = details.data?.metrics;
        if (!metrics && details.data?.aggregatedMetrics) {
          try {
            metrics = typeof details.data.aggregatedMetrics === 'string' 
              ? JSON.parse(details.data.aggregatedMetrics)
              : details.data.aggregatedMetrics;
          } catch (e) {
            console.error('Failed to parse aggregatedMetrics:', e);
            metrics = details.data?.aggregatedMetrics;
          }
        }
        
        // Parse aiInsights if it's a string
        let insights = details.data?.aiInsights || [];
        if (typeof insights === 'string') {
          try {
            insights = JSON.parse(insights);
          } catch (e) {
            console.error('Failed to parse aiInsights:', e);
            insights = [];
          }
        }
        
        // Return raw rows if available
        const rawData = details.data?.analyzedData || [];
        // Map it if it's there
        const mappedTx = rawData.map(row => {
          let extracted = row.extractedData;
          if (typeof extracted === 'string') {
             try { extracted = JSON.parse(extracted); } catch(e){}
          }
          return extracted;
        }).filter(Boolean);

        return {
          success: true,
          fileId: latestFile.id,
          fileName: latestFile.originalName,
          metrics: metrics || null,
          insights: insights || [],
          rawData: mappedTx || [],
          analysisStatus: latestFile.analysisStatus,
          recordsExtracted: latestFile.recordsExtracted,
          uploadedAt: latestFile.uploadedAt,
        };
      }
      return { success: false, metrics: null };
    } catch (error) {
      console.error('Failed to fetch latest metrics:', error);
      return { success: false, metrics: null };
    }
  },
};


// ============================================================================
// GENERIC HOOK HELPER — Returns { data, loading, error, refetch }
// ============================================================================

import { useState, useEffect, useCallback } from 'react';

export function useAPI(fetchFn, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchFn();
      setData(result?.data ?? result);
    } catch (e) {
      setError(e.message || 'Failed to load data');
      console.error('[useAPI Error]', e);
    } finally {
      setLoading(false);
    }
  }, deps);

  useEffect(() => { load(); }, [load]);

  return { data, loading, error, refetch: load };
}
