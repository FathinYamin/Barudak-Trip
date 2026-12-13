import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { ImageFallback } from '../../components/ui/ImageFallback';

export function BlogDetailPage() {
  const { slug } = useParams();
  const { site, loading } = useSite();
  if (loading || !site) {
    return <div className="max-w-4xl mx-auto px-6 py-16 text-sm text-[#5B6B65]">Memuat artikel...</div>;
  }

  const post = site.blogPosts.find((p) => p.slug === slug);
  if (!post) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#173D32]">Artikel tidak ditemukan</h1>
        <Link to="/blog" className="inline-block px-5 py-2.5 rounded-lg bg-[#173D32] text-white text-sm">
          Kembali ke Jurnal
        </Link>
      </div>
    );
  }

  return (
    <article className="max-w-3xl mx-auto px-6 py-12 space-y-8">
      <Link to="/blog" className="inline-flex items-center gap-2 text-sm text-[#5B6B65] hover:text-[#173D32]">
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Kembali ke Jurnal
      </Link>
      <header className="space-y-3">
        <p className="text-xs text-[#5B6B65] tabular-nums">
          {post.category} · {post.author} · {post.readTimeMinutes} menit baca
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#173D32]">{post.title}</h1>
      </header>
      <div className="aspect-[16/9] rounded-2xl overflow-hidden bg-[#253B35]">
        <ImageFallback src={post.imageUrl} alt={post.title} className="w-full h-full object-cover" />
      </div>
      <div className="space-y-5 text-base text-[#253B35] leading-relaxed">
        {post.content.split('\n\n').map((para, idx) => (
          <p key={idx}>{para}</p>
        ))}
      </div>
    </article>
  );
}
