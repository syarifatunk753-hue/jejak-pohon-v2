const ganeshaPhoto = new URL('../../public/stories/ganesha-banyan.webp', import.meta.url).href;
const babakanPhoto = new URL('../../public/stories/babakan-trembesi.webp', import.meta.url).href;
const dagoPhoto = new URL('../../public/stories/dago-angsana.webp', import.meta.url).href;
const lansiaPhoto = new URL('../../public/stories/lansia-kenari.webp', import.meta.url).href;
const tegallegaPhoto = new URL('../../public/stories/tegallega-rindang.webp', import.meta.url).href;
const alunalunPhoto = new URL('../../public/stories/alunalun-asam.webp', import.meta.url).href;

export const SEED_STORIES = Object.freeze([
  Object.freeze({
    id: 'contoh-ganesha',
    title: 'Beringin Tua Taman Ganesha',
    description:
      'Beringin berakar gantung ini sudah puluhan tahun menemani sudut Taman Ganesha. Sore hari, bangku-bangku di bawah kanopinya penuh oleh mahasiswa yang membaca, pedagang yang melepas lelah, dan anak-anak yang berlarian mengejar bayangan.',
    author: 'Rani Puspita',
    createdAt: '2026-12-14T15:40:00+07:00',
    lat: -6.8898,
    lon: 107.6108,
    area: 'Taman Ganesha',
    photoUrl: ganeshaPhoto,
    photoAlt:
      'Beringin tua berakar gantung di Taman Ganesha saat matahari sore, dengan pengunjung yang duduk membaca di bangku bawah pohon.',
    origin: 'contoh',
  }),
  Object.freeze({
    id: 'contoh-babakan',
    title: 'Trembesi Raksasa Babakan Siliwangi',
    description:
      'Kanopi trembesi di Hutan Kota Babakan Siliwangi membentang seperti payung raksasa. Jembatan kayu yang melengkung di bawahnya jadi tempat favorit untuk berjalan pelan, menarik napas, dan mendengarkan daun bergesekan saat pagi masih berkabut.',
    author: 'Dimas Prakoso',
    createdAt: '2026-12-02T07:15:00+07:00',
    lat: -6.8836,
    lon: 107.6077,
    area: 'Babakan Siliwangi',
    photoUrl: babakanPhoto,
    photoAlt:
      'Pohon trembesi raksasa berkanopi lebar di hutan kota, dengan jembatan kayu melengkung dan sinar matahari pagi menembus dedaunan.',
    origin: 'contoh',
  }),
  Object.freeze({
    id: 'contoh-dago',
    title: 'Terowongan Hijau Jalan Dago',
    description:
      'Deretan pohon angsana di Jalan Ir. H. Juanda saling bertaut membentuk terowongan hijau di atas trotoar. Berjalan kaki di bawahnya terasa lebih sejuk, terutama saat cahaya sore menyaring lewat celah daun dan menerpa ubin jalan.',
    author: 'Bagas Wirawan',
    createdAt: '2026-11-23T16:20:00+07:00',
    lat: -6.8921,
    lon: 107.6154,
    area: 'Jalan Ir. H. Juanda',
    photoUrl: dagoPhoto,
    photoAlt:
      'Deretan pohon angsana rindang membentuk terowongan hijau di atas trotoar Jalan Dago saat sore hari.',
    origin: 'contoh',
  }),
  Object.freeze({
    id: 'contoh-lansia',
    title: 'Pohon Kenari Taman Lansia',
    description:
      'Pohon-pohon kenari di Taman Lansia tumbuh tinggi dan rapat, meneduhkan jalan setapak berbatu dengan cahaya keemasan. Sepasang lansia sering terlihat duduk di bangku kayu, menikmati sore tanpa tergesa-gesa.',
    author: 'Sekar Ayu',
    createdAt: '2026-11-09T08:05:00+07:00',
    lat: -6.9008,
    lon: 107.6189,
    area: 'Taman Lansia',
    photoUrl: lansiaPhoto,
    photoAlt:
      'Pohon kenari tinggi menaungi jalan setapak Taman Lansia, dengan sepasang lansia yang duduk di bangku kayu saat sore.',
    origin: 'contoh',
  }),
  Object.freeze({
    id: 'contoh-tegallega',
    title: 'Kabut Pagi di Taman Tegallega',
    description:
      'Taman Tegallega punya ruang terbuka luas yang dikelilingi pohon-pohon besar. Saat matahari baru terbit, berkas cahaya menembus kabut dan dedaunan, membuat rumput basah berkilau dan udara terasa segar untuk berjalan santai.',
    author: 'Fajar Nugroho',
    createdAt: '2026-10-28T06:50:00+07:00',
    lat: -6.9268,
    lon: 107.6078,
    area: 'Taman Tegallega',
    photoUrl: tegallegaPhoto,
    photoAlt:
      'Taman Tegallega yang rindang saat pagi berkabut, dengan pohon-pohon besar, rumput hijau, dan keluarga yang berjalan di kejauhan.',
    origin: 'contoh',
  }),
  Object.freeze({
    id: 'contoh-alunalun',
    title: 'Senja di Bawah Pohon Asam Alun-alun',
    description:
      'Pohon asam besar di tengah Alun-alun Bandung menjadi titik temu banyak orang saat senja. Langit jingga, lampu kota yang mulai menyala, dan daun yang bergoyang pelan membuat siapa pun betah duduk lebih lama di rumput.',
    author: 'Nadia Larasati',
    createdAt: '2026-10-11T17:35:00+07:00',
    lat: -6.9214,
    lon: 107.6073,
    area: 'Alun-alun Bandung',
    photoUrl: alunalunPhoto,
    photoAlt:
      'Pohon asam besar di tengah Alun-alun Bandung saat matahari terbenam, dengan warga yang duduk bersantai di rumput.',
    origin: 'contoh',
  }),
]);
