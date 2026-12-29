#set page(paper: "a4", margin: (left: 4cm, right: 2.8cm, top: 3cm, bottom: 3cm), numbering: "1", number-align: center)
#set text(font: ("Times New Roman", "FreeSerif"), size: 12pt, lang: "en", hyphenate: true)
#set par(justify: true, first-line-indent: (amount: 1cm, all: true), leading: 1.0em, spacing: 1.2em)

#let chapter-heading(num, title) = block(above: 0pt, below: 2.92em, width: 100%, align(center)[
  #set par(justify: false, first-line-indent: 0pt, leading: 1.32em, spacing: 0em)
  #text(size: 16pt, weight: "bold", num) \
  #text(size: 16pt, weight: "bold", title)
])
#let chapter-heading-tight(num, title) = block(above: 0pt, below: 2.51em, width: 100%, align(center)[
  #set par(justify: false, first-line-indent: 0pt, leading: 1.32em, spacing: 0em)
  #text(size: 16pt, weight: "bold", num) \
  #text(size: 16pt, weight: "bold", title)
])
#let plain-heading(title) = block(above: 0pt, below: 3.8em, width: 100%, align(center, text(size: 16pt, weight: "bold", title)))
#let front-heading(body) = block(above: 0pt, below: 2em, width: 100%, align(center, {
  set par(justify: false, first-line-indent: 0pt)
  set text(hyphenate: false)
  text(size: 16pt, weight: "bold", body)
}))
#let cover-label(body) = block(above: 0pt, below: 0pt, width: 100%, align(center, {
  set par(justify: false, first-line-indent: 0pt, leading: 1.0em)
  set text(hyphenate: false)
  text(size: 14pt, weight: "bold", body)
}))
#let cover-title(body) = block(above: 0pt, below: 0pt, width: 100%, align(center, {
  set par(justify: false, first-line-indent: 0pt, leading: 1.0em)
  set text(hyphenate: false)
  text(size: 14pt, weight: "bold", body)
}))
#let cover-author(body) = block(above: 0pt, below: 0pt, width: 100%, align(center, {
  set par(justify: false, first-line-indent: 0pt, leading: 1.0em)
  set text(hyphenate: false)
  text(size: 12pt, weight: "bold", body)
}))
#let cover-line(body) = block(above: 0pt, below: 0pt, width: 100%, align(center, {
  set par(justify: false, first-line-indent: 0pt, leading: 1.0em)
  set text(hyphenate: false)
  text(size: 12pt, body)
}))
#let cover-affiliation(body) = block(above: 0pt, below: 0pt, width: 100%, align(center, {
  set par(justify: false, first-line-indent: 0pt, leading: 1.0em)
  set text(hyphenate: false)
  text(size: 14pt, weight: "bold", body)
}))
#let section-heading(num, title) = block(above: 1.2em, below: 0.62em, sticky: true, width: 100%, grid(columns: (1cm, 1fr), text(weight: "bold", num), text(weight: "bold", title)))
#let section-heading-top(num, title) = block(above: 0.79em, below: 0.62em, sticky: true, width: 100%, grid(columns: (1cm, 1fr), text(weight: "bold", num), text(weight: "bold", title)))
#let subsection-heading(body) = block(above: 1.44em, below: 0.75em, sticky: true, width: 100%, text(weight: "bold", body))
#let table-caption(body) = block(above: 1.2em, below: 0.875em, sticky: true, width: 100%, align(center, text(size: 12pt, body)))
#let figure-wrap(body, caption) = block(above: 0.6em, below: 0.75em, width: 100%, breakable: false, sticky: true, {
  align(center, body)
  v(0.25em)
  align(center, text(size: 12pt, caption))
})
#let figure-placeholder(path) = rect(width: 82%, height: 5cm, stroke: 0.5pt + luma(160), fill: luma(245), radius: 2pt, align(center + horizon, text(size: 10pt, fill: luma(110))[Figure placeholder: #path]))
#let bib-entry(body) = block(above: 1.2em, below: 1.2em, width: 100%, par(justify: true, first-line-indent: 0pt, hanging-indent: 0.635cm, body))
#let formula(body) = block(above: 1.2em, below: 1.2em, width: 100%, align(center, {
  set par(justify: false, first-line-indent: 0pt)
  set text(hyphenate: false)
  body
}))


#chapter-heading-tight([BAB 3.], [METODOLOGI PENELITIAN])
#section-heading-top([3.1.], [Jenis dan Desain Penelitian])
Penelitian ini menggunakan pendekatan kuantitatif dengan desain kuasi-eksperimen _nonequivalent control group design_ yang dilengkapi pretest, posttest, dan delayed posttest. Dua kelas utuh (_intact classes_) dipakai karena jadwal sekolah tidak memungkinkan pengacakan individu. Kelas dipilih secara purposif, sedangkan penugasan kondisi ke kelas dilakukan dengan undian. Desain ini mengikuti logika perbandingan kelompok tidak setara: pretest dipakai untuk memeriksa kesetaraan awal dan, bila diperlukan, mengoreksi perbedaan kemampuan awal melalui analisis kovarians (Cohen et al., 2018; Creswell dan Creswell, 2018).

Studi segmentasi Kit-Build sebelumnya oleh Ridwan et al. (2026) membandingkan rekonstruksi per segmen paragraf dengan rekonstruksi peta utuh pada 53 siswa SMP dan menemukan map score, waktu pengerjaan, serta indeks efisiensi yang lebih baik pada kelompok tersegmentasi, tetapi belum mengukur hasil belajar membaca melalui posttest. Penelitian ini memperluas desain tersebut dengan membandingkan dua model segmentasi pada goal map yang sama dan menambahkan pretest, posttest, serta delayed posttest.

Skema desain penelitian dirangkum pada Tabel 3.1. Kedua kelompok menerima pretest yang sama, perlakuan yang berbeda hanya pada model segmentasi, lalu posttest dan delayed posttest yang sama. Kelompok control bekerja dengan Segmentasi Topik yang bersifat _disjoint_, sedangkan kelompok experiment bekerja dengan Segmentasi Kedalaman yang bersifat kumulatif.

#table-caption([Tabel~3.1:~Skema desain penelitian])
#block(breakable: false, text(size: 10pt, table(
  columns: (18.50fr, 13.00fr, 36.00fr, 14.00fr, 22.00fr),
  stroke: none,
  inset: (x: 4pt, y: 3pt),
  align: (left, center, left, center, center),
  table.hline(stroke: 0.8pt),
  table.header([#set par(justify: false, first-line-indent: 0pt)
*Kelompok*], [#set par(justify: false, first-line-indent: 0pt)
*Pretest*], [#set par(justify: false, first-line-indent: 0pt)
*Perlakuan*], [#set par(justify: false, first-line-indent: 0pt)
*Posttest*], [#set par(justify: false, first-line-indent: 0pt)
*Delayed posttest*]),
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Control (kelas 1)], [#set par(justify: false, first-line-indent: 0pt)
O1], [#set par(justify: false, first-line-indent: 0pt)
Perlakuan T: Segmentasi Topik _disjoint_ (P1–P4)], [#set par(justify: false, first-line-indent: 0pt)
O2], [#set par(justify: false, first-line-indent: 0pt)
O3],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Experiment (kelas 2)], [#set par(justify: false, first-line-indent: 0pt)
O1], [#set par(justify: false, first-line-indent: 0pt)
Perlakuan D: Segmentasi Kedalaman kumulatif (D1–D4)], [#set par(justify: false, first-line-indent: 0pt)
O2], [#set par(justify: false, first-line-indent: 0pt)
O3],
  table.hline(stroke: 0.8pt),
)))
#v(0.6em)
Perlakuan yang dibandingkan adalah *model segmentasi*, bukan satu variabel yang terisolasi. Konfigurasi Segmentasi Topik dan Segmentasi Kedalaman berbeda pada basis pemotongan sekaligus pada sifat segmen: Segmentasi Topik membagi peta menjadi potongan yang tidak saling tumpang tindih, sedangkan Segmentasi Kedalaman membentuk lapisan yang terus tumbuh. Karena kedua ciri itu melekat pada model, penelitian ini tidak mengklaim memisahkan kontribusi basis pemotongan dari kontribusi sifat _disjoint_ atau kumulatif. Efek yang diestimasi adalah efek model secara keseluruhan, dan batasan ini dinyatakan kembali pada Subbab 3.11.

Kontrol dilakukan dengan menyamakan materi bacaan, goal map, komposisi kit, batas waktu, antarmuka kanvas, bentuk bingkai dan warna segmen, mekanisme diagnosis, serta form tes dan kuesioner. Kedua kelompok juga menerima instruksi tertulis dan lisan yang sama dari peneliti. Perbedaan yang tersisa adalah konfigurasi segmentasi yang ditampilkan dan konsekuensi kognitifnya, yaitu cara siswa memecah peta menjadi bagian yang dapat dikerjakan.

Variabel dependen penelitian ini adalah hasil belajar pada posttest, skor delayed posttest, map score hasil diagnosis otomatis, waktu rekonstruksi, serta persepsi kegunaan dan kemudahan penggunaan. Kemampuan awal diukur melalui pretest dan dipakai sebagai kovariat. Hipotesis H1 sampai H4 diuji sesuai rumusan pada Subbab 2.5; H1 mencakup posttest dan delayed posttest, H2 map score, H3 waktu rekonstruksi, dan H4 persepsi TAM. Secara eksplisit, H1 menjawab rumusan masalah 1, H2 rumusan masalah 2, H3 rumusan masalah 3, dan H4 rumusan masalah 4 pada Subbab 1.2. Karena perlakuan bersifat model-level, pengujian ini membandingkan dua model segmentasi utuh dan tidak memisahkan pengaruh basis pemotongan dari pengaruh sifat keanggotaan segmen (Subbab 1.3 butir 3).

Unit analisis data adalah siswa, sedangkan perlakuan diberikan pada tingkat kelas. Karena hanya ada satu kelas per kondisi, efek kelas tidak dapat dipisahkan sepenuhnya dari efek perlakuan. Undian penugasan kelas dan kontrol pretest mengurangi, tetapi tidak menghilangkan, ancaman ini. Oleh sebab itu, hasil penelitian ditafsirkan sebagai perbandingan dua model pada konteks kelas yang diuji, bukan sebagai generalisasi kausal ke seluruh populasi siswa.

#section-heading([3.2.], [Waktu dan Tempat Penelitian])
Penelitian direncanakan berlangsung sekitar empat pekan pada semester genap. Pekan pertama dipakai untuk memantapkan desain, instrumen, dan materi; pekan kedua untuk finalisasi platform, validasi ahli, dan uji coba instrumen; pekan ketiga untuk revisi, seleksi peserta, dan pelaksanaan sesi pertama; pekan keempat untuk delayed posttest, ekstraksi data, dan analisis awal. Rincian jadwal disajikan pada Subbab 3.12.

