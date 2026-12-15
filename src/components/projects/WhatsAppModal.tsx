import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Client, PackageItem, Project, WhatsAppTemplateKey } from '../../types';
import { formatWhatsAppDisplay } from '../../utils/format';
import {
  buildWhatsAppUrl,
  interpolateWhatsAppTemplate,
  type BillingTemplateOverride,
} from '../../utils/whatsapp';
import { SheetModal } from '../ui/SheetModal';

interface WhatsAppModalProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  client?: Client;
  pkg?: PackageItem;
  initialTemplateKey?: WhatsAppTemplateKey;
  billingOverride?: BillingTemplateOverride;
}

export function WhatsAppModal({
  open,
  onClose,
  project,
  client,
  pkg,
  initialTemplateKey,
  billingOverride,
}: WhatsAppModalProps) {
  const { settings, showToast } = useApp();
  const templates = settings.whatsappTemplates;

  const [selectedKey, setSelectedKey] = useState<WhatsAppTemplateKey>('konfirmasiOrder');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  const buildFilled = (key: WhatsAppTemplateKey) => {
    const tpl = templates.find((t) => t.key === key) || templates[0];
    if (!tpl) return '';
    return interpolateWhatsAppTemplate(tpl.isi, {
      project,
      client,
      pkg,
      settings,
      billingOverride,
    });
  };

  useEffect(() => {
    if (!open) return;
    let smartKey: WhatsAppTemplateKey = initialTemplateKey || 'konfirmasiOrder';
    if (!initialTemplateKey) {
      if (project.skemaPembayaran !== 'Per-Proyek') {
        smartKey = 'pengingatTagihan';
      } else if (project.status === 'Preview Klien') {
        smartKey = 'kirimPreview';
      } else if (project.status === 'Menunggu Pelunasan') {
        smartKey = 'pengingatPelunasan';
      } else if (project.status === 'Selesai / Arsip') {
        smartKey = 'kirimFinal';
      }
    }

    setSelectedKey(smartKey);
    setMessage(buildFilled(smartKey));
    setCopied(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, project.id, project.status, initialTemplateKey, billingOverride]);

  const handleSelectTemplate = (key: WhatsAppTemplateKey) => {
    setSelectedKey(key);
    setMessage(buildFilled(key));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      showToast('Pesan disalin ke clipboard.', 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Gagal menyalin pesan.', 'error');
    }
  };

  const handleSend = () => {
    if (!client?.whatsapp) {
      showToast('Nomor WhatsApp klien belum diisi.', 'error');
      return;
    }
    const url = buildWhatsAppUrl(client.whatsapp, message);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <SheetModal
      open={open}
      onClose={onClose}
      variant="modal"
      maxWidthClass="max-w-2xl"
      title="Kirim Pesan WhatsApp"
      subtitle={
        client
          ? `${client.nama} · ${formatWhatsAppDisplay(client.whatsapp)}`
          : undefined
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] liquid-btn-glass text-[13px] font-medium cursor-pointer"
          >
            {copied ? (
              <Check
                className="w-4 h-4 text-emerald-600 dark:text-emerald-400"
                strokeWidth={1.75}
              />
            ) : (
              <Copy className="w-4 h-4" strokeWidth={1.75} />
            )}
            <span>{copied ? 'Tersalin' : 'Salin Teks'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] sm:min-h-[40px] px-4 py-2.5 rounded-[10px] liquid-btn-glass text-[13px] font-medium cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={handleSend}
              className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-2 px-5 py-2.5 rounded-[10px] liquid-btn-primary text-[13px] font-semibold cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" strokeWidth={1.75} />
              <span>Kirim ke WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--label-secondary)] mb-2">
            Pilih Template Pesan ({templates.length})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {templates.map((tpl) => {
              const active = tpl.key === selectedKey;
              return (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => handleSelectTemplate(tpl.key)}
                  className={`text-left rounded-2xl p-3.5 transition active:scale-[0.99] ${
                    active
                      ? 'liquid-glass border-accent-ring ring-2 ring-[var(--accent-soft)]'
                      : 'liquid-glass-subtle hover:bg-white/65 dark:hover:bg-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[13px] font-semibold ${
                        active
                          ? 'text-accent'
                          : 'text-[var(--label-primary)]'
                      }`}
                    >
                      {tpl.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        active
                          ? 'bg-accent-solid'
                          : 'bg-black/[0.14] dark:bg-white/[0.18]'
                      }`}
                    />
                  </div>
                  <p className="mt-1 text-xs text-[var(--label-secondary)] leading-snug">
                    {tpl.deskripsi}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="wa-message-textarea"
              className="text-xs font-semibold text-[var(--label-secondary)]"
            >
              Isi Pesan
            </label>
            <button
              type="button"
              onClick={() => setMessage(buildFilled(selectedKey))}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 rounded-[9px] text-xs font-medium text-[var(--label-secondary)] hover:text-[var(--label-primary)]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.75} />
              <span>Reset Isi</span>
            </button>
          </div>
          <textarea
            id="wa-message-textarea"
            rows={7}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-xl liquid-input p-3.5 text-[15px] sm:text-[14px] leading-relaxed"
          />
        </div>
      </div>
    </SheetModal>
  );
}
