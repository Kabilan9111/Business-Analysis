import React, { useState, useEffect, useRef } from 'react';
import { UploadCloud, File, CheckCircle2, AlertCircle, RefreshCw, FileText, Database, Layers, Search, MoreHorizontal, ArrowRight, BrainCircuit, X, Loader } from 'lucide-react';
import { uploadAPI } from '../services/api';

const UploadData = () => {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);

  // Load uploaded files on mount
  useEffect(() => {
    loadUploadedFiles();
  }, []);

  const loadUploadedFiles = async () => {
    try {
      const response = await uploadAPI.getFileUploads();
      if (response.data) {
        setUploadedFiles(response.data);
      }
    } catch (error) {
      console.error('Failed to load uploaded files:', error);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileUpload(e.target.files[0]);
    }
  };

  const handleFileUpload = async (file) => {
    // Validate file
    const allowedFormats = ['csv', 'xlsx', 'xls', 'json', 'pdf'];
    const ext = file.name.split('.').pop().toLowerCase();
    
    if (!allowedFormats.includes(ext)) {
      alert('Unsupported file format. Please upload CSV, XLSX, JSON, or PDF.');
      return;
    }

    if (file.size > 500 * 1024 * 1024) {
      alert('File size exceeds 500MB limit.');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await uploadAPI.uploadFile(formData);
      
      if (response.success) {
        // Reload files list
        await loadUploadedFiles();
        alert('File uploaded and analyzed successfully!');
        
        // Show success message with insights
        if (response.insights && response.insights.length > 0) {
          console.log('Generated Insights:', response.insights);
        }
      } else {
        alert('Upload failed: ' + (response.message || 'Unknown error'));
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload file: ' + (error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteFile = async (fileId) => {
    if (!confirm('Are you sure you want to delete this file?')) return;

    try {
      await uploadAPI.deleteFileUpload(fileId);
      await loadUploadedFiles();
    } catch (error) {
      console.error('Delete error:', error);
      alert('Failed to delete file');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
      case 'analyzed':
        return 'emerald';
      case 'processing':
        return 'purple';
      case 'uploaded':
      case 'parsing':
        return 'blue';
      case 'failed':
        return 'red';
      default:
        return 'gray';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'completed':
      case 'analyzed':
        return 'AI Ready';
      case 'processing':
        return 'Processing';
      case 'uploaded':
        return 'Uploaded';
      case 'parsing':
        return 'Parsing';
      case 'failed':
        return 'Failed';
      default:
        return status;
    }
  };

  const formatTime = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  const columns = [
    { name: 'order_id', type: 'String' },
    { name: 'order_date', type: 'Date' },
    { name: 'customer_id', type: 'String' },
    { name: 'category', type: 'Categorical' },
    { name: 'region', type: 'Categorical' },
    { name: 'amount', type: 'Numeric' },
    { name: 'quantity', type: 'Numeric' },
    { name: 'payment_mode', type: 'Categorical' },
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto xl:ml-0 space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight mb-1">Upload Data</h1>
          <p className="text-gray-400 text-sm">Upload and prepare your business data for AI-powered analytics.</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-sm font-medium text-white transition-all shadow-lg hover:shadow-white/5">
          <FileText className="w-4 h-4" />
          View Documentation
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* File Upload Zone */}
          <div 
            className={`relative border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-300 flex flex-col items-center justify-center min-h-[320px] bg-[#0A0A12] overflow-hidden ${
              isDragging ? 'border-[#6432E6] bg-[#6432E6]/10' : 'border-white/10 hover:border-[#6432E6]/50 hover:bg-white/[0.02]'
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {isDragging && <div className="absolute inset-0 bg-[#6432E6]/5 animate-pulse rounded-2xl pointer-events-none"></div>}
            
            <div className="w-20 h-20 mb-6 rounded-full bg-gradient-to-br from-[#6432E6]/20 to-transparent flex items-center justify-center border border-[#6432E6]/30 shadow-[0_0_30px_-5px_rgba(100,50,230,0.3)]">
              <UploadCloud className="w-10 h-10 text-[#6432E6]" />
            </div>
            
            <h3 className="text-xl font-semibold text-white mb-2 z-10">Drag & Drop files here</h3>
            <p className="text-gray-400 text-sm max-w-md mb-8 z-10">
              Supported formats: <span className="text-gray-300 font-medium">CSV, XLSX, JSON, PDF</span>. Maximum file size: <span className="text-gray-300 font-medium">500MB</span>.
            </p>
            
            <button 
              onClick={handleBrowseClick}
              disabled={loading}
              className="px-6 py-3 bg-[#6432E6] hover:bg-[#7f52f0] disabled:opacity-50 text-white rounded-xl font-medium transition-all shadow-[0_0_20px_-5px_rgba(100,50,230,0.5)] flex items-center gap-2 z-10">
              {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
              {loading ? 'Uploading...' : 'Browse Files'}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileInputChange}
              accept=".csv,.xlsx,.xls,.json,.pdf"
              className="hidden"
            />
          </div>

          {/* Uploaded Files List */}
          <div className="bg-[#0A0A12] border border-white/5 rounded-2xl p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#6432E6]" /> Uploaded Datasets ({uploadedFiles.length})
            </h3>
            
            {uploadedFiles.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No files uploaded yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {uploadedFiles.map((file) => (
                  <div key={file.id} className="group relative bg-[#050508] border border-white/5 hover:border-white/10 rounded-xl p-4 transition-all">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="p-2 bg-white/5 rounded-lg border border-white/5">
                          <File className="w-5 h-5 text-gray-400" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{file.originalName}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] font-mono text-gray-500 bg-white/5 px-1.5 py-0.5 rounded uppercase">{file.fileFormat}</span>
                            <span className="text-[10px] text-gray-500">{formatTime(file.uploadedAt)}</span>
                          </div>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleDeleteFile(file.id)}
                        className="text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="text-gray-400">{file.recordsExtracted.toLocaleString()} rows</span>
                      <span className={`font-medium ${
                        getStatusColor(file.analysisStatus) === 'emerald' ? 'text-emerald-400' :
                        getStatusColor(file.analysisStatus) === 'blue' ? 'text-blue-400' :
                        getStatusColor(file.analysisStatus) === 'purple' ? 'text-[#6432E6]' : 'text-red-400'
                      }`}>
                        {getStatusText(file.analysisStatus)}
                      </span>
                    </div>
                    
                    <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${
                          getStatusColor(file.analysisStatus) === 'emerald' ? 'bg-emerald-500' :
                          getStatusColor(file.analysisStatus) === 'blue' ? 'bg-blue-500' :
                          getStatusColor(file.analysisStatus) === 'purple' ? 'bg-[#6432E6] animate-pulse' : 'bg-red-500'
                        }`}
                        style={{ width: file.analysisStatus === 'completed' ? '100%' : file.analysisStatus === 'processing' ? '65%' : '30%' }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Side Panel */}
        <div className="space-y-6">
          <div className="bg-[#0A0A12] border border-white/5 rounded-2xl p-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#6432E6]/10 blur-3xl rounded-full"></div>
            
            <h3 className="text-lg font-semibold text-white mb-6">Upload Stats</h3>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400 flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Files Uploaded</span>
                <span className="text-white font-medium">{uploadedFiles.length}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400 flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Analyzed</span>
                <span className="text-white font-medium">{uploadedFiles.filter(f => f.analysisStatus === 'completed').length}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400 flex items-center gap-2"><AlertCircle className="w-4 h-4 text-yellow-500" /> Processing</span>
                <span className="text-white font-medium">{uploadedFiles.filter(f => f.analysisStatus === 'processing').length}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400 flex items-center gap-2"><BrainCircuit className="w-4 h-4 text-[#6432E6]" /> Total Rows</span>
                <span className="text-white font-medium">{uploadedFiles.reduce((sum, f) => sum + f.recordsExtracted, 0).toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="bg-[#0A0A12] border border-white/5 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-white">Supported Formats</h3>
            </div>
            
            <div className="space-y-2">
              {[
                { name: 'CSV', desc: 'Comma-separated values' },
                { name: 'XLSX', desc: 'Excel spreadsheets' },
                { name: 'JSON', desc: 'JSON objects/arrays' },
                { name: 'PDF', desc: 'Portable documents' }
              ].map((fmt, i) => (
                <div key={i} className="flex items-center justify-between p-2.5 bg-white/5 rounded-lg border border-white/5 border-l-2 border-l-[#6432E6]">
                  <div>
                    <span className="text-xs font-medium text-gray-300">{fmt.name}</span>
                    <p className="text-[10px] text-gray-500">{fmt.desc}</p>
                  </div>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Data Preview */}
      <div className="bg-[#0A0A12] border border-white/5 rounded-2xl shadow-xl overflow-hidden">
        <div className="p-4 border-b border-white/5 flex items-center justify-between bg-black/20">
          <h3 className="font-semibold text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-[#6432E6]" /> Data Structure
          </h3>
          <div className="flex items-center bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 focus-within:border-[#6432E6]/50 transition-colors">
            <Search className="w-3.5 h-3.5 text-gray-500 mr-2" />
            <input type="text" placeholder="Search columns..." className="bg-transparent text-xs text-white placeholder:text-gray-500 focus:outline-none w-32 md:w-48" />
          </div>
        </div>
        
        <div className="overflow-x-auto custom-scrollbar border-t border-white/5">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-[#050508]/50 text-gray-400 text-xs uppercase tracking-wider sticky top-0">
              <tr>
                {columns.map((col, i) => (
                  <th key={i} className="px-6 py-4 font-medium border-b border-white/5">
                    <div className="flex items-center justify-between">
                      {col.name}
                      <span className="text-[9px] bg-white/5 px-1.5 py-0.5 rounded font-mono text-gray-500 ml-2">{col.type}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-gray-300">
              {[1, 2, 3, 4, 5].map((row) => (
                <tr key={row} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-6 py-4 font-mono text-xs text-gray-400">ORD-{1000 + row}</td>
                  <td className="px-6 py-4 font-mono text-xs">2024-05-{10 + row}</td>
                  <td className="px-6 py-4 font-mono text-xs text-blue-400">CUST-{900 + row}</td>
                  <td className="px-6 py-4"><span className="bg-white/5 px-2 py-1 rounded-md text-xs border border-white/5">Electronics</span></td>
                  <td className="px-6 py-4">North America</td>
                  <td className="px-6 py-4 font-mono text-emerald-400">₹{(Math.random() * 100000).toFixed(0)}</td>
                  <td className="px-6 py-4">{Math.floor(Math.random() * 10) + 1}</td>
                  <td className="px-6 py-4"><span className="bg-[#6432E6]/10 text-[#6432E6] px-2 py-1 rounded-md text-xs border border-[#6432E6]/20">Credit Card</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="bg-black/20 p-3 border-t border-white/5 flex justify-end">
          <button className="text-xs text-[#6432E6] hover:text-white font-medium flex items-center gap-1 transition-colors">View Full Table <ArrowRight className="w-3.5 h-3.5" /></button>
        </div>
      </div>
    </div>
  );
};

export default UploadData;