Sesi pertama dilaksanakan di laboratorium komputer sekolah mitra. Setiap siswa menggunakan satu komputer atau laptop dengan peramban web dan akun LearnMap yang telah ditautkan ke cohort kelasnya. Platform berbasis web sehingga tidak memerlukan instalasi perangkat lunak khusus. Peneliti memandu jalannya sesi, sedangkan guru mata pelajaran mengawasi dan tidak memberikan bantuan materi selama tes berlangsung.

Delayed posttest dilaksanakan di laboratorium yang sama, tujuh hari setelah sesi pertama, dengan pengawasan guru. Pelaksanaan di lokasi yang sama dipilih agar kondisi perangkat, suasana, dan pengawasan mendekati sesi pertama. Siswa yang berhalangan dapat mengikuti sesi susulan dalam waktu paling lambat 48 jam; waktu, alasan, dan selisih jeda dicatat sebagai variabel pemeriksaan. Jika jeda aktual jauh melewati tujuh hari, data diberi tanda dan dianalisis sebagai analisis sensitivitas.

#section-heading([3.3.], [Populasi dan Sampel])
Populasi target penelitian adalah siswa pada jenjang sekolah menengah di sekolah mitra yang sedang menempuh materi ekosistem, khususnya subbab rantai makanan. Populasi terjangkau adalah siswa pada dua kelas paralel di sekolah mitra yang bersedia mengikuti penelitian dan memiliki laboratorium komputer yang memadai. Pemilihan sekolah dan kelas dilakukan secara purposif dengan pertimbangan kesesuaian materi, izin sekolah, jadwal, dan ketersediaan perangkat. Karena itu, penelitian ini tidak menggunakan probability sampling dan hasilnya tidak dimaksudkan untuk digeneralisasi ke seluruh siswa Indonesia.

Sampel penelitian berjumlah sekitar 60 siswa, dengan sekitar 30 siswa per kelompok. Kedua kelas utuh dipakai sebagai cohort: satu kelas menjadi kelompok control (Segmentasi Topik) dan satu kelas menjadi kelompok experiment (Segmentasi Kedalaman). Penugasan kondisi ke kelas dilakukan dengan undian yang disaksikan guru, bukan berdasarkan pilihan siswa atau penilaian peneliti. Aplikasi LearnMap tidak melakukan pengacakan kelompok; guru atau admin mengisi _study\_group_ siswa sebelum pretest, dan penelitian menetapkan pemetaan tersebut sejak awal. Dengan cara ini, preferensi siswa dan prasangka peneliti tidak menentukan siapa mendapat perlakuan mana, meskipun kesetaraan kelas tetap diperiksa melalui pretest. Setelah pretest pertama dikirim, kelompok, konfigurasi, dan formulir siswa direkam pada tabel _study\_participants_, sehingga perubahan profil kelompok setelahnya tidak mengubah data penelitian.

Dengan taraf signifikansi 0,05 dua sisi dan kekuatan statistik 0,80, 30 siswa per kelompok cukup untuk mendeteksi perbedaan berukuran sedang-besar sekitar _d_ = 0,74 pada uji beda dua kelompok (Faul et al., 2007). Ukuran ini sebanding dengan studi segmentasi Kit-Build sebelumnya yang melibatkan 53 siswa SMP (Ridwan et al., 2026) dan memberi ruang untuk pemeriksaan atrisi. Analisis kovarians dengan pretest yang berkorelasi sedang umumnya memberikan kekuatan statistik lebih tinggi karena varians skor yang disebabkan kemampuan awal dikurangi. Jika jumlah siswa yang datanya valid lebih kecil dari target, kekuatan statistik yang tercapai dilaporkan dan temuan diperlakukan secara lebih eksploratif.

Kriteria inklusi adalah siswa terdaftar di salah satu kelas terpilih, hadir pada sesi pertama, menyelesaikan pretest, mengirim learner map, dan mengerjakan posttest. Kriteria eksklusi adalah siswa yang tidak menyelesaikan komponen inti tersebut, siswa dengan akun ganda, atau siswa yang mengalami gangguan teknis sehingga submit tidak tercatat. Siswa yang tidak hadir pada sesi pertama dapat mengikuti sesi susulan bila memungkinkan; data yang tetap tidak lengkap dikeluarkan dari analisis utama dan jumlahnya dilaporkan. Untuk delayed posttest, siswa yang tidak hadir tetap dimasukkan ke analisis posttest, tetapi dikeluarkan dari analisis retensi; perbandingan karakteristik siswa yang lengkap dan tidak lengkap dilaporkan untuk menilai potensi bias atrisi.

Sebelum pelaksanaan pada sampel sesungguhnya, alur platform diuji secara internal dengan data seed Rantai Makanan. Seed tersebut memuat goal map 13 konsep dan 14 proposisi, dua konfigurasi segmentasi dengan empat segmen masing-masing (Segmentasi Topik yang _disjoint_ dan Segmentasi Kedalaman yang kumulatif), lima form (pretest, posttest, delayed posttest, kuesioner persepsi, dan TAM), serta dua cohort uji dengan akun siswa yang ditautkan. Pemetaan seed terbaru menetapkan control ke Segmentasi Topik dan experiment ke Segmentasi Kedalaman. Pengujian ini memeriksa gerbang pretest, pemetaan kelompok tanpa pemilih konfigurasi, diagnosis proposisi, pencatatan aktivitas segmen, penguncian setelah pretest pertama, dan ekspor data. Data seed adalah kit uji alur, bukan data penelitian, dan tidak dianalisis sebagai temuan.

Uji coba instrumen dilakukan pada kelompok kecil di luar sampel, sekitar 10–15 siswa dari kelas lain atau tahun ajaran sebelumnya. Uji coba dipakai untuk memeriksa keterbacaan butir, waktu pengerjaan, dan analisis butir awal. Siswa pada uji coba tidak dimasukkan ke dalam sampel penelitian. Di samping itu, checklist pilot penelitian menyarankan pilot teknis dengan 2–4 siswa (minimal satu siswa per kelompok) untuk memastikan alur, instruksi, penguncian, dan data pada Sheet Analytics serta ekspor berjalan benar sebelum pengambilan data sebenarnya dimulai dengan assignment baru. Setiap siswa pada eksperimen utama hanya mengerjakan satu konfigurasi segmentasi sesuai kelasnya; tidak ada siswa yang mencoba kedua model. Pemisahan ini mencegah efek latihan silang dan menjaga agar pengalaman satu model tidak mencemari pengalaman model lainnya.

#section-heading([3.4.], [Variabel dan Definisi Operasional])
Variabel penelitian terdiri dari variabel independen, variabel dependen, kovariat, dan variabel pemeriksaan proses. Definisi operasional dirangkum pada Tabel 3.2. Skor tes dan map score dinyatakan dalam skala 0–100; waktu dinyatakan dalam detik; skor TAM dan kuesioner persepsi menggunakan skala Likert 1–5.

#table-caption([Tabel~3.2:~Definisi operasional variabel])
#block(breakable: false, text(size: 10pt, table(
  columns: (18.36fr, 11.00fr, 36.00fr, 11.00fr),
  stroke: none,
  inset: (x: 4pt, y: 3pt),
  align: (left, left, left, left),
  table.hline(stroke: 0.8pt),
  table.header([#set par(justify: false, first-line-indent: 0pt)
*Variabel*], [#set par(justify: false, first-line-indent: 0pt)
*Jenis*], [#set par(justify: false, first-line-indent: 0pt)
*Definisi operasional*], [#set par(justify: false, first-line-indent: 0pt)
*Skala*]),
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Model segmentasi], [#set par(justify: false, first-line-indent: 0pt)
Independen], [#set par(justify: false, first-line-indent: 0pt)
Segmentasi Topik _disjoint_ (P1–P4) versus Segmentasi Kedalaman kumulatif (D1–D4); goal map 13 konsep/14 proposisi.], [#set par(justify: false, first-line-indent: 0pt)
Nominal],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Hasil belajar posttest], [#set par(justify: false, first-line-indent: 0pt)
Dependen], [#set par(justify: false, first-line-indent: 0pt)
Skor 5 butir pilihan ganda (0–100), dinilai otomatis.], [#set par(justify: false, first-line-indent: 0pt)
Rasio],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Retensi], [#set par(justify: false, first-line-indent: 0pt)
Dependen], [#set par(justify: false, first-line-indent: 0pt)
Skor delayed posttest 5 butir setelah tujuh hari (0–100).], [#set par(justify: false, first-line-indent: 0pt)
Rasio],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Map score], [#set par(justify: false, first-line-indent: 0pt)
Dependen], [#set par(justify: false, first-line-indent: 0pt)
Proposisi benar dibagi 14, dikali 100; cocok bila sumber, label, dan tujuan sesuai.], [#set par(justify: false, first-line-indent: 0pt)
Rasio],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Waktu rekonstruksi], [#set par(justify: false, first-line-indent: 0pt)
Dependen], [#set par(justify: false, first-line-indent: 0pt)
Waktu submit dikurangi interaksi pertama di kanvas (detik); tanpa waktu baca dan tes.], [#set par(justify: false, first-line-indent: 0pt)
Rasio],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Persepsi kegunaan (PU)], [#set par(justify: false, first-line-indent: 0pt)
Dependen], [#set par(justify: false, first-line-indent: 0pt)
Median atau rata-rata 3 butir TAM, skala Likert 1–5.], [#set par(justify: false, first-line-indent: 0pt)
Ordinal],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Persepsi kemudahan penggunaan (PEoU)], [#set par(justify: false, first-line-indent: 0pt)
Dependen], [#set par(justify: false, first-line-indent: 0pt)
Median atau rata-rata 3 butir TAM, skala Likert 1–5.], [#set par(justify: false, first-line-indent: 0pt)
Ordinal],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Persepsi segmentasi], [#set par(justify: false, first-line-indent: 0pt)
Pelengkap], [#set par(justify: false, first-line-indent: 0pt)
7 butir Likert dan 1 pertanyaan terbuka.], [#set par(justify: false, first-line-indent: 0pt)
Ordinal dan teks],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Kemampuan awal], [#set par(justify: false, first-line-indent: 0pt)
Kovariat], [#set par(justify: false, first-line-indent: 0pt)
Skor pretest 5 butir (0–100).], [#set par(justify: false, first-line-indent: 0pt)
Rasio],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Kepatuhan manipulasi], [#set par(justify: false, first-line-indent: 0pt)
Pemeriksaan proses], [#set par(justify: false, first-line-indent: 0pt)
_Pinned_ sesuai cohort; segmen dikunjungi (0–4); waktu segmen (detik).], [#set par(justify: false, first-line-indent: 0pt)
Hitungan dan rasio],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Kelengkapan peserta], [#set par(justify: false, first-line-indent: 0pt)
Pemeriksaan proses], [#set par(justify: false, first-line-indent: 0pt)
Status _complete_, _incomplete_, _not\_started_, atau _possible\_dropout_; token _missing\_pre\_test_, _missing\_map_, _missing\_post\_test_, _missing\_delayed\_test_.], [#set par(justify: false, first-line-indent: 0pt)
Nominal],
  table.hline(stroke: 0.8pt),
)))
#v(0.6em)
Map score dihitung dari proporsi proposisi goal yang berhasil direkonstruksi. Proposisi dinilai benar bila pasangan konsep sumber dan tujuan serta label relasinya sesuai dengan goal map. Map score telah dipakai sebagai ukuran kualitas rekonstruksi pada studi Kit-Build sebelumnya (Hirashima et al., 2015; Ridwan et al., 2026). Proposisi berlebih tidak menambah maupun mengurangi map score, tetapi jumlahnya dilaporkan terpisah sebagai indikator kesalahpahaman. Dengan demikian, map score mengukur kelengkapan rekonstruksi terhadap struktur goal, sedangkan _correct_, _missing_, dan _excessive_ memberi gambaran diagnosis yang lebih rinci. Rincian correct, missing, dan excessive dilaporkan per kelompok dan per segmen melalui verdict per segmen pada Analyzer sebagai diagnosis deskriptif; rincian tersebut tidak diuji sebagai hipotesis terpisah agar tidak menggandakan pengujian terhadap konstruk yang sama dengan map score.

