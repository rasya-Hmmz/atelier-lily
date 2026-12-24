/**
 * Konfigurasi personalisasi "Atelier Lily Pink — Untuk Sayangku"
 * Seluruh kata-kata ditulis lembut, romantis, tulus, dan 100% sesuai vibes LDR Rasya.
 */
window.LILY_CARE_CONFIG = {
  // Panggilan sayang utama (dipakai di header, judul tab, dan kartu buket)
  herName: "Sayangku",
  // Panggilan pembuka di kartu sampul
  coverForLabel: "Untuk Princessskkuuuu",

  // Nama pengirim
  senderName: "Rasya",

  // Nomor WhatsApp format internasional tanpa + / 0 depan
  whatsappNumber: "6282181828573",

  // Playlist lagu penuh lokal (muter utuh tanpa iklan, tanpa potongan 30 detik, tetap jalan walau pindah ruangan)
  spotifyTracks: [
    {
      id: "2nMeu6UenVvwUktBCpLMK9",
      youtubeId: "o_1aF54DO60",
      localAudioUrl: "assets/young-and-beautiful.mp3",
      shortLabel: "Young & Beautiful",
      label: "Lana Del Rey — Young And Beautiful"
    },
    {
      id: "21qg0IBZf8R12qHd9A3AA4",
      youtubeId: "GVQON-muEFc",
      localAudioUrl: "assets/salvatore.mp3",
      shortLabel: "Salvatore",
      label: "Lana Del Rey — Salvatore"
    },
    {
      id: "1lORkxEMmsCZqhoxcmk3A3",
      youtubeId: "ucRVDoFkcxc",
      localAudioUrl: "assets/nothing.mp3",
      shortLabel: "Nothing",
      label: "Bruno Major — Nothing"
    }
  ],
  spotifyTrackId: "2nMeu6UenVvwUktBCpLMK9",
  spotifyLabel: "Lana Del Rey — Young And Beautiful",

  // Opsional: taruh lagu lokal di assets/lagu.mp3 kalau mau auto-play pas masuk
  musicUrl: "",
  musicVolume: 0.4,

  // Opsional: rekam pesan suara (VN) kamu 15-30 detik, taruh di assets/pesan-suara.mp3 lalu isi path-nya di sini!
  voiceNoteUrl: "",
  voiceNoteTitle: "Dengerin suara aku sebentar ya, sayang",
  voiceNoteCaption: "Pesan singkat dari Rasya buat nemenin hari pertamamu.",

  // Sapaan pembuka di amplop
  introTitle: "Sekebun lily pink untuk tayangggnyaaa acuuu",
  introLead:
    "Hari pertama pasti rasanya berat ya, sayang? Meski jarak masih memisahkan kita hari ini, biarkan aku menemanimu dari jauh—rebahan pelan-pelan ya ayy, aku buatkan ruang kecil penuh bunga lily favoritmu, buket yang bisa kamu rangkai sendiri, kepingan foto kita, hadiah kecil, dan surat dari hatiku.",
  introButton: "Masuk ke taman lily",

  // Kalimat manis acak tiap kali tombol peluk atau bunga lily disentuh
  hugWhispers: [
    "Satu pelukan hangat dari jauh buat tayangggnyaaa acuuu.",
    "Perutnya jangan nakal-nakal ya hari ini, sayang.",
    "Princessskkuuuu tetap paling cantik walau lagi gulung selimut.",
    "Elus kepala pelan dari jauh dulu ya ayy, nanti pas ketemu aku lunasin beneran.",
    "Hari ini resmi jadi hari bebas manja sepuasnya buat sayangku.",
    "Minum air hangat sedikit ya cantikku, biar perutmu lebih tenang.",
    "Kalau lagi pengen jajan manis, sebut aja ya ayy—biar langsung aku kirimin ke tempatmu.",
    "Walau jarak memisahkan kita, hatiku selalu di sebelahmu kok, sayang."
  ],

  // Hadiah untuk Roda Manja (100% romantis & LDR-ready)
  wheelPrizes: [
    {
      label: "Kirim Coklat / Matcha",
      detail: "Sebut aja minuman hangat atau coklat kesukaan sayang, langsung aku pesankan sampai depan pintumu hari ini."
    },
    {
      label: "Sleep Call Semaleman",
      detail: "Aku temenin teleponan atau video call pelan-pelan sampai ayy tertidur nyenyak."
    },
    {
      label: "Nobar Pilihan Ayy",
      detail: "Bebas pilih film atau drakor apa pun buat kita tonton berdua dari jauh malam ini, sayang."
    },
    {
      label: "Kirim VN & Cerita",
      detail: "Request pesan suara lembut, nyanyian pelan, atau cerita pengantar tidur khusus buat princessskkuuuu."
    },
    {
      label: "Tabungan Peluk Erat",
      detail: "Janji peluk paling lama dan pijit pundak buat tayangggnyaaa acuuu—langsung kulunasi begitu kita bertemu nanti."
    },
    {
      label: "Bebas Manja 24 Jam",
      detail: "Mau curhat, ngeluh, atau manja sepanjang hari—semua waktuku hari ini sepenuhnya milik cantikku."
    }
  ],

  // 3 Kupon Gosok Rose-Gold
  scratchCoupons: [
    {
      id: "coupon-1",
      label: "Kupon 01",
      title: "Kirim Jajan Manis",
      desc: "Coklat hangat, es krim, matcha, atau makanan favoritmu—cukup sebut saja ayy, biar aku yang pesankan ke tempatmu."
    },
    {
      id: "coupon-2",
      label: "Kupon 02",
      title: "Sleep Call & Manja",
      desc: "Hari ini princessskkuuuu nggak perlu berpura-pura kuat. Mau ditemani telepon diam-diaman atau manja terus juga aku selalu siap."
    },
    {
      id: "coupon-3",
      label: "Kupon 03",
      title: "Tabungan Peluk Seumur Hidup",
      desc: "Untuk tayangggnyaaa acuuu—sekarang peluk dari jauh dulu, begitu kita bertemu nanti langsung kubayar lunas tanpa dilepas cepat-cepat."
    }
  ],

  // 5 Amplop Surat Kecil (Romantis & Tulus)
  lilyBuds: [
    {
      id: "bud-1",
      title: "Surat Pertama",
      tag: "Pengingat lembut buat sayang",
      body: "Kamu nggak pernah berlebihan kalau merasa lelah, sensitif, atau ingin menangis hari ini. Tubuhmu sedang berjuang keras, sayang—wajar sekali kalau kamu butuh dimanja dan dipeluk lebih lama."
    },
    {
      id: "bud-2",
      title: "Surat Kedua",
      tag: "Bunga kesukaanmu",
      body: "Karena hari ini belum bisa menyerahkan buket langsung ke tanganmu, aku penuhi ruang kecil ini dengan Stargazer lily gradasi pink favorit tayangggnyaaa acuuu. Sama seperti kamu—lembut, indah, dan selalu menenangkan."
    },
    {
      id: "bud-3",
      title: "Surat Ketiga",
      tag: "Jangan pernah sungkan",
      body: "Meski kita sedang berjauhan, kapan pun ayy ingin bercerita, mengeluh soal perut yang sakit, atau sekadar diam-diaman di telepon, panggil aku ya. Aku nggak akan pernah merasa direpotkan olehmu."
    },
    {
      id: "bud-4",
      title: "Surat Keempat",
      tag: "Jaga perutmu ya cantikku",
      body: "Walau rasanya malas bergerak dan aku belum bisa memasakkan langsung untukmu, perutnya jangan sampai kosong ya sayang. Pilih saja apa yang lagi kamu inginkan di ruang Manja, biar langsung aku kirimkan."
    },
    {
      id: "bud-5",
      title: "Surat Kelima",
      tag: "Janji saat kita bertemu",
      body: "Maaf ya hari ini belum bisa memeluk dan menjagamu langsung di sebelahmu. Fokus istirahat dan tersenyum dulu ya princessskkuuuu—begitu kita bertemu nanti, semua peluk, jajan favorit, dan waktu berdua akan kulunasi semuanya."
    }
  ],

  // Surat rahasia setelah semua 5 amplop dibuka
  secretLetter: {
    title: "Terima kasih sudah sekuat ini hari ini, sayangku",
    body: "Meski jarak sedang memisahkan kita, di hari saat kamu tertawa lepas maupun saat kamu meringkuk kesakitan seperti sekarang, rasaku padamu tidak pernah berkurang sedikit pun. Tidur yang nyenyak ya tayangggnyaaa acuuu—aku sayang kamu banget, ayy."
  },

  // 3 Kartu Polaroid Kenangan (Foto bintang utama di tengah!)
  memories: [
    {
      image: "assets/polaroid-left.jpg",
      date: "Bunga favorit sayangku",
      caption: "Sekuntum Stargazer lily pink yang selalu mengingatkanku pada lembutnya hatimu."
    },
    {
      image: "assets/yuwi-center.jpg",
      date: "Princessskkuuuu paling gemes",
      caption: "Mau sedang tersenyum ataupun cemberut pakai topi stroberi, ayy tetap jadi rumah dan favoritku nomor satu."
    },
    {
      image: "assets/polaroid-right.jpg",
      date: "Janji hangat buat kita",
      caption: "Hari ini biar kukirimkan hangatnya dari jauh dulu ya ayy, nanti saat kita bertemu kita nikmati coklat hangat & stroberi berdua."
    }
  ],

  // 6 Topik Pesan Cepat dari Rasya (100% romantis, lembut, memvalidasi perasaan & anti-nyelekit)
  chatOptions: [
    {
      id: "sakit",
      userText: "Perutku sakit banget :(",
      replies: [
        "Duh kasihan banget tayangggnyaaa acuuu… sini peluk paling erat dari jauh dulu ya sayang, andai bisa aku pindahin sakitnya ke aku aja.",
        "Maaf banget ya ayy hari ini aku belum bisa langsung di sampingmu buat ngelus perut dan nemenin kamu rebahan.",
        "Istirahat pelan-pelan ya cantikku, nggak usah mikirin apa-apa dulu. Kalau lagi butuh koyo hangat, kompres, atau pereda nyeri, ketik aja di bawah biar langsung masuk WA aku—biar aku kirimin sekarang juga buat princessskkuuuu."
      ]
    },
    {
      id: "manja",
      userText: "Lagi pengen dimanjaa",
      replies: [
        "Sini manja sepuasnya sama aku, princessskkuuuu… hari ini dunia boleh berhenti sebentar, soalnya prioritasku cuma bikin kamu nyaman dan tersenyum.",
        "Aku sayang banget sama kamu, ayy—mau kamu lagi ceria ataupun lagi lemes gulung selimut kayak sekarang, kamu tetap kesayanganku nomor satu.",
        "Kalau mau aku temenin video call, sleep call, dengerin suara aku, atau klaim hadiah manja apa pun, bilang aja ya tayangggnyaaa acuuu—aku selalu ada buat kamu."
      ]
    },
    {
      id: "sensitif",
      userText: "Rasanya pengen nangis mulu",
      replies: [
        "Nggak apa-apa banget kalau mau nangis, keluarin aja pelan-pelan ya sayang—kamu nggak perlu pura-pura kuat di depan aku.",
        "Apa pun yang lagi kamu rasain sekarang, semuanya valid buat aku, ayy. Kamu nggak pernah berlebihan dan nggak pernah merepotkan aku sedikit pun.",
        "Sini aku temenin ya tayangggnyaaa acuuu… mau cerita panjang lebar atau cuma pengen ditemenin diam-diaman di telepon, ketik aja di bawah ya, aku langsung nyamperin kamu di WA."
      ]
    },
    {
      id: "jajan",
      userText: "Lagi pengen yang manis!",
      replies: [
        "Yang manis buat orang paling manis di hidup aku ya, sayang?",
        "Coklat hangat, stroberi, es krim, matcha, atau apa pun yang lagi ayy idamkan sekarang—sebut aja di kolom bawah ya cantikku, biar langsung aku pesankan sampai depan pintumu hari ini juga."
      ]
    },
    {
      id: "kangen",
      userText: "Lagi kangen kamu banget",
      replies: [
        "Jujur aku jauh lebih kangen sama princessskkuuuu… kalau bisa langsung datang ke depan pintumu sekarang, udah aku peluk lama banget tanpa dilepas cepat-cepat.",
        "Walau jarak lagi misahin kita, kamu selalu ada di pikiranku setiap waktu, sayang. Malam ini kita VC atau sleep call ya tayangggnyaaa acuuu—biar kamu tetap ngerasa aku selalu di sebelahmu."
      ]
    },
    {
      id: "bosen",
      userText: "Sepi nih, pengen ditemenin",
      replies: [
        "Sini, kamu nggak pernah sendirian kok sayang—aku selalu mau nemenin ayy selama apa pun kamu butuh.",
        "Mau telepon diam-diaman sambil rebahan, dengerin aku cerita, atau nobar berdua dari jauh—langsung ketik aja di bawah biar masuk ke WA aku ya, princessskkuuuu. Aku langsung datang nemenin kamu."
      ]
    }
  ],

  // Pesan tingkat kram (1-5)
  crampLevels: [
    {
      level: 1,
      label: "Masih aman",
      title: "Syukurlah masih terasa ringan ya, sayang",
      message: "Tetap jangan memaksakan diri ya ayy. Rebahan santai sambil rangkai buket lily atau susun foto kenangan kita di ruang Main.",
      tip: "Minum air hangat pelan-pelan biar perutmu tetap nyaman."
    },
    {
      level: 2,
      label: "Nyut-nyutan",
      title: "Sudah mulai terasa ya, ayy?",
      message: "Letakkan dulu semua hal yang bikin lelah, sayang. Izinkan dirimu istirahat dan dimanja hari ini.",
      tip: "Pakai baju yang longgar dan nyaman biar perut nggak tertekan ya, cantikku."
    },
    {
      level: 3,
      label: "Lumayan kram",
      title: "Pelan-pelan atur napas bareng aku ya",
      message: "Pasti nggak nyaman banget ya tayangggnyaaa acuuu. Pakai kompres hangat kalau ada, lalu ikuti irama Napas 4·2·6 di samping ya.",
      tip: "Berbaring miring sambil menekuk lutut pelan biasanya bantu meredakan tegang."
    },
    {
      level: 4,
      label: "Sakit banget",
      title: "Duh, kasihan sekali princessskkuuuu",
      message: "Jangan pikirkan apa-apa dulu ya ayy. Fokus istirahat saja—pilih di bawah kalau mau aku kirimin sesuatu atau temenin teleponan.",
      tip: "Kompres hangat dan tarik napas lembut 4 detik, hembuskan 6 detik."
    },
    {
      level: 5,
      label: "Melilit parah",
      title: "Andai jarak tak memisahkan, ingin langsung memelukmu sekarang",
      message: "Minum pereda nyeri yang biasa cocok untukmu ya sayang, lalu pejamkan mata pelan-pelan. Panggil aku kapan saja kalau mau ditemani di telepon tanpa perlu banyak bicara.",
      tip: "Meski jauh, kamu nggak pernah sendirian—aku selalu ada untukmu, ayy."
    }
  ],

  hugCompleteTitle: "Pelukan hangat dari jauh buat tayangggnyaaa acuuu",
  hugCompleteMessage:
    "Rasakan hangatnya dari jauh dulu ya, sayang. Begitu kita bertemu nanti, aku bayar lunas pelukannya beneran buat princessskkuuuu—lama, nggak dilepas cepat-cepat.",

  // 6 Pilihan Pesan Manja 1-tap ke WhatsApp (100% LDR & Romantis)
  careRequests: [
    { id: "coklat", label: "Kirimin coklat / matcha", waText: "lagi pengen coklat hangat atau minuman manis nih, kirimin dong ayy" },
    { id: "makan", label: "Kirimin makanan favorit", waText: "lagi pengen makanan favorit nih ayy, perutnya butuh yang hangat dan enak" },
    { id: "call", label: "Ajak VC / sleep call", waText: "mau ditemenin call atau video call sebentar, diam-diaman sambil rebahan aja juga gapapa" },
    { id: "vn", label: "Kirim VN & dengerin cerita", waText: "pengen dikirimin VN lembut atau cerita sebentar soal perut yang lagi sakit hari ini" },
    { id: "obat", label: "Kirimin koyo / pereda nyeri", waText: "perutnya lagi kram banget ayy, boleh tolong kirimin koyo hangat atau pereda nyeri ya" },
    { id: "kangen", label: "Lagi kangen, nobar yuk", waText: "lagi kangen kamu banget nih, pengen nobar berdua dari jauh atau ngobrol pelan aja" }
  ]
};
