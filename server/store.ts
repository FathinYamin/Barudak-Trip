import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AuditLog,
  BlogPost,
  Booking,
  Destination,
  ETicket,
  EmergencyContact,
  FaqItem,
  GalleryAsset,
  HomepageSection,
  NotificationLog,
  NotificationTemplate,
  OperationalChecklistItem,
  PaymentRecord,
  PaymentWebhookEvent,
  PromoCode,
  ReferralCode,
  RefundRequest,
  Review,
  SiteSettings,
  Testimonial,
  Trip,
  TripSchedule,
  UserProfile,
} from '../src/types';
import { isBookingExpired } from '../src/utils/bookingLogic';

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

export interface InAppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface DatabaseState {
  adminCredentialHash: string | null;
  adminEmail: string | null;
  users: StoredUser[];
  destinations: Destination[];
  trips: Trip[];
  schedules: TripSchedule[];
  bookings: Booking[];
  payments: PaymentRecord[];
  webhookEvents: PaymentWebhookEvent[];
  tickets: ETicket[];
  refunds: RefundRequest[];
  reviews: Review[];
  promoCodes: PromoCode[];
  referralCodes: ReferralCode[];
  blogPosts: BlogPost[];
  testimonials: Testimonial[];
  faqs: FaqItem[];
  gallery: GalleryAsset[];
  homepageSections: HomepageSection[];
  siteSettings: SiteSettings;
  notificationTemplates: NotificationTemplate[];
  notificationLogs: NotificationLog[];
  inAppNotifications: InAppNotification[];
  emergencyContacts: EmergencyContact[];
  operationalChecklists: OperationalChecklistItem[];
  auditLogs: AuditLog[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'barudak_store.json');

const IMG_HERO_RINJANI = '/src/assets/images/hero_rinjani_sunrise_1797178988451.jpg';
const IMG_PRAU = '/src/assets/images/trip_prau_golden_1797178988161.jpg';
const IMG_MERBABU = '/src/assets/images/trip_merbabu_savanna_1797178987318.jpg';
const IMG_IJEN = '/src/assets/images/trip_ijen_crater_1797178988671.jpg';
const IMG_GEDE = '/src/assets/images/trip_gede_forest_1797178988647.jpg';
const IMG_RANU = '/src/assets/images/trip_ranu_kumbolo_1797178990672.jpg';

function createInitialSeed(): DatabaseState {
  const now = new Date().toISOString();

  const destinations: Destination[] = [
    {
      id: 'dest-rinjani',
      slug: 'gunung-rinjani',
      name: 'Gunung Rinjani',
      province: 'Nusa Tenggara Barat',
      island: 'Lombok',
      elevationMeters: 3726,
      summary: 'Kaldera vulkanik megah dengan Danau Segara Anak dan jalur punggungan Sembalun.',
      description:
        'Gunung Rinjani merupakan salah satu gunung api tertinggi di Indonesia yang menawarkan perpaduan savana luas, dinding kaldera dramatis, serta sumber air panas alami. Pendakian dikelola melalui sistem kuota resmi Balai Taman Nasional Gunung Rinjani.',
      bestSeason: 'April – Oktober',
      imageUrl: IMG_HERO_RINJANI,
      isPopular: true,
      createdAt: now,
    },
    {
      id: 'dest-prau',
      slug: 'gunung-prau',
      name: 'Gunung Prau',
      province: 'Jawa Tengah',
      island: 'Jawa',
      elevationMeters: 2565,
      summary: 'Punggungan Dieng dengan panorama matahari terbit berlatar Sindoro dan Sumbing.',
      description:
        'Ideal untuk pendaki pemula hingga komunitas, Gunung Prau menyajikan jalur singkat berdurasi 3–4 jam dengan area perkemahan terbuka dan pemandangan lautan awan.',
      bestSeason: 'Mei – September',
      imageUrl: IMG_PRAU,
      isPopular: true,
      createdAt: now,
    },
    {
      id: 'dest-merbabu',
      slug: 'gunung-merbabu',
      name: 'Gunung Merbabu',
      province: 'Jawa Tengah',
      island: 'Jawa',
      elevationMeters: 3145,
      summary: 'Hamparan savana hijau luas dengan siluet Gunung Merapi yang ikonik.',
      description:
        'Terkenal dengan padang savana luas dan jalur punggungan yang fotogenik, Gunung Merbabu menjadi destinasi favorit pendakian akhir pekan berstandar menengah.',
      bestSeason: 'April – Oktober',
      imageUrl: IMG_MERBABU,
      isPopular: true,
      createdAt: now,
    },
    {
      id: 'dest-ijen',
      slug: 'kawah-ijen',
      name: 'Kawah Ijen',
      province: 'Jawa Timur',
      island: 'Jawa',
      elevationMeters: 2386,
      summary: 'Danau kawah asam berwarna pirus dengan lanskap vulkanik dramatis saat fajar.',
      description:
        'Kawah Ijen menawarkan pengalaman pendakian dini hari dengan lintasan terawat. Peserta wajib mematuhi protokol masker respirator serta arahan petugas BKSDA terkait aktivitas vulkanik.',
      bestSeason: 'Mei – September',
      imageUrl: IMG_IJEN,
      isPopular: true,
      createdAt: now,
    },
    {
      id: 'dest-gede',
      slug: 'gunung-gede-pangrango',
      name: 'Gunung Gede Pangrango',
      province: 'Jawa Barat',
      island: 'Jawa',
      elevationMeters: 2958,
      summary: 'Hutan hujan montana berkabut dan padang edelweiss Surya Kencana.',
      description:
        'Berjarak beberapa jam dari Jabodetabek dan Bandung, Taman Nasional Gunung Gede Pangrango memiliki keanekaragaman hayati tinggi serta registrasi SIMAKSI daring resmi.',
      bestSeason: 'April – Oktober',
      imageUrl: IMG_GEDE,
      isPopular: false,
      createdAt: now,
    },
    {
      id: 'dest-ranu-kumbolo',
      slug: 'ranu-kumbolo',
      name: 'Ranu Kumbolo',
      province: 'Jawa Timur',
      island: 'Jawa',
      elevationMeters: 2390,
      summary: 'Danau pegunungan tenang di antara perbukitan pinus Taman Nasional Bromo Tengger Semeru.',
      description:
        'Perjalanan berkemah tepi danau yang menitikberatkan ketenangan alam. Pembukaan jalur dan batas akhir pendakian mengikuti pengumuman resmi pengelola TNBTS.',
      bestSeason: 'Mei – Oktober',
      imageUrl: IMG_RANU,
      isPopular: false,
      createdAt: now,
    },
  ];

  const trips: Trip[] = [
    {
      id: 'trip-rinjani-3d2n',
      slug: 'open-trip-gunung-rinjani-3d2n-sembalun',
      destinationId: 'dest-rinjani',
      title: 'Gunung Rinjani Summit via Sembalun',
      mountainName: 'Gunung Rinjani',
      location: 'Lombok, Nusa Tenggara Barat',
      elevationMeters: 3726,
      durationDays: 3,
      durationNights: 2,
      difficulty: 'Menantang',
      basePrice: 2850000,
      shortDescription:
        'Ekspedisi 3 hari 2 malam menuju puncak tertinggi Lombok dengan rasio pemandu tersertifikasi dan manajemen porter profesional.',
      description:
        'Dirancang untuk pendaki yang siap menghadapi elevasi tinggi dan jalur vulkanik berpasir. Setiap keberangkatan dilengkapi tim pemandu lokal berlisensi, perlengkapan tenda ekspedisi 4 musim, logistik nutrisi hangat tiga kali sehari, serta briefing keselamatan pra-pendakian.',
      imageUrl: IMG_HERO_RINJANI,
      galleryImages: [IMG_HERO_RINJANI, IMG_MERBABU, IMG_RANU],
      included: [
        'Transportasi lokal Lombok – Sembalun PP',
        'Registrasi tiket masuk resmi TNGR sesuai kuota tersedia',
        'Tenda ekspedisi double-layer kapasitas 2–3 orang',
        'Matras, sleeping bag, dan perlengkapan masak tim',
        'Makan hangat 3x sehari selama pendakian & camilan jalur',
        'Pemandu lokal berlisensi & porter logistik tim',
        'P3K standar ekspedisi & radio komunikasi HT',
      ],
      excluded: [
        'Tiket pesawat/transportasi menuju Lombok',
        'Peralatan pribadi (jaket insulated, headlamp, trekking pole, sepatu gunung)',
        'Porter pribadi barang bawaan peserta',
        'Pengeluaran pribadi dan asuransi tambahan di luar paket standar',
      ],
      itinerary: [
        {
          day: 1,
          title: 'Sembalun Basecamp — Pelawangan Sembalun',
          elevation: '1.156 → 2.639 mdpl',
          activities: [
            'Registrasi ulang, cek kesehatan & briefing keselamatan di basecamp Sembalun',
            'Pendakian melintasi Pos 1, Pos 2, Pos 3, hingga Bukit Penyesalan',
            'Mendirikan tenda di Pelawangan Sembalun dan makan malam bersama',
          ],
        },
        {
          day: 2,
          title: 'Summit Attack — Danau Segara Anak',
          elevation: '2.639 → 3.726 → 2.008 mdpl',
          activities: [
            'Start dini hari pukul 02.00 WITA menuju Puncak Rinjani',
            'Menyaksikan matahari terbit di punggungan kaldera dan dokumentasi tim',
            'Turun ke Pelawangan untuk sarapan, dilanjutkan menuju area tepi danau Segara Anak',
          ],
        },
        {
          day: 3,
          title: 'Segara Anak — Selesai Ekspedisi',
          elevation: '2.008 → Basecamp',
          activities: [
            'Sarapan pagi dan waktu tenang menikmati danau kaldera',
            'Perjalanan turun mengikuti jalur yang ditetapkan izin TNGR',
            'Pengantaran kembali ke titik kumpul di Mataram / Bandara',
          ],
        },
      ],
      requirements: [
        'Sehat jasmani dan rohani (surat keterangan sehat dari klinik/dokter)',
        'Minimal pernah mendaki gunung berketinggian di atas 2.500 mdpl',
        'Membawa identitas diri asli (KTP/Paspor) sesuai data booking',
        'Menyetujui kode etik Zero Waste & instruksi pemandu lapangan',
      ],
      safetyInfo:
        'Setiap regu wajib membawa perlengkapan hujan, lapisan insulasi suhu 2–8°C, serta melaporkan riwayat medis saat pendaftaran. Keputusan lanjut atau putar balik puncak sepenuhnya berada di wewenang Lead Guide demi keselamatan tim.',
      cancellationPolicy:
        'Pembatalan H-14 mendapat pengembalian dana 75%, H-7 sebesar 50%, dan di bawah H-7 tidak dapat di-refund namun dapat dialihkan ke peserta pengganti dengan konfirmasi maksimal H-3.',
      permitNote:
        'Kuota dan pembukaan jalur mengikuti pengumuman resmi Balai Taman Nasional Gunung Rinjani. Perubahan jadwal karena cuaca ekstrem atau kebijakan taman nasional akan diinformasikan segera.',
      isFeatured: true,
      isPublished: true,
      ratingAvg: 4.9,
      reviewCount: 42,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'trip-prau-2d1n',
      slug: 'open-trip-gunung-prau-2d1n-dieng',
      destinationId: 'dest-prau',
      title: 'Gunung Prau Sunrise Camp',
      mountainName: 'Gunung Prau',
      location: 'Dieng, Jawa Tengah',
      elevationMeters: 2565,
      durationDays: 2,
      durationNights: 1,
      difficulty: 'Pemula',
      basePrice: 685000,
      shortDescription:
        'Perjalanan akhir pekan ramah pemula menuju punggungan sunrise terbaik di dataran tinggi Dieng.',
      description:
        'Cocok bagi pendaki pertama kali maupun komunitas yang ingin menikmati suasana pegunungan dengan durasi singkat namun tetap nyaman dan terorganisir.',
      imageUrl: IMG_PRAU,
      galleryImages: [IMG_PRAU, IMG_MERBABU],
      included: [
        'Transportasi lokal meeting point Wonosobo – Dieng PP',
        'Tiket masuk resmi basecamp pendakian',
        'Tenda dome double-layer, matras, dan sleeping bag tim',
        'Makan hangat 3x & minuman hangat di camp',
        'Pemandu berpengalaman & dokumentasi perjalanan',
      ],
      excluded: [
        'Transportasi dari kota asal menuju Wonosobo',
        'Perlengkapan pribadi (jaket hangat, sepatu trekking, jas hujan)',
        'Porter pribadi peserta',
      ],
      itinerary: [
        {
          day: 1,
          title: 'Dieng — Camp Area Punggungan Prau',
          elevation: '2.000 → 2.565 mdpl',
          activities: [
            'Kumpul di meeting point Wonosobo, pengarahan teknis & logistik',
            'Pendakian santai selama 3–4 jam menuju area perkemahan',
            'Menikmati senja di bukit terbuka dan makan malam hangat',
          ],
        },
        {
          day: 2,
          title: 'Sunrise Golden Hour — Turun Basecamp',
          elevation: '2.565 → 2.000 mdpl',
          activities: [
            'Sesi matahari terbit menghadap Gunung Sindoro dan Sumbing',
            'Sarapan pagi dan pembersihan area camp (Leave No Trace)',
            'Turun ke basecamp dan pengantaran kembali ke Wonosobo',
          ],
        },
      ],
      requirements: [
        'Kondisi tubuh sehat dan tidak sedang demam/cedera lutut berat',
        'Membawa pakaian hangat (suhu malam berkisar 5–12°C)',
        'Membawa botol minum pribadi minimal 1 liter',
      ],
      safetyInfo:
        'Rasio pemandu maksimal 1:7 peserta. Tersedia P3K dasar, selimut termal darurat, dan koordinasi langsung dengan basecamp setempat.',
      cancellationPolicy:
        'Refund 75% untuk pembatalan H-10, 50% untuk H-5, atau reschedule gratis 1x sesuai ketersediaan jadwal.',
      permitNote:
        'Registrasi peserta dilakukan melalui pengelola basecamp resmi dengan membawa identitas KTP.',
      isFeatured: true,
      isPublished: true,
      ratingAvg: 4.8,
      reviewCount: 68,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'trip-merbabu-2d1n',
      slug: 'open-trip-gunung-merbabu-2d1n-savana',
      destinationId: 'dest-merbabu',
      title: 'Gunung Merbabu Savana Ridge',
      mountainName: 'Gunung Merbabu',
      location: 'Boyolali, Jawa Tengah',
      elevationMeters: 3145,
      durationDays: 2,
      durationNights: 1,
      difficulty: 'Menengah',
      basePrice: 890000,
      shortDescription:
        'Menjelajahi padang savana luas dan punggungan puncak Kenteng Songo dengan ritme pendakian terukur.',
      description:
        'Paket pendakian kelas menengah dengan fokus pada ritme jalan yang stabil, manajemen air yang jelas, dan pengawasan guide bersertifikasi.',
      imageUrl: IMG_MERBABU,
      galleryImages: [IMG_MERBABU, IMG_PRAU],
      included: [
        'Tiket masuk resmi Balai Taman Nasional Gunung Merbabu',
        'Tenda tim, matras, dan peralatan masak lengkap',
        'Logistik makan 3x di gunung & air minum kelompok',
        'Guide lokal, sweeper belakang, dan P3K ekspedisi',
        'Transportasi lokal dari meeting point Boyolali/Salatiga',
      ],
      excluded: [
        'Transportasi dari kota asal menuju meeting point',
        'Perlengkapan pribadi & headlamp',
        'Porter pribadi barang bawaan peserta',
      ],
      itinerary: [
        {
          day: 1,
          title: 'Basecamp — Sabana Camp',
          elevation: '1.800 → 2.750 mdpl',
          activities: [
            'Registrasi ulang SIMAKSI dan pemeriksaan perlengkapan wajib',
            'Pendakian melewati hutan pinus hingga kawasan perkemahan savana',
            'Istirahat malam dan pengarahan summit attack',
          ],
        },
        {
          day: 2,
          title: 'Puncak Triangulasi & Kenteng Songo — Kembali',
          elevation: '2.750 → 3.145 → Basecamp',
          activities: [
            'Summit attack dini hari menuju puncak tertinggi Merbabu',
            'Sarapan di camp savana sebelum pembongkaran tenda',
            'Perjalanan turun dan evaluasi penutupan trip',
          ],
        },
      ],
      requirements: [
        'Stamina cukup untuk berjalan menanjak 5–6 jam per hari',
        'Mematuhi sistem kuota booking online resmi BTNGM',
        'Menggunakan sepatu trekking beralas grip baik',
      ],
      safetyInfo:
        'Seluruh peserta diwajibkan mendaftarkan kontak darurat aktif. Jalur savana terbuka dapat berangin kencang sehingga windbreaker wajib dibawa.',
      cancellationPolicy:
        'Pembatalan H-14 refund 75%. Karena kuota SIMAKSI terdaftar atas nama peserta, pergantian nama mengikuti aturan pengelola taman nasional.',
      permitNote:
        'Jadwal dapat menyesuaikan kuota dan status pemeliharaan jalur Balai TN Gunung Merbabu.',
      isFeatured: true,
      isPublished: true,
      ratingAvg: 4.9,
      reviewCount: 51,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'trip-ijen-2d1n',
      slug: 'open-trip-kawah-ijen-dawn-expedition',
      destinationId: 'dest-ijen',
      title: 'Kawah Ijen Dawn Crater Hike',
      mountainName: 'Kawah Ijen',
      location: 'Banyuwangi, Jawa Timur',
      elevationMeters: 2386,
      durationDays: 2,
      durationNights: 1,
      difficulty: 'Pemula',
      basePrice: 745000,
      shortDescription:
        'Pendakian dini hari menyaksikan fajar di atas danau kawah pirus Ijen dengan fasilitas respirator standar.',
      description:
        'Paket dirancang ringkas untuk wisatawan maupun pendaki pemula yang ingin mengeksplorasi fenomena vulkanik Jawa Timur secara aman dan bertanggung jawab.',
      imageUrl: IMG_IJEN,
      galleryImages: [IMG_IJEN, IMG_RANU],
      included: [
        'Transportasi Banyuwangi – Paltuding PP',
        'Tiket masuk resmi kawasan TWA Kawah Ijen',
        'Masker respirator gas belerang & headlamp pinjaman',
        'Pemandu lokal berlisensi & P3K',
        'Sarapan pagi lokal pasca-pendakian',
      ],
      excluded: [
        'Penginapan tambahan di luar jadwal itinerary',
        'Transportasi menuju Banyuwangi',
        'Pengeluaran pribadi',
      ],
      itinerary: [
        {
          day: 1,
          title: 'Kedatangan & Briefing Banyuwangi',
          elevation: '0 → 100 mdpl',
          activities: [
            'Penjemputan di titik kumpul kota Banyuwangi',
            'Briefing keselamatan gas belerang dan distribusi respirator',
            'Istirahat awal sebelum keberangkatan dini hari',
          ],
        },
        {
          day: 2,
          title: 'Pendakian Paltuding — Kawah Ijen',
          elevation: '1.850 → 2.386 mdpl',
          activities: [
            'Berangkat menuju Pos Paltuding pukul 02.00 WIB',
            'Pendakian menuju bibir kawah untuk panorama matahari terbit',
            'Turun ke basecamp, sarapan pagi, dan kembali ke kota Banyuwangi',
          ],
        },
      ],
      requirements: [
        'Tidak memiliki riwayat asma berat atau gangguan pernapasan akut',
        'Membawa surat keterangan sehat terbaru sesuai ketentuan pengelola',
        'Menggunakan sepatu tertutup yang nyaman',
      ],
      safetyInfo:
        'Akses turun ke dasar kawah sepenuhnya mengikuti status aktivitas vulkanik terbaru dari PVMBG dan BKSDA. Masker respirator wajib dipakai saat paparan angin belerang.',
      cancellationPolicy:
        'Refund 70% untuk pembatalan H-7. Penutupan mendadak akibat aktivitas vulkanik akan mendapat opsi reschedule penuh.',
      permitNote:
        'Pendaftaran menyesuaikan ketentuan surat sehat dan jam operasional resmi TWA Kawah Ijen.',
      isFeatured: false,
      isPublished: true,
      ratingAvg: 4.8,
      reviewCount: 34,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'trip-gede-2d1n',
      slug: 'open-trip-gunung-gede-pangrango-2d1n',
      destinationId: 'dest-gede',
      title: 'Gunung Gede Montana & Edelweiss',
      mountainName: 'Gunung Gede',
      location: 'Cianjur & Bogor, Jawa Barat',
      elevationMeters: 2958,
      durationDays: 2,
      durationNights: 1,
      difficulty: 'Menengah',
      basePrice: 650000,
      shortDescription:
        'Menelusuri hutan hujan montana purba menuju padang Surya Kencana dan kawah aktif Gunung Gede.',
      description:
        'Perjalanan akhir pekan yang seimbang antara tantangan tanjakan akar hutan dan ketenangan lanskap pegunungan Jawa Barat.',
      imageUrl: IMG_GEDE,
      galleryImages: [IMG_GEDE, IMG_MERBABU],
      included: [
        'Tiket SIMAKSI resmi Taman Nasional Gunung Gede Pangrango',
        'Transportasi lokal meeting point – basecamp PP',
        'Tenda tim, peralatan masak, dan makan hangat 3x',
        'Guide pendakian, sweeper, dan P3K standar',
      ],
      excluded: [
        'Transportasi antar kota ke titik kumpul',
        'Surat keterangan sehat wajib dari fasilitas medis',
        'Peralatan tidur pribadi (sleeping bag / matras pribadi opsional)',
      ],
      itinerary: [
        {
          day: 1,
          title: 'Basecamp — Area Camp Surya Kencana',
          elevation: '1.400 → 2.750 mdpl',
          activities: [
            'Registrasi ulang dan pemeriksaan barang bawaan ramah lingkungan',
            'Pendakian melintasi hutan hujan tropis dan punggungan tengah',
            'Membangun camp di tepi padang Surya Kencana',
          ],
        },
        {
          day: 2,
          title: 'Puncak Gede — Kembali Basecamp',
          elevation: '2.750 → 2.958 → Basecamp',
          activities: [
            'Pendakian pagi menuju bibir kawah dan Puncak Gede',
            'Sarapan pagi dan pembersihan area tenda',
            'Perjalanan turun dan penutupan trip',
          ],
        },
      ],
      requirements: [
        'Surat sehat berlaku maksimal 3 hari sebelum pendakian',
        'Dilarang memetik edelweiss atau meninggalkan sampah',
        'Siap berjalan dengan durasi total 6–7 jam pada hari pertama',
      ],
      safetyInfo:
        'Pemeriksaan perlengkapan dilakukan di pintu masuk TNGGP. Barang sekali pakai yang dilarang taman nasional tidak diizinkan dibawa naik.',
      cancellationPolicy:
        'Kuota SIMAKSI bersifat personal. Pembatalan mengikuti ketentuan H-14 (75%) dan H-7 (50%) di luar biaya administrasi resmi.',
      permitNote:
        'Jadwal bergantung pada periode buka-tutup jalur resmi Balai Besar TNGGP.',
      isFeatured: false,
      isPublished: true,
      ratingAvg: 4.7,
      reviewCount: 29,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'trip-ranu-3d2n',
      slug: 'open-trip-ranu-kumbolo-alpine-camp',
      destinationId: 'dest-ranu-kumbolo',
      title: 'Ranu Kumbolo Alpine Lake Camp',
      mountainName: 'Ranu Kumbolo',
      location: 'Lumajang, Jawa Timur',
      elevationMeters: 2390,
      durationDays: 3,
      durationNights: 2,
      difficulty: 'Menengah - Lanjut',
      basePrice: 1290000,
      shortDescription:
        'Berkemah dua malam di tepi danau pegunungan Ranu Kumbolo dengan ritme ekspedisi tenang dan logistik hangat.',
      description:
        'Program berkemah yang memprioritaskan pengalaman menikmati ketenangan alam dan konservasi danau pegunungan di kawasan Bromo Tengger Semeru.',
      imageUrl: IMG_RANU,
      galleryImages: [IMG_RANU, IMG_HERO_RINJANI],
      included: [
        'Transportasi Malang – Ranu Pani PP',
        'Tiket masuk resmi kawasan TNBTS sesuai batas jalur aktif',
        'Tenda ekspedisi, peralatan masak, dan logistik makan lengkap',
        'Guide lokal tersertifikasi & porter perlengkapan tim',
      ],
      excluded: [
        'Transportasi dari kota asal ke Malang',
        'Perlengkapan pribadi & surat sehat',
        'Porter pribadi barang peserta',
      ],
      itinerary: [
        {
          day: 1,
          title: 'Malang — Ranu Pani — Ranu Kumbolo',
          elevation: '2.100 → 2.390 mdpl',
          activities: [
            'Perjalanan jeep menuju Ranu Pani dan briefing keselamatan TNBTS',
            'Trekking menyusuri punggungan bukit menuju tepi danau Ranu Kumbolo',
            'Mendirikan tenda dan makan malam hangat',
          ],
        },
        {
          day: 2,
          title: 'Eksplorasi Sekitar Danau & Edukasi Konservasi',
          elevation: '2.390 mdpl',
          activities: [
            'Sesi fajar tepi danau dan sarapan santai',
            'Trekking ringan sesuai batas jalur aman yang diizinkan pengelola',
            'Malam kebersamaan dan briefing perjalanan pulang',
          ],
        },
        {
          day: 3,
          title: 'Ranu Kumbolo — Ranu Pani — Malang',
          elevation: '2.390 → 2.100 mdpl',
          activities: [
            'Bongkar tenda dan pemeriksaan kebersihan area camp',
            'Perjalanan kembali menuju Ranu Pani dan pengantaran ke Malang',
          ],
        },
      ],
      requirements: [
        'Surat sehat resmi terbaru dan dokumen identitas asli',
        'Mematuhi larangan mandi/mencuci langsung di tepi danau',
        'Membawa kantong sampah pribadi untuk dibawa turun',
      ],
      safetyInfo:
        'Suhu dini hari di tepi danau dapat turun mendekati 2°C. Sleeping bag comfort 0–5°C sangat disarankan.',
      cancellationPolicy:
        'Refund 75% untuk H-14, 50% untuk H-7, atau reschedule mengikuti jadwal resmi TNBTS.',
      permitNote:
        'Batas pendakian mengikuti kebijakan resmi terkini Balai Besar Taman Nasional Bromo Tengger Semeru.',
      isFeatured: false,
      isPublished: true,
      ratingAvg: 4.9,
      reviewCount: 27,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const schedules: TripSchedule[] = [
    {
      id: 'sch-rinjani-1',
      tripId: 'trip-rinjani-3d2n',
      departureDate: '2027-01-15',
      returnDate: '2027-01-17',
      meetingPoint: 'Mataram / Bandara LOP',
      capacity: 12,
      reservedSeats: 0,
      confirmedSeats: 7,
      priceOverride: null,
      status: 'open',
      leadGuide: 'Arif Hidayat (APGI)',
      trailNotice: 'Jalur resmi dibuka sesuai kuota TNGR.',
      createdAt: now,
    },
    {
      id: 'sch-rinjani-2',
      tripId: 'trip-rinjani-3d2n',
      departureDate: '2027-02-12',
      returnDate: '2027-02-14',
      meetingPoint: 'Mataram / Bandara LOP',
      capacity: 12,
      reservedSeats: 0,
      confirmedSeats: 4,
      priceOverride: 2950000,
      status: 'open',
      leadGuide: 'Lalu Hendra',
      createdAt: now,
    },
    {
      id: 'sch-prau-1',
      tripId: 'trip-prau-2d1n',
      departureDate: '2027-01-09',
      returnDate: '2027-01-10',
      meetingPoint: 'Terminal Mendolo, Wonosobo',
      capacity: 16,
      reservedSeats: 0,
      confirmedSeats: 11,
      priceOverride: null,
      status: 'open',
      leadGuide: 'Bagus Saputra',
      createdAt: now,
    },
    {
      id: 'sch-prau-2',
      tripId: 'trip-prau-2d1n',
      departureDate: '2027-01-23',
      returnDate: '2027-01-24',
      meetingPoint: 'Terminal Mendolo, Wonosobo',
      capacity: 16,
      reservedSeats: 0,
      confirmedSeats: 5,
      priceOverride: null,
      status: 'open',
      leadGuide: 'Bagus Saputra',
      createdAt: now,
    },
    {
      id: 'sch-merbabu-1',
      tripId: 'trip-merbabu-2d1n',
      departureDate: '2027-01-16',
      returnDate: '2027-01-17',
      meetingPoint: 'Alun-Alun Boyolali',
      capacity: 14,
      reservedSeats: 0,
      confirmedSeats: 9,
      priceOverride: null,
      status: 'open',
      leadGuide: 'Dimas Prasetyo',
      createdAt: now,
    },
    {
      id: 'sch-ijen-1',
      tripId: 'trip-ijen-2d1n',
      departureDate: '2027-01-30',
      returnDate: '2027-01-31',
      meetingPoint: 'Stasiun Banyuwangi Kota',
      capacity: 15,
      reservedSeats: 0,
      confirmedSeats: 6,
      priceOverride: null,
      status: 'open',
      leadGuide: 'Rizal Fauzi',
      createdAt: now,
    },
    {
      id: 'sch-gede-1',
      tripId: 'trip-gede-2d1n',
      departureDate: '2027-02-06',
      returnDate: '2027-02-07',
      meetingPoint: 'Basecamp Cibodas / Cianjur',
      capacity: 14,
      reservedSeats: 0,
      confirmedSeats: 8,
      priceOverride: null,
      status: 'open',
      leadGuide: 'Fajar Ramadhan',
      createdAt: now,
    },
    {
      id: 'sch-ranu-1',
      tripId: 'trip-ranu-3d2n',
      departureDate: '2027-02-19',
      returnDate: '2027-02-21',
      meetingPoint: 'Stasiun Malang Kotabaru',
      capacity: 12,
      reservedSeats: 0,
      confirmedSeats: 5,
      priceOverride: null,
      status: 'open',
      leadGuide: 'Wahyu Kurniawan',
      createdAt: now,
    },
  ];

  const promoCodes: PromoCode[] = [
    {
      id: 'promo-1',
      code: 'SUMMIT10',
      description: 'Diskon 10% untuk pendaftaran minimal 2 peserta',
      discountType: 'percent',
      discountValue: 10,
      minParticipants: 2,
      maxDiscountAmount: 250000,
      quota: 50,
      usedCount: 6,
      validUntil: '2027-12-31T23:59:59.000Z',
      isActive: true,
    },
    {
      id: 'promo-2',
      code: 'BARUDAK100K',
      description: 'Potongan langsung Rp100.000 untuk keberangkatan perdana',
      discountType: 'fixed',
      discountValue: 100000,
      minParticipants: 1,
      maxDiscountAmount: null,
      quota: 100,
      usedCount: 12,
      validUntil: '2027-12-31T23:59:59.000Z',
      isActive: true,
    },
  ];

  const blogPosts: BlogPost[] = [
    {
      id: 'blog-1',
      slug: 'panduan-layering-pakaian-pendakian-tropis',
      title: 'Panduan Layering Pakaian untuk Pendakian Gunung Tropis',
      category: 'Persiapan',
      excerpt: 'Strategi tiga lapis pakaian agar tetap hangat dan kering saat perubahan cuaca ekstrem di punggungan gunung Indonesia.',
      content:
        'Pendakian di iklim tropis sering menipu karena suhu siang yang hangat dapat turun drastis menjadi 2–6°C pada malam hari.\n\nLapisan pertama (Base Layer) berfungsi mengalirkan keringat menjauh dari kulit. Hindari katun karena menahan lembap dan mempercepat risiko hipotermia. Gunakan bahan sintetis cepat kering atau merino wool.\n\nLapisan kedua (Mid Layer) berupa fleece atau jaket insulated ringan menjaga panas tubuh saat berhenti istirahat maupun ketika berada di area camp.\n\nLapisan ketiga (Outer Layer) adalah windbreaker atau hardshell tahan air untuk menghadang angin kencang dan hujan di punggungan terbuka.',
      author: 'Tim Operasional BARUDAK TRIP',
      readTimeMinutes: 5,
      imageUrl: IMG_GEDE,
      status: 'published',
      seoTitle: 'Panduan Layering Pakaian Pendakian Gunung | BARUDAK TRIP',
      seoDescription: 'Cara memilih base layer, mid layer, dan outer layer untuk pendakian gunung Indonesia.',
      publishedAt: now,
      createdAt: now,
    },
    {
      id: 'blog-2',
      slug: 'checklist-persiapan-fisik-sebelum-rinjani',
      title: 'Persiapan Fisik 6 Minggu Sebelum Menuju Puncak Rinjani',
      category: 'Latihan',
      excerpt: 'Program latihan kardio, kekuatan tungkai, dan adaptasi beban ransel yang realistis untuk pekerja kantoran.',
      content:
        'Mendaki Gunung Rinjani membutuhkan daya tahan aerobik yang konsisten serta kekuatan otot kaki untuk menghadapi tanjakan dan turunan panjang berpasir.\n\nFokus minggu 1–2 pada jalan cepat atau lari ringan 3 kali seminggu selama 30–40 menit. Tambahkan latihan squat, lunges, dan step-up untuk menstabilkan sendi lutut.\n\nPada minggu 3–5, biasakan membawa ransel berisi beban 5–7 kg saat latihan naik tangga atau bukit lokal agar bahu dan punggung bawah beradaptasi sebelum hari keberangkatan.',
      author: 'Arif Hidayat',
      readTimeMinutes: 6,
      imageUrl: IMG_HERO_RINJANI,
      status: 'published',
      seoTitle: 'Persiapan Fisik Mendaki Rinjani 6 Minggu | BARUDAK TRIP',
      seoDescription: 'Jadwal latihan kardio dan kekuatan tungkai untuk persiapan ekspedisi Rinjani.',
      publishedAt: now,
      createdAt: now,
    },
    {
      id: 'blog-3',
      slug: 'etika-zero-waste-dan-keselamatan-di-gunung',
      title: 'Etika Leave No Trace dan Standar Keselamatan Bersama',
      category: 'Konservasi',
      excerpt: 'Bagaimana setiap regu open trip menjaga kebersihan jalur, menghormati satwa liar, dan meminimalkan jejak logistik.',
      content:
        'Gunung bukan sekadar destinasi foto, melainkan ekosistem rapuh yang menyediakan sumber air dan keanekaragaman hayati.\n\nPrinsip utama kami di BARUDAK TRIP adalah membawa turun seluruh sampah anorganik, memisahkan sisa makanan, serta menggunakan sabun ramah lingkungan jauh dari aliran mata air atau danau pegunungan seperti Segara Anak dan Ranu Kumbolo.',
      author: 'Tim Konservasi BARUDAK TRIP',
      readTimeMinutes: 4,
      imageUrl: IMG_RANU,
      status: 'published',
      seoTitle: 'Etika Leave No Trace Pendakian | BARUDAK TRIP',
      seoDescription: 'Standar konservasi dan keselamatan pendakian ramah lingkungan.',
      publishedAt: now,
      createdAt: now,
    },
  ];

  const testimonials: Testimonial[] = [
    {
      id: 'testi-1',
      name: 'Nadia Larasati',
      role: 'Product Designer, Bandung',
      tripName: 'Gunung Prau Sunrise Camp',
      quote:
        'Sebagai pendaki pertama kali, saya merasa tenang sejak pendaftaran hingga pulang. Briefing jelas, rasio pemandu pas, dan logistik camp sangat teratur.',
      rating: 5,
      isVisible: true,
    },
    {
      id: 'testi-2',
      name: 'Raka Mahendra',
      role: 'Software Engineer, Jakarta',
      tripName: 'Gunung Rinjani Summit via Sembalun',
      quote:
        'Manajemen waktu summit attack dan kepedulian tim guide terhadap ritme tiap peserta membuat ekspedisi 3 hari 2 malam ini terasa aman dan berkesan.',
      rating: 5,
      isVisible: true,
    },
    {
      id: 'testi-3',
      name: 'Siti Aisyah',
      role: 'Arsitek, Yogyakarta',
      tripName: 'Gunung Merbabu Savana Ridge',
      quote:
        'Semua informasi kuota, itinerary, dan e-ticket QR langsung rapi dalam satu dashboard. Tidak ada biaya tersembunyi di lapangan.',
      rating: 5,
      isVisible: true,
    },
  ];

  const faqs: FaqItem[] = [
    {
      id: 'faq-1',
      category: 'Booking',
      question: 'Bagaimana cara memesan jadwal open trip di BARUDAK TRIP?',
      answer:
        'Pilih paket gunung yang diinginkan, tentukan tanggal keberangkatan dengan kuota tersedia, isi data peserta beserta kontak darurat, lalu selesaikan pembayaran melalui gateway resmi sebelum batas waktu reservasi kursi berakhir.',
      sortOrder: 1,
      isVisible: true,
    },
    {
      id: 'faq-2',
      category: 'Pembayaran',
      question: 'Metode pembayaran apa saja yang didukung?',
      answer:
        'Sistem kami terintegrasi dengan payment gateway resmi Midtrans untuk mendukung Virtual Account bank, QRIS, dompet digital, dan kartu sesuai konfigurasi akun aktif.',
      sortOrder: 2,
      isVisible: true,
    },
    {
      id: 'faq-3',
      category: 'Keselamatan',
      question: 'Apakah pendaki pemula bisa ikut open trip?',
      answer:
        'Tentu. Kami memisahkan tingkat kesulitan setiap paket. Untuk pemula, kami menyarankan Gunung Prau atau Kawah Ijen yang memiliki durasi tempuh ramah dengan pendampingan pemandu berpengalaman.',
      sortOrder: 3,
      isVisible: true,
    },
    {
      id: 'faq-4',
      category: 'Pembatalan',
      question: 'Bagaimana kebijakan pembatalan atau perubahan jadwal?',
      answer:
        'Pembatalan H-14 mendapat refund 75%, H-7 sebesar 50%, dan di bawah H-7 dapat dialihkan ke peserta pengganti sesuai ketentuan izin taman nasional terkait.',
      sortOrder: 4,
      isVisible: true,
    },
  ];

  const gallery: GalleryAsset[] = [
    {
      id: 'gal-1',
      title: 'Fajar di Kaldera Rinjani',
      location: 'Lombok, NTB',
      elevation: '3.726 mdpl',
      imageUrl: IMG_HERO_RINJANI,
      caption: 'Garis punggungan Sembalun saat cahaya pertama menembus lautan awan.',
      isVisible: true,
    },
    {
      id: 'gal-2',
      title: 'Basecamp Punggungan Prau',
      location: 'Dieng, Jawa Tengah',
      elevation: '2.565 mdpl',
      imageUrl: IMG_PRAU,
      caption: 'Tenda ekspedisi ringan menghadap siluet Sindoro dan Sumbing.',
      isVisible: true,
    },
    {
      id: 'gal-3',
      title: 'Jalur Savana Merbabu',
      location: 'Boyolali, Jawa Tengah',
      elevation: '3.145 mdpl',
      imageUrl: IMG_MERBABU,
      caption: 'Perjalanan pagi melintasi sabana hijau menuju puncak.',
      isVisible: true,
    },
    {
      id: 'gal-4',
      title: 'Danau Kawah Ijen',
      location: 'Banyuwangi, Jawa Timur',
      elevation: '2.386 mdpl',
      imageUrl: IMG_IJEN,
      caption: 'Kawah asam berwarna pirus dalam balutan kabut belerang tipis.',
      isVisible: true,
    },
    {
      id: 'gal-5',
      title: 'Hutan Montana Gede',
      location: 'Cianjur, Jawa Barat',
      elevation: '2.958 mdpl',
      imageUrl: IMG_GEDE,
      caption: 'Cahaya pagi menembus tajuk hutan hujan tropis berlumut.',
      isVisible: true,
    },
    {
      id: 'gal-6',
      title: 'Pagi di Ranu Kumbolo',
      location: 'Lumajang, Jawa Timur',
      elevation: '2.390 mdpl',
      imageUrl: IMG_RANU,
      caption: 'Refleksi bukit pinus dan awan keemasan di permukaan danau.',
      isVisible: true,
    },
  ];

  const homepageSections: HomepageSection[] = [
    {
      id: 'sec-hero',
      type: 'hero',
      title: 'Find Your Way. Reach Your Peak.',
      subtitle:
        'Open trip pendakian gunung terkurasi dengan pemandu berlisensi, manajemen kuota transparan, dan standar keselamatan profesional di seluruh Indonesia.',
      isVisible: true,
      sortOrder: 1,
      ctaLabel: 'Jelajahi Paket Trip',
      ctaHref: '/trips',
      secondaryCtaLabel: 'Cara Pemesanan',
      secondaryCtaHref: '#cara-booking',
      backgroundImage: IMG_HERO_RINJANI,
    },
    {
      id: 'sec-search',
      type: 'search',
      title: 'Cari Jadwal Keberangkatan',
      subtitle: 'Filter berdasarkan gunung tujuan, tingkat kesulitan, atau tanggal berangkat.',
      isVisible: true,
      sortOrder: 2,
    },
    {
      id: 'sec-destinations',
      type: 'popular_destinations',
      title: 'Destinasi Populer',
      subtitle: 'Jalur pilihan yang kami operasikan secara berkala bersama pemandu lokal berpengalaman.',
      isVisible: true,
      sortOrder: 3,
    },
    {
      id: 'sec-featured',
      type: 'featured_trips',
      title: 'Paket Pendakian Unggulan',
      subtitle: 'Kurasi perjalanan musim ini lengkap dengan fasilitas tenda ekspedisi dan logistik hangat.',
      isVisible: true,
      sortOrder: 4,
    },
    {
      id: 'sec-departures',
      type: 'upcoming_departures',
      title: 'Jadwal Keberangkatan Terdekat',
      subtitle: 'Pantau ketersediaan kuota secara real-time sebelum slot ditutup.',
      isVisible: true,
      sortOrder: 5,
    },
    {
      id: 'sec-why',
      type: 'why_choose',
      title: 'Mengapa Memilih BARUDAK TRIP',
      subtitle: 'Pendekatan operasional yang tenang, terukur, dan menempatkan keselamatan peserta di urutan pertama.',
      isVisible: true,
      sortOrder: 6,
    },
    {
      id: 'sec-how',
      type: 'how_it_works',
      title: 'Alur Pemesanan Otomatis',
      subtitle: 'Dari pemilihan jadwal hingga penerbitan e-ticket QR Code dalam satu alur transparan.',
      isVisible: true,
      sortOrder: 7,
    },
    {
      id: 'sec-testimonials',
      type: 'testimonials',
      title: 'Cerita dari Peserta',
      subtitle: 'Pengalaman langsung para pendaki yang telah melangkah bersama tim kami.',
      isVisible: true,
      sortOrder: 8,
    },
    {
      id: 'sec-gallery',
      type: 'gallery',
      title: 'Galeri Perjalanan',
      subtitle: 'Dokumentasi lapangan dari punggungan, savana, hingga tepi kawah Nusantara.',
      isVisible: true,
      sortOrder: 9,
    },
    {
      id: 'sec-blog',
      type: 'blog',
      title: 'Jurnal & Panduan Pendakian',
      subtitle: 'Artikel persiapan fisik, perlengkapan, dan etika konservasi dari tim lapangan.',
      isVisible: true,
      sortOrder: 10,
    },
    {
      id: 'sec-faq',
      type: 'faq',
      title: 'Pertanyaan Umum',
      subtitle: 'Informasi penting mengenai booking, pembayaran, keselamatan, dan pembatalan.',
      isVisible: true,
      sortOrder: 11,
    },
    {
      id: 'sec-cta',
      type: 'cta',
      title: 'Siap Merencanakan Pendakian Berikutnya?',
      subtitle: 'Pilih tanggal keberangkatan Anda dan amankan kuota resmi bersama tim pemandu kami.',
      isVisible: true,
      sortOrder: 12,
      ctaLabel: 'Lihat Semua Paket',
      ctaHref: '/trips',
      secondaryCtaLabel: 'Hubungi Operator',
      secondaryCtaHref: '/contact',
    },
  ];

  const siteSettings: SiteSettings = {
    brandName: 'BARUDAK TRIP',
    tagline: 'Find Your Way. Reach Your Peak.',
    announcementText: 'Jadwal pendakian musim awal 2027 telah dibuka — gunakan kode SUMMIT10 untuk potongan 10% (min. 2 peserta).',
    announcementActive: true,
    contactEmail: 'halo@barudaktrip.id',
    contactPhone: '+62 812-2000-8840',
    whatsappDisplay: '+62 812-2000-8840',
    officeAddress: 'Jl. Dago Pakar Barat No. 18, Bandung, Jawa Barat',
    instagramUrl: 'https://instagram.com/barudaktrip',
    youtubeUrl: 'https://youtube.com/@barudaktrip',
    tiktokUrl: 'https://tiktok.com/@barudaktrip',
    seoTitle: 'BARUDAK TRIP — Find Your Way. Reach Your Peak.',
    seoDescription:
      'Platform open trip pendakian gunung dan petualangan alam premium di Indonesia dengan sistem booking otomatis dan e-ticket QR Code.',
    aboutStory:
      'BARUDAK TRIP lahir dari keyakinan bahwa pengalaman pendakian yang bermakna dimulai dari perencanaan yang rapi, transparansi izin, dan penghargaan terhadap alam. Sejak awal berdiri, kami mengelola sendiri seluruh keberangkatan open trip bersama pemandu lokal berlisensi.',
    aboutMission:
      'Menghadirkan akses pendakian yang aman, inklusif, dan bertanggung jawab bagi pemula hingga pendaki berpengalaman tanpa mengorbankan kualitas layanan maupun kelestarian ekosistem gunung.',
    aboutSafetyCommitment:
      'Setiap regu dilengkapi protokol rasio pemandu ketat, pengecekan kesehatan pra-pendakian, komunikasi radio lapangan, kotak P3K ekspedisi, serta sistem pencatatan kontak darurat peserta.',
    cmsStatus: 'published',
    cmsPublishedAt: now,
    cmsRevisionCount: 1,
  };

  const notificationTemplates: NotificationTemplate[] = [
    {
      id: 'nt-1',
      eventKey: 'booking_created',
      label: 'Booking Berhasil Dibuat',
      audience: 'customer',
      channel: 'whatsapp',
      isActive: true,
      subject: 'Konfirmasi Reservasi BARUDAK TRIP',
      body: 'Halo {{name}}, reservasi Anda dengan kode {{bookingCode}} untuk {{tripTitle}} berhasil dibuat. Selesaikan pembayaran sebelum {{expiresAt}}.',
      whatsappTemplateName: 'barudak_booking_created',
    },
    {
      id: 'nt-2',
      eventKey: 'payment_confirmed',
      label: 'Pembayaran Terverifikasi & E-Ticket',
      audience: 'customer',
      channel: 'email',
      isActive: true,
      subject: 'E-Ticket Anda Telah Terbit — {{bookingCode}}',
      body: 'Pembayaran untuk booking {{bookingCode}} telah terverifikasi. QR E-Ticket sudah tersedia di Dashboard Pelanggan BARUDAK TRIP Anda.',
    },
    {
      id: 'nt-3',
      eventKey: 'booking_expired',
      label: 'Reservasi Kedaluwarsa',
      audience: 'customer',
      channel: 'whatsapp',
      isActive: true,
      subject: 'Batas Waktu Pembayaran Berakhir',
      body: 'Reservasi {{bookingCode}} telah kedaluwarsa dan kursi telah dikembalikan ke kuota tersedia.',
      whatsappTemplateName: 'barudak_booking_expired',
    },
    {
      id: 'nt-4',
      eventKey: 'admin_new_booking',
      label: 'Booking Baru Masuk',
      audience: 'admin',
      channel: 'email',
      isActive: true,
      subject: '[ADMIN] Booking Baru {{bookingCode}}',
      body: 'Pelanggan {{name}} memesan {{participantCount}} kursi untuk {{tripTitle}}.',
    },
  ];

  const emergencyContacts: EmergencyContact[] = [
    {
      id: 'em-1',
      region: 'Nasional',
      label: 'Basarnas / Search and Rescue',
      phone: '115',
      notes: 'Layanan darurat pencarian dan penyelamatan nasional 24 jam.',
    },
    {
      id: 'em-2',
      region: 'Nusa Tenggara Barat',
      label: 'Posko TNGR Sembalun',
      phone: '+62 811-3800-0115',
      notes: 'Koordinasi jalur pendakian dan cuaca Gunung Rinjani.',
    },
    {
      id: 'em-3',
      region: 'Jawa Tengah',
      label: 'Posko Ranger Dieng / Merbabu',
      phone: '+62 812-2700-4410',
      notes: 'Informasi penutupan jalur dan evakuasi darurat.',
    },
    {
      id: 'em-4',
      region: 'Operasional BARUDAK TRIP',
      label: 'Duty Officer 24 Jam',
      phone: '+62 812-2000-8840',
      notes: 'Saluran koordinasi darurat untuk peserta terdaftar.',
    },
  ];

  const operationalChecklists: OperationalChecklistItem[] = [
    {
      id: 'chk-1',
      scheduleId: 'sch-rinjani-1',
      label: 'Verifikasi kuota & daftar nama SIMAKSI TNGR',
      completed: true,
      updatedBy: 'Sistem Awal',
    },
    {
      id: 'chk-2',
      scheduleId: 'sch-rinjani-1',
      label: 'Cek kelengkapan P3K ekspedisi & radio HT',
      completed: false,
      updatedBy: 'Sistem Awal',
    },
    {
      id: 'chk-3',
      scheduleId: 'sch-prau-1',
      label: 'Konfirmasi armada lokal Wonosobo – Dieng',
      completed: true,
      updatedBy: 'Sistem Awal',
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: 'aud-init',
      actorEmail: 'system@barudaktrip.id',
      actorRole: 'system',
      action: 'SYSTEM_INITIALIZED',
      entityType: 'database',
      entityId: 'barudak_store',
      details: 'Inisialisasi katalog trip, jadwal, konten CMS, dan template notifikasi BARUDAK TRIP.',
      createdAt: now,
    },
  ];

  return {
    adminCredentialHash: null,
    adminEmail: null,
    users: [],
    destinations,
    trips,
    schedules,
    bookings: [],
    payments: [],
    webhookEvents: [],
    tickets: [],
    refunds: [],
    reviews: [],
    promoCodes,
    referralCodes: [],
    blogPosts,
    testimonials,
    faqs,
    gallery,
    homepageSections,
    siteSettings,
    notificationTemplates,
    notificationLogs: [],
    inAppNotifications: [],
    emergencyContacts,
    operationalChecklists,
    auditLogs,
  };
}

class BarudakStore {
  private state: DatabaseState;
  private saveTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.state = this.load();
    this.expirePendingBookings();
  }

  private load(): DatabaseState {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        const parsed = JSON.parse(raw) as DatabaseState;
        if (parsed && Array.isArray(parsed.trips) && parsed.siteSettings) {
          return parsed;
        }
      }
    } catch {
      // Fallback to fresh seed if snapshot unreadable
    }
    const seed = createInitialSeed();
    this.persistNow(seed);
    return seed;
  }