Waktu rekonstruksi mengukur efisiensi aktivitas kanvas, bukan total waktu sesi. Platform mencatat waktu interaksi pertama dan waktu pengiriman; selisihnya menjadi durasi rekonstruksi. Waktu membaca materi, pretest, posttest, dan kuesioner tidak dimasukkan karena berada di luar kanvas. Untuk kelompok Segmentasi Kedalaman, waktu yang dihabiskan untuk meninjau lapisan sebelumnya tetap dihitung karena merupakan bagian dari perlakuan kumulatif. Sebagai metrik turunan, indeks efisiensi menggabungkan z-score map score dan z-score waktu rekonstruksi mengikuti Paas dan Van Merriënboer (1993); indeks ini dilaporkan deskriptif dan tidak menggantikan H2 atau H3.

Skor TAM diperlakukan sebagai data ordinal. Rata-rata dan median dilaporkan sebagai ringkasan deskriptif, sedangkan uji utama menggunakan prosedur nonparametrik bila distribusi skor tidak memenuhi asumsi normalitas. Perlakuan statistik ini dipilih karena skala Likert 1–5 memiliki lima kategori terbatas dan jumlah sampel per kelompok relatif kecil. Kuesioner persepsi tujuh butir dan pertanyaan terbuka dianalisis secara deskriptif untuk memberi konteks pada hasil TAM, bukan sebagai hipotesis tambahan. Butir beban kognitif pada kuesioner persepsi merupakan indikator persepsi, bukan ukuran beban kognitif tervalidasi; klaim tentang beban kognitif karena itu dibatasi pada indikator tersebut dan metrik proses.

Kelengkapan peserta dipakai sebagai pemeriksaan kualitas data. Peserta dinyatakan _complete_ hanya bila pretest, learner map final (bukan draf), posttest, dan delayed posttest (bila form delayed ditautkan) tersedia. Peserta yang hanya mengerjakan pretest tetap muncul dalam data dengan skor pretest dan status tidak lengkap; draf tidak dihitung sebagai skor final. Status _possible\_dropout_ hanya diberikan setelah tanggal jatuh tempo terlewati dan tidak menyimpulkan pengunduran diri secara otomatis.

#section-heading([3.5.], [Sumber Data dan Teknik Pengumpulan Data])
Data penelitian dikumpulkan melalui tiga jalur yang saling melengkapi. Jalur pertama adalah ekspor analitik LearnMap yang memuat satu baris per peserta per attempt. Sheet Analytics dan Static Analyzer menyajikan kolom Student Name, Student ID, Email, Study Group, Condition, Configuration, Config Selection, Config Chosen At, Attempt, Status, Participant Completeness, Submitted At, Attempt ID, Map Score, Correct, Missing, Excessive, Total Goal Propositions, Build Duration, Segment Visits, Segment Time, Pre-Test, Post-Test, Delayed Test beserta skor dan durasinya, Delta Pre→Post, Questionnaire Mean, TAM Mean, TAM PU Mean, TAM PEoU Mean, serta Notes. Data ini menjadi sumber utama untuk H1 pada posttest, H2, H3, dan pemeriksaan manipulasi.

Ekspor *Export Pre/Post Gain* pada toolbar Static Analyzer menghasilkan satu baris per siswa dengan kolom UserID, StudentID, UserName, UserEmail, AssignmentTitle, StudyGroup, Segmentation, Status, Attempts, FinalMapScore, PreTestRaw, PreTestTotal, PreTestScore, PostTestRaw, PostTestTotal, PostTestScore, Gain, NormalizedGain, DelayedPostTestScore, DelayedGain, ParticipantCompleteness, SegmentConfigID, DelayedPostTestRaw, dan DelayedPostTestTotal. Gain dihitung sebagai posttest dikurangi pretest, sedangkan NormalizedGain memakai rumus Hake (post − pre) / (100 − pre) dan dikosongkan bila pretest bernilai 100. FinalMapScore diambil dari attempt terakhir yang dikirim; draf tidak dihitung, siswa yang belum mulai tetap muncul dengan status _not\_started_, dan siswa yang hanya mengerjakan pretest tetap membawa skor pretest-nya. Tombol Export Pre/Post Gain ditunjukkan pada Gambar 3.2.

Ekspor *Export Anonymous Dataset* pada Research Dashboard dan toolbar Analytics menghasilkan satu baris per peserta dengan kode berurutan P001, P002, dan seterusnya tanpa nama, email, student ID, maupun user ID. Kolomnya mencakup ParticipantCode, AssignmentTitle, StudyGroup, Segmentation, Status, Attempts, FinalMapScore, MapCorrect, MapMissing, MapExcessive, TotalGoalPropositions, MapBuildDurationSeconds, SegmentsVisited, SegmentTimeSeconds, PreTestRaw, PreTestTotal, PreTestScore, PreTestDurationSeconds, PostTestRaw, PostTestTotal, PostTestScore, PostTestDurationSeconds, DelayedPostTestRaw, DelayedPostTestTotal, DelayedPostTestScore, DelayedPostTestDurationSeconds, Gain, NormalizedGain, DelayedGain, ParticipantCompleteness, QuestionnaireMean, TAMMean, TAMPuMean, dan TAMPeouMean. Baris diurutkan menurut kelompok, segmentasi, kelengkapan, lalu ID internal yang tidak ikut diekspor. Tampilan Sheet Analytics dengan status kelengkapan peserta ditunjukkan pada Gambar 3.1.

Jalur kedua adalah ekspor hasil tiap form pada halaman Forms \> Results untuk delayed posttest, kuesioner persepsi, dan TAM. Ekspor ini memuat Student ID, Assignment ID, Study Group, Condition, Segmentation, skor, dan jawaban yang dapat dibaca. Respons form menyimpan assignment yang memiliki form tersebut; respons lama hanya diatribusikan bila form dimiliki satu assignment, dan form penelitian tidak dapat dipakai bersama antarassignment. Ketiga berkas digabungkan dengan UserID atau email yang sama, lalu identitas diubah menjadi kode anonim sebelum analisis. Penggabungan dilakukan dengan skrip yang disimpan bersama dataset agar dapat direproduksi.

Jalur ketiga adalah log aktivitas segmen yang direkam platform ketika siswa membuka segmen dan menghabiskan waktu di dalamnya. Log ini diringkas menjadi jumlah segmen yang dikunjungi dan total waktu aktivitas segmen pada Sheet Analytics dan ekspor. Log dipakai sebagai pemeriksaan manipulasi, bukan sebagai variabel dependen utama. Jika siswa tidak membuka seluruh segmen atau konfigurasi yang tercatat tidak sesuai dengan kelompoknya, kasus tersebut ditandai dan dianalisis secara terpisah. Di luar ketiga jalur ekspor tersebut, tampilan Analyzer menyediakan verdict per segmen sebagai ringkasan diagnosis proposisi baru pada setiap segmen; verdict ini dipakai sebagai informasi diagnostik deskriptif dan tidak menggantikan metrik ekspor.

Seluruh data kuantitatif diekspor dalam format CSV dan diolah tanpa entri ulang. Tanggal ekspor, versi platform, dan nama konfigurasi dicatat untuk menjaga ketertelusuran. Data mentah disimpan dalam folder terkunci; hanya peneliti yang dapat mengakses kunci identitas. Data yang dilaporkan dalam naskah berupa statistik agregat, tabel tanpa nama, dan kutipan jawaban terbuka yang telah dianonimkan.

Data kualitatif berasal dari satu pertanyaan terbuka pada kuesioner persepsi. Pertanyaan tersebut meminta siswa menjelaskan apakah pembagian peta per segmen membantu belajar rantai makanan dan mengapa. Jawaban disalin verbatim ke dalam tabel kerja, lalu diberi kode awal, dikelompokkan menjadi tema, dan diperiksa kembali terhadap kutipan aslinya. Analisis tematik dilakukan dengan prosedur Braun dan Clarke (2006): membiasakan diri dengan data, memberi kode awal, mencari tema, meninjau tema, mendefinisikan tema, dan menuliskan hasil. Kutipan dipilih untuk mengilustrasikan tema, bukan untuk menggeneralisasi.

#figure-wrap(image("figures/fig-learnmap-sheet-analytics.jpg", width: 82%), [Gambar~3.1:~Halaman Sheet Analytics LearnMap dengan baris per peserta])
#figure-wrap(image("figures/fig-learnmap-export-prepost-gain.jpg", width: 82%), [Gambar~3.2:~Tombol Export Pre/Post Gain pada halaman Analytics])
#section-heading([3.6.], [Instrumen Penelitian])
Instrumen pertama adalah tes pemahaman rantai makanan yang terdiri dari tiga form pilihan ganda, yaitu pretest, posttest, dan delayed posttest. Setiap form berisi lima butir dengan empat pilihan jawaban dan satu jawaban benar. Ketiga form disusun paralel: pola level kognitifnya sama, tetapi butirnya berbeda untuk mengurangi efek pengulangan. Skor setiap form dihitung dari jumlah jawaban benar dibagi lima, dikalikan 100; jawaban salah tidak diberi nilai negatif. Waktu pengerjaan setiap form adalah 10 menit. Kisi-kisi tes disajikan pada Tabel 3.3.

