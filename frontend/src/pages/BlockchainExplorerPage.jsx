import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Check, RefreshCw, ExternalLink, CheckCircle2, XCircle } from 'lucide-react';
import { blockchainService } from '../services/api';
import PageHeader from '../components/PageHeader';
import SearchInput from '../components/SearchInput';
import DataTable from '../components/DataTable';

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
      setSelectedReceipt({
        tx_hash: txHash,
        error: err.response?.data?.detail || 'Blockchain node unavailable',
      });
    }
  };

  const columns = [
    {
      key: 'transaction_hash',
      header: 'Transaction Hash',
      render: (tx) => (
        <div className="flex items-center gap-1.5 font-mono">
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
      ),
    },
    {
      key: 'certificate_id',
      header: 'Certificate ID',
      render: (tx) => (
        <Link
          to={`/certificate/${tx.certificate_id}`}
          className="font-mono font-semibold text-brand-600 hover:underline"
        >
          {tx.certificate_id}
        </Link>
      ),
    },
    {
      key: 'transaction_type',
      header: 'Type',
      render: (tx) => (
        <span
          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
            tx.transaction_type === 'ISSUE'
              ? 'bg-brand-50 text-brand-700 border border-brand-200'
              : 'bg-amber-50 text-amber-700 border border-amber-200'
          }`}
        >
          {tx.transaction_type}
        </span>
      ),
    },
    {
      key: 'block_number',
      header: 'Block',
      render: (tx) => <span className="font-mono text-slate-700">#{tx.block_number}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (tx) => (
        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {tx.status}
        </span>
      ),
    },
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (tx) => (
        <span className="text-slate-500">{new Date(tx.timestamp).toLocaleString()}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Details',
      align: 'right',
      render: (tx) => (
        <div className="inline-flex items-center gap-2">
          <button
            type="button"
            onClick={() => inspectTx(tx.transaction_hash)}
            className="text-brand-600 hover:underline font-medium"
          >
            Inspect
          </button>
          {netStatus?.block_explorer_url && (
            <a
              href={`${netStatus.block_explorer_url.replace(/\/$/, '')}/tx/${tx.transaction_hash}`}
              target="_blank"
              rel="noreferrer"
              className="text-slate-500 hover:text-slate-900"
              title="Open external block explorer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Blockchain Explorer"
        subtitle={
          netStatus
            ? `${netStatus.network_name} (Chain ${netStatus.chain_id ?? 'N/A'}) • Block #${netStatus.latest_block}`
            : 'Inspect on-chain certificate transactions.'
        }
        actions={
          <button type="button" onClick={loadExplorer} className="btn-secondary">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        }
      />

      <div className="enterprise-card p-4 flex flex-col sm:flex-row items-center gap-3">
        <SearchInput
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search by transaction hash or certificate ID..."
          className="flex-1 w-full"
        />
        <select
          value={txType}
          onChange={(e) => {
            setTxType(e.target.value);
            setPage(1);
          }}
          className="enterprise-input sm:w-44"
        >
          <option value="ALL">All Types</option>
          <option value="ISSUE">ISSUE</option>
          <option value="REVOKE">REVOKE</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        rows={txData.items}
        keyField="id"
        loading={loading}
        emptyTitle="No transactions recorded"
        page={txData.page}
        totalPages={txData.total_pages}
        onPageChange={setPage}
      />

      {/* Transaction Details Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="enterprise-card max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Transaction Details</h3>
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
              <div className="space-y-3 text-xs font-mono">
                <div>
                  <span className="text-slate-400 block">Transaction Hash</span>
                  <span className="text-slate-900 break-all">{selectedReceipt.tx_hash}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-slate-400 block">Block Number</span>
                    <span className="text-slate-900">#{selectedReceipt.block_number}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Confirmations</span>
                    <span className="text-emerald-700 font-semibold">
                      {selectedReceipt.confirmations}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Gas Used</span>
                    <span className="text-slate-900">
                      {selectedReceipt.gas_used?.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Status</span>
                    <span className="text-emerald-700 font-semibold">
                      {selectedReceipt.status === 1 ? 'Confirmed' : 'Failed'}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 block">Issuer Wallet</span>
                  <span className="text-slate-800 break-all">{selectedReceipt.from_address}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Contract Address</span>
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
