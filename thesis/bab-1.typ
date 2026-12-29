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


#chapter-heading-tight([BAB 1.], [PENDAHULUAN])
#section-heading-top([1.1.], [Latar Belakang])
#subsection-heading([1.1.1. Pentingnya Pemahaman Konsep dan Peta Konsep])
Pemahaman konsep merupakan inti pembelajaran bermakna. Novak dan Gowin (1984) menjelaskan bahwa belajar bermakna terjadi ketika pengetahuan baru dihubungkan secara bermakna dengan struktur kognitif yang sudah dimiliki siswa, bukan sekadar dihafalkan sebagai potongan informasi yang berdiri sendiri. Dalam pembelajaran sains, pemahaman semacam ini penting karena materi tersusun dari hubungan antarkonsep. Pada materi rantai makanan, misalnya, siswa perlu memahami hubungan antara produsen, konsumen, pengurai, aliran energi, dan jaring makanan, bukan hanya mengingat nama setiap komponen.

Peta konsep menyediakan cara untuk merepresentasikan hubungan tersebut. Peta konsep menampilkan konsep sebagai simpul dan hubungan antarkonsep sebagai proposisi yang terdiri dari dua konsep dan kata penghubung. Meta-analisis menunjukkan bahwa peta konsep bermanfaat bagi hasil belajar, baik ketika dipelajari maupun ketika disusun oleh siswa (Nesbit dan Adesope, 2006; Schroeder et al., 2018). Peta konsep juga telah lama dipakai di pendidikan untuk membantu siswa mengorganisasi informasi, menghubungkan ide, dan menilai struktur pemahaman (Katagall et al., 2015).

Namun, tes yang banyak dipakai di sekolah belum tentu menangkap struktur pemahaman tersebut. Butir pilihan ganda dapat mengukur ingatan dan pemahaman dasar, tetapi sulit menunjukkan hubungan mana yang sudah dipahami siswa dan hubungan mana yang masih keliru. Guru membutuhkan aktivitas belajar yang sekaligus menghasilkan gambaran tentang struktur pengetahuan siswa, termasuk hubungan yang keliru atau belum terbentuk. Peta konsep menjawab kebutuhan itu karena dapat dipakai sebagai asesmen formatif, tetapi penerapannya di kelas menghadapi kendala penilaian.

#subsection-heading([1.1.2. Hambatan Peta Konsep Open-Ended dan Penilaian Manual])
Pada peta konsep open-ended, siswa bebas menentukan konsep yang dimasukkan, kata penghubung yang dipakai, dan tata letak peta. Kebebasan ini dapat mendorong eksplorasi, tetapi juga menambah beban kognitif karena siswa harus mengambil banyak keputusan sekaligus. Selain itu, dua siswa dapat menghasilkan peta yang berbeda tetapi sama-sama valid, sehingga penilaian otomatis menjadi sulit. Guru harus memeriksa peta satu per satu, membandingkan hubungan antarkonsep, dan menilai apakah setiap hubungan dapat diterima. Proses tersebut memakan waktu dan rentan terhadap perbedaan penafsiran antarpenguji; penilaian manual juga sulit direplikasi karena hubungan yang sama dapat ditulis dengan kata penghubung yang berbeda.

Kesulitan penilaian tersebut membatasi manfaat peta konsep untuk asesmen formatif. Umpan balik yang seharusnya dapat segera diberikan kepada siswa sering tertunda, sedangkan guru tidak memperoleh gambaran cepat tentang kesalahpahaman seluruh kelas. Di sisi lain, menghilangkan tugas menyusun peta dan menggantinya dengan pilihan ganda juga menghilangkan kesempatan siswa membangun hubungan antarkonsep secara aktif. Diperlukan pendekatan yang mempertahankan aktivitas konstruksi peta, tetapi membuat hasilnya dapat dibandingkan dan didiagnosis secara otomatis.