#table-caption([Tabel~3.3:~Kisi-kisi instrumen tes])
#block(breakable: false, text(size: 10pt, table(
  columns: (26.00fr, 27.00fr, 36.00fr, 23.67fr),
  stroke: none,
  inset: (x: 4pt, y: 3pt),
  align: (left, left, left, left),
  table.hline(stroke: 0.8pt),
  table.header([#set par(justify: false, first-line-indent: 0pt)
*Level kognitif Bloom*], [#set par(justify: false, first-line-indent: 0pt)
*Jumlah butir per form*], [#set par(justify: false, first-line-indent: 0pt)
*Indikator*], [#set par(justify: false, first-line-indent: 0pt)
*Fokus butir*]),
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Mengingat], [#set par(justify: false, first-line-indent: 0pt)
1], [#set par(justify: false, first-line-indent: 0pt)
Mengenali komponen dan peran dalam rantai makanan], [#set par(justify: false, first-line-indent: 0pt)
Produsen, konsumen, pengurai],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Memahami], [#set par(justify: false, first-line-indent: 0pt)
1], [#set par(justify: false, first-line-indent: 0pt)
Menjelaskan alur energi dan tingkat trofik], [#set par(justify: false, first-line-indent: 0pt)
Arah perpindahan energi],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Menerapkan], [#set par(justify: false, first-line-indent: 0pt)
1], [#set par(justify: false, first-line-indent: 0pt)
Menerapkan konsep pada situasi baru], [#set par(justify: false, first-line-indent: 0pt)
Akibat hilangnya satu komponen],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Menganalisis], [#set par(justify: false, first-line-indent: 0pt)
1], [#set par(justify: false, first-line-indent: 0pt)
Menganalisis hubungan langsung dan tidak langsung], [#set par(justify: false, first-line-indent: 0pt)
Perubahan populasi pada skenario],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Mengevaluasi], [#set par(justify: false, first-line-indent: 0pt)
1], [#set par(justify: false, first-line-indent: 0pt)
Menilai argumen tentang keseimbangan ekosistem], [#set par(justify: false, first-line-indent: 0pt)
Kesesuaian klaim dengan bukti],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
*Total*], [#set par(justify: false, first-line-indent: 0pt)
*5*], [], [],
  table.hline(stroke: 0.8pt),
)))
#v(0.6em)
Validitas isi diperiksa oleh dua guru Biologi dan dosen pembimbing. Guru menilai kesesuaian butir dengan materi rantai makanan, kejelasan rumusan, dan kunci jawaban; dosen pembimbing menilai kesesuaian butir dengan level kognitif dan tujuan penelitian. Butir yang dinilai kurang relevan atau ambigu direvisi sebelum uji coba. Uji coba pada 10–15 siswa di luar sampel dipakai untuk menghitung tingkat kesukaran, daya pembeda, dan reliabilitas. Tingkat kesukaran diharapkan berada pada rentang 0,30–0,70; butir yang terlalu mudah atau terlalu sukar ditinjau kembali. Reliabilitas tes diestimasi dengan KR-20, sedangkan reliabilitas TAM diestimasi dengan Cronbach's alpha (Cronbach, 1951). Nilai reliabilitas dilaporkan apa adanya; bila rendah, hasil analisis butir dibahas dan tafsir skor dibatasi.

Instrumen kedua adalah kuesioner TAM yang diadaptasi dari Davis (1989). Kuesioner berisi enam butir Likert 1–5, terdiri dari tiga butir _perceived usefulness_ (PU) dan tiga butir _perceived ease of use_ (PEoU). Keseimbangan tiga dan tiga dipilih agar kedua konstruk terwakili secara proporsional. Butir PU menanyakan manfaat Kit-Build bagi pemahaman bacaan, pemahaman struktur konsep, dan kegunaan umum; butir PEoU menanyakan kemudahan penggunaan, kejelasan antarmuka, dan kemudahan menghubungkan konsep. Kuesioner diterjemahkan ke bahasa Indonesia, disesuaikan dengan konteks siswa, lalu diperiksa oleh ahli sebelum uji coba. Cronbach's alpha dihitung per konstruk; nilai 0,70 dipakai sebagai acuan awal, tetapi nilai yang lebih rendah dilaporkan dan ditafsirkan dengan hati-hati. Ekspor aplikasi memisahkan TAM menjadi rata-rata PU dan PEoU (TAMPuMean dan TAMPeouMean).

Instrumen ketiga adalah kuesioner persepsi segmentasi yang berisi tujuh butir Likert dan satu pertanyaan terbuka. Tujuh butir mencakup pemahaman materi, kejelasan arah kerja karena pembagian segmen, kemampuan memprediksi isi segmen berikutnya, manfaat warna segmen, beban kognitif, keinginan menggunakan metode pada materi lain, dan pengalaman keseluruhan. Pertanyaan terbuka meminta siswa menjelaskan alasan jawabannya. Kuesioner ini tidak dijumlahkan menjadi satu skor tunggal karena butirnya mencakup beberapa aspek yang berbeda; analisis dilakukan per butir dan secara tematik untuk jawaban terbuka.

Instrumen keempat adalah goal map Rantai Makanan yang berisi 13 konsep dan 14 proposisi. Goal map telah diperiksa guru Biologi untuk memastikan hubungan antarkonsep sesuai materi. Konfigurasi Segmentasi Topik membagi 13 konsep menjadi empat segmen _disjoint_ dengan 4, 3, 2, dan 4 konsep; konfigurasi Segmentasi Kedalaman membentuk empat lapisan kumulatif dengan 1, 5, 12, dan 13 konsep. D1 hanya memuat konsep akar sehingga tidak memuat proposisi; D1 berfungsi sebagai orientasi awal, bukan segmen yang gagal. Kedua konfigurasi memakai kit yang sama, yaitu 13 konsep dan penghubung relasi yang sama; yang berbeda adalah pengelompokan dan penanda segmennya. Perbedaan desain tersebut tercermin pada koherensi lokal 57% untuk Segmentasi Topik dan 14% untuk Segmentasi Kedalaman, serta ketersediaan proposisi kumulatif 3, 7, 10, 14 dan 0, 4, 13, 14 (Subbab 2.1.5). Perbedaan ini merupakan sifat perlakuan yang diuji, bukan variabel yang dimanipulasi terpisah.

Validasi server LearnMap memeriksa struktur segmentasi penelitian: harus ada tepat satu desain kedalaman yang kumulatif dan satu partisi topik yang berbeda (disjoint atau kumulatif ketat) yang mencakup konsep (simpul teks) yang sama; simpul usang, cakupan tidak lengkap, langkah kosong atau berulang, tumpang tindih sebagian, dan lapisan kedalaman yang tertukar ditolak. Kualitas semantik pembagian topik tetap ditinjau guru dan pembimbing, termasuk apakah setiap kelompok konsep benar-benar merupakan satu topik yang koheren. Hierarki goal map, konsep akar, dan kesesuaian lapisan kedalaman dengan definisi penelitian juga diperiksa secara manual. Konfigurasi yang dipakai dalam penelitian ini adalah Segmentasi Topik yang _disjoint_ (P1–P4) dan Segmentasi Kedalaman yang kumulatif (D1–D4), sesuai desain pada Bab 1 dan Bab 2; perbedaan basis pemotongan sekaligus sifat keanggotaan segmen ini melekat pada model yang dibandingkan dan tidak dipisahkan dalam analisis. Formulir penelitian memiliki aturan integritas: pretest dan posttest harus form yang belum dipakai di assignment lain, audiens form harus mencakup kedua kelompok, dan posttest tidak dapat dikirim sebelum learner map siswa dikirim. Sebelum pengambilan data, instrumen final dibekukan. Butir yang saat ini dimuat pada seed platform adalah kit uji alur untuk memastikan mekanisme form, skoring, dan ekspor berjalan. Butir final yang telah divalidasi ditempatkan pada tiga form dengan pola level kognitif setara dan butir berbeda sebelum eksperimen, dan perubahan butir setelah eksperimen dimulai tidak diperbolehkan. Segmentasi, goal map, dan kit juga dibekukan agar perbedaan hasil dapat diatribusikan pada model segmentasi, bukan pada perubahan materi di tengah penelitian.

#section-heading([3.7.], [Tahapan Penelitian])
Tahapan penelitian mengikuti alur pada Gambar 3.3, mulai dari studi literatur hingga analisis data. Setiap tahap menghasilkan keluaran yang menjadi masukan tahap berikutnya, sehingga keputusan pada tahap berikutnya dapat ditelusuri.

#figure-wrap(image("figures/fig-flowchart-tahapan.png", width: 82%), [Gambar~3.3:~Diagram alir tahapan penelitian])
Gambar 3.3 merangkum alur menjadi tujuh tahap utama; secara rinci, penelitian ini mencakup sepuluh kegiatan. Pertama, studi literatur dan analisis kebutuhan untuk memastikan masalah penelitian, variabel, dan model segmentasi yang diuji. Kedua, perancangan desain eksperimen, instrumen, dan rencana analisis. Ketiga, pengembangan platform LearnMap yang mencakup editor goal map, pembentukan segmen, pembangkitan kit, kanvas rekonstruksi, diagnosis proposisi, form pretest dan posttest, kuesioner, pengelolaan cohort, pemetaan kelompok belajar, penguncian data penelitian, Research Dashboard, serta ekspor data.

Keempat, penyusunan materi Rantai Makanan dan goal map 13 konsep serta 14 proposisi, diikuti pembentukan dua konfigurasi segmentasi dengan empat segmen masing-masing. Kelima, validasi ahli dan uji coba instrumen pada kelompok kecil di luar sampel, termasuk pengujian alur platform dengan data seed. Keenam, revisi instrumen, materi, dan platform berdasarkan catatan validasi dan uji coba. Ketujuh, seleksi peserta, pembagian kelas menjadi cohort control dan experiment, undian penugasan kondisi, penetapan _study\_group_ siswa, serta penyiapan assignment yang dipetakan ke konfigurasi masing-masing kelompok.

Kedelapan, pelaksanaan sesi pertama: pretest, membaca materi, rekonstruksi learner map sesuai konfigurasi, posttest, dan pengisian kuesioner. Kesembilan, pelaksanaan delayed posttest tujuh hari kemudian. Kesepuluh, ekstraksi data dari Sheet Analytics, Export Pre/Post Gain, Export Anonymous Dataset, dan ekspor form, pembersihan data, analisis statistik, analisis tematik jawaban terbuka, dan penarikan kesimpulan. Keluaran tahap kelima dan keenam adalah catatan validasi serta data uji coba; keluaran tahap kesepuluh adalah dataset bersih, tabel hasil, dan interpretasi yang menjawab rumusan masalah.

