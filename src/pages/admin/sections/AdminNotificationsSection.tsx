import type { IntegrationStatus, NotificationLog, NotificationTemplate } from '../../../types';
import { apiFetch } from '../../../utils/api';

interface Props {
  templates: NotificationTemplate[];
  logs: NotificationLog[];
  integrations: IntegrationStatus;
  onRefresh: () => Promise<void>;
}

export function AdminNotificationsSection({ templates, logs, integrations, onRefresh }: Props) {
  const toggleTemplate = async (tpl: NotificationTemplate) => {
    await apiFetch(`/api/admin/notifications/templates/${tpl.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isActive: !tpl.isActive }),
    });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#173D32]">Notification Center & Channels</h2>
        <p className="text-sm text-[#5B6B65]">
          Kelola template WhatsApp Business Cloud API resmi, email transaksional, dan riwayat pengiriman.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-[#DDD8CB] p-5">
          <p className="text-xs text-[#5B6B65]">WhatsApp Business Cloud API</p>
          <p className="text-base font-semibold text-[#173D32] mt-1">
            {integrations.whatsappConfigured ? 'Terhubung' : 'Belum Dikonfigurasi'}
          </p>
          <p className="text-xs text-[#5B6B65] mt-1">
            Env: <span className="font-mono">WHATSAPP_API_TOKEN</span>, <span className="font-mono">WHATSAPP_PHONE_NUMBER_ID</span>
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#DDD8CB] p-5">
          <p className="text-xs text-[#5B6B65]">Transactional Email</p>
          <p className="text-base font-semibold text-[#173D32] mt-1">
            {integrations.emailConfigured ? 'Terhubung' : 'Belum Dikonfigurasi'}
          </p>
          <p className="text-xs text-[#5B6B65] mt-1">
            Env: <span className="font-mono">EMAIL_API_KEY</span>, <span className="font-mono">EMAIL_FROM</span>
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#DDD8CB] overflow-x-auto">
        <div className="p-4 border-b border-[#EAE5D9] font-semibold text-sm text-[#173D32]">Template Otomatis</div>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#EAE5D9] text-xs text-[#5B6B65]">
              <th className="py-3 px-4">Event</th>
              <th className="py-3 px-4">Audience</th>
              <th className="py-3 px-4">Channel</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAE5D9]">
            {templates.map((tpl) => (
              <tr key={tpl.id}>
                <td className="py-3 px-4">
                  <p className="font-medium text-[#173D32]">{tpl.label}</p>
                  <p className="text-xs text-[#5B6B65] line-clamp-1">{tpl.body}</p>
                </td>
                <td className="py-3 px-4 text-xs text-[#5B6B65]">{tpl.audience}</td>
                <td className="py-3 px-4 text-xs font-mono">{tpl.channel}</td>
                <td className="py-3 px-4">
                  <button type="button" onClick={() => toggleTemplate(tpl)} className="text-xs font-medium text-[#173D32] underline">
                    {tpl.isActive ? 'Aktif' : 'Nonaktif'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-xl border border-[#DDD8CB] overflow-x-auto">
        <div className="p-4 border-b border-[#EAE5D9] font-semibold text-sm text-[#173D32]">Riwayat Pengiriman</div>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#EAE5D9] text-xs text-[#5B6B65]">
              <th className="py-3 px-4">Event</th>
              <th className="py-3 px-4">Channel</th>
              <th className="py-3 px-4">Penerima</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAE5D9]">
            {logs.length === 0 ? (
              <tr><td colSpan={4} className="py-8 text-center text-[#5B6B65]">Belum ada log pengiriman notifikasi.</td></tr>
            ) : (
              logs.slice(0, 20).map((l) => (
                <tr key={l.id}>
                  <td className="py-3 px-4 text-xs font-mono text-[#173D32]">{l.eventKey}</td>
                  <td className="py-3 px-4 text-xs">{l.channel}</td>
                  <td className="py-3 px-4 text-xs">{l.recipient}</td>
                  <td className="py-3 px-4 text-xs">{l.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
