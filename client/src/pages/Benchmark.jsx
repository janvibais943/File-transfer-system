import React, { useState } from 'react';
import API from '../services/api';
import {
  BarChart3,
  Cpu,
  RefreshCw,
  Gauge,
  HelpCircle,
  TrendingDown,
  Info,
  ShieldCheck,
  Zap
} from 'lucide-react';

const Benchmark = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runBenchmark = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await API.get('/benchmark');
      if (res.data.success) {
        setData(res.data);
      } else {
        setError('Benchmark failed to execute.');
      }
    } catch (err) {
      console.error('Benchmark error:', err.message);
      setError(err.response?.data?.message || 'Error executing performance sweeps.');
    } finally {
      setLoading(false);
    }
  };

  // Helper to render responsive SVG Bar Chart for Throughput (MB/s)
  const renderThroughputChart = (results) => {
    // We will extract data for the 1MB or 3MB size test
    // Let's use the 1 MB test result (typically index 2)
    const testResult = results[2] || results[results.length - 1];
    if (!testResult) return null;

    const algorithms = [
      { name: 'SHA-256', val: testResult.sha.speedMBs, color: '#3b82f6' },
      { name: 'HMAC-SHA256', val: testResult.hmac.speedMBs, color: '#6366f1' },
      { name: 'Poly1305 (JS)', val: testResult.poly1305.speedMBs, color: '#10b981' }
    ];

    const maxVal = Math.max(...algorithms.map(a => a.val)) * 1.15 || 10;

    return (
      <div className="space-y-4">
        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider text-center">
          Throughput (MB/s) - 1MB File Size (Higher is Better)
        </h4>
        <div className="relative h-60 w-full flex items-end justify-around border-b border-slate-700/60 pb-6 pt-4">
          {algorithms.map((alg, idx) => {
            const heightPercent = Math.min(100, Math.max(8, (alg.val / maxVal) * 100));
            return (
              <div key={idx} className="flex flex-col items-center w-24 group relative">
                {/* Speed Hover Card */}
                <span className="absolute -top-8 bg-slate-900 border border-slate-700 text-white text-[10px] font-mono px-2 py-0.5 rounded shadow opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  {alg.val.toFixed(2)} MB/s
                </span>
                
                {/* Bar */}
                <div
                  className="w-12 rounded-t-lg transition-all duration-500 shadow-[0_0_15px_rgba(255,255,255,0.02)]"
                  style={{
                    height: `${heightPercent}%`,
                    backgroundColor: alg.color,
                    boxShadow: `0 0 20px ${alg.color}25`
                  }}
                />
                
                {/* Label */}
                <span className="text-xs font-bold text-slate-300 mt-3 font-sans">{alg.name}</span>
                <span className="text-[10px] text-slate-500 font-mono mt-1">{alg.val.toFixed(1)} MB/s</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Helper to render line charts / bar comparisons of latency
  const renderLatencyComparison = (results) => {
    // Latency for all test sizes
    const sizes = results.map(r => r.sizeFormatted);
    const shaTimes = results.map(r => r.sha.timeMs);
    const hmacTimes = results.map(r => r.hmac.timeMs);
    const polyTimes = results.map(r => r.poly1305.timeMs);

    return (
      <div className="space-y-4">
        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider text-center">
          Execution Latency (ms) vs File Size (Lower is Better)
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse font-mono">
            <thead>
              <tr className="border-b border-slate-800 text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                <th className="pb-3 pt-2">File Size</th>
                <th className="pb-3 pt-2 text-blue-400">SHA-256</th>
                <th className="pb-3 pt-2 text-indigo-400">HMAC-SHA256</th>
                <th className="pb-3 pt-2 text-emerald-400">Poly1305 (JS)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {results.map((r, i) => (
                <tr key={i} className="hover:bg-slate-900/10">
                  <td className="py-3 font-semibold text-slate-400 font-sans">{r.sizeFormatted}</td>
                  <td className="py-3 text-blue-400">{r.sha.timeMs.toFixed(4)} ms</td>
                  <td className="py-3 text-indigo-400">{r.hmac.timeMs.toFixed(4)} ms</td>
                  <td className="py-3 text-emerald-400 font-bold">{r.poly1305.timeMs.toFixed(4)} ms</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-brand-400" />
            Research Benchmarks & Comparisons
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Compare execution speeds, latency, and hardware utilization of secure check algorithms.
          </p>
        </div>

        <button
          onClick={runBenchmark}
          disabled={loading}
          className="flex items-center justify-center gap-2 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white px-5 py-2.5 rounded-xl font-semibold text-xs shadow-lg hover:shadow-brand-500/25 transition-all duration-300 disabled:opacity-50"
        >
          {loading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              Running Profiler...
            </>
          ) : (
            <>
              <Gauge className="w-4 h-4" />
              Run Performance Benchmark
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs font-semibold flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Intro prompt */}
      {!data && !loading && (
        <div className="glass-panel p-12 text-center rounded-2xl border border-cyber-border space-y-4 glow-indigo">
          <div className="p-4 bg-brand-500/15 border border-brand-500/25 rounded-full inline-flex text-brand-400">
            <Zap className="w-8 h-8 animate-pulse" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h3 className="text-base font-bold text-white">Execute Cryptographic Profiler</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Launch real-time sweeps across multiple buffer sizes. The system will measure computation throughput and memory requirements for SHA-256, HMAC, and our custom Poly1305 MAC.
            </p>
          </div>
          <button
            onClick={runBenchmark}
            className="bg-brand-600 hover:bg-brand-500 text-white font-semibold py-2 px-5 rounded-xl text-xs shadow transition-all duration-300"
          >
            Start Sweeps
          </button>
        </div>
      )}

      {/* Loading State Skeleton */}
      {loading && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 h-44 bg-slate-800/40 rounded-2xl animate-pulse" />
          <div className="lg:col-span-2 h-44 bg-slate-800/40 rounded-2xl animate-pulse" />
          <div className="lg:col-span-2 h-64 bg-slate-800/40 rounded-2xl animate-pulse" />
          <div className="lg:col-span-1 h-64 bg-slate-800/40 rounded-2xl animate-pulse" />
        </div>
      )}

      {/* Benchmark results visualization */}
      {data && !loading && (
        <div className="space-y-8">
          {/* Hardware Specs & Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Server Specs card */}
            <div className="glass-panel rounded-2xl border border-cyber-border p-6 flex flex-col justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
                <Cpu className="w-4.5 h-4.5 text-brand-400" />
                Benchmark Server Specifications
              </h3>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between border-b border-slate-800 pb-2">
                  <span className="text-slate-500">CPU Model:</span>
                  <span className="text-slate-300 font-semibold truncate max-w-[180px]" title={data.systemInfo.cpuModel}>
                    {data.systemInfo.cpuModel}
                  </span>
                </div>
                <div className="flex justify-between border-b border-slate-800 pb-2">
                  <span className="text-slate-500">Cores Available:</span>
                  <span className="text-slate-300 font-semibold">{data.systemInfo.cores} Cores</span>
                </div>
                <div className="flex justify-between border-b border-slate-800 pb-2">
                  <span className="text-slate-500">Installed Memory:</span>
                  <span className="text-slate-300 font-semibold">{data.systemInfo.totalMemoryGB} GB RAM</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Node Engine:</span>
                  <span className="text-indigo-400 font-semibold font-mono">{data.systemInfo.nodeVersion}</span>
                </div>
              </div>
            </div>

            {/* Note on JS vs Native bindings */}
            <div className="lg:col-span-2 glass-panel rounded-2xl border border-indigo-500/10 p-6 bg-indigo-500/5 flex gap-4 items-start">
              <Info className="w-6 h-6 text-indigo-400 shrink-0 mt-0.5" />
              <div className="space-y-2">
                <h4 className="font-bold text-white text-sm">Intellectual Rationale: JavaScript vs. OpenSSL Bindings</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  In production environments, Poly1305 is natively compiled in assembly (via OpenSSL or Libsodium) and runs significantly faster than SHA-256 and HMAC with much lower CPU overhead.
                </p>
                <p className="text-xs text-slate-400 leading-relaxed font-semibold">
                  Note: In this Node.js sandbox environment, SHA-256 and HMAC use native compiled C++ bindings, while Poly1305 is executed in pure JavaScript using BigInt arithmetic. This chart demonstrates the mathematical viability and memory footprint of the algorithms.
                </p>
              </div>
            </div>
          </div>

          {/* Charts section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Throughput Bar Chart */}
            <div className="glass-panel rounded-2xl border border-cyber-border p-6 glow-indigo">
              {renderThroughputChart(data.results)}
            </div>

            {/* Latency comparison table */}
            <div className="glass-panel rounded-2xl border border-cyber-border p-6 glow-emerald">
              {renderLatencyComparison(data.results)}
            </div>
          </div>

          {/* Research Breakdown panel */}
          <div className="glass-panel rounded-2xl border border-cyber-border p-6 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-brand-400" />
              Cryptographic Performance Comparison Analysis
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs leading-relaxed">
              <div className="space-y-2 p-4 bg-slate-900/40 border border-slate-800 rounded-xl">
                <h4 className="font-bold text-blue-400 text-sm">SHA-256</h4>
                <p className="text-slate-400">
                  <strong>Type:</strong> Cryptographic Hash Function (One-way).<br />
                  <strong>Security:</strong> Strong collision resistance. However, when used directly as a MAC (by prepending key), it is vulnerable to length-extension attacks.
                </p>
                <p className="text-slate-400">
                  <strong>Ideal Use:</strong> File indexing, password verification. Not suitable as a secure messaging MAC in isolation.
                </p>
              </div>

              <div className="space-y-2 p-4 bg-slate-900/40 border border-slate-800 rounded-xl">
                <h4 className="font-bold text-indigo-400 text-sm">HMAC-SHA256</h4>
                <p className="text-slate-400">
                  <strong>Type:</strong> Hash-based Message Authentication Code.<br />
                  <strong>Security:</strong> Highly secure authenticator. Protects against length-extension attacks by hashing keys in nested stages.
                </p>
                <p className="text-slate-400">
                  <strong>Ideal Use:</strong> API request validation, session tokens. Computationally heavy due to multiple hashing operations.
                </p>
              </div>

              <div className="space-y-2 p-4 bg-slate-900/40 border border-slate-800 rounded-xl">
                <h4 className="font-bold text-emerald-400 text-sm">Poly1305</h4>
                <p className="text-slate-400">
                  <strong>Type:</strong> One-time Authenticator (MAC).<br />
                  <strong>Security:</strong> Information-theoretically secure. Relies on modulo arithmetic ($2^{130}-5$) rather than repetitive mixing rounds.
                </p>
                <p className="text-slate-400">
                  <strong>Ideal Use:</strong> High-performance mobile secure messaging, TLS, cloud streaming. Requires unique key-nonce per message.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Benchmark;
