import { useState } from 'react';
import { QrCode } from 'lucide-react';
import type { ETicket } from '../../../types';
import { apiFetch } from '../../../utils/api';

interface Props {
  tickets: ETicket[];
  onRefresh: () => Promise<void>;
}

export function AdminCheckinSection({ tickets, onRefresh }: Props) {
  const [code, setCode] = useState('');
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setResult(null);
    try {
      const res = await apiFetch<{ ok: boolean; ticket: ETicket }>('/api/admin/checkin/verify', {
        method: 'POST',
        body: JSON.stringify({ code: code.trim() }),
      });
      setResult({
        ok: true,
        message: `Check-in berhasil: ${res.ticket.customerName} (${res.ticket.participantCount} pax) — ${res.ticket.ticketCode}`,
      });
      setCode('');
      await onRefresh();
    } catch (err) {
      setResult({
        ok: false,
        message: err instanceof Error ? err.message : 'Verifikasi tiket gagal.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#173D32]">QR Check-in Management</h2>
        <p className="text-sm text-[#5B6B65]">Verifikasi kode tiket atau payload QR Code peserta dan cegah check-in ganda.</p>
      </div>

      <form onSubmit={handleVerify} className="bg-white rounded-xl border border-[#DDD8CB] p-6 space-y-4 max-w-2xl">
        <div className="flex items-center gap-2 text-[#173D32] font-semibold">
          <QrCode className="w-5 h-5" aria-hidden="true" />
          <span>Scanner / Verifikasi Kode Tiket</span>
        </div>
        <div className="flex gap-3">
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Tempel payload QR atau ketik TKT-BT-..."
            className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#DDD8CB] font-mono text-sm"
          />
          <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#173D32] text-white text-sm font-medium">
            Verifikasi
          </button>
        </div>
        {result && (
          <div className={`p-3 rounded-lg text-sm ${result.ok ? 'bg-[#173D32]/10 text-[#173D32]' : 'bg-red-50 text-red-800 border border-red-200'}`}>
            {result.message}
          </div>
        )}
      </form>

      <div className="bg-white rounded-xl border border-[#DDD8CB] overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#DDD8CB] text-xs font-semibold text-[#5B6B65]">
              <th className="py-3 px-4">Kode Tiket</th>
              <th className="py-3 px-4">Peserta</th>
              <th className="py-3 px-4">Trip</th>
              <th className="py-3 px-4 text-right">Pax</th>
              <th className="py-3 px-4">Status Check-in</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAE5D9]">
            {tickets.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-[#5B6B65]">
                  Belum ada e-ticket yang diterbitkan.
                </td>
              </tr>
            ) : (
              tickets.map((t) => (
                <tr key={t.id}>
                  <td className="py-3 px-4 font-mono text-xs text-[#173D32]">{t.ticketCode}</td>
                  <td className="py-3 px-4">{t.customerName}</td>
                  <td className="py-3 px-4 text-[#5B6B65]">{t.tripTitle}</td>
                  <td className="py-3 px-4 text-right tabular-nums">{t.participantCount}</td>
                  <td className="py-3 px-4 text-xs">
                    {t.checkedInAt ? `Sudah check-in (${t.checkedInBy})` : 'Menunggu keberangkatan'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