Sebelum pengambilan data sebenarnya, pilot teknis dijalankan dengan 2–4 siswa (minimal satu siswa per kelompok) pada assignment baru. Pilot memverifikasi bahwa detail assignment menampilkan pemetaan kelompok, tombol Edit Segmentation dan Edit Forms masih aktif sebelum pretest pertama dan nonaktif setelahnya, siswa control hanya melihat konfigurasi Segmentasi Topik, siswa experiment hanya melihat Segmentasi Kedalaman, pengiriman posttest sebelum learner map ditolak, Sheet Analytics memuat satu baris per peserta, ekspor Pre/Post Gain dan Anonymous Dataset sesuai, ekspor anonim tidak memuat identitas langsung, dan perhitungan manual cocok dengan aplikasi. Jika salah satu verifikasi gagal, perbaikan dilakukan dan pilot diulang dengan assignment baru sebelum data penelitian diambil.

#section-heading([3.8.], [Skenario Penelitian])
Skenario penelitian dirancang dalam dua sesi. Sesi pertama berlangsung sekitar 80 menit ditambah waktu cadangan 10 menit; sesi kedua berlangsung sekitar 15 menit. Rincian kegiatan disajikan pada Tabel 3.4.

#table-caption([Tabel~3.4:~Skenario penelitian])
#block(breakable: false, text(size: 10pt, table(
  columns: (10.00fr, 11.00fr, 36.00fr, 12.00fr),
  stroke: none,
  inset: (x: 4pt, y: 3pt),
  align: (center, left, left, left),
  table.hline(stroke: 0.8pt),
  table.header([#set par(justify: false, first-line-indent: 0pt)
*Sesi*], [#set par(justify: false, first-line-indent: 0pt)
*Tahap*], [#set par(justify: false, first-line-indent: 0pt)
*Kegiatan*], [#set par(justify: false, first-line-indent: 0pt)
*Durasi*]),
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
1], [#set par(justify: false, first-line-indent: 0pt)
Pembukaan], [#set par(justify: false, first-line-indent: 0pt)
Penjelasan tujuan, prosedur, etika, login, dan tutorial singkat kanvas], [#set par(justify: false, first-line-indent: 0pt)
10 menit],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
1], [#set par(justify: false, first-line-indent: 0pt)
Pretest], [#set par(justify: false, first-line-indent: 0pt)
Pretest 5 butir melalui modul form; gerbang akses ke kanvas], [#set par(justify: false, first-line-indent: 0pt)
10 menit],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
1], [#set par(justify: false, first-line-indent: 0pt)
Membaca], [#set par(justify: false, first-line-indent: 0pt)
Membaca teks Rantai Makanan pada halaman assignment], [#set par(justify: false, first-line-indent: 0pt)
10 menit],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
1], [#set par(justify: false, first-line-indent: 0pt)
Rekonstruksi], [#set par(justify: false, first-line-indent: 0pt)
Menyusun learner map dengan kit dan segmen sesuai kelompok; satu kali submit], [#set par(justify: false, first-line-indent: 0pt)
30 menit],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
1], [#set par(justify: false, first-line-indent: 0pt)
Posttest], [#set par(justify: false, first-line-indent: 0pt)
Posttest 5 butir melalui modul form; hanya dapat dikirim setelah learner map terkirim], [#set par(justify: false, first-line-indent: 0pt)
10 menit],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
1], [#set par(justify: false, first-line-indent: 0pt)
Kuesioner], [#set par(justify: false, first-line-indent: 0pt)
Kuesioner persepsi 7 butir + 1 pertanyaan terbuka dan TAM 6 butir], [#set par(justify: false, first-line-indent: 0pt)
10 menit],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
2], [#set par(justify: false, first-line-indent: 0pt)
Delayed posttest], [#set par(justify: false, first-line-indent: 0pt)
Tes retensi 5 butir, tujuh hari setelah sesi pertama], [#set par(justify: false, first-line-indent: 0pt)
10 menit],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
2], [#set par(justify: false, first-line-indent: 0pt)
Penutup], [#set par(justify: false, first-line-indent: 0pt)
Penjelasan singkat tujuan penelitian dan ucapan terima kasih], [#set par(justify: false, first-line-indent: 0pt)
5 menit],
  table.hline(stroke: 0.8pt),
)))
#v(0.6em)
Sebelum sesi pertama, peneliti memastikan setiap akun siswa sudah tertaut ke cohort yang benar dan memiliki _study\_group_ yang sesuai. Assignment penelitian dipetakan melalui fitur Pemetaan kelompok belajar: Grup Control ke Segmentasi Topik dan Grup Experiment ke Segmentasi Kedalaman. Aplikasi mengizinkan penempatan jenis segmentasi ke kelompok dibalik asalkan konsisten sejak awal; penelitian ini menetapkan pemetaan tersebut. Dengan pemetaan tersebut, kedua kelompok mengerjakan peta konsep dan siswa tidak melihat pemilih konfigurasi; setiap siswa langsung memperoleh konfigurasi kelompoknya dengan kebijakan _pinned_. Pada eksperimen utama, opsi menampilkan seluruh peta tanpa segmen dinonaktifkan agar perlakuan tetap terjaga. Peneliti tidak menyampaikan hipotesis atau label perlakuan kepada siswa; instruksi menekankan bahwa kedua konfigurasi merupakan bagian dari Kit-Build yang sama-sama valid.

Setelah pretest pertama dikirim, pemetaan kelompok, formulir, dan segmen pada assignment terkunci. Halaman detail assignment menampilkan bahwa pemetaan grup dan formulir terkunci sejak pretest pertama dikirim; tombol Edit Segmentation dan Edit Forms dinonaktifkan, dan perubahan melalui tab lain atau permintaan langsung tetap ditolak server serta trigger basis data. Penguncian ini memastikan kelompok dan konfigurasi yang tercatat tidak berubah selama penelitian. Tampilan assignment yang terkunci setelah pretest pertama ditunjukkan pada Gambar 3.4.

#figure-wrap(image("figures/fig-learnmap-study-lock.jpg", width: 82%), [Gambar~3.4:~Halaman detail assignment yang terkunci setelah pretest pertama])
Pada sesi pertama, siswa masuk dengan akun masing-masing dan mengerjakan pretest. Platform menahan akses ke kanvas sampai pretest selesai; dengan demikian, siswa tidak melihat kit atau struktur segmen sebelum pretest. Setelah pretest, siswa membaca teks Rantai Makanan pada halaman assignment. Teks, urutan, dan durasi membaca sama untuk kedua kelompok. Siswa tidak menerima penjelasan tambahan tentang hubungan antarkonsep dari guru atau peneliti selama sesi.

Rekonstruksi dilakukan selama 30 menit menggunakan kit yang sama. Kelompok control bekerja dengan empat segmen topik yang tidak tumpang tindih: P1 memuat 4 konsep, P2 memuat 3 konsep, P3 memuat 2 konsep, dan P4 memuat 4 konsep. Setiap konsep muncul pada satu segmen, sehingga siswa menyelesaikan potongan-potongan lokal yang kemudian digabungkan menjadi peta utuh. Siswa dapat berpindah antarsegmen, tetapi pada eksperimen utama tidak dapat beralih ke mode seluruh peta tanpa segmen.

Kelompok experiment bekerja dengan empat lapisan kumulatif. D1 menampilkan konsep akar sebagai orientasi; D2 menambahkan empat konsep sehingga lima konsep tersedia; D3 menambahkan tujuh konsep sehingga dua belas konsep tersedia; D4 menambahkan satu konsep sehingga seluruh tiga belas konsep tersedia. Bingkai segmen menandai konsep yang baru ditambahkan, sedangkan konsep dari lapisan sebelumnya tetap terlihat. Karena lapisan bertumpuk, siswa perlu mempertahankan hubungan yang sudah dibangun sambil menambahkan hubungan baru. D1 tidak memuat proposisi sehingga tidak dinilai sebagai kegagalan; D1 adalah titik awal sebelum siswa membangun proposisi pada D2 dan lapisan berikutnya.

Rekonstruksi dihentikan peneliti setelah 30 menit. Siswa yang belum mengirim learner map sampai batas tersebut dicatat sebagai kasus terpotong (_censored_) untuk analisis waktu dan tidak diberi nilai waktu 30 menit secara arbitrer; learner map yang belum terkirim juga ditandai sebagai data tidak lengkap.

Selama rekonstruksi, kedua kelompok tidak menerima diagnosis benar atau salah. Platform hanya menyediakan konsep, penghubung, kanvas, dan penanda segmen. Siswa dapat menyimpan draf dan mengirim learner map satu kali; setelah dikirim, peta tidak dapat diubah. Guru dan peneliti tidak memberi petunjuk tentang konsep mana yang harus dihubungkan. Diagnosis proposisi, verdict per segmen, dan skor map baru dibuka setelah data terkumpul untuk keperluan analisis dan umpan balik kepada guru.

Setelah submit, siswa mengerjakan posttest 5 butir, lalu kuesioner persepsi dan TAM. Urutan kedua kuesioner sama untuk semua siswa. Posttest tidak dapat dikirim sebelum learner map siswa dikirim, sehingga alur pretest, rekonstruksi, posttest, dan kuesioner terjaga. Pada sesi kedua, tujuh hari kemudian, siswa mengerjakan delayed posttest 5 butir di laboratorium yang sama dengan pengawasan guru. Siswa tidak diberi materi atau pengingat tentang isi peta sebelum delayed posttest. Jika siswa berhalangan, sesi susulan dijadwalkan dalam 48 jam; jeda aktual dicatat.

Kepatuhan terhadap perlakuan diperiksa melalui tiga indikator: konfigurasi yang tercatat harus _pinned_ dan sesuai dengan kelompok pada potret _study\_participants_, jumlah segmen yang dikunjungi, dan total waktu aktivitas segmen. Platform tidak mengunci urutan segmen, sehingga siswa dapat meninjau segmen sebelumnya atau berpindah ke segmen berikutnya. Karena itu, kepatuhan tidak dinilai dari urutan yang kaku, melainkan dari apakah siswa benar-benar bekerja di dalam segmen dan menyelesaikan rekonstruksi. Siswa yang tidak membuka seluruh segmen tetap dianalisis pada analisis utama, tetapi kasusnya ditandai dan dibahas sebagai variasi pelaksanaan.

