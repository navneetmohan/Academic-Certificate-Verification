import React, { useState } from 'react';
import { Copy, Check, ExternalLink, ShieldCheck, Database, FileCode, Clock, Hash, Layers } from 'lucide-react';
import { blockchainService } from '../services/api';

export default function BlockchainProofCard({
  certificateHash,
  blockchainTxHash,
  issuerAddress,
  issuedAt,
  issuedAtIso,
  blockNumber,
}) {
  const [copiedKey, setCopiedKey] = useState(null);
  const [txDetails, setTxDetails] = useState(null);
  const [loadingTx, setLoadingTx] = useState(false);
  const [txError, setTxError] = useState(null);

  const copyToClipboard = (text, key) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleInspectTx = async () => {
    if (!blockchainTxHash) return;
    setLoadingTx(true);
    setTxError(null);
    try {
      const data = await blockchainService.getTransaction(blockchainTxHash);
      setTxDetails(data);
    } catch (err) {
      setTxError(err.response?.data?.detail || 'Could not fetch live transaction receipt.');
    } finally {
      setLoadingTx(false);
    }
  };

  return (
    <div className="enterprise-card p-6 space-y-5">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-brand-50 text-brand-600 border border-brand-100">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Cryptographic & On-Chain Proof</h3>
            <p className="text-xs text-slate-500">Anchored to Ethereum EVM smart contract storage</p>
          </div>
        </div>
        {blockNumber && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-slate-100 text-slate-700">
            <Layers className="w-3.5 h-3.5 text-slate-500" />
            Block #{blockNumber}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Certificate Hash */}
        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5 md:col-span-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5 font-medium text-slate-700">
              <Hash className="w-3.5 h-3.5 text-brand-600" />
              Document SHA-256 Fingerprint (bytes32)
            </span>
            {certificateHash && (
              <button
                type="button"
                onClick={() => copyToClipboard(certificateHash, 'hash')}
                className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900"
              >
                {copiedKey === 'hash' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedKey === 'hash' ? 'Copied' : 'Copy'}
              </button>
            )}
          </div>
          <p className="font-mono text-xs text-slate-800 break-all bg-white p-2.5 rounded border border-slate-200">
            {certificateHash || 'Unavailable'}
          </p>
        </div>

        {/* Transaction Hash */}
        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5 font-medium text-slate-700">
              <FileCode className="w-3.5 h-3.5 text-brand-600" />
              Transaction Hash
            </span>
            {blockchainTxHash && (
              <button
                type="button"
                onClick={() => copyToClipboard(blockchainTxHash, 'tx')}
                className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900"
              >
                {copiedKey === 'tx' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedKey === 'tx' ? 'Copied' : 'Copy'}
              </button>
            )}
          </div>
          <p className="font-mono text-xs text-slate-800 break-all bg-white p-2.5 rounded border border-slate-200">
            {blockchainTxHash || 'N/A'}
          </p>
        </div>

        {/* Issuer Wallet */}
        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5 font-medium text-slate-700">
              <Database className="w-3.5 h-3.5 text-emerald-600" />
              Authorized Issuer Wallet
            </span>
            {issuerAddress && (
              <button
                type="button"
                onClick={() => copyToClipboard(issuerAddress, 'issuer')}
                className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900"
              >
                {copiedKey === 'issuer' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedKey === 'issuer' ? 'Copied' : 'Copy'}
              </button>
            )}
          </div>
          <p className="font-mono text-xs text-slate-800 break-all bg-white p-2.5 rounded border border-slate-200">
            {issuerAddress || 'Academic Registry Contract'}
          </p>
        </div>

        {/* On-Chain Timestamp */}
        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5 md:col-span-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5 font-medium text-slate-700">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              On-Chain Registration Timestamp
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              UNIX: {issuedAt || 'N/A'}
            </span>
          </div>
          <p className="text-xs text-slate-800 font-mono bg-white p-2.5 rounded border border-slate-200">
            {issuedAtIso || (issuedAt ? new Date(issuedAt * 1000).toUTCString() : 'Recorded at block issuance')}
          </p>
        </div>
      </div>

      {/* Live Transaction Inspector */}
      {blockchainTxHash && (
        <div className="pt-1">
          {!txDetails ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleInspectTx}
                disabled={loadingTx}
                className="text-xs text-brand-600 hover:text-brand-700 font-semibold flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {loadingTx ? 'Querying Blockchain Node...' : 'Inspect Live Transaction Receipt'}
              </button>
              {txError && <span className="text-xs text-red-600">{txError}</span>}
            </div>
          ) : (
            <div className="p-4 rounded-lg bg-slate-900 text-slate-200 text-xs font-mono space-y-2">
              <div className="flex items-center justify-between border-b border-slate-700 pb-2">
                <span className="text-white font-semibold">
                  Live EVM Receipt • Block #{txDetails.block_number}
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[11px]">
                  {txDetails.status === 1 ? 'CONFIRMED (1)' : 'FAILED'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <div className="truncate">From: <span className="text-slate-400">{txDetails.from_address}</span></div>
                <div className="truncate">To: <span className="text-slate-400">{txDetails.to_address}</span></div>
                <div>Gas Used: <span className="text-slate-400">{txDetails.gas_used?.toLocaleString()}</span></div>
                <div>Confirmations: <span className="text-emerald-400">{txDetails.confirmations}</span></div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