#subsection-heading([1.1.3. Kit-Build Concept Map sebagai Solusi])
Kit-Build Concept Map menawarkan jalan tengah melalui pemetaan konsep close-ended. Hirashima et al. (2015) menjelaskan bahwa guru atau ahli materi menyusun goal map, yaitu peta yang merepresentasikan pemahaman yang diharapkan. Goal map kemudian diuraikan menjadi kit yang berisi simpul konsep dan kata penghubung, tanpa menyertakan tautan antarkomponen. Siswa menerima kit tersebut dan merekonstruksi learner map dengan menyusun kembali hubungan antarkonsep. Karena goal map dan learner map memakai komponen yang sama, sistem dapat membandingkan keduanya pada tingkat proposisi dan mengklasifikasikan setiap proposisi sebagai correct, missing, atau excessive. Proposisi correct adalah proposisi yang muncul pada goal map dan learner map; proposisi missing ada pada goal map tetapi tidak dibangun siswa; proposisi excessive dibangun siswa tetapi tidak ada pada goal map. Map score dihitung dari proporsi proposisi goal yang berhasil direkonstruksi dengan benar.

Sifat close-ended tersebut membuat diagnosis dapat dilakukan otomatis dan konsisten. Guru tidak perlu menilai setiap peta secara manual, sedangkan siswa tetap mengerjakan tugas yang menuntut pemahaman struktural. Penelitian terdahulu menunjukkan bahwa Kit-Build mendukung pemahaman bacaan bahasa Inggris (Alkhateeb et al., 2015; Alkhateeb et al., 2016a; Alkhateeb et al., 2016b; Andoko et al., 2020), asesmen formatif (Pailai et al., 2017), keterampilan berpikir tingkat tinggi (Nurmaya et al., 2023), pembelajaran kolaboratif (Pinandito et al., 2021; Sadita et al., 2020), dan pengalaman siswa (Pinandito et al., 2022). Kit-Build juga telah dikembangkan di Indonesia dengan penekanan pada rekonstruksi bertahap dan umpan balik otomatis (Pinandito et al., 2025), serta diuji dengan variasi umpan balik dan dekomposisi parsial (Khudhur et al., 2024; Khudhur et al., 2026).

Meskipun demikian, kerangka Kit-Build pada dasarnya membagi aktivitas menjadi tugas segmentasi yang dikerjakan guru dan tugas strukturalisasi yang dikerjakan siswa (Hirashima et al., 2015). Pembagian tersebut menjelaskan siapa yang memotong materi, tetapi belum menetapkan bagaimana goal map yang besar sebaiknya dipotong. Cara guru memilih batas segmen masih terbuka sebagai keputusan desain, dan keputusan itu belum diuji secara sistematis sebagai variabel penelitian.

#subsection-heading([1.1.4. Masalah Segmentasi pada Goal Map Berukuran Besar])
Goal map untuk materi sekolah dapat memuat banyak konsep dan proposisi. Jika seluruh komponen kit disajikan sekaligus, siswa harus mengelola banyak informasi dalam memori kerja yang kapasitasnya terbatas. Teori beban kognitif menjelaskan bahwa beban ekstrinsik yang berasal dari cara materi disajikan dapat dikurangi melalui desain yang tepat (Sweller et al., 2019). Prinsip segmentasi dalam pembelajaran multimedia menyarankan agar materi kompleks disajikan dalam bagian-bagian bermakna yang dapat diproses secara bergiliran (Mayer, 2021). Meta-analisis Rey et al. (2019) terhadap 56 investigasi dan 88 perbandingan menemukan bahwa segmentasi memberikan efek kecil hingga menengah pada retensi dan transfer serta menurunkan beban kognitif.

Bukti pada Kit-Build sejalan dengan gagasan tersebut. Khudhur et al. (2024) menunjukkan bahwa dekomposisi parsial pada Kit-Build menurunkan beban kognitif tanpa menurunkan hasil belajar dan motivasi. Ridwan et al. (2026) membandingkan rekonstruksi per segmen paragraf dengan rekonstruksi peta utuh pada 53 siswa SMP di Malang untuk materi tata surya; kelompok tersegmentasi memperoleh map score, waktu pengerjaan, dan indeks efisiensi tugas yang lebih baik, dengan indeks efisiensi dihitung menggunakan formula Paas dan Van Merriënboer (1993). Studi tersebut belum menyertakan posttest khusus untuk mengukur pemahaman bacaan, sehingga efek segmentasi terhadap hasil belajar membaca masih perlu diuji. Temuan-temuan itu menunjukkan bahwa segmentasi membantu, tetapi belum menjawab pertanyaan tentang bagaimana goal map sebaiknya dipotong. Dalam praktik, guru menentukan segmen berdasarkan urutan bacaan atau intuisi, padahal pilihan batas segmen menentukan hubungan mana yang dapat diselesaikan lebih dahulu dan hubungan mana yang harus melintasi segmen.

