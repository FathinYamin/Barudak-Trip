import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useSite } from '../../context/SiteContext';

export function AboutPage() {
  const { site } = useSite();
  const s = site?.settings;

  return (
    <div className="max-w-4xl mx-auto px-6 py-16 space-y-12">
      <div className="space-y-4">
        <p className="text-xs font-medium text-[#D5A65A] tracking-wide">Tentang Kami</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#173D32]">
          BARUDAK TRIP — {s?.tagline || 'Find Your Way. Reach Your Peak.'}
        </h1>
        <p className="text-base text-[#253B35] leading-relaxed">{s?.aboutStory}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-[#DDD8CB] pt-10">
        <div className="space-y-3">
          <h2 className="text-xl font-semibold text-[#173D32]">Misi Perjalanan</h2>
          <p className="text-sm text-[#5B6B65] leading-relaxed">{s?.aboutMission}</p>
        </div>
        <div className="space-y-3">
          <h2 className="text-xl font-semibold text-[#173D32]">Komitmen Keselamatan</h2>
          <p className="text-sm text-[#5B6B65] leading-relaxed">{s?.aboutSafetyCommitment}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#DDD8CB] p-6 space-y-4">
        <h2 className="text-lg font-semibold text-[#173D32]">Kontak Darurat Operasional</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          {site?.emergencyContacts.map((ec) => (
            <div key={ec.id} className="border-t border-[#EAE5D9] pt-3">
              <p className="text-xs text-[#5B6B65]">{ec.region}</p>
              <p className="font-semibold text-[#173D32]">{ec.label}</p>
              <p className="font-mono text-xs text-[#253B35] mt-0.5 tabular-nums">{ec.phone}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { site } = useSite();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSent(true);
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-12 gap-12">
      <div className="md:col-span-5 space-y-5">
        <h1 className="text-3xl font-bold tracking-tight text-[#173D32]">Hubungi Operator</h1>
        <p className="text-sm text-[#5B6B65] leading-relaxed">
          Tim operasional kami siap membantu pertanyaan jadwal, kebutuhan rombongan komunitas, atau informasi kesiapan jalur.
        </p>
        <div className="space-y-3 text-sm pt-4 border-t border-[#DDD8CB]">
          <p><span className="text-[#5B6B65]">Email:</span> <span className="font-medium text-[#173D32]">{site?.settings.contactEmail}</span></p>
          <p><span className="text-[#5B6B65]">WhatsApp:</span> <span className="font-mono text-[#173D32] tabular-nums">{site?.settings.whatsappDisplay}</span></p>
          <p><span className="text-[#5B6B65]">Basecamp Kantor:</span> <span className="text-[#173D32]">{site?.settings.officeAddress}</span></p>
        </div>
      </div>

      <div className="md:col-span-7 bg-white rounded-xl border border-[#DDD8CB] p-6 sm:p-8">
        {sent ? (
          <div className="space-y-3 py-8 text-center">
            <h2 className="text-xl font-semibold text-[#173D32]">Pesan diterima</h2>
            <p className="text-sm text-[#5B6B65]">
              Terima kasih, {name}. Untuk respon segera, Anda juga dapat menghubungi email atau WhatsApp operasional yang tertera.
            </p>
            <button
              type="button"
              onClick={() => {
                setSent(false);
                setName('');
                setEmail('');
                setMessage('');
              }}
              className="mt-3 px-4 py-2 rounded-lg bg-[#173D32] text-white text-sm"
            >
              Kirim pesan lain
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="contact-name" className="block text-xs font-medium text-[#5B6B65] mb-1">Nama lengkap</label>
              <input id="contact-name" required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD8CB] text-sm" />
            </div>
            <div>
              <label htmlFor="contact-email" className="block text-xs font-medium text-[#5B6B65] mb-1">Email</label>
              <input id="contact-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD8CB] text-sm" />
            </div>
            <div>
              <label htmlFor="contact-msg" className="block text-xs font-medium text-[#5B6B65] mb-1">Pesan</label>
              <textarea id="contact-msg" required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD8CB] text-sm" />
            </div>
            <button type="submit" className="w-full py-2.5 px-5 rounded-lg bg-[#173D32] text-white text-sm font-medium hover:bg-[#102B23]">
              Kirim Pesan
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function FaqPage() {
  const { site } = useSite();
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="max-w-4xl mx-auto px-6 py-16">
      <div className="mb-10">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#173D32]">Pertanyaan Umum (FAQ)</h1>
        <p className="text-sm sm:text-base text-[#5B6B65] mt-2">
          Jawaban lengkap seputar booking otomatis, pembayaran Midtrans, e-ticket, dan keselamatan pendakian.
        </p>
      </div>
      <div className="divide-y divide-[#DDD8CB] border-y border-[#DDD8CB]">
        {site?.faqs.map((faq) => {
          const open = openId === faq.id;
          return (
            <div key={faq.id}>
              <button
                type="button"
                onClick={() => setOpenId(open ? null : faq.id)}
                aria-expanded={open}
                className="w-full py-5 flex items-center justify-between gap-4 text-left"
              >
                <span className="font-medium text-[#173D32]">{faq.question}</span>
                <ChevronDown className={`w-5 h-5 text-[#5B6B65] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
              </button>
              {open && <p className="pb-5 text-sm text-[#5B6B65] leading-relaxed">{faq.answer}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function LegalPage({ type }: { type: 'terms' | 'privacy' | 'refund' }) {
  const content = {
    terms: {
      title: 'Syarat dan Ketentuan',
      sections: [
        '1. Setiap peserta wajib memberikan data identitas asli sesuai KTP atau Paspor untuk keperluan registrasi izin resmi taman nasional.',
        '2. Peserta wajib dalam kondisi sehat fisik dan mematuhi seluruh instruksi keselamatan pemandu lapangan (Lead Guide).',
        '3. Keputusan perubahan rute, penundaan, atau penghentian pendakian akibat cuaca ekstrem maupun status vulkanik berada di bawah wewenang operator dan pengelola taman nasional.',
        '4. Seluruh sampah anorganik wajib dibawa turun kembali mengikuti prinsip Leave No Trace.',
      ],
    },
    privacy: {
      title: 'Kebijakan Privasi',
      sections: [
        '1. BARUDAK TRIP mengumpulkan data pribadi (nama, email, nomor telepon, nomor identitas, dan kontak darurat) semata untuk keperluan operasional pendakian, penerbitan e-ticket, dan registrasi izin resmi.',
        '2. Kata sandi akun disimpan menggunakan hashing kriptografi (scrypt) dan tidak pernah disimpan dalam teks biasa.',
        '3. Kami tidak menjual atau membagikan data peserta kepada pihak ketiga di luar kebutuhan asuransi, perizinan taman nasional, atau layanan pembayaran resmi Midtrans.',
      ],
    },
    refund: {
      title: 'Kebijakan Pembatalan & Refund',
      sections: [
        '1. Pembatalan oleh peserta pada H-14 sebelum keberangkatan berhak atas pengembalian dana sebesar 75% dari total pembayaran (di luar biaya admin bank/SIMAKSI personal).',
        '2. Pembatalan pada H-7 berhak atas pengembalian dana sebesar 50%.',
        '3. Pembatalan di bawah H-7 tidak dapat di-refund, namun dapat dialihkan ke peserta pengganti dengan konfirmasi maksimal H-3 (mengikuti aturan pengelola jalur).',
        '4. Pengajuan refund dilakukan melalui Dashboard Pelanggan dan akan diproses maksimal 7–14 hari kerja setelah diverifikasi operator.',
      ],
    },
  }[type];

  return (
    <div className="max-w-3xl mx-auto px-6 py-16 space-y-6">
      <h1 className="text-3xl font-bold tracking-tight text-[#173D32]">{content.title}</h1>
      <div className="space-y-4 text-sm sm:text-base text-[#253B35] leading-relaxed">
        {content.sections.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    </div>
  );
}