#section-heading([3.9.], [Teknik Analisis Data])
Analisis data mengikuti rencana yang ditetapkan sebelum pengumpulan data. Pengujian dilakukan dengan taraf signifikansi 0,05 dan uji dua sisi. Setiap hasil inferensial dilaporkan bersama ukuran efek, interval kepercayaan 95%, jumlah kasus yang dianalisis, dan statistik deskriptif kelompok. Analisis dikerjakan dengan R 4.x menggunakan paket _car_, _rstatix_, _effectsize_, dan _boot_, atau dengan JASP, SPSS, dan Jamovi untuk pemeriksaan silang. Skrip analisis disimpan bersama dataset agar hasil dapat direproduksi. Research Dashboard pada LearnMap dipakai untuk pemantauan deskriptif dan pemeriksaan kelengkapan data, bukan sebagai pengganti uji inferensial.

#subsection-heading([3.9.1. Pemeriksaan Data dan Uji Prasyarat])
Data mentah diperiksa sebelum dianalisis. Baris dengan status _not\_started_, duplikat akun, atau konfigurasi yang tidak sesuai dengan kelompok ditandai. Siswa yang tidak menyelesaikan pretest, tidak mengirim learner map, atau tidak mengerjakan posttest dikeluarkan dari analisis utama; jumlah dan alasannya dilaporkan. Untuk delayed posttest, siswa yang tidak hadir tetap masuk analisis posttest, tetapi tidak masuk analisis retensi. Perbandingan skor pretest dan posttest antara siswa yang lengkap dan tidak lengkap dilaporkan untuk menilai potensi bias atrisi. Jika proporsi data hilang pada suatu luaran melebihi 10%, analisis utama tetap memakai kasus lengkap dan analisis sensitivitas dengan imputasi berganda dilaporkan; pola data hilang dijelaskan sebelum analisis.

Status kelengkapan peserta (Participant Completeness) dibaca dari ekspor dan Sheet Analytics. Token yang mungkin muncul adalah _complete_, _not\_started_, _missing\_pre\_test_, _missing\_map_, _missing\_post\_test_, _missing\_delayed\_test_, dan _possible\_dropout_; Research Dashboard mengelompokkannya menjadi _complete_, _incomplete_, _not\_started_, dan _possible\_dropout_. Peserta dinyatakan _complete_ hanya bila pretest, learner map final (bukan draf), posttest, dan delayed posttest (bila ditautkan) tersedia. Siswa yang hanya mengerjakan pretest tetap muncul dengan skor pretest dan status tidak lengkap; draf tidak dihitung sebagai skor final.

Statistik deskriptif disajikan per kelompok dalam bentuk jumlah, rata-rata, simpangan baku, median, dan rentang antarkuartil. Kesetaraan awal diperiksa dengan membandingkan skor pretest antarkelompok. Jika pretest berbeda secara sistematis, perbedaan tersebut dikoreksi melalui ANCOVA; jika tidak berbeda, uji beda tetap dilaporkan bersama ANCOVA sebagai pemeriksaan tambahan.

Normalitas distribusi diperiksa dengan Shapiro–Wilk per kelompok, dilengkapi grafik Q-Q dan nilai skewness. Homogenitas varians diperiksa dengan Levene. Untuk ANCOVA, homogenitas kemiringan regresi diuji melalui interaksi kelompok dan pretest; jika interaksi signifikan, asumsi kemiringan sejajar dilanggar dan ANCOVA tidak ditafsirkan sebagai efek kelompok yang tunggal (Field, 2018). Independensi pengamatan dibahas melalui desain, karena siswa berada dalam kelas yang sama; efek kelas yang tidak dapat dipisahkan dari perlakuan diakui sebagai batasan.

Jika normalitas residual terganggu, inferensi ANCOVA menggunakan _bootstrap_ 5.000 replikasi. Jika homogenitas varians terganggu, uji Welch dipakai untuk perbandingan dua kelompok. Jika data berbentuk ordinal atau sangat miring, Mann–Whitney U menjadi uji utama. Outlier diperiksa dengan boxplot dan jarak Cook; outlier tidak dihapus secara otomatis, tetapi dianalisis dengan dan tanpa outlier sebagai pemeriksaan sensitivitas. Keputusan analisis didasarkan pada pola pemeriksaan ini, bukan pada satu nilai _p_. Pendekatan nonparametrik ini sejalan dengan Ridwan et al. (2026) yang memakai Kruskal-Wallis untuk membandingkan map score, waktu pengerjaan, dan indeks efisiensi antarkelompok.

#subsection-heading([3.9.2. Analisis per Hipotesis])
Secara ringkas, H1 diuji dengan ANCOVA pada posttest dan delayed posttest; H2 dengan perbandingan map score; H3 dengan perbandingan waktu rekonstruksi; dan H4 dengan perbandingan skor PU dan PEoU. Masing-masing menjawab rumusan masalah 1–4 pada Subbab 1.2 dan hipotesis pada Subbab 2.5. Koreksi Holm dilakukan dalam keluarga uji H1 (dua luaran) dan H4 (dua konstruk), sedangkan H2 dan H3 masing-masing satu uji; tidak ada koreksi lintas keluarga karena pertanyaan penelitiannya berbeda.

H1 diuji dengan ANCOVA pada skor posttest dan delayed posttest, dengan kelompok sebagai faktor dan pretest sebagai kovariat. Model yang dipakai adalah posttest = konstanta + kelompok + pretest + galat; model yang sama diterapkan pada delayed posttest. Dari model ini dilaporkan rata-rata terkoreksi, selisih rata-rata antarkelompok, interval kepercayaan 95%, nilai _p_, dan partial eta-squared. Karena H1 mencakup dua hasil, nilai _p_ dikoreksi dengan prosedur Holm dalam keluarga uji H1; nilai _p_ tanpa koreksi dilaporkan sebagai informasi tambahan. Jika asumsi ANCOVA tidak terpenuhi, hasil _bootstrap_ atau uji Welch pada skor perubahan (posttest dikurangi pretest) dilaporkan sebagai analisis sensitivitas, bukan sebagai pengganti yang disembunyikan.

H2 diuji dengan membandingkan map score antarkelompok menggunakan Welch's t-test bila distribusi cukup normal, atau Mann–Whitney U bila tidak. Ukuran efek dilaporkan sebagai Cohen's d untuk uji parametrik atau korelasi peringkat (rank-biserial) untuk uji nonparametrik. Karena map score diukur setelah perlakuan dan dapat dipengaruhi kemampuan awal, ANCOVA dengan pretest juga dilaporkan sebagai analisis sensitivitas. Hasil H2 ditafsirkan sebagai kualitas rekonstruksi pada saat pengiriman, bukan sebagai hasil belajar jangka panjang. Analisis ini tidak menggandakan pengujian pada rincian correct, missing, dan excessive; rincian tersebut dilaporkan deskriptif per kelompok dan melalui verdict per segmen.

H3 diuji dengan membandingkan waktu rekonstruksi. Karena waktu biasanya miring ke kanan, Mann–Whitney U dengan median dan rentang antarkuartil dipakai sebagai uji utama; Welch's t-test dilaporkan sebagai pendukung bila distribusi waktu mendekati normal. Ukuran efek nonparametrik dilaporkan bersama selisih median. Waktu rekonstruksi memiliki batas 30 menit; siswa yang tidak menyelesaikan pengiriman dalam batas tersebut ditandai sebagai kasus terpotong (_censored_) dan tidak diberi nilai waktu 30 menit secara arbitrer. Proporsi siswa yang menyelesaikan rekonstruksi dalam batas 30 menit dilaporkan per kelompok. Jika proporsi kasus terpotong berbeda antarkelompok, H3 ditafsirkan dengan hati-hati dan analisis sensitivitas tanpa kasus terpotong dilaporkan.

H4 diuji dengan membandingkan skor PU dan PEoU antarkelompok. Kedua konstruk dianalisis terpisah karena mengukur hal yang berbeda; skor total TAM tidak dijumlahkan. Mann–Whitney U dipakai sebagai uji utama untuk data Likert, dengan median, rentang antarkuartil, dan rank-biserial sebagai ukuran efek. Jika distribusi skor cukup normal dan varians homogen, Welch's t-test dilaporkan sebagai pendukung. Karena ada dua konstruk dalam H4, nilai _p_ dikoreksi Holm. Rata-rata dan median per butir dilaporkan untuk melihat butir mana yang paling berbeda, tetapi perbandingan per butir bersifat eksploratif dan tidak menggantikan uji konstruk.

Kuesioner persepsi tujuh butir dianalisis secara deskriptif per butir. Butir-butir tersebut tidak dijumlahkan menjadi satu skor karena mencakup dimensi yang berbeda, sehingga Cronbach's alpha tidak dipakai sebagai syarat analisis utama. Jawaban pertanyaan terbuka dianalisis dengan analisis tematik Braun dan Clarke (2006). Kutipan yang dipilih mewakili tema dan disajikan bersama kode kelompok, bukan sebagai bukti statistik. Analisis tematik dipakai untuk menjelaskan mengapa perbedaan proses atau skor muncul, bukan untuk menguji hipotesis baru.

#subsection-heading([3.9.3. Pemeriksaan Manipulasi dan Kualitas Perlakuan])
Pemeriksaan manipulasi dilakukan sebelum analisis hipotesis. Pertama, konfigurasi yang tercatat pada dataset harus _pinned_ dan sesuai dengan kelompok pada potret _study\_participants_ yang dibuat saat pretest pertama. Jika ada siswa yang tercatat _chosen_ atau _full_, kasus tersebut ditandai; jika jumlahnya kecil, siswa tetap dianalisis sebagai bagian dari kelompok sesuai potret (analisis _intention-to-treat_), dan analisis _per-protocol_ tanpa kasus tersebut dilaporkan sebagai sensitivitas. Kedua, jumlah segmen yang dikunjungi dan total waktu aktivitas segmen dibandingkan antarkelompok secara deskriptif (median dan rentang antarkuartil) dan dengan Mann–Whitney U sebagai pemeriksaan pelaksanaan; proporsi siswa yang membuka keempat segmen juga dilaporkan. Karena lapisan Segmentasi Kedalaman bertumpuk, waktu aktivitas segmen dapat mencakup peninjauan lapisan sebelumnya; indikator ini tidak dipakai sebagai bukti keberhasilan belajar, hanya sebagai bukti bahwa perlakuan dijalankan.

Ketiga, kepatuhan terhadap alur kumulatif tidak dipaksakan oleh sistem. Platform tidak mengunci urutan segmen, sehingga siswa dapat membuka segmen berikutnya lebih awal atau kembali ke segmen sebelumnya. Karena log yang tersedia adalah jumlah segmen dan total waktu, bukan rekaman urutan penuh, kepatuhan dinilai dari kombinasi instruksi, jumlah segmen yang dibuka, dan waktu aktivitas. Keterbatasan ini dinyatakan pada Subbab 3.11. Keempat, waktu rekonstruksi yang mencapai batas 30 menit diperiksa; jika banyak siswa mencapai batas, skor waktu tidak dapat ditafsirkan sebagai waktu penyelesaian yang wajar.