Pada goal map Rantai Makanan yang dipakai dalam penelitian ini, terdapat 13 konsep dan 14 proposisi yang disusun dari bacaan empat paragraf. Materi ini dipilih karena strukturnya hierarkis dan hubungan antarkonsepnya dapat direpresentasikan sebagai proposisi yang dapat didiagnosis secara otomatis. Goal map tersebut dapat dipotong dengan setidaknya dua basis yang berbeda. Segmentasi Topik mengikuti struktur topik dan paragraf bacaan, menghasilkan empat segmen disjoint P1–P4 dengan 4, 3, 2, dan 4 konsep. Delapan dari empat belas proposisi berada di dalam satu segmen, sehingga koherensi lokalnya 57%. Segmentasi Kedalaman mengikuti lapisan kedalaman graf goal map, menghasilkan empat lapisan kumulatif D1–D4 dengan 1, 5, 12, dan 13 konsep. Hanya dua proposisi yang berada di dalam satu lapisan, sehingga koherensi lokalnya 14%. Kedua konfigurasi memakai jumlah segmen yang sama, yaitu empat, dan komponen kit yang identik; yang berbeda adalah cara konsep dikelompokkan dan diurutkan.

Perbedaan profil tersebut menimbulkan tuntutan pemrosesan yang berbeda. Segmentasi Topik menyediakan potongan lokal yang lebih koheren sehingga siswa dapat menyelesaikan banyak proposisi di dalam satu segmen, tetapi siswa perlu menghubungkan kembali potongan-potongan tersebut menjadi peta utuh. Segmentasi Kedalaman menuntut siswa menjaga hubungan yang sudah dibangun sambil menambahkan lapisan baru, sehingga beban koordinasi lintas lapisan meningkat, tetapi struktur hierarkis peta menjadi lebih jelas. Belum ada bukti empiris yang menentukan konfigurasi mana yang lebih menguntungkan pada rekonstruksi Kit-Build.

#subsection-heading([1.1.5. Pertanyaan yang Belum Terjawab: Basis Pemotongan])
Penelitian Kit-Build yang ada sebagian besar membandingkan Kit-Build dengan metode lain, seperti scratch-build, selective underlining, peringkasan, pembelajaran kolaboratif, atau Kit-Build dengan umpan balik tambahan (Alkhateeb et al., 2015; Alkhateeb et al., 2016a; Alkhateeb et al., 2016b; Andoko et al., 2020; Pailai et al., 2017; Pinandito et al., 2021). Perbandingan tersebut menjawab pertanyaan apakah Kit-Build lebih baik daripada metode lain, tetapi tidak menjawab pertanyaan bagaimana Kit-Build sebaiknya dikonfigurasi ketika goal map harus dipotong.

Studi tentang segmentasi peta konsep juga belum mengisi celah tersebut. Schneider et al. (2021) memanipulasi tampilan peta yang dibaca siswa melalui signaling, kedekatan spasial, dan segmentasi, bukan tugas rekonstruksi. Khudhur et al. (2024) mengubah jumlah komponen yang sudah terhubung sebelum siswa merekonstruksi, sehingga tidak memvariasikan letak batas antarunit. Rismanto et al. (2024) mengembangkan sub-map scoring untuk menilai kesinambungan proses, sedangkan Rismanto et al. (2026) mengamati urutan rekonstruksi yang muncul secara alami. Keduanya menunjukkan bahwa proses mengandung informasi yang tidak tertangkap skor akhir, tetapi tidak memberikan desain segmentasi yang berbeda kepada kelompok yang berbeda. Dengan demikian, literatur belum menguji letak batas segmen sebagai variabel desain yang diberikan secara eksperimental kepada kelompok yang berbeda.

