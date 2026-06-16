import React, { useState, useEffect } from 'react';
import API from '../services/api';
import {
  ShieldCheck,
  ShieldAlert,
  Search,
  Clock,
  Activity,
  AlertTriangle,
  History,
  TrendingDown
} from 'lucide-react';

const Logs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [metrics, setMetrics] = useState({ total: 0, verified: 0, tampered: 0, avgSpeedMs: 0 });

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await API.get('/files/verification-logs');
      if (res.data.success) {
        const logData = res.data.logs;
        setLogs(logData);
        
        // Calculate statistics
        const total = logData.length;
        const verified = logData.filter(l => l.result === 'Verified').length;
        const tampered = logData.filter(l => l.result === 'Tampered').length;
        const totalSpeed = logData.reduce((acc, curr) => acc + curr.executionTimeMs, 0);
        const avgSpeedMs = total > 0 ? (totalSpeed / total) : 0;
        
        setMetrics({ total, verified, tampered, avgSpeedMs });
      }
    } catch (err) {
      console.error('Error fetching logs:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter(log =>
    log.fileName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <History className="w-6 h-6 text-brand-400" />
            Integrity Verification Audit Logs
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            System records indicating every time a file was uploaded, verified, or downloaded.
          </p>
        </div>

        {/* Search */}
        <div className="relative max-w-xs w-full">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search logs by file name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl py-2 pl-9 pr-4 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all"
          />
        </div>
      </div>

      {/* Mini Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-panel p-4 rounded-xl border border-cyber-border">
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Checks</p>
          <p className="text-xl font-bold text-white mt-1">{metrics.total}</p>
        </div>
        <div className="glass-panel p-4 rounded-xl border border-emerald-500/10">
          <p className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">Verified Authentic</p>
          <p className="text-xl font-bold text-emerald-400 mt-1">{metrics.verified}</p>
        </div>
        <div className="glass-panel p-4 rounded-xl border border-red-500/10">
          <p className="text-[10px] uppercase font-bold text-red-400 tracking-wider">Tamper Failures</p>
          <p className="text-xl font-bold text-red-400 mt-1">{metrics.tampered}</p>
        </div>
        <div className="glass-panel p-4 rounded-xl border border-indigo-500/10">
          <p className="text-[10px] uppercase font-bold text-indigo-400 tracking-wider">Avg MAC Latency</p>
          <p className="text-xl font-bold text-indigo-400 mt-1">{metrics.avgSpeedMs.toFixed(4)} ms</p>
        </div>
      </div>

      {/* Logs Table */}
      <div className="glass-panel rounded-2xl border border-cyber-border overflow-hidden">
        {loading ? (
          <div className="p-20 flex flex-col items-center justify-center space-y-4">
            <div className="w-10 h-10 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
            <p className="text-xs text-slate-400">Loading audit database...</p>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-20 text-center text-slate-500 text-xs">
            No integrity verification logs found matching your query.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-slate-900/35 border-b border-cyber-border text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="p-4 pl-6">Timestamp</th>
                  <th className="p-4">File Name</th>
                  <th className="p-4">Execution Time</th>
                  <th className="p-4">Original MAC Tag</th>
                  <th className="p-4">Regenerated MAC Tag</th>
                  <th className="p-4 pr-6 text-right">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyber-border/70 text-xs font-mono">
                {filteredLogs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-900/10 transition-colors">
                    {/* Timestamp */}
                    <td className="p-4 pl-6 text-slate-400 font-sans">
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        <span>{new Date(log.checkedAt).toLocaleString()}</span>
                      </div>
                    </td>
                    {/* File Name */}
                    <td className="p-4 font-semibold text-slate-200 font-sans max-w-xs truncate" title={log.fileName}>
                      {log.fileName}
                    </td>
                    {/* Latency */}
                    <td className="p-4 text-indigo-400 font-semibold">{log.executionTimeMs.toFixed(4)} ms</td>
                    {/* Original tag */}
                    <td className="p-4 text-[10px] text-slate-500 break-all">{log.originalTag}</td>
                    {/* Regenerated tag */}
                    <td className="p-4 text-[10px] text-slate-500 break-all">{log.regeneratedTag}</td>
                    {/* Result */}
                    <td className="p-4 pr-6 text-right font-sans">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[10px] border ${
                          log.result === 'Verified'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/15'
                            : 'bg-red-500/10 text-red-400 border-red-500/15 animate-pulse'
                        }`}
                      >
                        {log.result === 'Verified' ? (
                          <ShieldCheck className="w-3.5 h-3.5" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        )}
                        {log.result}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Logs;