  private persistNow(snapshot = this.state): void {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tmp = `${DATA_FILE}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(snapshot, null, 2), 'utf8');
      fs.renameSync(tmp, DATA_FILE);
    } catch {
      // Ignore write failures in read-only sandboxes
    }
  }

  public save(): void {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.persistNow();
    }, 50);
  }

  public getState(): DatabaseState {
    return this.state;
  }

  public addAuditLog(entry: Omit<AuditLog, 'id' | 'createdAt'>): void {
    this.state.auditLogs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      ...entry,
      createdAt: new Date().toISOString(),
    });
    if (this.state.auditLogs.length > 300) {
      this.state.auditLogs.length = 300;
    }
    this.save();
  }

  public expirePendingBookings(): number {
    const nowMs = Date.now();
    let expiredCount = 0;
    for (const booking of this.state.bookings) {
      if (isBookingExpired(booking, nowMs)) {
        booking.status = 'expired';
        booking.updatedAt = new Date(nowMs).toISOString();
        booking.statusHistory.push({
          status: 'expired',
          note: 'Batas waktu reservasi kursi berakhir otomatis; kuota dikembalikan.',
          actor: 'system',
          at: booking.updatedAt,
        });
        const schedule = this.state.schedules.find((s) => s.id === booking.scheduleId);
        if (schedule) {
          schedule.reservedSeats = Math.max(0, schedule.reservedSeats - booking.participantCount);
          if (schedule.status === 'full' && schedule.reservedSeats + schedule.confirmedSeats < schedule.capacity) {
            schedule.status = 'open';
          }
        }
        expiredCount += 1;
      }
    }
    if (expiredCount > 0) this.save();
    return expiredCount;
  }
}

export const db = new BarudakStore();