Di konteks Indonesia, Ridwan et al. (2026) membandingkan segmentasi paragraf dengan peta utuh, sedangkan Pinandito et al. (2025) berfokus pada tahapan rekonstruksi dan umpan balik otomatis. Belum ada studi yang membandingkan dua konfigurasi segmentasi pada goal map yang sama dengan mengendalikan isi peta, komponen kit, dan jumlah segmen, lalu mengujinya secara eksperimental pada kelompok yang berbeda. Penelitian ini mengisi celah tersebut dengan membandingkan Segmentasi Topik yang disjoint dan Segmentasi Kedalaman yang kumulatif pada goal map Rantai Makanan yang sama, dengan 13 konsep, 14 proposisi, empat segmen, dan komponen kit yang identik.

Dengan demikian, ada tiga pertanyaan yang belum dijawab literatur: apakah dua konfigurasi segmentasi pada goal map yang sama menghasilkan proses dan hasil belajar yang berbeda; bagaimana perbedaan itu tercermin pada koherensi lokal, map score, dan waktu rekonstruksi; serta apakah perbedaan tersebut sejalan dengan persepsi siswa. Kontribusi penelitian ini terletak pada perbandingan eksperimental dua model segmentasi dengan isi peta, komponen kit, dan jumlah segmen yang identik, pengukuran proses dan hasil secara bersamaan, serta platform LearnMap yang mendukung eksperimen terkontrol.

#subsection-heading([1.1.6. Platform LearnMap sebagai Sarana Eksperimen Terkontrol])
Untuk menguji perbandingan tersebut diperlukan platform yang dapat menyajikan dua konfigurasi segmentasi pada satu goal map dan mencatat proses siswa secara terperinci. LearnMap adalah reimplementasi Kit-Build berbasis web yang dikembangkan dalam penelitian ini. Platform ini menyatukan editor goal map, konfigurasi segmentasi bernama, pembangkitan kit, kanvas rekonstruksi learner map, diagnosis proposisi otomatis, formulir pretest, posttest, dan delayed posttest, kuesioner persepsi dan TAM, pengelolaan cohort, pemetaan kelompok belajar, penguncian assignment setelah pretest pertama, pencatatan aktivitas segmen, Sheet Analytics, Export Pre/Post Gain, Export Anonymous Dataset, dan Research Dashboard.

Fitur pemetaan kelompok belajar memungkinkan peneliti menetapkan Grup Control ke Segmentasi Topik dan Grup Experiment ke Segmentasi Kedalaman. Setelah pretest pertama dikirim, pemetaan kelompok, formulir, dan segmen pada assignment dikunci sehingga kelompok dan konfigurasi yang tercatat tidak berubah selama pengambilan data. Siswa tidak melihat pemilih konfigurasi; mereka langsung memperoleh konfigurasi sesuai kelompoknya, dan opsi menampilkan seluruh peta tanpa segmen dinonaktifkan pada eksperimen utama. Platform mencatat jumlah segmen yang dikunjungi, waktu aktivitas segmen, waktu rekonstruksi, map score, serta rincian proposisi correct, missing, dan excessive. Dengan dukungan tersebut, penelitian dapat menggunakan desain kuasi-eksperimen pada dua kelas utuh (sekitar 60 siswa; sekitar 30 siswa per kelompok) dengan pretest sebagai kovariat, posttest, delayed posttest tujuh hari, serta kuesioner TAM untuk perceived usefulness (PU) dan perceived ease of use (PEoU) (Davis, 1989). Persepsi siswa juga dilengkapi kuesioner persepsi segmentasi tujuh butir dan satu pertanyaan terbuka untuk menangkap alasan di balik penilaian mereka.

Hasil penelitian diharapkan memberikan dasar empiris bagi guru dan perancang pembelajaran dalam memilih konfigurasi segmentasi goal map. Penelitian ini tidak menguji apakah Kit-Build lebih baik daripada pembelajaran konvensional, melainkan membandingkan dua model segmentasi di dalam Kit-Build pada materi dan komponen yang sama. Dengan demikian, perbedaan proses dan hasil dapat diatribusikan pada model segmentasi yang diuji, bukan pada perbedaan isi materi, jumlah komponen, atau preferensi siswa.

#section-heading([1.2.], [Rumusan Masalah])
Berdasarkan latar belakang tersebut, rumusan masalah penelitian ini adalah sebagai berikut.

