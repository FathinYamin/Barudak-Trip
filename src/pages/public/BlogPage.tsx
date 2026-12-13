import { Link } from 'react-router-dom';
import { useSite } from '../../context/SiteContext';
import { ImageFallback } from '../../components/ui/ImageFallback';

export function BlogPage() {
  const { site, loading } = useSite();
  if (loading || !site) {
    return <div className="max-w-6xl mx-auto px-6 py-16 text-sm text-[#5B6B65]">Memuat artikel...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="mb-10">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#173D32]">Jurnal & Panduan</h1>
        <p className="text-sm sm:text-base text-[#5B6B65] mt-2">
          Catatan lapangan, persiapan fisik, perlengkapan teknis, dan etika konservasi pegunungan.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
        {site.blogPosts.map((post) => (
          <Link
            key={post.id}
            to={`/blog/${post.slug}`}
            className="group bg-white rounded-xl overflow-hidden border border-[#DDD8CB] hover:border-[#173D32]/40 transition-colors"
          >
            <div className="aspect-[4/3] overflow-hidden bg-[#253B35]">
              <ImageFallback src={post.imageUrl} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            </div>
            <div className="p-6">
              <p className="text-xs text-[#5B6B65] tabular-nums">
                {post.category} · {post.readTimeMinutes} menit baca
              </p>
              <h2 className="text-lg font-semibold text-[#173D32] mt-2">{post.title}</h2>
              <p className="text-sm text-[#5B6B65] mt-2 leading-relaxed">{post.excerpt}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
