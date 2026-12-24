/**
 * Konfigurasi personalisasi "Atelier Lily Pink — Untuk Sayangku"
 * Seluruh kata-kata ditulis santai, hangat, lembut, dan tulus kayak chat pacar beneran (LDR-ready).
 */
window.LILY_CARE_CONFIG = {
  // Panggilan sayang utama (dipakai di header & kartu buket)
  herName: "Sayangku",
  // Nama tujuan penerima website (dipakai di penanda "For Yuwi · by Rasya")
  recipientName: "Yuwi",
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
  voiceNoteTitle: "Dengerin suara aku bentar ya, sayang",
  voiceNoteCaption: "VN singkat dari Rasya buat nemenin hari pertama kamu.",

  // Sapaan pembuka di amplop
  introTitle: "Sekebun lily pink buat tayangggnyaaa acuuu",
  introLead:
    "Hari pertama pasti nggak enak banget ya rasanya, sayang? Maaf ya aku belum bisa langsung ada di sebelah kamu hari ini. Sini rebahan santai aja ayy—aku bikinin tempat kecil penuh bunga lily kesukaan kamu, ada buket yang bisa dirangkai sendiri, puzzle, hadiah manja, sama beberapa surat kecil dari aku.",
  introButton: "Masuk ke taman lily",

  // Kalimat manis acak tiap kali tombol peluk atau bunga lily disentuh
  hugWhispers: [
    "Peluk erat dari jauh dulu ya buat tayangggnyaaa acuuu.",
    "Perutnya jangan nakal-nakal ya hari ini, sayang.",
    "Princessskkuuuu tetep paling cantik kok walau lagi gulung selimut.",
    "Elus kepala pelan dari jauh dulu ya ayy, nanti pas ketemu aku bayar beneran.",
    "Hari ini resmi jadi hari bebas manja sepuasnya buat kamu, sayang.",
    "Minum air hangat dikit-dikit ya cantik, biar perutnya lebih enakan.",
    "Lagi kepengen jajan manis? Bilang aja ya ayy, langsung aku pesenin ke tempat kamu.",
    "Walau lagi jauh, kamu tetep selalu di hati aku kok, sayang."
  ],

  // Hadiah untuk Roda Manja (100% romantis & LDR-ready)
  wheelPrizes: [
    {
      label: "Kirim Coklat / Matcha",
      detail: "Sebut aja minuman hangat atau coklat yang lagi kamu mau, langsung aku pesenin sampai depan rumah hari ini."
    },
    {
      label: "Sleep Call Semaleman",
      detail: "Aku temenin call pelan-pelan sampai ayy ketiduran nyenyak."
    },
    {
      label: "Nobar Pilihan Ayy",
      detail: "Bebas pilih film atau drakor apa aja buat kita tonton bareng dari jauh malem ini, sayang."
    },
    {
      label: "Kirim VN & Cerita",
      detail: "Boleh request VN pelan, nyanyian kecil, atau cerita pengantar tidur khusus buat princessskkuuuu."
    },
    {
      label: "Tabungan Peluk Erat",
      detail: "Janji peluk paling lama plus pijit pundak buat tayangggnyaaa acuuu—langsung aku lunasin begitu kita ketemu nanti."
    },
    {
      label: "Bebas Manja 24 Jam",
      detail: "Mau curhat, ngeluh, atau manja seharian—hari ini waktu aku full buat kamu, cantik."
    }
  ],

  // 3 Kupon Gosok Rose-Gold
  scratchCoupons: [
    {
      id: "coupon-1",
      label: "Kupon 01",
      title: "Kirim Jajan Manis",
      desc: "Coklat hangat, es krim, matcha, atau makanan yang lagi ayy mau—sebut aja ya, langsung aku pesenin ke tempat kamu."
    },
    {
      id: "coupon-2",
      label: "Kupon 02",
      title: "Sleep Call & Manja",
      desc: "Hari ini princessskkuuuu nggak perlu sok kuat ya. Mau ditemenin call diam-diaman atau manja terus juga aku selalu siap."
    },
    {
      id: "coupon-3",
      label: "Kupon 03",
      title: "Tabungan Peluk Lama",
      desc: "Buat tayangggnyaaa acuuu—sekarang peluk dari jauh dulu, nanti begitu ketemu langsung aku peluk lama banget tanpa dilepas cepet-cepet."
    }
  ],

  // 5 Amplop Surat Kecil (Santai, Hangat, Tulus — Nol Kaku!)
  lilyBuds: [
    {
      id: "bud-1",
      title: "Surat Pertama",
      tag: "Pelan-pelan ya, sayang",
      body: "Kamu nggak lebay sama sekali kok kalau hari ini rasanya capek, sensitif, atau pengen nangis. Badan kamu lagi sakit banget, sayang—wajar banget kalau kamu lagi pengen dimanja sama dipeluk lebih lama."
    },
    {
      id: "bud-2",
      title: "Surat Kedua",
      tag: "Bunga kesukaan kamu",
      body: "Karena hari ini aku belum bisa kasih buket langsung ke tangan kamu, aku penuhin tempat kecil ini pakai Stargazer lily pink kesukaan tayangggnyaaa acuuu. Sama kayak kamu—lembut, cantik, dan selalu bikin tenang."
    },
    {
      id: "bud-3",
      title: "Surat Ketiga",
      tag: "Jangan sungkan ya",
      body: "Walau kita lagi jauh, kapan aja ayy pengen cerita, ngeluh perutnya sakit, atau cuma pengen ditemenin diam-diaman di call, langsung panggil aku ya. Aku nggak pernah ngerasa direpotin sama kamu."
    },
    {
      id: "bud-4",
      title: "Surat Keempat",
      tag: "Jangan telat makan ya, cantik",
      body: "Walau lagi males gerak dan aku belum bisa masakin langsung buat kamu, perutnya jangan sampai kosong ya sayang. Tinggal pencet aja apa yang lagi kamu mau di ruang Manja, biar langsung aku kirimin."
    },
    {
      id: "bud-5",
      title: "Surat Kelima",
      tag: "Janji pas ketemu nanti",
      body: "Maaf ya hari ini belum bisa langsung peluk sama jagain kamu di sebelahmu. Sekarang fokus istirahat dulu ya princessskkuuuu—nanti begitu kita ketemu, semua peluk, jajan favorit, sama waktu berdua aku bayar lunas semuanya."
    }
  ],

  // Surat rahasia setelah semua 5 amplop dibuka
  secretLetter: {
    title: "Makasih ya udah kuat banget hari ini, sayang",
    body: "Walau sekarang kita masih jauh, di hari pas kamu lagi ketawa-ketawa ataupun lagi meringkuk kesakitan kayak gini, sayang aku ke kamu nggak pernah berkurang sedikit pun. Tidur yang nyenyak ya tayangggnyaaa acuuu—aku sayang kamu banget, ayy."
  },

  // 3 Kartu Polaroid Kenangan (Foto bintang utama di tengah!)
  memories: [
    {
      image: "assets/polaroid-left.jpg",
      date: "Bunga kesukaan kamu",
      caption: "Stargazer lily pink yang selalu bikin aku inget lembutnya kamu."
    },
    {
      image: "assets/yuwi-center.jpg",
      date: "Princessskkuuuu paling gemes",
      caption: "Mau lagi senyum ataupun cemberut pakai topi stroberi, ayy tetep jadi favorit aku nomor satu."
    },
    {
      image: "assets/polaroid-right.jpg",
      date: "Janji manis buat kita",
      caption: "Hari ini aku kirimin hangatnya dari jauh dulu ya ayy, nanti pas ketemu kita makan coklat hangat sama stroberi bareng."
    }
  ],

  // 6 Topik Pesan Cepat dari Rasya (100% natural, romantis, lembut & anti-nyelekit)
  chatOptions: [
    {
      id: "sakit",
      userText: "Perutku sakit banget :(",
      replies: [
        "Duh kasihan banget tayangggnyaaa acuuu… sini peluk erat dari jauh dulu ya sayang, andai sakitnya bisa aku pindahin ke aku aja.",
        "Maaf banget ya ayy hari ini aku belum bisa langsung di sebelah kamu buat ngelus perut sama nemenin kamu rebahan.",
        "Istirahat santai aja ya cantik, nggak usah mikirin apa-apa dulu. Kalau lagi butuh koyo hangat, kompres, atau obat pereda nyeri, ketik aja di bawah biar langsung masuk WA aku—langsung aku kirimin sekarang juga buat princessskkuuuu."
      ]
    },
    {
      id: "manja",
      userText: "Lagi pengen dimanjaa",
      replies: [
        "Sini manja sepuasnya sama aku, princessskkuuuu… hari ini yang paling penting cuma bikin kamu nyaman sama senyum lagi.",
        "Aku sayang banget sama kamu, ayy—mau kamu lagi ceria ataupun lagi lemes gulung selimut kayak sekarang, kamu tetep kesayangan aku nomor satu.",
        "Kalau mau aku temenin call, sleep call, dengerin suara aku, atau klaim hadiah manja apa aja, bilang aja ya tayangggnyaaa acuuu—aku selalu ada buat kamu."
      ]
    },
    {
      id: "sensitif",
      userText: "Rasanya pengen nangis mulu",
      replies: [
        "Nggak apa-apa banget kalau mau nangis, keluarin aja pelan-pelan ya sayang—kamu nggak perlu sok kuat di depan aku.",
        "Apa pun yang lagi kamu rasain sekarang, aku ngerti kok ayy. Kamu nggak pernah lebay dan nggak pernah ngerepotin aku sama sekali.",
        "Sini aku temenin ya tayangggnyaaa acuuu… mau cerita panjang lebar atau cuma pengen ditemenin diam-diaman di call, ketik aja di bawah ya, aku langsung nyamperin kamu di WA."
      ]
    },
    {
      id: "jajan",
      userText: "Lagi pengen yang manis!",
      replies: [
        "Yang manis buat orang paling manis di hidup aku ya, sayang?",
        "Coklat hangat, stroberi, es krim, matcha, atau apa pun yang lagi ayy mau sekarang—ketik aja di bawah ya cantik, langsung aku pesenin sampai depan rumah hari ini juga."
      ]
    },
    {
      id: "kangen",
      userText: "Lagi kangen kamu banget",
      replies: [
        "Jujur aku jauh lebih kangen sama princessskkuuuu… kalau bisa langsung ke tempat kamu sekarang, udah aku peluk lama banget nggak aku lepas-lepas.",
        "Walau lagi jauh, kamu selalu ada di pikiran aku tiap waktu, sayang. Malem ini kita call atau sleep call ya tayangggnyaaa acuuu—biar kamu tetep ngerasa aku di sebelah kamu."
      ]
    },
    {
      id: "bosen",
      userText: "Sepi nih, pengen ditemenin",
      replies: [
        "Sini, kamu nggak pernah sendirian kok sayang—aku selalu mau nemenin ayy selama apa pun kamu butuh.",
        "Mau call diam-diaman sambil rebahan, dengerin aku cerita, atau nobar berdua dari jauh—langsung ketik aja di bawah biar masuk ke WA aku ya, princessskkuuuu. Aku langsung nemenin kamu."
      ]
    }
  ],

  // Pesan tingkat kram (1-5)
  crampLevels: [
    {
      level: 1,
      label: "Masih aman",
      title: "Syukurlah masih agak ringan ya, sayang",
      message: "Tetep jangan kecapekan ya ayy. Rebahan santai aja sambil rangkai buket lily atau main puzzle di ruang Main.",
      tip: "Minum air hangat dikit-dikit biar perutnya tetep nyaman."
    },
    {
      level: 2,
      label: "Nyut-nyutan",
      title: "Udah mulai kerasa ya, ayy?",
      message: "Tinggalin dulu semua yang bikin capek ya sayang. Hari ini waktunya kamu istirahat sama dimanja aja.",
      tip: "Pakai baju yang longgar biar perut nggak ketekan ya, cantik."
    },
    {
      level: 3,
      label: "Lumayan kram",
      title: "Pelan-pelan atur napas bareng aku ya",
      message: "Pasti nggak nyaman banget ya tayangggnyaaa acuuu. Pakai kompres hangat kalau ada, terus ikutin Napas 4·2·6 di samping ya.",
      tip: "Tiduran miring sambil tekuk lutut pelan biasanya bantu bikin perut lebih rileks."
    },
    {
      level: 4,
      label: "Sakit banget",
      title: "Duh, kasihan banget princessskkuuuu",
      message: "Nggak usah mikirin apa-apa dulu ya ayy. Fokus rebahan aja—pencet di bawah kalau mau aku kirimin sesuatu atau temenin call.",
      tip: "Tempelin kompres hangat terus tarik napas pelan 4 detik, buang 6 detik."
    },
    {
      level: 5,
      label: "Melilit parah",
      title: "Andai aku bisa langsung peluk kamu sekarang",
      message: "Minum pereda nyeri yang biasa cocok buat kamu ya sayang, terus merem pelan-pelan. Panggil aku kapan aja kalau mau ditemenin call walau cuma diam-diaman.",
      tip: "Walau jauh, kamu nggak sendirian kok—aku selalu ada buat kamu, ayy."
    }
  ],

  hugCompleteTitle: "Pelukan hangat dari jauh buat tayangggnyaaa acuuu",
  hugCompleteMessage:
    "Rasain hangatnya dari jauh dulu ya, sayang. Nanti pas kita ketemu, aku bayar lunas pelukannya beneran buat princessskkuuuu—lama, nggak dilepas cepet-cepet.",

  // 6 Pilihan Pesan Manja 1-tap ke WhatsApp (100% LDR & Natural)
  careRequests: [
    { id: "coklat", label: "Kirimin coklat / matcha", waText: "lagi pengen coklat hangat atau minuman manis nih, kirimin dong ayy" },
    { id: "makan", label: "Kirimin makanan favorit", waText: "lagi pengen makanan favorit nih ayy, perutnya butuh yang hangat dan enak" },
    { id: "call", label: "Ajak call / sleep call", waText: "mau ditemenin call sebentar, diam-diaman sambil rebahan aja juga gapapa" },
    { id: "vn", label: "Kirim VN & dengerin cerita", waText: "pengen dikirimin VN lembut atau cerita sebentar soal perut yang lagi sakit hari ini" },
    { id: "obat", label: "Kirimin koyo / pereda nyeri", waText: "perutnya lagi kram banget ayy, boleh tolong kirimin koyo hangat atau pereda nyeri ya" },
    { id: "kangen", label: "Lagi kangen, nobar yuk", waText: "lagi kangen kamu banget nih, pengen nobar berdua dari jauh atau ngobrol pelan aja" }
  ]
};
