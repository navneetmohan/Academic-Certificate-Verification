import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Blocks,
  Copy,
  Check,
  RefreshCw,
  ExternalLink,
  Search,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { blockchainService } from '../services/api';

export default function BlockchainExplorerPage() {
  const [netStatus, setNetStatus] = useState(null);
  const [txData, setTxData] = useState({ items: [], total: 0, page: 1, total_pages: 1 });
  const [loading, setLoading] = useState(true);
  const [txType, setTxType] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [copiedHash, setCopiedHash] = useState(null);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const loadExplorer = useCallback(async () => {
    setLoading(true);
    try {
      const [statusRes, txRes] = await Promise.all([
        blockchainService.getStatus(),
        blockchainService.listTransactions({
          page,
          page_size: 12,
          tx_type: txType !== 'ALL' ? txType : undefined,
          search: search.trim() || undefined,
        }),
      ]);
      setNetStatus(statusRes);
      setTxData(txRes);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, txType, search]);

  useEffect(() => {
    loadExplorer();
  }, [loadExplorer]);

  const copyText = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedHash(text);
    setTimeout(() => setCopiedHash(null), 2000);
  };

  const inspectTx = async (txHash) => {
    try {
      const receipt = await blockchainService.getTransaction(txHash);
      setSelectedReceipt(receipt);
    } catch (err) {
      setSelectedReceipt({ tx_hash: txHash, error: err.response?.data?.detail || 'Node unavailable' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14213D] tracking-tight">Blockchain Explorer</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Inspect smart contract network telemetry and on-chain issuance/revocation transactions
          </p>
        </div>
        <button type="button" onClick={loadExplorer} className="btn-secondary">
          <RefreshCw className="w-4 h-4" />
          Refresh Node
        </button>
      </div>

      {/* Network Telemetry Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="enterprise-card p-4 space-y-1">
          <span className="text-xs font-medium text-slate-500">Connection Status</span>
          <div className="flex items-center gap-2 pt-0.5">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                netStatus?.connected ? 'bg-emerald-500' : 'bg-red-500'
              }`}
            />
            <span className="text-sm font-bold text-slate-900">
              {netStatus?.connected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
          <span className="text-[11px] text-slate-500 block">
            {netStatus?.is_local_dev ? 'Local Development Network' : 'Public EVM Network'}
          </span>
        </div>

        <div className="enterprise-card p-4 space-y-1">
          <span className="text-xs font-medium text-slate-500">Network & Chain ID</span>
          <div className="text-sm font-bold text-slate-900">
            {netStatus?.network_name || 'Unknown'}
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            Chain ID: {netStatus?.chain_id ?? 'N/A'}
          </span>
        </div>

        <div className="enterprise-card p-4 space-y-1">
          <span className="text-xs font-medium text-slate-500">Current Block</span>
          <div className="text-xl font-bold font-mono text-slate-900">
            #{netStatus?.latest_block ?? 0}
          </div>
          <span className="text-[11px] text-slate-500">Latest mined block</span>
        </div>

        <div className="enterprise-card p-4 space-y-1">
          <span className="text-xs font-medium text-slate-500">Smart Contract</span>
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-mono font-semibold text-slate-900 truncate">
              {netStatus?.contract_address || 'Not Deployed'}
            </span>
            {netStatus?.contract_address && (
              <button
                type="button"
                onClick={() => copyText(netStatus.contract_address)}
                className="text-slate-400 hover:text-slate-700 shrink-0"
                title="Copy contract address"
              >
                {copiedHash === netStatus.contract_address ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>
          <span className="text-[11px] text-slate-500">
            {netStatus?.contract_loaded ? 'ABI & bytecode verified' : 'Contract not loaded'}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="enterprise-card p-4 flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by transaction hash or certificate ID..."
            className="enterprise-input pl-9"
          />
        </div>
        <select
          value={txType}
          onChange={(e) => {
            setTxType(e.target.value);
            setPage(1);
          }}
          className="enterprise-input sm:w-48"
        >
          <option value="ALL">All Transaction Types</option>
          <option value="ISSUE">Issuance (ISSUE)</option>
          <option value="REVOKE">Revocation (REVOKE)</option>
        </select>
      </div>

      {/* Transactions Table */}
      <div className="enterprise-card overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-10 bg-slate-100 rounded" />
            ))}
          </div>
        ) : txData.items.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Blocks className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-700">No blockchain transactions found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Tx Hash</th>
                  <th className="py-3 px-4">Certificate ID</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Block</th>
                  <th className="py-3 px-4">Gas Used</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {txData.items.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono">
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-800">
                          {tx.transaction_hash.slice(0, 10)}...{tx.transaction_hash.slice(-8)}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(tx.transaction_hash)}
                          className="text-slate-400 hover:text-slate-700"
                          title="Copy transaction hash"
                        >
                          {copiedHash === tx.transaction_hash ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-brand-600">
                      <Link to={`/certificate/${tx.certificate_id}`} className="hover:underline">
                        {tx.certificate_id}
                      </Link>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          tx.transaction_type === 'ISSUE'
                            ? 'bg-brand-50 text-brand-700 border border-brand-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {tx.transaction_type}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700">#{tx.block_number}</td>
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {tx.gas_used ? tx.gas_used.toLocaleString() : '—'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {new Date(tx.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => inspectTx(tx.transaction_hash)}
                          className="text-brand-600 hover:underline font-medium"
                        >
                          Receipt
                        </button>
                        {netStatus?.block_explorer_url && (
                          <a
                            href={`${netStatus.block_explorer_url.replace(/\/$/, '')}/tx/${tx.transaction_hash}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-slate-500 hover:text-slate-900"
                            title="View on external block explorer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {txData.total_pages > 1 && (
          <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>
              Page <strong>{txData.page}</strong> of <strong>{txData.total_pages}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="btn-secondary px-2.5 py-1.5 text-xs"
              >
                <ChevronLeft className="w-4 h-4" />
                Prev
              </button>
              <button
                type="button"
                disabled={page >= txData.total_pages}
                onClick={() => setPage((p) => p + 1)}
                className="btn-secondary px-2.5 py-1.5 text-xs"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Receipt Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="enterprise-card max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">On-Chain Transaction Receipt</h3>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            {selectedReceipt.error ? (
              <p className="text-xs text-red-600">{selectedReceipt.error}</p>
            ) : (
              <div className="space-y-2 text-xs font-mono">
                <div>
                  <span className="text-slate-400 block">Tx Hash:</span>
                  <span className="text-slate-900 break-all">{selectedReceipt.tx_hash}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div>
                    <span className="text-slate-400 block">Block Number:</span>
                    <span className="text-slate-900">#{selectedReceipt.block_number}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Confirmations:</span>
                    <span className="text-emerald-700 font-semibold">
                      {selectedReceipt.confirmations}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Gas Used:</span>
                    <span className="text-slate-900">
                      {selectedReceipt.gas_used?.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Status:</span>
                    <span className="text-emerald-700 font-semibold">
                      {selectedReceipt.status === 1 ? 'SUCCESS (1)' : 'FAILED'}
                    </span>
                  </div>
                </div>
                <div className="pt-2">
                  <span className="text-slate-400 block">From:</span>
                  <span className="text-slate-800 break-all">{selectedReceipt.from_address}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">To (Contract):</span>
                  <span className="text-slate-800 break-all">{selectedReceipt.to_address}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