#subsection-heading([3.9.4. Metrik Evaluasi])
Metrik yang dilaporkan dirangkum pada Tabel 3.5. Setiap metrik memiliki sumber data dan fungsi analisis yang jelas, sehingga pembaca dapat membedakan hasil belajar, kualitas proses, efisiensi, dan persepsi.

#table-caption([Tabel~3.5:~Metrik evaluasi dan penggunaannya])
#text(size: 10pt, table(
  columns: (17.69fr, 17.81fr, 36.00fr, 21.00fr),
  stroke: none,
  inset: (x: 4pt, y: 3pt),
  align: (left, left, left, left),
  table.hline(stroke: 0.8pt),
  table.header([#set par(justify: false, first-line-indent: 0pt)
*Metrik*], [#set par(justify: false, first-line-indent: 0pt)
*Sumber data*], [#set par(justify: false, first-line-indent: 0pt)
*Definisi atau rumus*], [#set par(justify: false, first-line-indent: 0pt)
*Digunakan untuk*]),
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Skor pretest], [#set par(justify: false, first-line-indent: 0pt)
Form pretest], [#set par(justify: false, first-line-indent: 0pt)
Jumlah jawaban benar dibagi 5, dikali 100], [#set par(justify: false, first-line-indent: 0pt)
Kovariat dan pemeriksaan kesetaraan awal],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Skor posttest], [#set par(justify: false, first-line-indent: 0pt)
Form posttest], [#set par(justify: false, first-line-indent: 0pt)
Jumlah jawaban benar dibagi 5, dikali 100], [#set par(justify: false, first-line-indent: 0pt)
H1],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Skor delayed posttest], [#set par(justify: false, first-line-indent: 0pt)
Form delayed posttest], [#set par(justify: false, first-line-indent: 0pt)
Jumlah jawaban benar dibagi 5, dikali 100], [#set par(justify: false, first-line-indent: 0pt)
H1 retensi],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Gain], [#set par(justify: false, first-line-indent: 0pt)
Ekspor Pre/Post Gain], [#set par(justify: false, first-line-indent: 0pt)
Posttest dikurangi pretest], [#set par(justify: false, first-line-indent: 0pt)
Deskripsi perubahan],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Normalized gain (Hake)], [#set par(justify: false, first-line-indent: 0pt)
Ekspor Pre/Post Gain], [#set par(justify: false, first-line-indent: 0pt)
(post − pre) / (100 − pre); kosong bila pre = 100], [#set par(justify: false, first-line-indent: 0pt)
Deskripsi perubahan relatif],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Perubahan retensi], [#set par(justify: false, first-line-indent: 0pt)
Posttest dan delayed posttest], [#set par(justify: false, first-line-indent: 0pt)
Skor delayed dikurangi skor posttest; nilai negatif menunjukkan penurunan], [#set par(justify: false, first-line-indent: 0pt)
Deskripsi retensi],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Map score], [#set par(justify: false, first-line-indent: 0pt)
Diagnosis LearnMap], [#set par(justify: false, first-line-indent: 0pt)
Jumlah proposisi benar dibagi 14, dikali 100], [#set par(justify: false, first-line-indent: 0pt)
H2],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Correct, missing, excessive], [#set par(justify: false, first-line-indent: 0pt)
Diagnosis LearnMap], [#set par(justify: false, first-line-indent: 0pt)
Jumlah proposisi yang benar, hilang, dan berlebih], [#set par(justify: false, first-line-indent: 0pt)
Diagnosis deskriptif],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Verdict per segmen], [#set par(justify: false, first-line-indent: 0pt)
Analyzer LearnMap], [#set par(justify: false, first-line-indent: 0pt)
Ringkasan correct dan missing proposisi baru per segmen], [#set par(justify: false, first-line-indent: 0pt)
Diagnosis deskriptif],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Waktu rekonstruksi], [#set par(justify: false, first-line-indent: 0pt)
Learner map], [#set par(justify: false, first-line-indent: 0pt)
Waktu submit dikurangi waktu interaksi pertama, dalam detik], [#set par(justify: false, first-line-indent: 0pt)
H3],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Indeks efisiensi (deskriptif)], [#set par(justify: false, first-line-indent: 0pt)
Map score dan waktu rekonstruksi], [#set par(justify: false, first-line-indent: 0pt)
(z map score − z waktu rekonstruksi) / √2 dari z-score dalam sampel (Paas dan Van Merriënboer, 1993)], [#set par(justify: false, first-line-indent: 0pt)
Deskripsi gabungan kualitas dan kecepatan; mengikuti Ridwan et al. (2026)],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Segmen dikunjungi], [#set par(justify: false, first-line-indent: 0pt)
Log aktivitas], [#set par(justify: false, first-line-indent: 0pt)
Jumlah segmen unik yang dibuka siswa (0–4)], [#set par(justify: false, first-line-indent: 0pt)
Pemeriksaan manipulasi],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Waktu aktivitas segmen], [#set par(justify: false, first-line-indent: 0pt)
Log aktivitas], [#set par(justify: false, first-line-indent: 0pt)
Total waktu di dalam segmen, dalam detik], [#set par(justify: false, first-line-indent: 0pt)
Pemeriksaan manipulasi],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Skor PU dan PEoU], [#set par(justify: false, first-line-indent: 0pt)
Form TAM], [#set par(justify: false, first-line-indent: 0pt)
Median dan rata-rata tiga butir per konstruk, skala 1–5], [#set par(justify: false, first-line-indent: 0pt)
H4],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Persepsi segmentasi], [#set par(justify: false, first-line-indent: 0pt)
Form kuesioner], [#set par(justify: false, first-line-indent: 0pt)
Tujuh butir Likert dan satu jawaban terbuka], [#set par(justify: false, first-line-indent: 0pt)
Deskripsi dan analisis tematik],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Kelengkapan peserta], [#set par(justify: false, first-line-indent: 0pt)
Sheet Analytics dan ekspor], [#set par(justify: false, first-line-indent: 0pt)
_complete_, _incomplete_, _not\_started_, _possible\_dropout_; token ketidaklengkapan], [#set par(justify: false, first-line-indent: 0pt)
Pemeriksaan kualitas data],
  table.hline(stroke: 0.8pt),
))
#v(0.6em)
Indeks efisiensi dilaporkan sebagai metrik deskriptif untuk menggabungkan kualitas peta dan kecepatan rekonstruksi. Nilai positif menunjukkan efisiensi di atas rata-rata sampel, sedangkan nilai negatif menunjukkan efisiensi di bawah rata-rata. Indeks ini tidak menggantikan H2 dan H3 karena keduanya menguji kualitas dan waktu secara terpisah; indeks hanya membantu membandingkan dua model secara ringkas, mengikuti cara Ridwan et al. (2026) melaporkan efisiensi rekonstruksi.

Seluruh nilai _p_ dilaporkan hingga tiga angka desimal dan tidak ditulis sebagai 0,000. Ukuran efek dilaporkan bersama interval kepercayaan bila tersedia. Untuk Cohen's d, acuan kecil, sedang, dan besar masing-masing 0,20, 0,50, dan 0,80; untuk partial eta-squared, acuan 0,01, 0,06, dan 0,14. Acuan ini hanya alat bantu interpretasi, bukan ambang keberhasilan. Temuan yang tidak signifikan tetap dilaporkan bersama estimasi efek dan intervalnya, karena dapat menunjukkan bahwa perbedaan yang ada terlalu kecil atau data terlalu terbatas untuk dideteksi.

#section-heading([3.10.], [Etika Penelitian])
Pelaksanaan penelitian memerlukan izin sekolah dan persetujuan guru mata pelajaran. Siswa dan, bila diperlukan, orang tua diberi penjelasan tentang tujuan penelitian, prosedur, durasi, risiko, dan hak untuk berhenti tanpa sanksi akademik. Partisipasi bersifat sukarela. Identitas siswa diganti kode pada dataset; kunci penghubung kode dengan identitas disimpan terpisah dan tidak disertakan dalam laporan. Hanya data agregat dan kutipan anonim yang dipublikasikan. Ekspor Anonymous Dataset memakai kode berurutan P001, P002, dan seterusnya tanpa nama, email, student ID, maupun user ID sehingga analisis dapat dibagikan tanpa membuka identitas langsung.

Peneliti tidak memberikan bantuan materi selama tes dan tidak memberikan insentif yang dapat memengaruhi performa. Data hanya dipakai untuk keperluan penelitian dan tidak dibagikan ke sekolah dalam bentuk yang mengidentifikasi siswa secara individual. Jika siswa mengundurkan diri, datanya dapat dihapus atas permintaan sebelum analisis.

#section-heading([3.11.], [Batasan Metodologis])
Penelitian ini memiliki sejumlah batasan yang perlu diperhitungkan saat menafsirkan hasil. Pertama, sampel diambil secara purposif dari dua kelas di satu sekolah mitra, bukan secara acak dari populasi luas. Penugasan kondisi dilakukan dengan undian pada tingkat kelas, tetapi hanya ada satu kelas per kondisi. Aplikasi LearnMap sendiri tidak mengacak kelompok; _study\_group_ ditetapkan guru atau admin sebelum pretest. Akibatnya, efek kelas, jadwal, dan karakteristik guru tidak dapat dipisahkan sepenuhnya dari efek perlakuan. Pretest dan kontrol prosedur mengurangi ancaman ini, tetapi tidak menghilangkannya; generalisasi hasil terbatas pada konteks yang diuji.

Kedua, perlakuan yang dibandingkan adalah model segmentasi secara holistik. Konfigurasi Segmentasi Topik dan Segmentasi Kedalaman berbeda pada basis pemotongan sekaligus pada sifat _disjoint_ versus kumulatif. Penelitian ini tidak dapat memisahkan berapa besar efek berasal dari basis pemotongan dan berapa besar dari sifat kumulatif. Karena itu, kesimpulan berbentuk perbandingan model, bukan penjelasan tentang komponen mana yang paling berpengaruh. Selain itu, validitas semantik pembagian topik bergantung pada peninjauan guru dan pembimbing, bukan hanya validasi struktur oleh server. Pembatasan struktur juga berpotensi mengurangi kebebasan siswa membangun makna (Cañas et al., 2012), sehingga desain segmentasi perlu menjaga keseimbangan antara pengurangan beban dan kesempatan siswa mengorganisasi hubungan.

Ketiga, penelitian tidak memakai kelompok tanpa perlakuan. Kedua kelompok sama-sama menggunakan Kit-Build dan platform LearnMap; yang berbeda hanya segmentasinya. Hasil penelitian tidak dapat dipakai untuk menyimpulkan bahwa Kit-Build lebih baik daripada pembelajaran konvensional, karena pertanyaan tersebut tidak diuji di sini. Perbandingan hanya berlaku untuk dua model segmentasi pada konteks Kit-Build.