#enum(numbering: "1.", indent: 1cm, body-indent: 0.5cm, spacing: 0.25em,
  [Apakah terdapat perbedaan hasil belajar pada posttest dan delayed posttest antara kelompok yang menggunakan Segmentasi Topik dan kelompok yang menggunakan Segmentasi Kedalaman setelah mengontrol skor pretest?],
  [Apakah terdapat perbedaan map score hasil diagnosis otomatis antara kelompok Segmentasi Topik dan kelompok Segmentasi Kedalaman?],
  [Apakah terdapat perbedaan waktu penyelesaian rekonstruksi peta antara kedua kelompok?],
  [Apakah terdapat perbedaan persepsi kegunaan (perceived usefulness) dan persepsi kemudahan penggunaan (perceived ease of use) antara kedua kelompok?],
)
Keempat rumusan masalah tersebut selaras dengan hipotesis H1–H4 yang dirumuskan pada Subbab 2.5.

#section-heading([1.3.], [Batasan Masalah])
Agar penelitian terarah dan dapat ditafsirkan dengan tepat, penelitian ini dibatasi pada hal-hal berikut.

#enum(numbering: "1.", indent: 1cm, body-indent: 0.5cm, spacing: 0.25em,
  [Materi penelitian hanya mencakup topik Rantai Makanan pada mata pelajaran Biologi dengan goal map 13 konsep dan 14 proposisi yang disusun dari bacaan empat paragraf.],
  [Konfigurasi yang dibandingkan hanya dua, yaitu Segmentasi Topik yang disjoint (P1–P4) dan Segmentasi Kedalaman yang kumulatif (D1–D4), masing-masing empat segmen dengan komponen kit yang identik.],
  [Perbandingan bersifat model-level. Kedua konfigurasi berbeda pada basis pemotongan sekaligus sifat keanggotaan segmen, sehingga penelitian ini tidak memisahkan kontribusi basis pemotongan dari kontribusi sifat disjoint atau kumulatif.],
  [Setiap siswa hanya mengerjakan satu konfigurasi sesuai kelompok belajarnya. Tidak ada siswa yang mencoba kedua model; pemetaan kelompok dikunci (pinned) dan assignment terkunci setelah pretest pertama dikirim.],
  [Sampel penelitian adalah dua kelas utuh di satu sekolah mitra, sekitar 60 siswa dengan sekitar 30 siswa per kelompok. Pemilihan sekolah dan kelas dilakukan secara purposif, sedangkan penugasan kondisi ke kelas dilakukan dengan undian; hasil tidak dimaksudkan untuk digeneralisasi ke seluruh populasi siswa Indonesia.],
  [Hasil belajar diukur dengan lima butir pilihan ganda pada setiap form pretest, posttest, dan delayed posttest, serta map score dari 14 proposisi goal map. Delayed posttest dilaksanakan tujuh hari setelah sesi pertama sehingga mengukur retensi jangka pendek.],
  [Persepsi siswa diukur dengan kuesioner TAM enam butir (tiga butir perceived usefulness dan tiga butir perceived ease of use) serta kuesioner persepsi tujuh butir Likert dan satu pertanyaan terbuka. Penelitian ini tidak mengukur beban kognitif secara psikofisiologis, dan TAM bukan instrumen beban kognitif.],
  [Platform LearnMap berbasis peramban dan dijalankan di laboratorium komputer sekolah mitra. Penelitian ini tidak membandingkan LearnMap dengan platform Kit-Build asli.],
  [Penelitian tidak memakai kelompok tanpa perlakuan. Kedua kelompok sama-sama menggunakan Kit-Build; yang berbeda hanya model segmentasinya, sehingga hasil tidak dapat dipakai untuk menyimpulkan keunggulan Kit-Build terhadap pembelajaran konvensional.],
  [Selama rekonstruksi tidak ada umpan balik perbaikan atau expert map completion. Diagnosis baru dibuka setelah data terkumpul, dan urutan segmen tidak dikunci secara keras oleh sistem; kepatuhan diperiksa melalui instruksi, jumlah segmen yang dikunjungi, dan waktu aktivitas segmen.],
)
#section-heading([1.4.], [Tujuan Penelitian])
Tujuan penelitian ini adalah sebagai berikut.

