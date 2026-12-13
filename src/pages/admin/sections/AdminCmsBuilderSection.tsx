import { useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff } from 'lucide-react';
import type { HomepageSection, SiteSettings } from '../../../types';
import { apiFetch } from '../../../utils/api';
import { useSite } from '../../../context/SiteContext';

interface Props {
  sections: HomepageSection[];
  settings: SiteSettings;
  mode: 'builder' | 'settings';
  onRefresh: () => Promise<void>;
}

export function AdminCmsBuilderSection({ sections: initialSections, settings: initialSettings, mode, onRefresh }: Props) {
  const { refreshSite } = useSite();
  const [sections, setSections] = useState<HomepageSection[]>(initialSections);
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [message, setMessage] = useState('');

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    setSections(next);
  };

  const updateField = (idx: number, field: keyof HomepageSection, value: string | boolean) => {
    setSections((prev) => prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s)));
  };

  const saveHomepage = async (publish: boolean) => {
    await apiFetch('/api/admin/cms/homepage', {
      method: 'PUT',
      body: JSON.stringify({ sections, publish }),
    });
    setMessage(publish ? 'Homepage berhasil dipublikasikan ke website.' : 'Draft homepage tersimpan.');
    await onRefresh();
    await refreshSite();
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/cms/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
    setMessage('Pengaturan website & SEO berhasil disimpan.');
    await onRefresh();
    await refreshSite();
  };

  if (mode === 'settings') {
    return (
      <form onSubmit={saveSettings} className="space-y-6 max-w-3xl">
        <div>
          <h2 className="text-2xl font-bold text-[#173D32]">Website, General & SEO Settings</h2>
          <p className="text-sm text-[#5B6B65]">Ubah announcement bar, kontak operator, sosial media, dan metadata SEO tanpa coding.</p>
        </div>
        {message && <div className="p-3 rounded-lg bg-[#173D32]/10 text-xs text-[#173D32]">{message}</div>}
        <div className="bg-white rounded-xl border border-[#DDD8CB] p-6 space-y-4">
          <label className="flex items-center gap-2 text-sm text-[#173D32]">
            <input type="checkbox" checked={settings.announcementActive} onChange={(e) => setSettings({ ...settings, announcementActive: e.target.checked })} />
            Tampilkan announcement bar di atas navbar
          </label>
          <div>
            <label className="block text-xs text-[#5B6B65] mb-1">Teks announcement bar</label>
            <input value={settings.announcementText} onChange={(e) => setSettings({ ...settings, announcementText: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#5B6B65] mb-1">Email kontak</label>
              <input value={settings.contactEmail} onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#5B6B65] mb-1">No. WhatsApp tampil</label>
              <input value={settings.whatsappDisplay} onChange={(e) => setSettings({ ...settings, whatsappDisplay: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#5B6B65] mb-1">Alamat kantor / basecamp</label>
            <input value={settings.officeAddress} onChange={(e) => setSettings({ ...settings, officeAddress: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
          </div>
          <div>
            <label className="block text-xs text-[#5B6B65] mb-1">SEO Title</label>
            <input value={settings.seoTitle} onChange={(e) => setSettings({ ...settings, seoTitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
          </div>
          <div>
            <label className="block text-xs text-[#5B6B65] mb-1">SEO Description</label>
            <textarea rows={2} value={settings.seoDescription} onChange={(e) => setSettings({ ...settings, seoDescription: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#173D32] text-white text-sm font-medium">
            Simpan Pengaturan
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#173D32]">Homepage Builder (Block CMS)</h2>
          <p className="text-sm text-[#5B6B65] tabular-nums">
            Revisi #{initialSettings.cmsRevisionCount} · Status: {initialSettings.cmsStatus}
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => saveHomepage(false)} className="px-4 py-2 rounded-lg border border-[#173D32] text-sm font-medium text-[#173D32]">
            Simpan Draft
          </button>
          <button type="button" onClick={() => saveHomepage(true)} className="px-4 py-2 rounded-lg bg-[#173D32] text-white text-sm font-medium">
            Publish Homepage
          </button>
        </div>
      </div>

      {message && <div className="p-3 rounded-lg bg-[#173D32]/10 text-xs text-[#173D32]">{message}</div>}

      <div className="space-y-4">
        {sections.map((sec, idx) => (
          <div key={sec.id} className="bg-white rounded-xl border border-[#DDD8CB] p-5 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-[#5B6B65] tabular-nums">0{idx + 1}</span>
                <span className="text-xs font-semibold text-[#173D32]">{sec.type}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => move(idx, -1)} aria-label="Pindah naik" className="p-1.5 rounded hover:bg-[#EAE5D9]">
                  <ArrowUp className="w-4 h-4 text-[#173D32]" />
                </button>
                <button type="button" onClick={() => move(idx, 1)} aria-label="Pindah turun" className="p-1.5 rounded hover:bg-[#EAE5D9]">
                  <ArrowDown className="w-4 h-4 text-[#173D32]" />
                </button>
                <button
                  type="button"
                  onClick={() => updateField(idx, 'isVisible', !sec.isVisible)}
                  aria-label="Toggle visibilitas"
                  className="p-1.5 rounded hover:bg-[#EAE5D9] text-[#173D32]"
                >
                  {sec.isVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4 opacity-50" />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#5B6B65] mb-1">Judul / Headline</label>
                <input
                  value={sec.title}
                  onChange={(e) => updateField(idx, 'title', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#5B6B65] mb-1">Subjudul</label>
                <input
                  value={sec.subtitle}
                  onChange={(e) => updateField(idx, 'subtitle', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm"
                />
              </div>
              {sec.type === 'hero' && (
                <>
                  <div>
                    <label className="block text-[11px] text-[#5B6B65] mb-1">Teks Tombol Utama (CTA)</label>
                    <input
                      value={sec.ctaLabel || ''}
                      onChange={(e) => updateField(idx, 'ctaLabel', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#5B6B65] mb-1">URL Gambar Hero</label>
                    <input
                      value={sec.backgroundImage || ''}
                      onChange={(e) => updateField(idx, 'backgroundImage', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm font-mono"
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
