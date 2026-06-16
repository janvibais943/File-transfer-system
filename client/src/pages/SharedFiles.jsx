import React, { useState, useEffect } from 'react';
import API from '../services/api';
import {
  Share2,
  FolderOpen,
  ShieldCheck,
  ShieldAlert,
  Download,
  Search,
  Clock,
  Info,
  User,
  X
} from 'lucide-react';

const SharedFiles = () => {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [alertMessage, setAlertMessage] = useState({ type: '', text: '' });
  const [verifyResult, setVerifyResult] = useState(null);

  const fetchSharedFiles = async () => {
    try {
      setLoading(true);
      const res = await API.get('/files/shared-files');
      if (res.data.success) {
        setFiles(res.data.files);
      }
    } catch (err) {
      console.error('Error fetching shared files:', err.message);
      showAlert('error', 'Failed to retrieve shared files.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSharedFiles();
  }, []);

  const showAlert = (type, text) => {
    setAlertMessage({ type, text });
    setTimeout(() => setAlertMessage({ type: '', text: '' }), 5000);
  };

  const handleVerify = async (fileId) => {
    try {
      showAlert('info', 'Computing Poly1305 MAC and validating integrity...');
      const res = await API.post(`/files/verify/${fileId}`);
      if (res.data.success) {
        setVerifyResult({
          fileId,
          isIntegrityOK: res.data.isIntegrityOK,
          originalTag: res.data.originalTag,
          regeneratedTag: res.data.regeneratedTag,
          executionTimeMs: res.data.executionTimeMs,
          message: res.data.message
        });

        // Update list status locally
        setFiles(prevFiles =>
          prevFiles.map(file =>
            file._id === fileId
              ? { ...file, verificationStatus: res.data.verificationStatus }
              : file
          )
        );

        if (res.data.isIntegrityOK) {
          showAlert('success', 'Shared file integrity verified!');
        } else {
          showAlert('error', 'ALERT: Shared file has been tampered with!');
        }
      }
    } catch (err) {
      console.error('Verification error:', err.message);
      showAlert('error', err.response?.data?.message || 'Verification process failed.');
    }
  };

  const handleDownload = async (fileId, originalName) => {
    try {
      showAlert('info', 'Verifying integrity before download...');
      
      const verifyRes = await API.post(`/files/verify/${fileId}`);
      if (verifyRes.data.success && !verifyRes.data.isIntegrityOK) {
        showAlert('error', 'DOWNLOAD BLOCKED: Shared file has been tampered!');
        return;
      }

      const res = await API.get(`/files/download/${fileId}`, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', originalName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      showAlert('success', 'File downloaded successfully.');
    } catch (err) {
      console.error('Download error:', err.message);
      if (err.response?.data instanceof Blob) {
        const text = await err.response.data.text();
        const parsed = JSON.parse(text);
        showAlert('error', parsed.message || 'Download failed.');
      } else {
        showAlert('error', 'Download blocked due to security failure.');
      }
    }
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const filteredFiles = files.filter(file =>
    file.originalName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 relative">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Share2 className="w-6 h-6 text-brand-400" />
            Files Shared With Me
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Access, verify, and download encrypted assets shared with you by other project members.
          </p>
        </div>

        {/* Search */}
        <div className="relative max-w-xs w-full">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search by file name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl py-2 pl-9 pr-4 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all"
          />
        </div>
      </div>

      {/* Floating Alert Messages */}
      {alertMessage.text && (
        <div
          className={`fixed bottom-5 right-5 z-50 p-4 rounded-xl border flex items-center gap-3 max-w-md shadow-2xl ${
            alertMessage.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : alertMessage.type === 'error'
              ? 'bg-red-500/10 border-red-500/30 text-red-400'
              : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
          }`}
        >
          {alertMessage.type === 'success' ? (
            <ShieldCheck className="w-5 h-5 shrink-0 animate-pulse" />
          ) : alertMessage.type === 'error' ? (
            <ShieldAlert className="w-5 h-5 shrink-0 animate-pulse" />
          ) : (
            <Clock className="w-5 h-5 shrink-0 animate-spin" />
          )}
          <span className="text-xs font-semibold">{alertMessage.text}</span>
        </div>
      )}

      {/* Verification Details Modal */}
      {verifyResult && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-cyber-card border border-cyber-border max-w-lg w-full rounded-2xl p-6 relative shadow-2xl">
            <button
              onClick={() => setVerifyResult(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div
                className={`p-2 rounded-xl ${
                  verifyResult.isIntegrityOK ? 'bg-emerald-500/15' : 'bg-red-500/15'
                }`}
              >
                {verifyResult.isIntegrityOK ? (
                  <ShieldCheck className="w-6 h-6 text-emerald-400" />
                ) : (
                  <ShieldAlert className="w-6 h-6 text-red-400" />
                )}
              </div>
              <h3 className="text-lg font-bold text-white">
                {verifyResult.isIntegrityOK ? 'Integrity Verified' : 'CRITICAL: File Modified!'}
              </h3>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed mb-5">
              The cryptographic integrity check compares the original uploaded Poly1305 MAC tag signature with a newly calculated tag over the stored file bytes.
            </p>

            <div className="space-y-3 bg-slate-900/50 border border-slate-800 rounded-xl p-4 text-xs font-mono">
              <div className="flex justify-between border-b border-slate-800/80 pb-2">
                <span className="text-slate-500">Benchmark speed:</span>
                <span className="text-slate-300 font-semibold">{verifyResult.executionTimeMs.toFixed(4)} ms</span>
              </div>
              <div className="space-y-1">
                <span className="text-slate-500 block">Original Poly1305 MAC tag:</span>
                <span className="text-slate-300 break-all text-[11px] block">{verifyResult.originalTag}</span>
              </div>
              <div className="space-y-1 pt-1 border-t border-slate-800/50">
                <span className="text-slate-500 block">Regenerated MAC tag:</span>
                <span
                  className={`break-all text-[11px] block font-semibold ${
                    verifyResult.isIntegrityOK ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {verifyResult.regeneratedTag}
                </span>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setVerifyResult(null)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold py-2 px-4 rounded-xl text-xs border border-slate-700"
              >
                Close Summary
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shared Table Section */}
      <div className="glass-panel rounded-2xl border border-cyber-border overflow-hidden">
        {loading ? (
          <div className="p-20 flex flex-col items-center justify-center space-y-4">
            <div className="w-10 h-10 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
            <p className="text-xs text-slate-400">Fetching shared vault...</p>
          </div>
        ) : filteredFiles.length === 0 ? (
          <div className="p-20 text-center space-y-3">
            <div className="p-4 bg-slate-800/40 border border-slate-700/20 rounded-full inline-flex text-slate-500">
              <Share2 className="w-8 h-8" />
            </div>
            <p className="text-sm font-semibold text-slate-300">No Shared Files</p>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Files shared with you by other users will appear inside this workspace.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-slate-900/35 border-b border-cyber-border text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="p-4 pl-6">File Name</th>
                  <th className="p-4">Shared By</th>
                  <th className="p-4">Size</th>
                  <th className="p-4">Uploaded At</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyber-border/70 text-xs">
                {filteredFiles.map((file) => (
                  <tr key={file._id} className="hover:bg-slate-900/10 transition-colors">
                    {/* Name */}
                    <td className="p-4 pl-6 font-semibold text-slate-200">
                      <div className="flex items-center gap-2.5 max-w-xs md:max-w-sm truncate">
                        <FolderOpen className="w-4 h-4 text-indigo-400 shrink-0" />
                        <span className="truncate" title={file.originalName}>
                          {file.originalName}
                        </span>
                      </div>
                    </td>
                    {/* Shared By */}
                    <td className="p-4 text-slate-300 font-semibold">
                      <div className="flex items-center gap-2">
                        <User className="w-3.5 h-3.5 text-brand-400" />
                        <span>{file.uploadedBy?.username || 'Unknown'}</span>
                      </div>
                    </td>
                    {/* Size */}
                    <td className="p-4 text-slate-400 font-mono">{formatBytes(file.fileSize)}</td>
                    {/* Date */}
                    <td className="p-4 text-slate-400">
                      {new Date(file.uploadedAt).toLocaleDateString()}
                    </td>
                    {/* Status Badge */}
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[10px] border ${
                          file.verificationStatus === 'Verified'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/15'
                            : file.verificationStatus === 'Tampered'
                            ? 'bg-red-500/10 text-red-400 border-red-500/15 animate-pulse'
                            : 'bg-slate-800 text-slate-400 border-slate-700/50'
                        }`}
                      >
                        {file.verificationStatus === 'Verified' ? (
                          <ShieldCheck className="w-3.5 h-3.5" />
                        ) : file.verificationStatus === 'Tampered' ? (
                          <ShieldAlert className="w-3.5 h-3.5" />
                        ) : (
                          <Info className="w-3.5 h-3.5" />
                        )}
                        {file.verificationStatus}
                      </span>
                    </td>
                    {/* Actions */}
                    <td className="p-4 pr-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Verify button */}
                        <button
                          onClick={() => handleVerify(file._id)}
                          title="Verify Cryptographic Integrity"
                          className="p-2 bg-brand-500/10 text-brand-400 hover:bg-brand-500 hover:text-white rounded-xl border border-brand-500/20 transition-all"
                        >
                          <ShieldCheck className="w-4 h-4" />
                        </button>
                        {/* Download button */}
                        <button
                          onClick={() => handleDownload(file._id, file.originalName)}
                          title="Download File"
                          className="p-2 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-white rounded-xl border border-emerald-500/20 transition-all"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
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

export default SharedFiles;
