import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  UploadCloud,
  FileCheck,
  Share2,
  ShieldCheck,
  AlertOctagon,
  Clock,
  ArrowRight,
  TrendingUp,
  FileText,
  Activity
} from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState({
    totalFiles: 0,
    sharedFiles: 0,
    totalChecks: 0,
    failures: 0,
    integrityRate: '100.0'
  });
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const fileInputRef = useRef(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const metricsRes = await API.get('/files/dashboard-metrics');
      if (metricsRes.data.success) {
        setMetrics(metricsRes.data.metrics);
      }

      const logsRes = await API.get('/files/verification-logs');
      if (logsRes.data.success) {
        setRecentLogs(logsRes.data.logs.slice(0, 5));
      }
    } catch (err) {
      console.error('Error fetching dashboard metrics:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    await uploadFile(file);
  };

  const uploadFile = async (file) => {
    const formData = new FormData();
    formData.append('file', file);

    try {
      setUploading(true);
      setUploadProgress(0);
      setUploadError('');
      setUploadSuccess(false);

      const res = await API.post('/files/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setUploadProgress(percentCompleted);
        }
      });

      if (res.data.success) {
        setUploadSuccess(true);
        fetchDashboardData(); // Refresh metrics
      } else {
        setUploadError(res.data.message || 'File upload failed');
      }
    } catch (err) {
      setUploadError(err.response?.data?.message || 'File upload failed. Max size is 15MB.');
    } finally {
      setUploading(false);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) {
      await uploadFile(file);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current.click();
  };

  const statCards = [
    {
      title: 'Uploaded Files',
      value: metrics.totalFiles,
      icon: FileText,
      color: 'text-brand-400',
      bgColor: 'bg-brand-500/10',
      borderColor: 'border-brand-500/20',
      glow: 'glow-indigo'
    },
    {
      title: 'Shared Files',
      value: metrics.sharedFiles,
      icon: Share2,
      color: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10',
      borderColor: 'border-indigo-500/20',
      glow: 'glow-indigo'
    },
    {
      title: 'Data Integrity Rate',
      value: `${metrics.integrityRate}%`,
      icon: ShieldCheck,
      color: metrics.failures > 0 ? 'text-amber-400' : 'text-emerald-400',
      bgColor: metrics.failures > 0 ? 'bg-amber-500/10' : 'bg-emerald-500/10',
      borderColor: metrics.failures > 0 ? 'border-amber-500/20' : 'border-emerald-500/20',
      glow: metrics.failures > 0 ? 'glow-rose' : 'glow-emerald'
    },
    {
      title: 'Tamper Detections',
      value: metrics.failures,
      icon: AlertOctagon,
      color: metrics.failures > 0 ? 'text-red-400 animate-pulse' : 'text-slate-400',
      bgColor: metrics.failures > 0 ? 'bg-red-500/10' : 'bg-slate-500/5',
      borderColor: metrics.failures > 0 ? 'border-red-500/25' : 'border-slate-800',
      glow: metrics.failures > 0 ? 'glow-rose' : ''
    }
  ];

  return (
    <div className="space-y-8 animate-pulse-glow/0">
      {/* Greeting Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-white tracking-tight">
            Welcome back, <span className="text-brand-400">{user?.username}</span>
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            System status is operational. All documents are encrypted & protected with Poly1305 MAC.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/my-files')}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-100 px-4 py-2.5 rounded-xl font-semibold border border-slate-700 transition-all duration-300"
          >
            Manage Files
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Metrics Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div
              key={i}
              className={`glass-panel p-6 rounded-2xl border ${stat.borderColor} ${stat.glow} flex items-center justify-between transition-all duration-300 hover:-translate-y-1`}
            >
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  {stat.title}
                </p>
                <h3 className="text-2xl font-bold text-white tracking-tight">{stat.value}</h3>
              </div>
              <div className={`p-3.5 rounded-xl ${stat.bgColor}`}>
                <Icon className={`w-6 h-6 ${stat.color}`} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Grid: Upload Dropzone & Recent Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: File Upload & About */}
        <div className="lg:col-span-2 space-y-8">
          {/* File Upload Dropzone */}
          <div className="glass-panel rounded-2xl border border-cyber-border p-8 relative overflow-hidden">
            <h3 className="text-lg font-bold text-white mb-1.5 flex items-center gap-2">
              <UploadCloud className="w-5 h-5 text-brand-400" />
              Upload Files for Integrity Tagging
            </h3>
            <p className="text-xs text-slate-400 mb-6">
              Upload documents, media, or archives up to 15MB. Our system will generate unique key-pairs and append Poly1305 MAC signatures.
            </p>

            <div
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={triggerFileInput}
              className={`border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center cursor-pointer transition-all duration-300 ${
                uploading
                  ? 'border-brand-500 bg-brand-500/5'
                  : 'border-slate-700/60 bg-slate-900/10 hover:border-brand-500/50 hover:bg-slate-900/30'
              }`}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                disabled={uploading}
              />
              
              {uploading ? (
                <div className="flex flex-col items-center space-y-4 w-full max-w-xs">
                  <div className="w-12 h-12 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
                  <div className="w-full text-center">
                    <p className="text-sm font-semibold text-brand-400">Uploading File...</p>
                    <div className="w-full bg-slate-800 rounded-full h-1.5 mt-2">
                      <div
                        className="bg-brand-500 h-1.5 rounded-full transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                    <span className="text-xs text-slate-500 mt-1 block">{uploadProgress}%</span>
                  </div>
                </div>
              ) : (
                <div className="text-center space-y-3">
                  <div className="p-4 bg-slate-800/50 rounded-full border border-slate-700/30 inline-flex">
                    <UploadCloud className="w-8 h-8 text-brand-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-200">
                      Drag & Drop files here, or <span className="text-brand-400 underline">browse</span>
                    </p>
                    <p className="text-xs text-slate-500 mt-1">Supports any document type (Max 15MB)</p>
                  </div>
                </div>
              )}
            </div>

            {/* Status indicators */}
            {uploadSuccess && (
              <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-xs font-semibold flex items-center gap-2">
                <FileCheck className="w-4 h-4 shrink-0" />
                <span>File uploaded successfully! Poly1305 MAC tag and key pair stored in DB.</span>
              </div>
            )}
            {uploadError && (
              <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs font-semibold flex items-center gap-2">
                <AlertOctagon className="w-4 h-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}
          </div>

          {/* Cryptography Info Card */}
          <div className="glass-panel rounded-2xl border border-cyber-border p-6 flex gap-5 items-start">
            <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 shrink-0">
              <Activity className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h4 className="font-bold text-white text-base">The Poly1305 Cryptographic Authenticator</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Poly1305 is a high-speed, secure, one-time Message Authentication Code (MAC) designed by Daniel J. Bernstein. It takes a 32-byte key and a message, producing a 16-byte authentication tag. It operates modulo $2^{130}-5$, making it exceptionally fast in software implementations and highly resistant to cryptographic attacks, especially when compared to traditional HMAC constructions.
              </p>
            </div>
          </div>
        </div>

        {/* Right Col: Security Audit Log Preview */}
        <div className="glass-panel rounded-2xl border border-cyber-border p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-brand-400" />
              Recent Verification Logs
            </h3>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-14 bg-slate-800/40 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : recentLogs.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-xs">
              No verification checks recorded yet.
            </div>
          ) : (
            <div className="space-y-4">
              {recentLogs.map((log) => (
                <div
                  key={log._id}
                  className="p-3.5 bg-slate-900/40 border border-slate-800 rounded-xl flex items-center justify-between gap-3 text-xs"
                >
                  <div className="overflow-hidden space-y-1">
                    <p className="font-semibold text-slate-200 truncate">{log.fileName}</p>
                    <div className="flex items-center gap-2 text-[10px] text-slate-500">
                      <span>{new Date(log.checkedAt).toLocaleTimeString()}</span>
                      <span>•</span>
                      <span>{log.executionTimeMs.toFixed(3)} ms</span>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg font-bold shrink-0 ${
                      log.result === 'Verified'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/15'
                        : 'bg-red-500/10 text-red-400 border border-red-500/15'
                    }`}
                  >
                    {log.result}
                  </span>
                </div>
              ))}
              <button
                onClick={() => navigate('/logs')}
                className="w-full text-center py-2.5 text-xs text-brand-400 hover:text-brand-300 font-semibold flex items-center justify-center gap-1.5"
              >
                View all security logs
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