#enum(numbering: "1.", indent: 1cm, body-indent: 0.5cm, spacing: 0.25em,
  [Mengembangkan platform LearnMap berbasis web yang menyediakan dua konfigurasi segmentasi pada satu goal map beserta alur eksperimen terkontrol.],
  [Membandingkan hasil belajar pada posttest dan delayed posttest antara kelompok Segmentasi Topik dan kelompok Segmentasi Kedalaman setelah mengontrol skor pretest.],
  [Membandingkan map score hasil diagnosis otomatis, termasuk rincian proposisi correct, missing, dan excessive, antara kedua kelompok.],
  [Membandingkan waktu penyelesaian rekonstruksi peta antara kedua kelompok.],
  [Membandingkan persepsi kegunaan dan persepsi kemudahan penggunaan (TAM) serta persepsi segmentasi antara kedua kelompok, lalu merumuskan rekomendasi empiris model segmentasi bagi guru dan perancang pembelajaran.],
)
#section-heading([1.5.], [Manfaat Penelitian])
#subsection-heading([1.5.1. Manfaat Teoretis])
Penelitian ini memperluas penerapan prinsip segmentasi dari penyajian multimedia dan tampilan peta konsep ke tugas rekonstruksi struktur pengetahuan. Temuan penelitian dapat menunjukkan apakah koherensi lokal yang lebih tinggi atau integrasi lintas lapisan yang lebih menuntut memberikan hasil belajar yang lebih baik pada Kit-Build. Penelitian ini juga mengisi celah perbandingan konfigurasi segmentasi pada Kit-Build dengan mengendalikan isi peta, komponen kit, dan jumlah segmen, serta menghubungkan teori beban kognitif dengan gagasan koherensi lokal dan proposisi lintas segmen. Selain itu, penelitian ini menyediakan bukti proses, bukan hanya skor akhir, sehingga dapat menjelaskan mengapa suatu konfigurasi unggul.

#subsection-heading([1.5.2. Manfaat Praktis])
Bagi guru, penelitian ini memberikan dasar empiris untuk memilih cara memotong goal map ketika materi harus disegmentasi, bukan sekadar mengandalkan intuisi. Guru juga memperoleh gambaran kesalahpahaman siswa melalui diagnosis proposisi. Bagi siswa, Kit-Build yang tersegmentasi dapat membantu mengelola materi kompleks dan melihat hubungan antarkonsep secara lebih terstruktur. Bagi sekolah dan peneliti lain, prosedur, instrumen, dan platform yang diuji dapat dipakai kembali untuk penelitian serupa pada materi atau jenjang yang berbeda. Jawaban terbuka siswa juga memberikan masukan tentang bagian segmentasi yang dirasakan membantu atau membingungkan.

#subsection-heading([1.5.3. Manfaat Teknis])
Penelitian ini menghasilkan platform LearnMap yang menyatukan dua konfigurasi segmentasi pada satu goal map, pemetaan kelompok belajar dengan kebijakan pinned, penguncian data penelitian setelah pretest pertama, verdict proposisi per segmen, pencatatan aktivitas segmen, Research Dashboard, serta ekspor Pre/Post Gain dan Anonymous Dataset. Ekspor Anonymous Dataset memungkinkan data dibagikan tanpa membuka identitas langsung. Fitur-fitur tersebut memungkinkan eksperimen segmentasi dilakukan dengan kontrol yang lebih ketat dan dapat direplikasi. Karena platform berbasis peramban, pelaksanaan penelitian tidak memerlukan instalasi perangkat lunak khusus di laboratorium sekolah.

#section-heading([1.6.], [Sistematika Penulisan])
Proposal skripsi ini terdiri atas tiga bab. Bab 1 Pendahuluan memuat latar belakang, rumusan masalah, batasan masalah, tujuan penelitian, manfaat penelitian, dan sistematika penulisan. Bab 2 Landasan Teori memuat telaah pustaka, penelitian terdahulu, celah penelitian, kerangka pemikiran, hipotesis, dan ringkasan bab. Bab 3 Metodologi Penelitian memuat jenis dan desain penelitian, waktu dan tempat, populasi dan sampel, variabel dan definisi operasional, sumber data dan teknik pengumpulan data, instrumen penelitian, tahapan penelitian, skenario penelitian, teknik analisis data, etika penelitian, batasan metodologis, jadwal penelitian, dan ringkasan bab. Bab 4 Hasil dan Pembahasan serta Bab 5 Kesimpulan dan Rekomendasi disusun setelah pengambilan dan analisis data.