Keempat, platform tidak mengunci urutan segmen secara keras. Siswa dapat berpindah segmen, membuka segmen berikutnya lebih awal, atau kembali ke segmen sebelumnya. Log yang dianalisis mencakup jumlah segmen dan total waktu, bukan urutan lengkap setiap klik. Kepatuhan terhadap alur kumulatif karena itu diperiksa secara terbatas melalui instruksi dan aktivitas segmen. Variasi ini dapat melemahkan perbedaan perlakuan yang sebenarnya ingin diuji.

Kelima, pengukuran hasil belajar menggunakan lima butir per form pada satu materi, yaitu rantai makanan. Cakupan materi dan jumlah butir membatasi reliabilitas dan generalisasi ke materi lain. Studi segmentasi sebelumnya juga belum menyertakan posttest pemahaman bacaan dan hanya mengandalkan map score serta waktu (Ridwan et al., 2026), sehingga penelitian ini menambahkan posttest dan delayed posttest meskipun cakupannya tetap terbatas. Delayed posttest tujuh hari mengukur retensi jangka pendek, bukan retensi jangka panjang. Skor TAM dan persepsi bersifat self-report sehingga dapat dipengaruhi keinginan menyenangkan peneliti, meskipun identitas dirahasiakan dan tidak ada nilai akademik yang bergantung pada jawaban. Aplikasi belum memuat instrumen beban kognitif yang tervalidasi; TAM bukan ukuran beban kognitif, sehingga klaim tentang beban kognitif dibatasi pada indikator persepsi dan proses. Selain itu, pretest dan posttest menggunakan form paralel dengan butir berbeda; meskipun demikian, efek latihan dan perbedaan kesukaran antarform tidak dapat dihilangkan sepenuhnya dan menjadi batasan tambahan dalam menafsirkan perubahan skor.

Keenam, peneliti juga mengembangkan platform yang diuji. Posisi ganda ini dapat menimbulkan bias eksperimen. Untuk menguranginya, skor tes dan map dihitung otomatis, prosedur dibacakan dari skrip yang sama untuk kedua kelompok, guru mengawasi tanpa memberi bantuan materi, dan rencana analisis ditetapkan sebelum data dikumpulkan. Penguncian assignment setelah pretest pertama mencegah perubahan pemetaan, formulir, dan segmen selama pengambilan data. Prosedur ini mengurangi, tetapi tidak menghilangkan, kemungkinan bias pada pelaksanaan dan pelaporan.

#section-heading([3.12.], [Jadwal Penelitian])
Rencana jadwal penelitian selama empat pekan dirangkum pada Tabel 3.6. Pekan ketiga memuat sesi pertama, sedangkan pekan keempat memuat delayed posttest dan analisis awal. Jadwal ini memberi jeda tujuh hari antara sesi pertama dan delayed posttest tanpa memisahkan pelaksanaan dari konteks sekolah.

#table-caption([Tabel~3.6:~Jadwal penelitian])
#block(breakable: false, text(size: 10pt, table(
  columns: (35.73fr, 13.00fr, 13.00fr, 13.00fr, 13.00fr),
  stroke: none,
  inset: (x: 4pt, y: 3pt),
  align: (left, center, center, center, center),
  table.hline(stroke: 0.8pt),
  table.header([#set par(justify: false, first-line-indent: 0pt)
*Kegiatan*], [#set par(justify: false, first-line-indent: 0pt)
*Pekan 1*], [#set par(justify: false, first-line-indent: 0pt)
*Pekan 2*], [#set par(justify: false, first-line-indent: 0pt)
*Pekan 3*], [#set par(justify: false, first-line-indent: 0pt)
*Pekan 4*]),
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Studi literatur dan pemantapan desain], [#set par(justify: false, first-line-indent: 0pt)
V], [], [], [],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Penyusunan dan finalisasi instrumen], [#set par(justify: false, first-line-indent: 0pt)
V], [#set par(justify: false, first-line-indent: 0pt)
V], [], [],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Finalisasi platform dan materi Rantai Makanan], [#set par(justify: false, first-line-indent: 0pt)
V], [#set par(justify: false, first-line-indent: 0pt)
V], [], [],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Validasi ahli dan uji coba instrumen], [], [#set par(justify: false, first-line-indent: 0pt)
V], [], [],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Pilot teknis 2–4 siswa dan verifikasi data], [], [#set par(justify: false, first-line-indent: 0pt)
V], [], [],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Revisi instrumen dan platform], [], [#set par(justify: false, first-line-indent: 0pt)
V], [#set par(justify: false, first-line-indent: 0pt)
V], [],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Seleksi peserta dan penugasan kelas], [], [], [#set par(justify: false, first-line-indent: 0pt)
V], [],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Sesi 1: pretest, rekonstruksi, posttest, kuesioner], [], [], [#set par(justify: false, first-line-indent: 0pt)
V], [],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Sesi 2: delayed posttest], [], [], [], [#set par(justify: false, first-line-indent: 0pt)
V],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Ekstraksi dan analisis data], [], [], [], [#set par(justify: false, first-line-indent: 0pt)
V],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Penyusunan laporan dan pembahasan], [], [], [#set par(justify: false, first-line-indent: 0pt)
V], [#set par(justify: false, first-line-indent: 0pt)
V],
  table.hline(stroke: 0.8pt),
)))
#v(0.6em)
Jadwal dapat bergeser mengikuti kalender sekolah, izin, dan ketersediaan laboratorium. Jika pelaksanaan sesi pertama bergeser, delayed posttest dan analisis ikut bergeser dengan jeda yang tetap dijaga. Perubahan yang memengaruhi jumlah sesi, urutan perlakuan, atau instrumen dilaporkan kepada pembimbing dan dicatat sebagai penyimpangan prosedur.

#section-heading([3.13.], [Ringkasan Bab])
Bab ini menjelaskan metodologi penelitian untuk membandingkan kedua konfigurasi segmentasi. Penelitian menggunakan desain kuasi-eksperimen _nonequivalent control group design_ dengan dua kelas utuh, pretest, posttest, delayed posttest, dan penugasan kelas melalui undian. Sekitar 60 siswa dari dua kelas paralel berpartisipasi, dengan kelas control memakai Segmentasi Topik dan kelas experiment memakai Segmentasi Kedalaman pada goal map Rantai Makanan yang sama (13 konsep, 14 proposisi, empat segmen). Perlakuan dijelaskan melalui koherensi lokal 57% versus 14% dan ketersediaan proposisi kumulatif 3, 7, 10, 14 versus 0, 4, 13, 14 (Subbab 2.1.5), sedangkan analisis diarahkan untuk menjawab H1–H4 yang selaras dengan rumusan masalah pada Subbab 1.2.

Data dikumpulkan melalui Sheet Analytics dan ekspor LearnMap (Export Pre/Post Gain, Export Anonymous Dataset), ekspor form, dan log aktivitas segmen, lalu dianalisis menggunakan statistik deskriptif, pemeriksaan asumsi, ANCOVA untuk H1, Welch's t-test atau Mann–Whitney U untuk H2–H4, koreksi Holm, ukuran efek, indeks efisiensi deskriptif, dan analisis tematik untuk jawaban terbuka. Prosedur mencakup pengembangan platform LearnMap, validasi instrumen dan uji coba, pilot teknis 2–4 siswa, penguncian assignment setelah pretest pertama, skenario dua sesi, pemeriksaan manipulasi, dan jadwal empat pekan. Etika penelitian dan batasan metodologis dinyatakan untuk membatasi interpretasi hasil.

#pagebreak()
#plain-heading([DAFTAR PUSTAKA])
#bib-entry([Braun, V., dan Clarke, V. (2006). Using thematic analysis in psychology. _Qualitative Research in Psychology_, _3_(2), 77–101. #link("https://doi.org/10.1191/1478088706qp063oa")])
#bib-entry([Cañas, A. J., Novak, J. D., dan Reiska, P. (2012). Freedom vs. restriction of content and structure during concept mapping: Possibilities and limitations for construction and assessment. Dalam _Concept Maps: Theory, Methodology, Technology — Proceedings of the Fifth International Conference on Concept Mapping_. University of Malta. #link("https://cmc.ihmc.us/cmc2012papers/cmc2012-p192.pdf")])
#bib-entry([Cohen, L., Manion, L., dan Morrison, K. (2018). _Research methods in education_ (edisi ke-8). Routledge. #link("https://doi.org/10.4324/9781315456539")])
#bib-entry([Creswell, J. W., dan Creswell, J. D. (2018). _Research design: Qualitative, quantitative, and mixed methods approaches_ (edisi ke-5). SAGE.])
#bib-entry([Cronbach, L. J. (1951). Coefficient alpha and the internal structure of tests. _Psychometrika_, _16_(3), 297–334. #link("https://doi.org/10.1007/BF02310555")])
#bib-entry([Davis, F. D. (1989). Perceived Usefulness, Perceived Ease of Use, and User Acceptance of Information Technology. _MIS Quarterly_, _13_(3), 319–340. #link("https://doi.org/10.2307/249008")])
#bib-entry([Faul, F., Erdfelder, E., Lang, A.-G., dan Buchner, A. (2007). G\*Power 3: A flexible statistical power analysis program for the social, behavioral, and biomedical sciences. _Behavior Research Methods_, _39_(2), 175–191. #link("https://doi.org/10.3758/BF03193146")])
#bib-entry([Field, A. (2018). _Discovering statistics using IBM SPSS Statistics_ (edisi ke-5). SAGE.])
#bib-entry([Hirashima, T., Yamasaki, K., Fukuda, H., dan Funaoi, H. (2015). Framework of kit-build concept map for automatic diagnosis and its preliminary use. _Research and Practice in Technology Enhanced Learning_, _10_, 17. #link("https://doi.org/10.1186/s41039-015-0018-9")])
#bib-entry([Paas, F. G. W. C., dan Van Merriënboer, J. J. G. (1993). The efficiency of instructional conditions: An approach to combine mental effort and performance measures. _Human Factors_, _35_(4), 737–743. #link("https://doi.org/10.1177/001872089303500412")])
#bib-entry([Ridwan, R., Riatma, G. P., Nurhasan, U., Sintiya, E. S., dan Andoko, B. S. (2026). _Segmentation Approach to Improve the Efficiency of Concept Map Reconstruction Activity for Reading Support_. Dalam _2026 Ninth International Conference on Vocational Education and Electrical Engineering (ICVEE)_ (hlm. 116–121). IEEE. #link("https://doi.org/10.1109/ICVEE71133.2026.11766594")])
