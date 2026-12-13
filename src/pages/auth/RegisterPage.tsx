import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register({ fullName, email, phone, password });
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registrasi gagal.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-6 py-20">
      <div className="bg-white rounded-xl border border-[#DDD8CB] p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#173D32]">Buat Akun BARUDAK TRIP</h1>
          <p className="text-sm text-[#5B6B65] mt-1">
            Daftar untuk mempermudah booking, kode referral, dan penyimpanan e-ticket Anda.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-[#5B6B65] mb-1">Nama lengkap</label>
            <input id="reg-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD8CB] text-sm" />
          </div>
          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-[#5B6B65] mb-1">Email</label>
            <input id="reg-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD8CB] text-sm" />
          </div>
          <div>
            <label htmlFor="reg-phone" className="block text-xs font-medium text-[#5B6B65] mb-1">No. WhatsApp</label>
            <input id="reg-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0812xxxxxxxx" className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD8CB] text-sm" />
          </div>
          <div>
            <label htmlFor="reg-pass" className="block text-xs font-medium text-[#5B6B65] mb-1">Password (min. 8 karakter)</label>
            <input id="reg-pass" type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD8CB] text-sm" />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-[#173D32] text-white text-sm font-semibold hover:bg-[#102B23] disabled:opacity-50"
          >
            {loading ? 'Mendaftarkan...' : 'Daftar Akun'}
          </button>
        </form>

        <p className="text-xs text-center text-[#5B6B65]">
          Sudah memiliki akun?{' '}
          <Link to="/login" className="text-[#173D32] font-semibold hover:underline">
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