#pagebreak()
#plain-heading([DAFTAR PUSTAKA])
#bib-entry([Alkhateeb, M., Hayashi, Y., Rajab, T., dan Hirashima, T. (2015). Comparison between Kit-Build and Scratch-Build Concept Mapping Methods in Supporting EFL Reading Comprehension. _The Journal of Information and Systems in Education_, _14_(1), 13–27. #link("https://doi.org/10.12937/ejsise.14.13")])
#bib-entry([Alkhateeb, M., Hayashi, Y., Rajab, T., dan Hirashima, T. (2016a). Experimental Use of Kit-Build Concept Map System to Support Reading Comprehension of EFL in Comparing with Selective Underlining Strategy. _International Journal of Advanced Computer Science and Applications_, _7_(4), 80–87. #link("https://doi.org/10.14569/IJACSA.2016.070410")])
#bib-entry([Alkhateeb, M., Hayashi, Y., Rajab, T., dan Hirashima, T. (2016b). Experimental Evaluation of the KB-mapping Method to Avoid Sentence-by-Sentence Map-building Style in EFL Reading with Concept Mapping. _The Journal of Information and Systems in Education_, _15_(1), 1–14. #link("https://doi.org/10.12937/ejsise.15.1")])
#bib-entry([Andoko, B. S., Hayashi, Y., Hirashima, T., dan Asri, A. N. (2020). Improving English reading for EFL readers with reviewing kit-build concept map. _Research and Practice in Technology Enhanced Learning_, _15_, 7. #link("https://doi.org/10.1186/s41039-020-00126-8")])
#bib-entry([Davis, F. D. (1989). Perceived Usefulness, Perceived Ease of Use, and User Acceptance of Information Technology. _MIS Quarterly_, _13_(3), 319–340. #link("https://doi.org/10.2307/249008")])
#bib-entry([Hirashima, T., Yamasaki, K., Fukuda, H., dan Funaoi, H. (2015). Framework of kit-build concept map for automatic diagnosis and its preliminary use. _Research and Practice in Technology Enhanced Learning_, _10_, 17. #link("https://doi.org/10.1186/s41039-015-0018-9")])
#bib-entry([Katagall, R., Dadde, R., Goudar, R. H., dan Rao, S. (2015). Concept mapping in education and semantic knowledge representation: An illustrative survey. _Procedia Computer Science_, _48_, 638–643. #link("https://doi.org/10.1016/j.procs.2015.04.146")])
#bib-entry([Khudhur, N., Pinandito, A., Hayashi, Y., dan Hirashima, T. (2024). Investigating the efficacy of partial decomposition in Kit-Build concept maps for reducing cognitive load and enhancing reading comprehension. _IEICE Transactions on Information and Systems_, _E107.D_(5), 714–727. #link("https://doi.org/10.1587/transinf.2023EDP7145")])
#bib-entry([Khudhur, N., Furtado, P. G. F., Hayashi, Y., dan Hirashima, T. (2026). From learner-built to expert concept maps: An evaluation of the effects of closed concept map recomposition on learning. _Research and Practice in Technology Enhanced Learning_, _21_, 021. #link("https://doi.org/10.58459/rptel.2026.21021")])
#bib-entry([Mayer, R. E. (2021). _Multimedia learning_ (edisi ke-3). Cambridge University Press.])
#bib-entry([Nesbit, J. C., dan Adesope, O. O. (2006). Learning with concept and knowledge maps: A meta-analysis. _Review of Educational Research_, _76_(3), 413–448. #link("https://doi.org/10.3102/00346543076003413")])
#bib-entry([Novak, J. D., dan Gowin, D. B. (1984). _Learning how to learn_. Cambridge University Press.])
#bib-entry([Nurmaya, Pinandito, A., Hayashi, Y., dan Hirashima, T. (2023). Promoting students' higher order thinking with concept map recomposition. _IEICE Transactions on Information and Systems_, _E106.D_(8), 1262–1274. #link("https://doi.org/10.1587/transinf.2022EDP7203")])
#bib-entry([Paas, F. G. W. C., dan Van Merriënboer, J. J. G. (1993). The efficiency of instructional conditions: An approach to combine mental effort and performance measures. _Human Factors_, _35_(4), 737–743. #link("https://doi.org/10.1177/001872089303500412")])
#bib-entry([Pailai, J., Wunnasri, W., Yoshida, K., Hayashi, Y., dan Hirashima, T. (2017). The practical use of Kit-Build concept map on formative assessment. _Research and Practice in Technology Enhanced Learning_, _12_, 20. #link("https://doi.org/10.1186/s41039-017-0060-x")])
#bib-entry([Pinandito, A., Hayashi, Y., dan Hirashima, T. (2021). Online Collaborative Kit-Build Concept Map: Learning Effect and Conversation Analysis in Collaborative Learning of English as a Foreign Language Reading Comprehension. _IEICE Transactions on Information and Systems_, _E104.D_(7), 981–991. #link("https://doi.org/10.1587/transinf.2020EDP7245")])
#bib-entry([Pinandito, A., Wulandari, C. P., Prasetya, D. D., Hayashi, Y., dan Hirashima, T. (2022). Knowledge reconstruction with Kit-Build concept map: A review from student experience. Dalam _Proceedings of the 7th International Conference on Sustainable Information Engineering and Technology_ (hlm. 263–270). Association for Computing Machinery. #link("https://doi.org/10.1145/3568231.3568274")])
#bib-entry([Pinandito, A., Kharisma, A. P., dan Akbar, M. A. (2025). Penerapan teori meaningful learning pada pengembangan media pembelajaran Kit-Build Concept Map berbasis knowledge reconstruction dengan sistem evaluasi dan feedback otomatis. _Jurnal Teknologi Informasi dan Ilmu Komputer_, _12_(2), 379–390. #link("https://doi.org/10.25126/jtiik.2025129435")])
#bib-entry([Rey, G. D., Beege, M., Nebel, S., Wirzberger, M., Schmitt, T. H., dan Schneider, S. (2019). A meta-analysis of the segmenting effect. _Educational Psychology Review_, _31_(2), 389–419. #link("https://doi.org/10.1007/s10648-018-9456-4")])
#bib-entry([Ridwan, R., Riatma, G. P., Nurhasan, U., Sintiya, E. S., dan Andoko, B. S. (2026). _Segmentation Approach to Improve the Efficiency of Concept Map Reconstruction Activity for Reading Support_. Dalam _2026 Ninth International Conference on Vocational Education and Electrical Engineering (ICVEE)_ (hlm. 116–121). IEEE. #link("https://doi.org/10.1109/ICVEE71133.2026.11766594")])
#bib-entry([Rismanto, R., Pinandito, A., Andoko, B. S., Hayashi, Y., dan Hirashima, T. (2024). Evaluating the Kit-Build concept mapping process using sub-map scoring. _Research and Practice in Technology Enhanced Learning_, _19_, 021. #link("https://doi.org/10.58459/rptel.2024.19021")])
#bib-entry([Rismanto, R., Hayashi, Y., dan Hirashima, T. (2026). The evaluation of concept map recomposition order and its effect on learning outcomes. _Research and Practice in Technology Enhanced Learning_, _21_, 032. #link("https://doi.org/10.58459/rptel.2026.21032")])
#bib-entry([Sadita, L., Hirashima, T., Hayashi, Y., Wunnasri, W., Pailai, J., Junus, K., dan Santoso, H. B. (2020). Collaborative concept mapping with reciprocal kit-build: a practical use in linear algebra course. _Research and Practice in Technology Enhanced Learning_, _15_, 19. #link("https://doi.org/10.1186/s41039-020-00238-1")])
#bib-entry([Schneider, S., Krieglstein, F., Beege, M., dan Rey, G. D. (2021). How organization highlighting through signaling, spatial contiguity and segmenting can influence learning with concept maps. _Computers and Education Open_, _2_, 100040. #link("https://doi.org/10.1016/j.caeo.2021.100040")])
#bib-entry([Schroeder, N. L., Nesbit, J. C., Anguiano, C. J., dan Adesope, O. O. (2018). Studying and constructing concept maps: A meta-analysis. _Educational Psychology Review_, _30_(2), 431–455. #link("https://doi.org/10.1007/s10648-017-9403-9")])
#bib-entry([Sweller, J., van Merriënboer, J. J. G., dan Paas, F. (2019). Cognitive architecture and instructional design: 20 years later. _Educational Psychology Review_, _31_(2), 261–292. #link("https://doi.org/10.1007/s10648-019-09465-5")])
