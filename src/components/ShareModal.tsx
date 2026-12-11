import React, { useMemo, useState } from 'react';
import {
  X,
  Share2,
  Copy,
  Check,
  MessageCircle,
  Link2,
  ImageDown,
} from 'lucide-react';
import { BillDocument } from '../types/bill';
import {
  BillSummary,
  encodeBillShareUrl,
  exportBillToPng,
  formatBillShareText,
  renderBillPngFile,
} from '../utils/calculations';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  doc: BillDocument;
  summary: BillSummary;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  doc,
  summary,
}) => {
  const [copiedText, setCopiedText] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const [isSharingImage, setIsSharingImage] = useState(false);

  const shareText = useMemo(() => formatBillShareText(doc, summary), [doc, summary]);
  const shareUrl = useMemo(() => (isOpen ? encodeBillShareUrl(doc) : ''), [doc, isOpen]);
  const whatsappHref = useMemo(
    () => `https://wa.me/?text=${encodeURIComponent(shareText)}`,
    [shareText]
  );

  if (!isOpen) return null;

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 1800);
    } catch {
      setShareStatus('Clipboard permission blocked by browser.');
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      setShareStatus('Clipboard permission blocked by browser.');
    }
  };

  const handleNativeImageShare = async () => {
    setIsSharingImage(true);
    setShareStatus(null);
    try {
      const file = await renderBillPngFile(doc, summary);
      if (
        file &&
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: doc.metadata.title || 'Interior Woodwork Bill',
          text: `${doc.metadata.clientName || doc.metadata.siteManagerName ? (doc.metadata.clientName || doc.metadata.siteManagerName) + ' - ' : ''}Balance: ${summary.balanceDue}`,
          files: [file],
        });
        setShareStatus('Shared sheet image successfully.');
      } else {
        exportBillToPng(doc, summary);
        setShareStatus('PNG sheet downloaded — attach it directly in WhatsApp or Email.');
      }
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        exportBillToPng(doc, summary);
        setShareStatus('PNG sheet downloaded — attach it directly in WhatsApp or Email.');
      }
    } finally {
      setIsSharingImage(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="share-modal-title" className="text-lg font-semibold text-slate-900 font-display">
              Share Billing Sheet
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Send the formatted PNG sheet, WhatsApp summary, or editable link.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleNativeImageShare}
              disabled={isSharingImage}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
            >
              {isSharingImage ? (
                <ImageDown className="w-4 h-4" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
              <span>Share Sheet Image (PNG)</span>
            </button>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Share on WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-800 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              {copiedText ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copiedText ? 'Copied Summary' : 'Copy Bill Summary'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-800 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Link2 className="w-4 h-4" />}
              <span>{copiedLink ? 'Link Copied' : 'Copy Shareable Link'}</span>
            </button>
          </div>

          {shareStatus && (
            <p className="text-xs text-slate-700 bg-slate-100 border border-slate-200 rounded-lg px-3 py-2">
              {shareStatus}
            </p>
          )}

          <div>
            <div className="text-xs font-medium text-slate-700 mb-1.5">
              Text Summary Preview
            </div>
            <pre className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-mono text-slate-800 whitespace-pre-wrap max-h-52 overflow-y-auto leading-relaxed">
              {shareText}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
