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


#set page(numbering: none)
#v(1.35cm)
#cover-title([EVALUASI SEGMENTASI TOPIK DAN SEGMENTASI KEDALAMAN PADA REKONSTRUKSI PETA KONSEP SERTA EFEKNYA TERHADAP PROSES DAN HASIL PEMBELAJARAN])
#v(0.7cm)
#cover-label([PROPOSAL SKRIPSI \ 2026])
#v(0.35cm)
#cover-line([Diajukan sebagai Salah Satu Syarat untuk Menempuh Ujian Akhir Sarjana Terapan \ Politeknik Negeri Malang])
#v(1.9cm)
#cover-author([Oleh: \ Alexander Agung Raya NIM. 2341720040])
#v(3.15cm)
#align(center, image("assets/logo-polinema.png", width: 4.0cm))
#v(2.1cm)
#cover-affiliation([#text(size: 13pt)[PROGRAM STUDI SARJANA TERAPAN TEKNIK INFORMATIKA] \ JURUSAN TEKNOLOGI INFORMASI \ POLITEKNIK NEGERI MALANG \ 2026])
#pagebreak()
#set page(numbering: "i")
#counter(page).update(2)
#front-heading([ABSTRAK])
Penelitian terdahulu menunjukkan bahwa segmentasi dapat membantu siswa mengelola beban kognitif, tetapi perbandingan konfigurasi segmentasi pada rekonstruksi peta konsep Kit-Build belum banyak diuji. Penelitian ini membandingkan Segmentasi Topik yang bersifat disjoint (P1–P4) dan Segmentasi Kedalaman yang bersifat kumulatif (D1–D4) pada goal map Rantai Makanan yang sama, dengan 13 konsep, 14 proposisi, empat segmen, dan komponen kit yang identik. Karena kedua konfigurasi berbeda pada basis pemotongan sekaligus sifat keanggotaan segmen, perbandingan ditafsirkan sebagai efek model segmentasi secara keseluruhan. Penelitian menggunakan desain kuasi-eksperimen pada dua kelas utuh (sekitar 60 siswa; sekitar 30 siswa per kelompok) yang ditugaskan melalui undian kelas; satu kelas menggunakan Segmentasi Topik dan kelas lainnya menggunakan Segmentasi Kedalaman. Hasil belajar diukur melalui posttest dan delayed posttest tujuh hari dengan pretest sebagai kovariat, kualitas dan efisiensi rekonstruksi diukur melalui map score dan waktu penyelesaian, sedangkan persepsi siswa diukur melalui kuesioner persepsi segmentasi serta TAM untuk perceived usefulness (PU) dan perceived ease of use (PEoU). Analisis menggunakan ANCOVA, dengan uji Welch atau Mann–Whitney sebagai alternatif bila asumsi tidak terpenuhi. Penelitian ini diharapkan memberikan dasar empiris bagi guru dalam memilih konfigurasi segmentasi Kit-Build.

*Kata kunci:* Kit-Build Concept Map, segmentasi, rekonstruksi peta konsep, kuasi-eksperimen, LearnMap

#pagebreak()
#front-heading([DAFTAR ISI])
#outline(title: none, depth: 3)
#pagebreak()
#front-heading([DAFTAR TABEL])
#outline(title: none, target: figure.where(kind: table))
#pagebreak()
#front-heading([DAFTAR GAMBAR])
#outline(title: none, target: figure.where(kind: image))
#pagebreak()
#set page(numbering: "1")
#counter(page).update(1)
#place(hide[#heading(level: 1)[BAB 1. PENDAHULUAN]])
#chapter-heading-tight([BAB 1.], [PENDAHULUAN])
#place(hide[#heading(level: 2)[1.1. Latar Belakang]])
#section-heading-top([1.1.], [Latar Belakang])
#place(hide[#heading(level: 3)[1.1.1. Pentingnya Pemahaman Konsep dan Peta Konsep]])
#subsection-heading([1.1.1. Pentingnya Pemahaman Konsep dan Peta Konsep])
Pemahaman konsep merupakan inti pembelajaran bermakna. Novak dan Gowin (1984) menjelaskan bahwa belajar bermakna terjadi ketika pengetahuan baru dihubungkan secara bermakna dengan struktur kognitif yang sudah dimiliki siswa, bukan sekadar dihafalkan sebagai potongan informasi yang berdiri sendiri. Dalam pembelajaran sains, pemahaman semacam ini penting karena materi tersusun dari hubungan antarkonsep. Pada materi rantai makanan, misalnya, siswa perlu memahami hubungan antara produsen, konsumen, pengurai, aliran energi, dan jaring makanan, bukan hanya mengingat nama setiap komponen.

Peta konsep menyediakan cara untuk merepresentasikan hubungan tersebut. Peta konsep menampilkan konsep sebagai simpul dan hubungan antarkonsep sebagai proposisi yang terdiri dari dua konsep dan kata penghubung. Meta-analisis menunjukkan bahwa peta konsep bermanfaat bagi hasil belajar, baik ketika dipelajari maupun ketika disusun oleh siswa (Nesbit dan Adesope, 2006; Schroeder et al., 2018). Peta konsep juga telah lama dipakai di pendidikan untuk membantu siswa mengorganisasi informasi, menghubungkan ide, dan menilai struktur pemahaman (Katagall et al., 2015).

Namun, tes yang banyak dipakai di sekolah belum tentu menangkap struktur pemahaman tersebut. Butir pilihan ganda dapat mengukur ingatan dan pemahaman dasar, tetapi sulit menunjukkan hubungan mana yang sudah dipahami siswa dan hubungan mana yang masih keliru. Guru membutuhkan aktivitas belajar yang sekaligus menghasilkan gambaran tentang struktur pengetahuan siswa, termasuk hubungan yang keliru atau belum terbentuk. Peta konsep menjawab kebutuhan itu karena dapat dipakai sebagai asesmen formatif, tetapi penerapannya di kelas menghadapi kendala penilaian.

#place(hide[#heading(level: 3)[1.1.2. Hambatan Peta Konsep Open-Ended dan Penilaian Manual]])
#subsection-heading([1.1.2. Hambatan Peta Konsep Open-Ended dan Penilaian Manual])
Pada peta konsep open-ended, siswa bebas menentukan konsep yang dimasukkan, kata penghubung yang dipakai, dan tata letak peta. Kebebasan ini dapat mendorong eksplorasi, tetapi juga menambah beban kognitif karena siswa harus mengambil banyak keputusan sekaligus. Selain itu, dua siswa dapat menghasilkan peta yang berbeda tetapi sama-sama valid, sehingga penilaian otomatis menjadi sulit. Guru harus memeriksa peta satu per satu, membandingkan hubungan antarkonsep, dan menilai apakah setiap hubungan dapat diterima. Proses tersebut memakan waktu dan rentan terhadap perbedaan penafsiran antarpenguji; penilaian manual juga sulit direplikasi karena hubungan yang sama dapat ditulis dengan kata penghubung yang berbeda.

Kesulitan penilaian tersebut membatasi manfaat peta konsep untuk asesmen formatif. Umpan balik yang seharusnya dapat segera diberikan kepada siswa sering tertunda, sedangkan guru tidak memperoleh gambaran cepat tentang kesalahpahaman seluruh kelas. Di sisi lain, menghilangkan tugas menyusun peta dan menggantinya dengan pilihan ganda juga menghilangkan kesempatan siswa membangun hubungan antarkonsep secara aktif. Diperlukan pendekatan yang mempertahankan aktivitas konstruksi peta, tetapi membuat hasilnya dapat dibandingkan dan didiagnosis secara otomatis.

#place(hide[#heading(level: 3)[1.1.3. Kit-Build Concept Map sebagai Solusi]])
#subsection-heading([1.1.3. Kit-Build Concept Map sebagai Solusi])
Kit-Build Concept Map menawarkan jalan tengah melalui pemetaan konsep close-ended. Hirashima et al. (2015) menjelaskan bahwa guru atau ahli materi menyusun goal map, yaitu peta yang merepresentasikan pemahaman yang diharapkan. Goal map kemudian diuraikan menjadi kit yang berisi simpul konsep dan kata penghubung, tanpa menyertakan tautan antarkomponen. Siswa menerima kit tersebut dan merekonstruksi learner map dengan menyusun kembali hubungan antarkonsep. Karena goal map dan learner map memakai komponen yang sama, sistem dapat membandingkan keduanya pada tingkat proposisi dan mengklasifikasikan setiap proposisi sebagai correct, missing, atau excessive. Proposisi correct adalah proposisi yang muncul pada goal map dan learner map; proposisi missing ada pada goal map tetapi tidak dibangun siswa; proposisi excessive dibangun siswa tetapi tidak ada pada goal map. Map score dihitung dari proporsi proposisi goal yang berhasil direkonstruksi dengan benar.

Sifat close-ended tersebut membuat diagnosis dapat dilakukan otomatis dan konsisten. Guru tidak perlu menilai setiap peta secara manual, sedangkan siswa tetap mengerjakan tugas yang menuntut pemahaman struktural. Penelitian terdahulu menunjukkan bahwa Kit-Build mendukung pemahaman bacaan bahasa Inggris (Alkhateeb et al., 2015; Alkhateeb et al., 2016a; Alkhateeb et al., 2016b; Andoko et al., 2020), asesmen formatif (Pailai et al., 2017), keterampilan berpikir tingkat tinggi (Nurmaya et al., 2023), pembelajaran kolaboratif (Pinandito et al., 2021; Sadita et al., 2020), dan pengalaman siswa (Pinandito et al., 2022). Kit-Build juga telah dikembangkan di Indonesia dengan penekanan pada rekonstruksi bertahap dan umpan balik otomatis (Pinandito et al., 2025), serta diuji dengan variasi umpan balik dan dekomposisi parsial (Khudhur et al., 2024; Khudhur et al., 2026).

Meskipun demikian, kerangka Kit-Build pada dasarnya membagi aktivitas menjadi tugas segmentasi yang dikerjakan guru dan tugas strukturalisasi yang dikerjakan siswa (Hirashima et al., 2015). Pembagian tersebut menjelaskan siapa yang memotong materi, tetapi belum menetapkan bagaimana goal map yang besar sebaiknya dipotong. Cara guru memilih batas segmen masih terbuka sebagai keputusan desain, dan keputusan itu belum diuji secara sistematis sebagai variabel penelitian.

#place(hide[#heading(level: 3)[1.1.4. Masalah Segmentasi pada Goal Map Berukuran Besar]])
#subsection-heading([1.1.4. Masalah Segmentasi pada Goal Map Berukuran Besar])
Goal map untuk materi sekolah dapat memuat banyak konsep dan proposisi. Jika seluruh komponen kit disajikan sekaligus, siswa harus mengelola banyak informasi dalam memori kerja yang kapasitasnya terbatas. Teori beban kognitif menjelaskan bahwa beban ekstrinsik yang berasal dari cara materi disajikan dapat dikurangi melalui desain yang tepat (Sweller et al., 2019). Prinsip segmentasi dalam pembelajaran multimedia menyarankan agar materi kompleks disajikan dalam bagian-bagian bermakna yang dapat diproses secara bergiliran (Mayer, 2021). Meta-analisis Rey et al. (2019) terhadap 56 investigasi dan 88 perbandingan menemukan bahwa segmentasi memberikan efek kecil hingga menengah pada retensi dan transfer serta menurunkan beban kognitif.

Bukti pada Kit-Build sejalan dengan gagasan tersebut. Khudhur et al. (2024) menunjukkan bahwa dekomposisi parsial pada Kit-Build menurunkan beban kognitif tanpa menurunkan hasil belajar dan motivasi. Ridwan et al. (2026) membandingkan rekonstruksi per segmen paragraf dengan rekonstruksi peta utuh pada 53 siswa SMP di Malang untuk materi tata surya; kelompok tersegmentasi memperoleh map score, waktu pengerjaan, dan indeks efisiensi tugas yang lebih baik, dengan indeks efisiensi dihitung menggunakan formula Paas dan Van Merriënboer (1993). Studi tersebut belum menyertakan posttest khusus untuk mengukur pemahaman bacaan, sehingga efek segmentasi terhadap hasil belajar membaca masih perlu diuji. Temuan-temuan itu menunjukkan bahwa segmentasi membantu, tetapi belum menjawab pertanyaan tentang bagaimana goal map sebaiknya dipotong. Dalam praktik, guru menentukan segmen berdasarkan urutan bacaan atau intuisi, padahal pilihan batas segmen menentukan hubungan mana yang dapat diselesaikan lebih dahulu dan hubungan mana yang harus melintasi segmen.

Pada goal map Rantai Makanan yang dipakai dalam penelitian ini, terdapat 13 konsep dan 14 proposisi yang disusun dari bacaan empat paragraf. Materi ini dipilih karena strukturnya hierarkis dan hubungan antarkonsepnya dapat direpresentasikan sebagai proposisi yang dapat didiagnosis secara otomatis. Goal map tersebut dapat dipotong dengan setidaknya dua basis yang berbeda. Segmentasi Topik mengikuti struktur topik dan paragraf bacaan, menghasilkan empat segmen disjoint P1–P4 dengan 4, 3, 2, dan 4 konsep. Delapan dari empat belas proposisi berada di dalam satu segmen, sehingga koherensi lokalnya 57%. Segmentasi Kedalaman mengikuti lapisan kedalaman graf goal map, menghasilkan empat lapisan kumulatif D1–D4 dengan 1, 5, 12, dan 13 konsep. Hanya dua proposisi yang berada di dalam satu lapisan, sehingga koherensi lokalnya 14%. Kedua konfigurasi memakai jumlah segmen yang sama, yaitu empat, dan komponen kit yang identik; yang berbeda adalah cara konsep dikelompokkan dan diurutkan.

Perbedaan profil tersebut menimbulkan tuntutan pemrosesan yang berbeda. Segmentasi Topik menyediakan potongan lokal yang lebih koheren sehingga siswa dapat menyelesaikan banyak proposisi di dalam satu segmen, tetapi siswa perlu menghubungkan kembali potongan-potongan tersebut menjadi peta utuh. Segmentasi Kedalaman menuntut siswa menjaga hubungan yang sudah dibangun sambil menambahkan lapisan baru, sehingga beban koordinasi lintas lapisan meningkat, tetapi struktur hierarkis peta menjadi lebih jelas. Belum ada bukti empiris yang menentukan konfigurasi mana yang lebih menguntungkan pada rekonstruksi Kit-Build.

#place(hide[#heading(level: 3)[1.1.5. Pertanyaan yang Belum Terjawab: Basis Pemotongan]])
#subsection-heading([1.1.5. Pertanyaan yang Belum Terjawab: Basis Pemotongan])
Penelitian Kit-Build yang ada sebagian besar membandingkan Kit-Build dengan metode lain, seperti scratch-build, selective underlining, peringkasan, pembelajaran kolaboratif, atau Kit-Build dengan umpan balik tambahan (Alkhateeb et al., 2015; Alkhateeb et al., 2016a; Alkhateeb et al., 2016b; Andoko et al., 2020; Pailai et al., 2017; Pinandito et al., 2021). Perbandingan tersebut menjawab pertanyaan apakah Kit-Build lebih baik daripada metode lain, tetapi tidak menjawab pertanyaan bagaimana Kit-Build sebaiknya dikonfigurasi ketika goal map harus dipotong.

Studi tentang segmentasi peta konsep juga belum mengisi celah tersebut. Schneider et al. (2021) memanipulasi tampilan peta yang dibaca siswa melalui signaling, kedekatan spasial, dan segmentasi, bukan tugas rekonstruksi. Khudhur et al. (2024) mengubah jumlah komponen yang sudah terhubung sebelum siswa merekonstruksi, sehingga tidak memvariasikan letak batas antarunit. Rismanto et al. (2024) mengembangkan sub-map scoring untuk menilai kesinambungan proses, sedangkan Rismanto et al. (2026) mengamati urutan rekonstruksi yang muncul secara alami. Keduanya menunjukkan bahwa proses mengandung informasi yang tidak tertangkap skor akhir, tetapi tidak memberikan desain segmentasi yang berbeda kepada kelompok yang berbeda. Dengan demikian, literatur belum menguji letak batas segmen sebagai variabel desain yang diberikan secara eksperimental kepada kelompok yang berbeda.

Di konteks Indonesia, Ridwan et al. (2026) membandingkan segmentasi paragraf dengan peta utuh, sedangkan Pinandito et al. (2025) berfokus pada tahapan rekonstruksi dan umpan balik otomatis. Belum ada studi yang membandingkan dua konfigurasi segmentasi pada goal map yang sama dengan mengendalikan isi peta, komponen kit, dan jumlah segmen, lalu mengujinya secara eksperimental pada kelompok yang berbeda. Penelitian ini mengisi celah tersebut dengan membandingkan Segmentasi Topik yang disjoint dan Segmentasi Kedalaman yang kumulatif pada goal map Rantai Makanan yang sama, dengan 13 konsep, 14 proposisi, empat segmen, dan komponen kit yang identik.

Dengan demikian, ada tiga pertanyaan yang belum dijawab literatur: apakah dua konfigurasi segmentasi pada goal map yang sama menghasilkan proses dan hasil belajar yang berbeda; bagaimana perbedaan itu tercermin pada koherensi lokal, map score, dan waktu rekonstruksi; serta apakah perbedaan tersebut sejalan dengan persepsi siswa. Kontribusi penelitian ini terletak pada perbandingan eksperimental dua model segmentasi dengan isi peta, komponen kit, dan jumlah segmen yang identik, pengukuran proses dan hasil secara bersamaan, serta platform LearnMap yang mendukung eksperimen terkontrol.

#place(hide[#heading(level: 3)[1.1.6. Platform LearnMap sebagai Sarana Eksperimen Terkontrol]])
#subsection-heading([1.1.6. Platform LearnMap sebagai Sarana Eksperimen Terkontrol])
Untuk menguji perbandingan tersebut diperlukan platform yang dapat menyajikan dua konfigurasi segmentasi pada satu goal map dan mencatat proses siswa secara terperinci. LearnMap adalah reimplementasi Kit-Build berbasis web yang dikembangkan dalam penelitian ini. Platform ini menyatukan editor goal map, konfigurasi segmentasi bernama, pembangkitan kit, kanvas rekonstruksi learner map, diagnosis proposisi otomatis, formulir pretest, posttest, dan delayed posttest, kuesioner persepsi dan TAM, pengelolaan cohort, pemetaan kelompok belajar, penguncian assignment setelah pretest pertama, pencatatan aktivitas segmen, Sheet Analytics, Export Pre/Post Gain, Export Anonymous Dataset, dan Research Dashboard.

Fitur pemetaan kelompok belajar memungkinkan peneliti menetapkan Grup Control ke Segmentasi Topik dan Grup Experiment ke Segmentasi Kedalaman. Setelah pretest pertama dikirim, pemetaan kelompok, formulir, dan segmen pada assignment dikunci sehingga kelompok dan konfigurasi yang tercatat tidak berubah selama pengambilan data. Siswa tidak melihat pemilih konfigurasi; mereka langsung memperoleh konfigurasi sesuai kelompoknya, dan opsi menampilkan seluruh peta tanpa segmen dinonaktifkan pada eksperimen utama. Platform mencatat jumlah segmen yang dikunjungi, waktu aktivitas segmen, waktu rekonstruksi, map score, serta rincian proposisi correct, missing, dan excessive. Dengan dukungan tersebut, penelitian dapat menggunakan desain kuasi-eksperimen pada dua kelas utuh (sekitar 60 siswa; sekitar 30 siswa per kelompok) dengan pretest sebagai kovariat, posttest, delayed posttest tujuh hari, serta kuesioner TAM untuk perceived usefulness (PU) dan perceived ease of use (PEoU) (Davis, 1989). Persepsi siswa juga dilengkapi kuesioner persepsi segmentasi tujuh butir dan satu pertanyaan terbuka untuk menangkap alasan di balik penilaian mereka.

Hasil penelitian diharapkan memberikan dasar empiris bagi guru dan perancang pembelajaran dalam memilih konfigurasi segmentasi goal map. Penelitian ini tidak menguji apakah Kit-Build lebih baik daripada pembelajaran konvensional, melainkan membandingkan dua model segmentasi di dalam Kit-Build pada materi dan komponen yang sama. Dengan demikian, perbedaan proses dan hasil dapat diatribusikan pada model segmentasi yang diuji, bukan pada perbedaan isi materi, jumlah komponen, atau preferensi siswa.

#place(hide[#heading(level: 2)[1.2. Rumusan Masalah]])
#section-heading([1.2.], [Rumusan Masalah])
Berdasarkan latar belakang tersebut, rumusan masalah penelitian ini adalah sebagai berikut.

#enum(numbering: "1.", indent: 1cm, body-indent: 0.5cm, spacing: 0.25em,
  [Apakah terdapat perbedaan hasil belajar pada posttest dan delayed posttest antara kelompok yang menggunakan Segmentasi Topik dan kelompok yang menggunakan Segmentasi Kedalaman setelah mengontrol skor pretest?],
  [Apakah terdapat perbedaan map score hasil diagnosis otomatis antara kelompok Segmentasi Topik dan kelompok Segmentasi Kedalaman?],
  [Apakah terdapat perbedaan waktu penyelesaian rekonstruksi peta antara kedua kelompok?],
  [Apakah terdapat perbedaan persepsi kegunaan (perceived usefulness) dan persepsi kemudahan penggunaan (perceived ease of use) antara kedua kelompok?],
)
Keempat rumusan masalah tersebut selaras dengan hipotesis H1–H4 yang dirumuskan pada Subbab 2.5.

#place(hide[#heading(level: 2)[1.3. Batasan Masalah]])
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
#place(hide[#heading(level: 2)[1.4. Tujuan Penelitian]])
#section-heading([1.4.], [Tujuan Penelitian])
Tujuan penelitian ini adalah sebagai berikut.

#enum(numbering: "1.", indent: 1cm, body-indent: 0.5cm, spacing: 0.25em,
  [Mengembangkan platform LearnMap berbasis web yang menyediakan dua konfigurasi segmentasi pada satu goal map beserta alur eksperimen terkontrol.],
  [Membandingkan hasil belajar pada posttest dan delayed posttest antara kelompok Segmentasi Topik dan kelompok Segmentasi Kedalaman setelah mengontrol skor pretest.],
  [Membandingkan map score hasil diagnosis otomatis, termasuk rincian proposisi correct, missing, dan excessive, antara kedua kelompok.],
  [Membandingkan waktu penyelesaian rekonstruksi peta antara kedua kelompok.],
  [Membandingkan persepsi kegunaan dan persepsi kemudahan penggunaan (TAM) serta persepsi segmentasi antara kedua kelompok, lalu merumuskan rekomendasi empiris model segmentasi bagi guru dan perancang pembelajaran.],
)
#place(hide[#heading(level: 2)[1.5. Manfaat Penelitian]])
#section-heading([1.5.], [Manfaat Penelitian])
#place(hide[#heading(level: 3)[1.5.1. Manfaat Teoretis]])
#subsection-heading([1.5.1. Manfaat Teoretis])
Penelitian ini memperluas penerapan prinsip segmentasi dari penyajian multimedia dan tampilan peta konsep ke tugas rekonstruksi struktur pengetahuan. Temuan penelitian dapat menunjukkan apakah koherensi lokal yang lebih tinggi atau integrasi lintas lapisan yang lebih menuntut memberikan hasil belajar yang lebih baik pada Kit-Build. Penelitian ini juga mengisi celah perbandingan konfigurasi segmentasi pada Kit-Build dengan mengendalikan isi peta, komponen kit, dan jumlah segmen, serta menghubungkan teori beban kognitif dengan gagasan koherensi lokal dan proposisi lintas segmen. Selain itu, penelitian ini menyediakan bukti proses, bukan hanya skor akhir, sehingga dapat menjelaskan mengapa suatu konfigurasi unggul.

#place(hide[#heading(level: 3)[1.5.2. Manfaat Praktis]])
#subsection-heading([1.5.2. Manfaat Praktis])
Bagi guru, penelitian ini memberikan dasar empiris untuk memilih cara memotong goal map ketika materi harus disegmentasi, bukan sekadar mengandalkan intuisi. Guru juga memperoleh gambaran kesalahpahaman siswa melalui diagnosis proposisi. Bagi siswa, Kit-Build yang tersegmentasi dapat membantu mengelola materi kompleks dan melihat hubungan antarkonsep secara lebih terstruktur. Bagi sekolah dan peneliti lain, prosedur, instrumen, dan platform yang diuji dapat dipakai kembali untuk penelitian serupa pada materi atau jenjang yang berbeda. Jawaban terbuka siswa juga memberikan masukan tentang bagian segmentasi yang dirasakan membantu atau membingungkan.

#place(hide[#heading(level: 3)[1.5.3. Manfaat Teknis]])
#subsection-heading([1.5.3. Manfaat Teknis])
Penelitian ini menghasilkan platform LearnMap yang menyatukan dua konfigurasi segmentasi pada satu goal map, pemetaan kelompok belajar dengan kebijakan pinned, penguncian data penelitian setelah pretest pertama, verdict proposisi per segmen, pencatatan aktivitas segmen, Research Dashboard, serta ekspor Pre/Post Gain dan Anonymous Dataset. Ekspor Anonymous Dataset memungkinkan data dibagikan tanpa membuka identitas langsung. Fitur-fitur tersebut memungkinkan eksperimen segmentasi dilakukan dengan kontrol yang lebih ketat dan dapat direplikasi. Karena platform berbasis peramban, pelaksanaan penelitian tidak memerlukan instalasi perangkat lunak khusus di laboratorium sekolah.

#place(hide[#heading(level: 2)[1.6. Sistematika Penulisan]])
#section-heading([1.6.], [Sistematika Penulisan])
Proposal skripsi ini terdiri atas tiga bab. Bab 1 Pendahuluan memuat latar belakang, rumusan masalah, batasan masalah, tujuan penelitian, manfaat penelitian, dan sistematika penulisan. Bab 2 Landasan Teori memuat telaah pustaka, penelitian terdahulu, celah penelitian, kerangka pemikiran, hipotesis, dan ringkasan bab. Bab 3 Metodologi Penelitian memuat jenis dan desain penelitian, waktu dan tempat, populasi dan sampel, variabel dan definisi operasional, sumber data dan teknik pengumpulan data, instrumen penelitian, tahapan penelitian, skenario penelitian, teknik analisis data, etika penelitian, batasan metodologis, jadwal penelitian, dan ringkasan bab. Bab 4 Hasil dan Pembahasan serta Bab 5 Kesimpulan dan Rekomendasi disusun setelah pengambilan dan analisis data.

#pagebreak()
#place(hide[#heading(level: 1)[BAB 2. LANDASAN TEORI]])
#chapter-heading([BAB 2.], [LANDASAN TEORI])
Bab ini menyajikan landasan teoretis dan penelitian terdahulu yang mendasari penelitian ini. Pembahasan dimulai dari peta konsep dan proposisi, Kit-Build Concept Map, beban kognitif dan prinsip segmentasi, segmentasi pada peta konsep, diagnosis otomatis dan asesmen formatif, Technology Acceptance Model, serta platform LearnMap. Setelah itu, bab ini menelaah penelitian terdahulu, merumuskan celah penelitian, menyusun kerangka pemikiran, dan merumuskan hipotesis yang diuji pada Bab 3. Telaah diarahkan untuk menjawab tiga pertanyaan yang diajukan pada Subbab 1.1.5 dan menurunkan hipotesis H1–H4 yang selaras dengan rumusan masalah pada Subbab 1.2.

#place(hide[#heading(level: 2)[2.1. Telaah Pustaka]])
#section-heading([2.1.], [Telaah Pustaka])
#place(hide[#heading(level: 3)[2.1.1. Peta Konsep dan Proposisi]])
#subsection-heading([2.1.1. Peta Konsep dan Proposisi])
Peta konsep berakar pada gagasan belajar bermakna, yaitu ketika pengetahuan baru dikaitkan dengan struktur kognitif yang sudah dimiliki siswa dan disusun secara hierarkis (Novak dan Gowin, 1984). Peta konsep merepresentasikan pengetahuan sebagai jaringan konsep yang dihubungkan oleh kata penghubung (Novak, 1990). Konsep digambarkan sebagai simpul, sedangkan hubungan antarkonsep digambarkan sebagai tautan berlabel. Dua konsep yang dihubungkan satu kata penghubung membentuk proposisi, yaitu satuan makna terkecil dalam peta konsep (Novak dan Gowin, 1984). Contohnya, konsep "tumbuhan" dan "fotosintesis" yang dihubungkan kata "menghasilkan" membentuk proposisi "tumbuhan menghasilkan fotosintesis". Kualitas pemahaman siswa dinilai dari kesesuaian proposisi yang dibangunnya terhadap struktur pengetahuan yang diharapkan.

Pemetaan konsep mendorong siswa mengidentifikasi gagasan utama, menghubungkannya, dan menyusun struktur yang koheren. Aktivitas ini membuat pemahaman yang sebelumnya implisit menjadi representasi yang dapat diperiksa (Katagall et al., 2015). Bukti empiris mengenai manfaatnya cukup kuat. Meta-analisis Nesbit dan Adesope (2006) atas 55 studi dengan 5.818 partisipan menemukan bahwa penggunaan peta konsep berhubungan dengan peningkatan retensi pengetahuan. Meta-analisis Schroeder et al. (2018) atas 142 ukuran efek dengan 11.814 partisipan menemukan efek moderat yang signifikan (g = 0,58), dengan efek yang lebih besar ketika siswa membangun peta sendiri (g = 0,72) daripada ketika siswa hanya mempelajari peta yang sudah jadi (g = 0,43).

Temuan meta-analisis tersebut relevan bagi penelitian ini karena Kit-Build adalah tugas membangun peta, bukan tugas membaca peta. Siswa tidak menerima peta jadi, tetapi menerima komponen dan menyusunnya kembali. Dengan demikian, manfaat yang diharapkan berasal dari proses konstruksi, bukan dari paparan visual semata. Perbedaan pentingnya, pada Kit-Build siswa tidak bebas memilih konsep dan kata penghubung; komponen sudah ditentukan guru. Kebebasan yang tersisa adalah menyusun hubungan antarkomponen, dan di situlah segmentasi bekerja.

#place(hide[#heading(level: 3)[2.1.2. Kit-Build Concept Map]])
#subsection-heading([2.1.2. Kit-Build Concept Map])
Kit-Build Concept Map adalah metode pemetaan konsep close-ended yang membagi aktivitas menjadi tugas segmentasi dan tugas strukturalisasi (Hirashima et al., 2015). Tugas segmentasi dikerjakan guru ketika mengenali konsep dan kata penghubung penting lalu menyusunnya menjadi goal map, sedangkan tugas strukturalisasi dikerjakan siswa ketika merekonstruksi learner map. Istilah tugas segmentasi di sini berbeda dari segmentasi goal map yang diteliti dalam skripsi ini: yang pertama adalah bagian dari alur Kit-Build, sedangkan yang kedua adalah desain pemotongan goal map menjadi segmen-segmen terurut. Goal map adalah peta yang diharapkan, disiapkan guru atau ahli materi. Kit adalah himpunan hasil dekomposisi goal map berupa simpul konsep dan kata penghubung yang diacak; tautan antarkomponen tidak disertakan. Learner map adalah peta hasil rekonstruksi siswa menggunakan komponen kit tersebut. Karena goal map dan learner map memakai komponen yang sama, sistem dapat membandingkan keduanya pada tingkat proposisi secara persis.

Perbandingan tersebut menghasilkan tiga kategori proposisi. Proposisi correct adalah proposisi yang muncul pada goal map dan learner map. Proposisi missing adalah proposisi yang ada pada goal map tetapi tidak dibangun siswa. Proposisi excessive adalah proposisi yang dibangun siswa tetapi tidak ada pada goal map (Hirashima et al., 2015). Skor peta atau map score dihitung sebagai proporsi proposisi goal map yang berhasil direkonstruksi dengan benar:

#formula([map score = (M / T\_goal) × 100%])
dengan M adalah jumlah proposisi yang cocok dan T\_goal adalah jumlah proposisi pada goal map. Proposisi excessive dilaporkan terpisah dan tidak menurunkan skor utama. Kebijakan ini memberi ruang eksplorasi kepada siswa: hubungan yang salah tetap terlihat sebagai informasi diagnostik, tetapi tidak menghukum siswa yang mencoba menghubungkan konsep dengan cara berbeda.

Siklus kerja Kit-Build ditunjukkan pada Gambar 2.1. Guru menyusun goal map, sistem membangkitkan kit, siswa merekonstruksi learner map, dan sistem mendiagnosis kesesuaiannya. Bagi penelitian ini, sifat close-ended tersebut adalah kunci kontrol eksperimen. Dua kelompok dapat menerima goal map, komponen kit, dan jumlah segmen yang sama; satu-satunya perbedaan adalah cara komponen dikelompokkan dan diurutkan. Karena komponennya identik, perbedaan hasil dapat diatribusikan pada desain segmentasi, bukan pada perbedaan isi atau tingkat kesulitan materi.

#figure-wrap(image("figures/fig-siklus-kitbuild.png", width: 82%), [Gambar~2.1:~Siklus Kit-Build Concept Map])
#place(hide[#figure([], caption: [Gambar~2.1:~Siklus Kit-Build Concept Map], kind: image, numbering: none)])
#place(hide[#heading(level: 3)[2.1.3. Beban Kognitif dan Prinsip Segmentasi]])
#subsection-heading([2.1.3. Beban Kognitif dan Prinsip Segmentasi])
Teori beban kognitif menyatakan bahwa kapasitas memori kerja terbatas, sehingga desain pembelajaran harus mengelola beban yang ditimbulkan materi dan penyajiannya (Sweller et al., 2019). Beban intrinsik ditentukan oleh kompleksitas materi dan pengetahuan awal siswa. Beban ekstrinsik ditimbulkan oleh cara materi disajikan, misalnya tampilan yang berlebihan atau instruksi yang membingungkan. Beban germane adalah usaha kognitif yang membangun skema dan pemahaman. Desain yang baik menekan beban ekstrinsik agar sumber daya memori kerja lebih banyak dipakai untuk pemrosesan germane.

Prinsip segmentasi mengoperasionalkan gagasan tersebut pada materi yang kompleks. Materi yang disajikan terus-menerus dalam satu kesatuan dapat membebani memori kerja karena siswa belum selesai memproses satu bagian ketika bagian berikutnya sudah tiba. Dengan memecah materi menjadi segmen bermakna yang diproses bergiliran, siswa diberi kesempatan menuntaskan pemrosesan satu bagian sebelum berpindah ke bagian berikutnya (Mayer, 2021). Meta-analisis Rey et al. (2019) menegaskan efek positif segmentasi pada retensi, transfer, dan beban kognitif, meskipun efeknya bervariasi menurut pengetahuan awal dan jenis materi.

Pada Kit-Build, analogi segmentasi tidak sepenuhnya sama dengan multimedia. Pada multimedia, segmen adalah potongan penyajian yang dikendalikan waktu atau tombol pengguna. Pada Kit-Build, segmen adalah potongan struktur pengetahuan: sekelompok konsep yang diperkenalkan sebagai satu unit, sementara proposisi yang menghubungkan unit berbeda baru dapat dibangun ketika unit yang bersangkutan tersedia. Karena itu, segmentasi pada Kit-Build bukan sekadar memecah tampilan, melainkan mengatur urutan dan batas pertumbuhan peta yang direkonstruksi siswa. Persoalan desainnya adalah menentukan di mana batas itu diletakkan dan berapa banyak integrasi lintas batas yang harus dilakukan siswa.

Goal map Rantai Makanan dengan 13 konsep dan 14 proposisi memberikan contoh konkret. Tanpa segmentasi, seluruh komponen harus dikelola sekaligus, sedangkan dengan empat segmen siswa menghadapi subset konsep yang lebih kecil pada setiap tahap. Namun, cara memilih subset itulah yang menentukan berapa banyak proposisi yang dapat diselesaikan di dalam segmen dan berapa banyak yang harus melintasi batas segmen. Dua konfigurasi dapat memakai jumlah segmen yang sama tetapi menghasilkan profil batas yang berbeda, sehingga tuntutan pemrosesan yang dihadapi siswa juga berbeda.

#place(hide[#heading(level: 3)[2.1.4. Segmentasi pada Peta Konsep: Unit, Batas, dan Koherensi Lokal]])
#subsection-heading([2.1.4. Segmentasi pada Peta Konsep: Unit, Batas, dan Koherensi Lokal])
Dalam penelitian ini, desain segmentasi didefinisikan sebagai pembagian terurut konsep-konsep goal map menjadi beberapa unit atau segmen. Setiap segmen memiliki himpunan konsep anggota, warna, dan bingkai visual. Tautan yang menghubungkan dua konsep dalam segmen yang sama disertakan sebagai bagian segmen; tautan yang menghubungkan konsep di segmen berbeda menjadi proposisi lintas segmen. Dengan definisi ini, setiap proposisi goal map dapat diklasifikasikan sebagai proposisi internal atau proposisi lintas segmen.

Proporsi proposisi internal terhadap seluruh proposisi goal map disebut koherensi lokal:

#formula([koherensi lokal = (jumlah proposisi internal / jumlah proposisi goal map) × 100%])
Koherensi lokal suatu konfigurasi mengukur seberapa besar proporsi struktur peta yang dapat direkonstruksi di dalam segmen, tanpa memerlukan segmen lain. Pada konfigurasi dengan koherensi lokal tinggi, sebagian besar proposisi goal map berada di dalam satu segmen. Pada konfigurasi dengan koherensi lokal rendah, sebagian besar proposisi menghubungkan konsep di segmen berbeda sehingga hubungan tersebut baru dapat dibangun dengan bantuan segmen lain. Koherensi lokal bukan ukuran kualitas peta; ia adalah sifat struktural dari desain segmentasi yang memengaruhi tuntutan pemrosesan siswa.

Koherensi lokal perlu dibedakan dari ketersediaan proposisi kumulatif. Koherensi lokal menghitung proposisi yang kedua ujungnya berada dalam segmen yang sama, tanpa memperhitungkan urutan penyajian. Ketersediaan proposisi kumulatif menghitung proposisi goal map yang kedua ujungnya sudah tampil setelah segmen pertama sampai segmen ke-k ditampilkan. Proposisi lintas segmen tidak dihitung dalam koherensi lokal, tetapi dapat tersedia secara kumulatif ketika segmen yang memuat kedua ujungnya sudah ditampilkan. Pembedaan ini penting karena dua konfigurasi dapat memiliki koherensi lokal yang berbeda tajam sekaligus kurva ketersediaan kumulatif yang sama-sama meningkat menuju 14 proposisi.

Dua basis pemotongan yang dibandingkan dalam penelitian ini menghasilkan profil koherensi lokal yang berbeda. Segmentasi Topik memotong peta mengikuti struktur topik bahan bacaan. Setiap topik atau paragraf dipetakan ke satu segmen yang memuat konsep dan proposisi yang dijelaskan pada bagian tersebut, sehingga urutan segmen mengikuti alur naratif materi. Segmentasi Kedalaman memotong peta mengikuti lapisan kedalaman hierarki: konsep akar menjadi lapisan paling umum, lalu konsep turunan dikelompokkan menurut jarak dari akar. Segmentasi Topik mengejar koherensi isi, sedangkan Segmentasi Kedalaman mengejar keteraturan hierarki.

Secara teoretis, kedua profil tersebut menimbulkan tuntutan yang berbeda. Koherensi lokal yang tinggi memungkinkan siswa menyelesaikan banyak proposisi di dalam satu segmen, sehingga perpindahan antarsegmen dan kebutuhan menjaga konteks lebih sedikit. Koherensi lokal yang rendah menuntut siswa mengintegrasikan konsep lintas segmen, sehingga beban koordinasi meningkat, tetapi siswa juga didorong melihat hubungan hierarkis yang melintasi batas segmen. Belum ada bukti empiris yang menentukan profil mana yang lebih menguntungkan pada rekonstruksi Kit-Build; inilah pertanyaan yang diuji penelitian ini.

Bukti dari penelitian sebelumnya mendukung kedua sisi. Schneider et al. (2021) menemukan bahwa peta konsep yang disegmentasi dengan kedekatan subkonsep yang tinggi lebih mudah dipelajari, yang sejalan dengan manfaat koherensi lokal. Khudhur et al. (2024) menemukan bahwa mengurangi ruang masalah melalui dekomposisi parsial menurunkan beban kognitif tanpa menurunkan hasil belajar, yang sejalan dengan manfaat memperkecil unit yang harus diproses. Namun, keduanya tidak membandingkan dua basis pemotongan pada peta yang sama. Penelitian ini mengisi celah tersebut dengan mengukur koherensi lokal sebagai sifat perlakuan dan membandingkan dua profil yang ekstrem: Segmentasi Topik yang relatif koheren dan Segmentasi Kedalaman yang sebagian besar proposisinya lintas segmen.

#place(hide[#heading(level: 3)[2.1.5. Konfigurasi Segmentasi Topik dan Segmentasi Kedalaman]])
#subsection-heading([2.1.5. Konfigurasi Segmentasi Topik dan Segmentasi Kedalaman])
Platform LearnMap merepresentasikan segmentasi sebagai konfigurasi bernama. Satu goal map dapat memiliki beberapa konfigurasi, dan setiap konfigurasi memiliki daftar segmen yang terurut. Segmen menyimpan nama, warna, konsep anggota, dan bingkai visual. Tautan yang menghubungkan dua konsep anggota secara otomatis menjadi bagian segmen, sedangkan konsep yang tidak termasuk segmen mana pun disembunyikan ketika segmen tersebut dipilih. Dengan cara ini, guru dapat menyiapkan beberapa desain segmentasi pada peta yang sama tanpa menggandakan goal map atau kit.

Konfigurasi Segmentasi Topik dibentuk mengikuti struktur topik bahan bacaan. Guru memetakan konsep dan proposisi yang dijelaskan pada setiap paragraf ke satu segmen, lalu mengurutkan segmen sesuai urutan paragraf. Pada kit Rantai Makanan yang dipakai dalam penelitian ini, bahan bacaan terdiri dari empat paragraf, sehingga konfigurasi Segmentasi Topik memiliki empat segmen: P1 untuk pengertian rantai makanan dan produsen, P2 untuk konsumen tingkat I dan II, P3 untuk predator puncak dan omnivora, serta P4 untuk pengurai dan aliran energi. Sebaran konsepnya adalah 4, 3, 2, dan 4 konsep. Proposisi internalnya berturut-turut 3, 3, 0, dan 2, sehingga totalnya 8 dari 14 proposisi; 6 proposisi lainnya melintasi batas segmen.

Konfigurasi Segmentasi Kedalaman dibentuk dari struktur graf goal map. Konsep akar ditentukan sebagai konsep yang tidak memiliki tautan masuk; jarak setiap konsep dari akar dihitung dengan penelusuran melebar, dan kata penghubung dilebur ke dalam hubungan antarkonsep. Setiap lapisan kedalaman menjadi satu segmen, diurutkan dari konsep paling umum menuju paling spesifik. Pada kit Rantai Makanan, konfigurasi ini juga memiliki empat segmen: D1 berisi konsep akar, D2 menambahkan empat komponen utama, D3 menambahkan tujuh konsep rincian, dan D4 menambahkan fotosintesis sebagai konsep paling spesifik. Sebaran konsepnya adalah 1, 4, 7, dan 1 (kumulatif 1, 5, 12, dan 13). Proposisi internalnya 0, 0, 2, dan 0, sehingga totalnya hanya 2 dari 14 proposisi; 12 proposisi lainnya melintasi batas segmen.

Kedua konfigurasi memiliki jumlah konsep, proposisi, dan segmen yang sama, tetapi profil batasnya berbeda tajam. Pada konfigurasi Segmentasi Topik, delapan proposisi dapat diselesaikan di dalam satu segmen dan enam proposisi memerlukan integrasi lintas segmen. Jika segmen ditampilkan secara kumulatif, ketersediaan proposisi meningkat dari 3 pada P1 menjadi 7 pada P2, 10 pada P3, dan 14 pada P4, dengan tambahan 3, 4, 3, dan 4 proposisi baru pada setiap tahap. Perbedaan antara delapan proposisi internal dan kurva 3, 7, 10, 14 terjadi karena enam proposisi lintas segmen baru tersedia ketika kedua segmen yang memuat ujungnya sudah ditampilkan. Pada konfigurasi Segmentasi Kedalaman, hanya dua proposisi yang internal dan dua belas proposisi memerlukan integrasi lintas lapisan. Ketersediaan kumulatifnya adalah 0 pada D1, 4 pada D2, 13 pada D3, dan 14 pada D4, dengan tambahan 0, 4, 9, dan 1 proposisi baru. Segmen yang tidak memiliki proposisi internal, seperti P3, D1, D2, dan D4, berfungsi sebagai segmen pengantar konsep: segmen tersebut memperkenalkan konsep baru, sedangkan hubungannya baru dapat dibangun ketika segmen tetangga ikut ditampilkan. D1 khususnya hanya memuat konsep akar sehingga berfungsi sebagai orientasi awal; ketiadaan proposisi di D1 merupakan konsekuensi wajar dari lapisan kedalaman, bukan kegagalan desain. Karena itu, unit analisis proses dalam penelitian ini bukan skor per segmen yang berdiri sendiri, melainkan peta kumulatif yang tumbuh dari lapisan ke lapisan.

Alur kerja yang dimaksudkan adalah alur kumulatif. Siswa mulai dengan segmen pertama, lalu menambahkan segmen berikutnya setelah bagian sebelumnya selesai; pilihan beberapa segmen sekaligus menampilkan gabungan konsepnya, dan pilihan seluruh segmen menampilkan peta penuh. Pada Segmentasi Topik, penggabungan kumulatif dilakukan dengan menampilkan P1 sampai Pk secara berurutan, sedangkan pada Segmentasi Kedalaman setiap Dk sudah memuat lapisan sebelumnya sehingga tampilan kumulatif terbentuk secara alami. Dengan alur ini, proposisi lintas segmen menjadi dapat dibangun ketika kedua ujungnya tersedia. Platform mencatat kunjungan dan waktu aktivitas segmen, sehingga peneliti dapat memeriksa apakah siswa benar-benar mengikuti alur kumulatif atau melompat antarsegmen. Sistem tidak mengunci urutan secara keras; kepatuhan diatur melalui instruksi eksperimen dan diverifikasi melalui data aktivitas segmen.

Perbedaan kedua konfigurasi dirangkum pada Tabel 2.1 dan ilustrasinya ditunjukkan pada Gambar 2.2. Tabel tersebut membandingkan konsep kumulatif dan konsep baru per tahap, proposisi kumulatif dan proposisi baru per tahap, serta koherensi lokal masing-masing konfigurasi. Perlu diperhatikan bahwa ketersediaan proposisi kumulatif menghitung semua proposisi goal map yang kedua ujungnya sudah tampil pada segmen 1 sampai k, termasuk proposisi lintas segmen, sedangkan koherensi lokal hanya menghitung proposisi yang kedua ujungnya berada pada segmen yang sama. Gambar mewarnai setiap konsep menurut segmennya pada kedua konfigurasi sehingga perbedaan keanggotaan segmen dapat dibandingkan secara langsung. Perlakuan bukan sekadar "ada segmen" versus "tanpa segmen", melainkan dua model yang utuh: Segmentasi Topik yang disjoint dan Segmentasi Kedalaman yang kumulatif. Keduanya sama-sama valid sebagai desain pembelajaran; yang diuji adalah model mana yang menghasilkan proses dan hasil belajar lebih baik.

#block(sticky: true, above: 0pt, below: 0pt)[
  #table-caption([Tabel~2.1:~Karakteristik kedua konfigurasi segmentasi])
  #place(hide[#figure([], caption: [Tabel~2.1:~Karakteristik kedua konfigurasi segmentasi], kind: table, numbering: none)])
]
#block(breakable: false, text(size: 10pt, table(
  columns: (17.17fr, 22.00fr, 26.17fr),
  stroke: none,
  inset: (x: 4pt, y: 3pt),
  align: (left, left, left),
  table.hline(stroke: 0.8pt),
  table.header([#set par(justify: false, first-line-indent: 0pt)
*Aspek*], [#set par(justify: false, first-line-indent: 0pt)
*Segmentasi Topik*], [#set par(justify: false, first-line-indent: 0pt)
*Segmentasi Kedalaman*]),
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Basis pemotongan], [#set par(justify: false, first-line-indent: 0pt)
Topik dan urutan paragraf bahan bacaan], [#set par(justify: false, first-line-indent: 0pt)
Lapisan kedalaman hierarki goal map],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Cara pembentukan], [#set par(justify: false, first-line-indent: 0pt)
Guru memetakan konsep per topik/paragraf], [#set par(justify: false, first-line-indent: 0pt)
Penelusuran melebar otomatis dari akar; kata penghubung dilebur],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Sifat keanggotaan], [#set par(justify: false, first-line-indent: 0pt)
Disjoint: satu konsep satu segmen], [#set par(justify: false, first-line-indent: 0pt)
Kumulatif: segmen k memuat segmen 1 sampai k],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Urutan segmen], [#set par(justify: false, first-line-indent: 0pt)
Mengikuti alur naratif materi], [#set par(justify: false, first-line-indent: 0pt)
Dari konsep umum menuju konsep spesifik],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Jumlah segmen], [#set par(justify: false, first-line-indent: 0pt)
4], [#set par(justify: false, first-line-indent: 0pt)
4],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Konsep kumulatif], [#set par(justify: false, first-line-indent: 0pt)
4, 7, 9, 13], [#set par(justify: false, first-line-indent: 0pt)
1, 5, 12, 13],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Konsep baru per tahap], [#set par(justify: false, first-line-indent: 0pt)
4, 3, 2, 4], [#set par(justify: false, first-line-indent: 0pt)
1, 4, 7, 1],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Proposisi kumulatif], [#set par(justify: false, first-line-indent: 0pt)
3, 7, 10, 14], [#set par(justify: false, first-line-indent: 0pt)
0, 4, 13, 14],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Proposisi baru per tahap], [#set par(justify: false, first-line-indent: 0pt)
3, 4, 3, 4], [#set par(justify: false, first-line-indent: 0pt)
0, 4, 9, 1],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Koherensi lokal], [#set par(justify: false, first-line-indent: 0pt)
8 dari 14 (57%)], [#set par(justify: false, first-line-indent: 0pt)
2 dari 14 (14%)],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Pola ketersediaan], [#set par(justify: false, first-line-indent: 0pt)
Bertahap], [#set par(justify: false, first-line-indent: 0pt)
Menanjak tajam pada D3],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Tuntutan pemrosesan], [#set par(justify: false, first-line-indent: 0pt)
Menyelesaikan potongan lokal; menggabungkan lintas segmen], [#set par(justify: false, first-line-indent: 0pt)
Mengintegrasikan setiap lapisan ke peta yang tumbuh],
  table.hline(stroke: 0.8pt),
)))
#v(0.6em)
#figure-wrap(image("figures/fig-model-segmentasi.png", width: 82%), [Gambar~2.2:~Konfigurasi Segmentasi Topik dan Segmentasi Kedalaman pada goal map Rantai Makanan])
#place(hide[#figure([], caption: [Gambar~2.2:~Konfigurasi Segmentasi Topik dan Segmentasi Kedalaman pada goal map Rantai Makanan], kind: image, numbering: none)])
#place(hide[#heading(level: 3)[2.1.6. Diagnosis Otomatis, Sub-Map Scoring, dan Asesmen Formatif]])
#subsection-heading([2.1.6. Diagnosis Otomatis, Sub-Map Scoring, dan Asesmen Formatif])
Diagnosis otomatis Kit-Build membandingkan learner map dengan goal map pada tingkat proposisi. Setiap proposisi goal map yang berhasil direkonstruksi dikategorikan correct; yang tidak berhasil dikategorikan missing; proposisi yang dibangun siswa tetapi tidak ada pada goal map dikategorikan excessive (Hirashima et al., 2015). Hasil diagnosis ditampilkan per siswa, per segmen, dan per kelas. Pada tingkat kelas, agregat proposisi missing menunjukkan bagian materi yang paling sering gagal dibangun, sedangkan agregat excessive menunjukkan kesalahpahaman yang paling sering muncul. Ilustrasi diagnosis proposisi ditunjukkan pada Gambar 2.3. Diagnosis ini menjawab kebutuhan guru akan gambaran struktur pengetahuan siswa yang tidak tertangkap oleh skor pilihan ganda (Subbab 1.1.1), karena proposisi missing dan excessive menunjukkan letak hubungan yang belum terbentuk atau keliru.

#figure-wrap(image("figures/fig-diagnosis.png", width: 82%), [Gambar~2.3:~Ilustrasi diagnosis proposisi correct, missing, dan excessive])
#place(hide[#figure([], caption: [Gambar~2.3:~Ilustrasi diagnosis proposisi correct, missing, dan excessive], kind: image, numbering: none)])
LearnMap menambahkan verdict per segmen untuk membantu guru membaca hasil tanpa memeriksa peta satu per satu. Sebuah proposisi dihitung pada segmen pertama yang memuat kedua ujungnya; proposisi yang sudah muncul pada lapisan sebelumnya tidak dihitung ulang. Verdict lalu menunjukkan apakah proposisi baru pada segmen tersebut banyak yang correct, sebagian, atau missing. Pada konfigurasi Segmentasi Kedalaman yang kumulatif, D2 memperoleh empat proposisi baru, D3 sembilan, dan D4 satu. Segmen yang hanya berisi konsep pengantar, seperti P3 pada Segmentasi Topik atau D1 pada Segmentasi Kedalaman, tetap tidak memiliki verdict yang bermakna. Pada segmen semacam itu, informasi utama berasal dari map score kumulatif dan data aktivitas segmen, bukan dari verdict per segmen.

Rismanto et al. (2024) menunjukkan bahwa penilaian proses dapat melengkapi penilaian produk. Sub-map scoring menilai kesinambungan rekonstruksi proposisi dalam sub-map, dan skor tersebut lebih tepat memprediksi learning gain daripada full map scoring. Penelitian ini tidak mengadopsi SMS sebagai variabel utama karena fokusnya adalah perbandingan desain segmentasi, bukan pengembangan prosedur penilaian proses. Namun, gagasan bahwa proses mengandung informasi yang tidak tertangkap skor akhir dipakai untuk merancang metrik pendamping: jumlah segmen yang dikunjungi, waktu aktivitas segmen, dan waktu total rekonstruksi.

Diagnosis juga merupakan dasar asesmen formatif. Pailai et al. (2017) menunjukkan bahwa guru dapat memakai proposisi missing dan excessive untuk memberi umpan balik dan menyesuaikan pembelajaran berikutnya. Khudhur et al. (2026) menunjukkan bahwa kesempatan memperbaiki peta berdasarkan perbedaan proposisi dapat meningkatkan pemahaman dan retensi. Penelitian ini tidak menambahkan fase perbaikan atau umpan balik otomatis; diagnosis dipakai sebagai pengukuran hasil dan sebagai informasi bagi guru. Konsekuensinya, efek yang diamati adalah efek desain segmentasi pada rekonstruksi awal, bukan efek gabungan segmentasi dan umpan balik perbaikan. Batasan ini perlu diperhitungkan saat menafsirkan hasil.

#place(hide[#heading(level: 3)[2.1.7. Technology Acceptance Model]])
#subsection-heading([2.1.7. Technology Acceptance Model])
Technology Acceptance Model (TAM) menjelaskan penerimaan teknologi melalui dua konstruk utama. Perceived usefulness (PU) adalah sejauh mana pengguna meyakini bahwa sistem membantu tugasnya; perceived ease of use (PEoU) adalah sejauh mana pengguna meyakini bahwa sistem mudah dioperasikan (Davis, 1989). Kedua konstruk diukur dengan butir skala Likert dan terbukti menjadi prediktor niat menggunakan teknologi pada berbagai konteks. TAM tidak menjelaskan hasil belajar, tetapi membantu menjelaskan mengapa suatu desain diterima atau ditolak pengguna.

Dalam penelitian ini, TAM dipakai secara deskriptif dan komparatif, bukan sebagai model kausal. Penelitian ini tidak menguji jalur PU dan PEoU menuju behavioral intention, dan tidak mengklaim bahwa persepsi menyebabkan hasil belajar. Kedua konstruk dipakai untuk menjawab rumusan masalah keempat: apakah siswa mempersepsikan konfigurasi segmentasi yang mereka kerjakan sebagai berguna dan mudah digunakan. Perbandingan antarkelompok memberi konteks untuk menafsirkan hasil belajar. Jika satu konfigurasi menghasilkan skor lebih tinggi tetapi dipersepsikan lebih sulit, rekomendasi praktisnya berbeda dibandingkan konfigurasi yang unggul sekaligus dipersepsikan mudah. Analisis H4 membandingkan PU dan PEoU secara terpisah karena keduanya mengukur konstruk yang berbeda; skor total TAM tidak dijumlahkan.

Instrumen TAM dalam penelitian ini disusun seimbang, yaitu tiga butir untuk PU dan tiga butir untuk PEoU pada skala Likert 1–5. Keseimbangan ini penting karena konstruk yang diukur harus terwakili secara proporsional; instrumen yang hanya memiliki satu butir PEoU tidak cukup untuk menggambarkan kemudahan penggunaan. Di samping TAM, penelitian ini memakai kuesioner persepsi segmentasi yang berisi tujuh butir Likert dan satu pertanyaan terbuka. Kuesioner tersebut menangkap pengalaman spesifik terhadap segmen, seperti kejelasan pembagian, manfaat warna segmen, dan rasa beban kognitif, sedangkan TAM menangkap penerimaan umum terhadap Kit-Build. Pinandito et al. (2022) menunjukkan bahwa pengalaman siswa terhadap Kit-Build bervariasi dan perlu didengar, sehingga kombinasi data kuantitatif dan pertanyaan terbuka relevan.

#place(hide[#heading(level: 3)[2.1.8. Platform LearnMap]])
#subsection-heading([2.1.8. Platform LearnMap])
LearnMap adalah reimplementasi platform Kit-Build berbasis web yang dikembangkan peneliti. Platform ini menyatukan editor goal map, pembangkitan kit, rekonstruksi learner map, diagnosis otomatis, formulir pretest dan posttest, kuesioner, pengelolaan cohort, serta ekspor data riset dalam satu aplikasi. Seluruh alur berjalan pada peramban, sehingga eksperimen dapat dilaksanakan di laboratorium komputer sekolah tanpa instalasi perangkat lunak khusus.

Pada sisi guru, LearnMap menyediakan editor goal map dengan konfigurasi segmentasi bernama. Guru dapat membuat segmen secara terpandu, memilih konsep anggota, memberi warna dan nama, menggambar bingkai persegi atau bebas, serta menghasilkan konfigurasi kedalaman secara otomatis. Satu goal map dapat memiliki beberapa konfigurasi, dan setiap konfigurasi dapat digunakan pada assignment yang berbeda. Guru juga dapat menetapkan apakah assignment menawarkan satu konfigurasi yang dipatok (pinned), beberapa konfigurasi yang dipilih siswa (student-choice), atau pilihan Full Kit-Build tanpa segmentasi.

Untuk penelitian, LearnMap menyediakan *Pemetaan kelompok belajar (opsional)* pada wizard Create New Assignment (langkah Configuration) dan pada dialog Edit Segmentation di halaman detail assignment. Guru memetakan *Grup Experiment* dan *Grup Control* ke konfigurasi segmentasi masing-masing melalui dropdown. Teks bantuan pada formulir menyatakan bahwa kedua grup akan mengerjakan peta konsep dan siswa tidak memilih konfigurasi. Ketika kedua grup sudah dipetakan, kedua kelompok membangun konsep map dan siswa tidak melihat pemilih konfigurasi; sistem hanya menampilkan konfigurasi yang dipetakan ke kelompok belajarnya, dengan kebijakan pinned dan opsi peta penuh dinonaktifkan. Aplikasi mengizinkan penempatan kedua jenis segmentasi ke kelompok mana pun asalkan konsisten sejak awal; penelitian ini menetapkan Grup Control ke Segmentasi Topik dan Grup Experiment ke Segmentasi Kedalaman. Validasi server mensyaratkan tepat satu desain kedalaman yang kumulatif dan satu partisi topik yang berbeda (disjoint atau kumulatif ketat) yang mencakup konsep (simpul teks) yang sama; konfigurasi dengan simpul usang, cakupan tidak lengkap, langkah kosong atau berulang, tumpang tindih sebagian, atau lapisan kedalaman yang tertukar ditolak. Kualitas semantik pembagian topik tetap ditinjau secara manual oleh guru dan pembimbing.

Tampilan wizard Create New Assignment dengan opsi Pemetaan kelompok belajar ditunjukkan pada Gambar 2.4, dialog Edit Segmentation ditunjukkan pada Gambar 2.5, dan halaman detail assignment yang menampilkan konfigurasi per kelompok ditunjukkan pada Gambar 2.6. Pada contoh tersebut, Grup Experiment dipetakan ke Segmentasi Kedalaman dan Grup Control dipetakan ke Segmentasi Topik. Tangkapan layar Gambar 2.4 sampai 2.6 menampilkan label Segmentasi Topik dan Segmentasi Kedalaman yang dipakai dalam penelitian ini.

#figure-wrap(image("figures/fig-learnmap-create-assignment.png", width: 82%), [Gambar~2.4:~Wizard Create New Assignment dengan opsi Pemetaan kelompok belajar])
#place(hide[#figure([], caption: [Gambar~2.4:~Wizard Create New Assignment dengan opsi Pemetaan kelompok belajar], kind: image, numbering: none)])
#figure-wrap(image("figures/fig-learnmap-edit-segmentation.png", width: 82%), [Gambar~2.5:~Dialog Edit Segmentation dengan pemetaan Grup Experiment dan Grup Control])
#place(hide[#figure([], caption: [Gambar~2.5:~Dialog Edit Segmentation dengan pemetaan Grup Experiment dan Grup Control], kind: image, numbering: none)])
#figure-wrap(image("figures/fig-learnmap-assignment-detail.png", width: 82%), [Gambar~2.6:~Halaman detail assignment dengan pemetaan konfigurasi per kelompok])
#place(hide[#figure([], caption: [Gambar~2.6:~Halaman detail assignment dengan pemetaan konfigurasi per kelompok], kind: image, numbering: none)])
Setelah pretest pertama dikirim, pemetaan kelompok, formulir, dan segmen pada assignment terkunci. Tabel basis data study\_participants menyimpan potret assignmentId, userId, studyGroup, segmentConfigId, segmentConfigName, dan startedAt pada respons pretest pertama; peta, analitik, Sheet Analytics, dan ekspor membaca potret tersebut, sehingga perubahan profil kelompok siswa setelahnya tidak mengubah kelompok dan konfigurasi yang tercatat. Tombol Edit Segmentation dan Edit Forms dinonaktifkan, dan penguncian ditegakkan di lapisan server serta trigger basis data. Selain itu, posttest tidak dapat dikirim sebelum learner map siswa dikirim, dan formulir penelitian tidak dapat dipakai bersama antarassignment.

Pada sisi siswa, alur dimulai dari pretest. Platform menahan akses ke kanvas rekonstruksi sampai pretest selesai; jika siswa membuka tautan kanvas secara langsung, sistem menampilkan pemberitahuan dan mengarahkan kembali ke pretest. Setelah pretest, siswa dengan assignment pinned langsung memperoleh konfigurasi yang ditetapkan untuk kelompoknya, sedangkan siswa dengan assignment student-choice memilih satu konfigurasi atau Full Kit-Build. Pilihan tersebut dicatat satu kali untuk attempt yang bersangkutan. Di kanvas, siswa melihat pil segmen bernomor dengan warna dan nama segmen; siswa dapat memilih satu segmen, beberapa segmen, atau seluruh segmen untuk menampilkan peta penuh. Siswa mengirim satu learner map pada akhir sesi, lalu mengerjakan posttest dan kuesioner; posttest baru dapat dikirim setelah learner map terkirim. Delayed test dikerjakan setelah jeda tujuh hari.

LearnMap menyediakan Static Analyzer, Sheet Analytics, Forms \> Results, dan Research Dashboard untuk keperluan analisis. Sheet Analytics menyajikan satu baris per peserta per attempt dengan kolom Study Group, Condition, Configuration, Config Selection, Attempt, Status, Participant Completeness, Map Score, Correct, Missing, Excessive, Total Goal Propositions, Build Duration, Segment Visits, Segment Time, Pre-Test, Post-Test, Delayed Test beserta skor dan durasinya, Delta Pre→Post, Questionnaire Mean, TAM Mean, TAM PU Mean, TAM PEoU Mean, dan Notes. Ekspor *Export Pre/Post Gain* menghasilkan satu baris per siswa dengan kolom UserID, StudentID, UserName, UserEmail, AssignmentTitle, StudyGroup, Segmentation, Status, Attempts, FinalMapScore, PreTestRaw, PreTestTotal, PreTestScore, PostTestRaw, PostTestTotal, PostTestScore, Gain, NormalizedGain, DelayedPostTestScore, DelayedGain, ParticipantCompleteness, SegmentConfigID, DelayedPostTestRaw, dan DelayedPostTestTotal. Gain dihitung sebagai posttest dikurangi pretest, sedangkan NormalizedGain memakai rumus Hake (post − pre) / (100 − pre) dan dikosongkan bila pretest bernilai 100. FinalMapScore diambil dari attempt terakhir yang dikirim; draf tidak dihitung, dan siswa yang belum mulai tetap muncul dengan status not\_started. Ekspor *Export Anonymous Dataset* menghasilkan satu baris per peserta dengan kode berurutan P001, P002, dan seterusnya tanpa nama, email, student ID, maupun user ID; kolomnya mencakup ParticipantCode, AssignmentTitle, StudyGroup, Segmentation, Status, Attempts, FinalMapScore, MapCorrect, MapMissing, MapExcessive, TotalGoalPropositions, MapBuildDurationSeconds, SegmentsVisited, SegmentTimeSeconds, skor dan durasi pretest, posttest, dan delayed posttest, Gain, NormalizedGain, DelayedGain, ParticipantCompleteness, QuestionnaireMean, TAMMean, TAMPuMean, dan TAMPeouMean. Forms \> Results mengekspor setiap respons form dengan student ID, assignment ID, study group, condition, segmentation, skor, dan jawaban yang dapat dibaca.

Halaman Metrics memuat *Research Dashboard* yang membandingkan Control dan Experiment dalam satu baris per peserta. Dashboard menampilkan kartu ringkasan Participants, Complete, Incomplete, dan Not Started; grafik rata-rata Pre-test vs Post-test per kelompok; distribusi Gain dalam rentang \< 0, 0–19, 20–39, 40–59, dan 60+; distribusi Normalized Gain dengan kategori Negative, Low (\< 0,30), Medium (0,30–0,70), High (\> 0,70), dan N/A; skor rekonstruksi rata-rata per segmentasi beserta jumlah peserta, rata-rata durasi membangun peta, dan rata-rata waktu segmen; rata-rata durasi per kelompok untuk pretest, membangun peta, posttest, delayed posttest, dan waktu segmen; serta tabel Group Comparison yang memuat jumlah peserta, rata-rata pretest, rata-rata posttest, gain, N-Gain, map score, dan jumlah peserta complete, incomplete, serta not started. Tampilan Research Dashboard ditunjukkan pada Gambar 2.7 dan grafik-grafiknya pada Gambar 2.8.

#figure-wrap(image("figures/fig-learnmap-research-dashboard.jpg", width: 82%), [Gambar~2.7:~Research Dashboard LearnMap])
#place(hide[#figure([], caption: [Gambar~2.7:~Research Dashboard LearnMap], kind: image, numbering: none)])
#figure-wrap(image("figures/fig-learnmap-research-dashboard-charts.jpg", width: 82%), [Gambar~2.8:~Grafik Research Dashboard: distribusi N-Gain, skor rekonstruksi per segmentasi, dan durasi per kelompok])
#place(hide[#figure([], caption: [Gambar~2.8:~Grafik Research Dashboard: distribusi N-Gain, skor rekonstruksi per segmentasi, dan durasi per kelompok], kind: image, numbering: none)])
Sebelum eksperimen, seluruh alur diuji secara internal menggunakan data seed Rantai Makanan. Seed tersebut memuat goal map 13 konsep dan 14 proposisi, dua konfigurasi segmentasi dengan empat segmen masing-masing (Segmentasi Topik yang disjoint dan Segmentasi Kedalaman yang kumulatif), lima formulir (pretest, posttest, dan delayed posttest masing-masing lima soal pilihan ganda; kuesioner persepsi tujuh butir Likert dan satu pertanyaan terbuka; kuesioner TAM enam butir Likert), serta dua cohort uji dengan akun siswa yang ditautkan. Pemetaan seed terbaru menetapkan control ke Segmentasi Topik dan experiment ke Segmentasi Kedalaman. Pengujian internal memastikan bahwa pretest menahan akses ke kanvas, pemetaan kelompok diterapkan tanpa pemilih konfigurasi, diagnosis proposisi berjalan, aktivitas segmen terekam, penguncian setelah pretest pertama bekerja, dan ekspor dapat dibuka pada perangkat lunak statistik. Checklist pilot penelitian menyarankan 2–4 siswa pilot dengan minimal satu siswa per kelompok, lalu memverifikasi bahwa Sheet Analytics memuat satu baris per peserta, ekspor Pre/Post Gain dan Anonymous Dataset benar, tidak ada identitas langsung pada ekspor anonim, penguncian terbukti bekerja, dan perhitungan manual cocok dengan aplikasi sebelum pengambilan data sebenarnya dimulai dengan assignment baru.

Platform ini memiliki tiga keterbatasan yang perlu dinyatakan. Pertama, urutan segmen tidak dikunci secara keras; siswa dapat berpindah segmen. Opsi menampilkan seluruh peta tanpa segmen tersedia di platform, tetapi dinonaktifkan pada eksperimen utama agar siswa tetap bekerja di dalam segmen. Kepatuhan terhadap alur kumulatif diatur melalui instruksi dan diperiksa melalui data kunjungan segmen, bukan melalui pembatasan sistem. Kedua, platform tidak memberikan umpan balik perbaikan secara langsung selama rekonstruksi; diagnosis tersedia bagi guru dan peneliti setelah data terkumpul. Ketiga, verdict per segmen menghitung proposisi baru pada lapisan pertama tempat kedua ujungnya tersedia; segmen yang hanya berisi konsep pengantar, seperti D1, tidak memiliki verdict, sehingga analisis utama tetap memakai map score kumulatif. Selain itu, aplikasi belum menyediakan statistik inferensial otomatis; analisis dilakukan dari ekspor menggunakan R, JASP, SPSS, atau Jamovi, dan TAM bukan instrumen beban kognitif karena aplikasi belum memuat instrumen beban kognitif yang tervalidasi.

#place(hide[#heading(level: 2)[2.2. Penelitian Terdahulu]])
#section-heading([2.2.], [Penelitian Terdahulu])
Penelitian terdahulu ditelaah menurut kedekatannya dengan masalah penelitian, bukan menurut kronologi terbit. Subbab 2.2.1 sampai 2.2.2 membahas kerangka Kit-Build dan penerapannya pada asesmen formatif. Subbab 2.2.3 sampai 2.2.6 membahas perbandingan Kit-Build dengan metode lain, termasuk dampaknya pada retensi, berpikir tingkat tinggi, kolaborasi, dan pengalaman siswa. Subbab 2.2.7 sampai 2.2.10 membahas segmentasi, beban kognitif, dekomposisi parsial, serta penilaian proses dan urutan rekonstruksi. Subbab 2.2.11 membahas penelitian segmentasi pada konteks Indonesia. Subbab 2.2.12 merangkum seluruh studi dalam satu tabel perbandingan dan merumuskan posisi penelitian ini.

#place(hide[#heading(level: 3)[2.2.1. Framework of Kit-Build Concept Map for Automatic Diagnosis and Its Preliminary Use (Hirashima et al., 2015)]])
#subsection-heading([2.2.1. Framework of Kit-Build Concept Map for Automatic Diagnosis and Its Preliminary Use (Hirashima et al., 2015)])
Peta konsep open-ended memberi kebebasan kepada siswa untuk memilih konsep, kata penghubung, dan tata letak. Kebebasan itu bermanfaat untuk mengekspresikan pemahaman, tetapi menyulitkan penilaian otomatis karena setiap siswa dapat menghasilkan struktur yang berbeda meskipun pemahamannya setara. Guru harus memeriksa satu per satu peta siswa, sehingga penilaian menjadi lama dan tidak konsisten. Kesulitan yang teramati juga menjadi ambigu: siswa yang gagal membangun proposisi tertentu bisa saja belum memahami materi, tetapi bisa juga sudah memahami materi namun tidak mampu menuangkannya dalam bentuk peta (Hirashima et al., 2015).

Kerangka Kit-Build Concept Map menjawab masalah tersebut dengan membagi aktivitas pemetaan menjadi dua tugas. Tugas segmentasi adalah mengenali konsep dan kata penghubung penting dari bahan belajar; tugas strukturalisasi adalah menyusun komponen tersebut menjadi peta yang bermakna. Pada Kit-Build, tugas segmentasi dikerjakan guru melalui goal map, yaitu peta yang merepresentasikan pemahaman yang diharapkan. Sistem menguraikan goal map menjadi kit berupa simpul konsep dan kata penghubung, lalu siswa menyusun learner map dari komponen tersebut. Karena goal map dan learner map menggunakan komponen yang sama, sistem dapat membandingkan keduanya pada tingkat proposisi dan mengklasifikasikan setiap proposisi sebagai correct, missing, atau excessive (Hirashima et al., 2015).

Pengujian awal menunjukkan bahwa dekomposisi goal map, rekonstruksi oleh siswa, dan diagnosis otomatis berjalan sesuai rancangan. Diagnosis sistem konsisten dengan penilaian manual, sehingga kerangka ini layak digunakan untuk asesmen skala kelas. Bagi penelitian ini, Hirashima et al. (2015) menyediakan fondasi untuk mekanisme goal map, kit, learner map, dan diagnosis proposisi yang diimplementasikan pada platform LearnMap. Namun, kerangka tersebut tidak menetapkan bagaimana goal map yang besar sebaiknya dipotong menjadi beberapa bagian. Segmentasi pada Kit-Build baru sebatas memisahkan tugas guru dan siswa, belum menjadi variabel desain yang diuji. Pertanyaan tentang basis pemotongan goal map karena itu tetap terbuka.

#place(hide[#heading(level: 3)[2.2.2. The Practical Use of Kit-Build Concept Map on Formative Assessment (Pailai et al., 2017)]])
#subsection-heading([2.2.2. The Practical Use of Kit-Build Concept Map on Formative Assessment (Pailai et al., 2017)])
Pailai et al. (2017) menerapkan Kit-Build dalam siklus asesmen formatif di sekolah dasar melalui tiga kasus praktik. Guru menyiapkan goal map, siswa merekonstruksi learner map, sistem menghasilkan diagnosis, dan guru memanfaatkan hasil diagnosis untuk umpan balik. Diagnosis tingkat proposisi memungkinkan guru melihat kesalahpahaman per siswa maupun pola kesulitan seluruh kelas. Proposisi yang sering missing menunjukkan bagian materi yang belum terserap, sedangkan proposisi excessive menunjukkan hubungan keliru yang dibangun siswa.

Studi tersebut menunjukkan bahwa nilai Kit-Build tidak berhenti pada skor akhir. Diagnosis proposisi dapat menjadi bahan percakapan guru-siswa dan dasar penyesuaian pembelajaran berikutnya. Bagi penelitian ini, temuan tersebut menjadi alasan untuk memakai diagnosis proposisi sebagai salah satu variabel dependen, bukan hanya sebagai fitur platform. Perbedaannya, penelitian ini tidak menguji siklus asesmen formatif secara utuh. Penelitian ini memvariasikan cara goal map dipotong menjadi segmen, lalu membandingkan hasil diagnosis dan hasil belajar antarkelompok. Dengan demikian, diagnosis berfungsi sebagai instrumen pengukuran sekaligus informasi diagnostik bagi guru, sedangkan perlakuan yang diuji adalah desain segmentasinya.

#place(hide[#heading(level: 3)[2.2.3. Kit-Build versus Scratch-Build, Selective Underlining, dan Pola Penyusunan Peta (Alkhateeb et al., 2015; Alkhateeb et al., 2016a; Alkhateeb et al., 2016b)]])
#subsection-heading([2.2.3. Kit-Build versus Scratch-Build, Selective Underlining, dan Pola Penyusunan Peta (Alkhateeb et al., 2015; Alkhateeb et al., 2016a; Alkhateeb et al., 2016b)])
Alkhateeb et al. (2015) membandingkan Kit-Build dengan scratch-build pada pembelajaran pemahaman bacaan bahasa Inggris. Kedua kelompok membaca materi yang sama, melakukan aktivitas pemetaan sesuai metodenya, lalu mengerjakan comprehension test (CT) segera setelah aktivitas dan delayed comprehension test (DCT) dua pekan kemudian. Pada CT tidak ditemukan perbedaan yang berarti, tetapi pada DCT kelompok Kit-Build menunjukkan retensi yang lebih baik. Pola ini menunjukkan bahwa manfaat Kit-Build lebih tampak pada pemrosesan jangka panjang daripada pada pengenalan materi jangka pendek.

Alkhateeb et al. (2016a) membandingkan Kit-Build dengan strategi selective underlining, yaitu menandai bagian penting teks. Pada CT kembali tidak ditemukan perbedaan yang signifikan, tetapi pada DCT kelompok Kit-Build lebih unggul. Analisis lanjutan menunjukkan bahwa siswa Kit-Build dapat menjawab 76% soal yang jawabannya tercakup dalam learner map mereka, dan 86% dari soal tersebut diingat kembali dengan benar. Temuan ini menghubungkan kualitas rekonstruksi peta dengan kemampuan menjawab soal, sehingga map score dapat diperlakukan sebagai indikator proses yang bermakna, bukan sekadar angka kecocokan peta.

Alkhateeb et al. (2016b) menelusuri mengapa Kit-Build lebih unggul pada retensi meskipun pemahaman seketika setara. Melalui pemantauan progres penyusunan peta, ditemukan bahwa scratch-build mendorong gaya menyusun kalimat per kalimat: siswa membaca satu kalimat, membangun satu bagian peta, lalu berpindah ke kalimat berikutnya tanpa melihat struktur keseluruhan. Kit-Build mendorong siswa menyusun struktur secara menyeluruh karena komponen disajikan terlebih dahulu dan siswa harus mengatur semuanya menjadi satu peta. Cara komponen disajikan, dengan demikian, membentuk pola pemrosesan siswa.

Ketiga studi tersebut relevan bagi penelitian ini karena dua alasan. Pertama, ketiganya memakai delayed posttest untuk menangkap retensi, sehingga penelitian ini juga memasukkan delayed posttest sebagai variabel. Kedua, temuan Alkhateeb et al. (2016b) menunjukkan bahwa penyajian komponen memengaruhi cara siswa memproses struktur. Jika penyajian komponen saja dapat mengubah pola rekonstruksi, maka cara goal map dipotong menjadi segmen juga berpotensi mengubah pola tersebut. Perbedaannya, ketiga studi tersebut tidak memvariasikan segmentasi; Kit-Build diperlakukan sebagai satu metode utuh dan dibandingkan dengan metode lain.

#place(hide[#heading(level: 3)[2.2.4. Improving English Reading with Reviewing Kit-Build Concept Map dan Expert Map Completion (Andoko et al., 2020; Khudhur et al., 2026)]])
#subsection-heading([2.2.4. Improving English Reading with Reviewing Kit-Build Concept Map dan Expert Map Completion (Andoko et al., 2020; Khudhur et al., 2026)])
Andoko et al. (2020) menguji Kit-Build dengan fungsi source connection, yaitu kemampuan meninjau kembali peta sambil merujuk langsung ke bagian bacaan yang menjadi sumbernya. Penelitian dilakukan pada mahasiswa di Indonesia dengan teks bahasa Inggris, dan kelompok Kit-Build dengan source connection mencapai pemahaman bacaan yang lebih baik dibandingkan kelompok yang menggunakan peringkasan tradisional. Karena dilaksanakan di Indonesia dan melibatkan Politeknik Negeri Malang, studi ini menjadi rujukan konteks yang paling dekat dengan penelitian ini.

Khudhur et al. (2026) mengembangkan aktivitas lanjutan berupa expert map completion. Setelah siswa membangun learner map, sistem menampilkan perbedaan proposisi terhadap goal map dan meminta siswa memperbaiki peta hingga sama dengan peta ahli. Dibandingkan dengan Kit-Build tanpa tugas penyelesaian dan tanpa umpan balik, aktivitas tersebut menghasilkan pemahaman bacaan yang lebih baik, dan keunggulannya bertahan setelah selang dua pekan. Aktivitas ini membutuhkan waktu lebih lama, tetapi waktu pengerjaan tidak memprediksi peningkatan belajar. Temuan itu menunjukkan bahwa nilai tambah berasal dari kesempatan memperbaiki struktur, bukan semata dari waktu yang dihabiskan.

Kedua studi tersebut memperkuat dua hal yang dipakai dalam penelitian ini: diagnosis proposisi dapat menjadi dasar umpan balik yang bermakna, dan retensi perlu diukur setelah jeda. Perbedaannya, penelitian ini tidak menambahkan fase expert map completion atau umpan balik perbaikan. Penelitian ini memakai diagnosis sebagai pengukuran hasil dan sebagai informasi bagi guru, sedangkan perlakuan yang dibandingkan adalah desain segmentasi kit. Dengan demikian, penelitian ini memfokuskan perbandingan pada desain segmentasi, bukan pada efek umpan balik setelah rekonstruksi.

#place(hide[#heading(level: 3)[2.2.5. Promoting Students' Higher Order Thinking with Concept Map Recomposition (Nurmaya et al., 2023)]])
#subsection-heading([2.2.5. Promoting Students' Higher Order Thinking with Concept Map Recomposition (Nurmaya et al., 2023)])
Nurmaya et al. (2023) membandingkan Kit-Build dengan scratch-build dalam mendorong kemampuan berpikir tingkat tinggi (higher order thinking, HOT). Sebanyak 54 mahasiswa dibagi ke dua kelompok dan mengerjakan aktivitas pemetaan dengan materi yang sama. Soal yang dipakai tidak hanya menuntut mengingat dan memahami, tetapi juga menganalisis, mengevaluasi, dan menggunakan pengetahuan pada situasi baru. Hasilnya, kelompok Kit-Build lebih baik dalam menyelesaikan soal berpikir tingkat tinggi daripada kelompok scratch-build. Kualitas peta yang dihasilkan juga berhubungan dengan kemampuan menjawab soal tersebut.

Studi ini relevan karena menunjukkan bahwa efek Kit-Build tidak terbatas pada pengenalan konsep. Jika komponen disusun dengan benar, siswa dapat menggunakan struktur pengetahuan itu untuk penalaran yang lebih kompleks. Bagi penelitian ini, temuan tersebut menjadi alasan untuk menyusun instrumen tes dengan pola level kognitif yang mencakup penerapan, analisis, dan evaluasi, bukan hanya mengingat definisi. Perbedaannya, Nurmaya et al. (2023) membandingkan Kit-Build dengan scratch-build, sedangkan penelitian ini membandingkan dua desain segmentasi di dalam Kit-Build. Penelitian ini tidak menguji apakah Kit-Build lebih baik daripada metode lain, tetapi apakah cara memotong goal map mengubah hasil belajar di dalam metode yang sama.

#place(hide[#heading(level: 3)[2.2.6. Kit-Build Kolaboratif Daring, Reciprocal Kit-Build, dan Pengalaman Siswa (Pinandito et al., 2021; Sadita et al., 2020; Pinandito et al., 2022)]])
#subsection-heading([2.2.6. Kit-Build Kolaboratif Daring, Reciprocal Kit-Build, dan Pengalaman Siswa (Pinandito et al., 2021; Sadita et al., 2020; Pinandito et al., 2022)])
Pinandito et al. (2021) mengembangkan Kit-Build kolaboratif daring dan membandingkannya dengan peta konsep open-ended pada pembelajaran bahasa Inggris sebagai bahasa asing. Kelompok Kit-Build mencapai hasil belajar yang lebih baik, dan analisis percakapan menunjukkan bahwa diskusi kelompok lebih terarah pada struktur materi. Studi ini menunjukkan bahwa Kit-Build dapat diimplementasikan sebagai aplikasi web dan tetap efektif ketika siswa bekerja bersama secara daring. Bagi penelitian ini, studi tersebut menjadi preseden teknis bahwa platform Kit-Build berbasis peramban layak dipakai untuk eksperimen skala kelas.

Sadita et al. (2020) menerapkan reciprocal Kit-Build pada kelas aljabar linear. Dalam reciprocal Kit-Build, siswa membangun peta, saling meninjau peta pasangan, lalu mendiskusikan perbedaan dan memperbaiki peta bersama. Studi tersebut menunjukkan bahwa aktivitas timbal balik mendorong diskusi yang lebih bermakna dan menghasilkan produk kelompok yang lebih baik. Relevansinya bagi penelitian ini terletak pada gagasan bahwa learner map bukan hanya produk individual, tetapi juga dapat menjadi objek refleksi. Perbedaannya, penelitian ini memakai rekonstruksi individual dan tidak memasukkan fase saling meninjau antarsiswa.

Pinandito et al. (2022) menelaah pengalaman siswa setelah menggunakan Kit-Build dalam beberapa strategi pembelajaran di kelas. Melalui pengalaman langsung dan refleksi siswa, studi tersebut memetakan manfaat dan kendala Kit-Build dibandingkan strategi lain. Hasilnya, Kit-Build dipandang sebagai strategi yang mendukung pembelajaran efisien dan bermakna. Studi ini relevan karena menunjukkan bahwa persepsi siswa perlu diukur, bukan hanya skor tes. Perbedaannya, studi tersebut berfokus pada pengalaman umum terhadap Kit-Build, sedangkan penelitian ini membandingkan persepsi siswa terhadap dua desain segmentasi yang berbeda.

#place(hide[#heading(level: 3)[2.2.7. A Meta-Analysis of the Segmenting Effect (Rey et al., 2019)]])
#subsection-heading([2.2.7. A Meta-Analysis of the Segmenting Effect (Rey et al., 2019)])
Rey et al. (2019) melakukan meta-analisis atas 56 investigasi dan 88 perbandingan berpasangan mengenai efek segmentasi pada pembelajaran multimedia yang terbit antara 1990 dan 2018. Hasilnya menunjukkan efek segmentasi yang signifikan berukuran kecil hingga menengah untuk retensi dan transfer, penurunan beban kognitif, serta peningkatan waktu belajar. Analisis moderasi menunjukkan bahwa siswa dengan pengetahuan awal tinggi memperoleh manfaat lebih besar pada retensi dibandingkan siswa dengan pengetahuan awal rendah atau tanpa pengetahuan awal.

Meta-analisis tersebut menjadi dasar teoretis bahwa pemotongan unit penyajian yang bermakna memengaruhi hasil belajar. Namun, pada seluruh investigasi yang dianalisis, segmen berarti potongan penyajian multimedia, misalnya animasi yang dipecah menjadi beberapa bagian atau teks yang disajikan bertahap. Segmen belum berarti potongan struktur pengetahuan yang harus direkonstruksi siswa. Penelitian ini menguji analogi tersebut pada ranah yang berbeda: goal map dipotong menjadi unit-unit konsep, lalu siswa merekonstruksi peta dari komponen yang sama. Perbedaan operasionalisasi ini menjadi salah satu celah yang dijawab penelitian ini.

#place(hide[#heading(level: 3)[2.2.8. How Organization Highlighting through Signaling, Spatial Contiguity and Segmenting Can Influence Learning with Concept Maps (Schneider et al., 2021)]])
#subsection-heading([2.2.8. How Organization Highlighting through Signaling, Spatial Contiguity and Segmenting Can Influence Learning with Concept Maps (Schneider et al., 2021)])
Schneider et al. (2021) menguji bagaimana penonjolan organisasi peta konsep memengaruhi belajar melalui dua eksperimen. Eksperimen pertama (N = 104) memanipulasi signaling dan kedekatan spasial antarsubkonsep; eksperimen kedua (N = 155) memanipulasi signaling dan segmentasi. Peta konsep diperlakukan sebagai bahan presentasi yang harus dibaca siswa, bukan sebagai tugas rekonstruksi. Dengan demikian, studi ini menguji desain tampilan peta, bukan desain kit yang disusun siswa.

Hasil kedua eksperimen menunjukkan bahwa peta konsep yang disegmentasi dengan kedekatan spasial subkonsep yang tinggi meningkatkan hasil belajar. Signaling juga bermanfaat, tetapi manfaatnya lebih besar ketika peta tidak disegmentasi atau ketika kedekatan spasial subkonsep rendah. Penulis menjelaskan pola tersebut melalui beban kognitif ekstrinsik, pertimbangan metakognitif, waktu pengerjaan, dan efisiensi belajar. Intinya, segmentasi membantu ketika ia mengurangi beban tampilan dan memperjelas batas subkonsep.

Studi ini adalah bukti paling langsung bahwa segmentasi dapat diterapkan pada peta konsep, bukan hanya pada teks atau animasi. Namun, segmentasi di sini adalah manipulasi tampilan: siswa membaca peta yang sudah tersegmentasi, bukan menyusun peta dari kit. Penelitian ini memindahkan gagasan tersebut ke tugas rekonstruksi, ketika siswa sendiri yang harus menghubungkan komponen dan batas segmen menentukan bagian mana yang dapat diselesaikan lebih dahulu. Konsep kedekatan subkonsep pada Schneider et al. (2021) juga sejalan dengan gagasan koherensi lokal yang diukur dalam penelitian ini, yaitu proporsi proposisi yang kedua ujungnya berada dalam segmen yang sama.

#place(hide[#heading(level: 3)[2.2.9. Investigating the Efficacy of Partial Decomposition in Kit-Build Concept Maps for Reducing Cognitive Load and Enhancing Reading Comprehension (Khudhur et al., 2024)]])
#subsection-heading([2.2.9. Investigating the Efficacy of Partial Decomposition in Kit-Build Concept Maps for Reducing Cognitive Load and Enhancing Reading Comprehension (Khudhur et al., 2024)])
Khudhur et al. (2024) berangkat dari masalah beban kerja memori pada rekonstruksi peta konsep. Pada dekomposisi penuh, seluruh simpul dan kata penghubung dilepas sehingga siswa harus membangun semua hubungan dari nol. Pada dekomposisi parsial, sebagian simpul dan kata penghubung sudah terhubung, sehingga ruang masalah yang harus diselesaikan lebih kecil. Penelitian ini membandingkan kedua kondisi pada 78 partisipan dan mengukur beban kognitif, hasil belajar, serta motivasi.

Hasilnya, dekomposisi parsial menurunkan beban kognitif pada beberapa dimensi secara signifikan, sementara hasil belajar dan motivasi tetap setara dengan dekomposisi penuh. Penulis merekomendasikan dekomposisi parsial untuk menghemat sumber daya kognitif dan waktu, terutama pada peta yang besar. Temuan ini mendukung premis umum penelitian ini: mengurangi ukuran masalah rekonstruksi dapat membantu siswa tanpa mengorbankan hasil belajar.

Meskipun demikian, dekomposisi parsial berbeda dari segmentasi yang diuji dalam penelitian ini. Dekomposisi parsial mengubah jumlah komponen yang sudah terhubung, tetapi tidak mempersoalkan di mana batas antarunit diletakkan. Penelitian ini mempertahankan dekomposisi penuh, sehingga semua komponen tetap terlepas, dan memvariasikan cara goal map dipotong menjadi segmen. Dengan demikian, penelitian ini membandingkan desain segmentasi pada tingkat dekomposisi yang sama, bukan efek pengurangan jumlah komponen yang harus dihubungkan.

#place(hide[#heading(level: 3)[2.2.10. Evaluating the Kit-Build Process with Sub-Map Scoring dan Recomposition Order (Rismanto et al., 2024; Rismanto et al., 2026)]])
#subsection-heading([2.2.10. Evaluating the Kit-Build Process with Sub-Map Scoring dan Recomposition Order (Rismanto et al., 2024; Rismanto et al., 2026)])
Rismanto et al. (2024) mengusulkan sub-map scoring (SMS) untuk menilai proses rekonstruksi, bukan hanya produk akhir. Peta konsep dipandang sebagai kumpulan sub-map, yaitu himpunan proposisi yang saling berhubungan dan membentuk satu makna. Jika siswa memahami makna sub-map, ia cenderung merekonstruksi proposisi dalam sub-map tersebut secara berurutan dan berkesinambungan. SMS menilai kesinambungan tersebut, lalu skornya dibandingkan dengan full map scoring (FMS) yang hanya menghitung kecocokan peta akhir. Dengan data dari praktik penggunaan Kit-Build, analisis regresi menunjukkan bahwa SMS lebih tepat memprediksi learning gain daripada FMS.

Studi tersebut penting karena memindahkan perhatian dari hasil akhir ke proses. Dua siswa dapat memperoleh map score yang sama melalui jalur yang berbeda: satu siswa membangun peta secara sistematis per bagian, siswa lain melompat-lompat dan menebak hubungan. FMS tidak dapat membedakan keduanya, sedangkan SMS dapat. Bagi penelitian ini, gagasan sub-map memperkuat alasan untuk mendefinisikan segmen sebagai unit makna yang koheren, bukan sekadar kelompok konsep. Namun, SMS adalah prosedur penilaian proses, bukan perlakuan pembelajaran. Studi tersebut tidak membandingkan desain segmentasi yang berbeda.

Rismanto et al. (2026) melanjutkan dengan mengevaluasi urutan rekonstruksi. Mereka mengukur sejauh mana urutan yang dipilih siswa menyerupai urutan informasi dalam teks, lalu menghubungkannya dengan hasil belajar. Hasilnya, berbagai urutan rekonstruksi menghasilkan hasil belajar yang setara. Urutan tetap berhubungan dengan aspek proses, yaitu waktu pengerjaan, waktu per aksi, dan kualitas peta. Penulis menyimpulkan bahwa guru perlu menyesuaikan dukungan dengan cara belajar siswa, karena siswa dapat menempuh urutan yang berbeda tanpa perbedaan hasil akhir.

Studi tersebut adalah penelitian terdahulu yang paling dekat dengan penelitian ini karena sama-sama mempersoalkan urutan dan struktur rekonstruksi. Perbedaannya terletak pada desain penelitian. Rismanto et al. (2026) mengamati variasi urutan yang muncul secara alami pada satu kondisi pembelajaran, bukan memberikan desain segmentasi yang berbeda kepada kelompok yang berbeda. Penelitian ini memanipulasi desain segmentasi goal map, sehingga urutan dan batas segmen ditentukan oleh desain, bukan oleh pilihan bebas siswa. Dengan demikian, penelitian ini dapat menjawab pertanyaan yang tidak dapat dijawab oleh studi korelasional: apakah perbedaan desain segmentasi menyebabkan perbedaan proses dan hasil belajar.

#place(hide[#heading(level: 3)[2.2.11. Segmentasi pada Rekonstruksi Kit-Build di Indonesia (Ridwan et al., 2026; Pinandito et al., 2025)]])
#subsection-heading([2.2.11. Segmentasi pada Rekonstruksi Kit-Build di Indonesia (Ridwan et al., 2026; Pinandito et al., 2025)])
Ridwan et al. (2026) menguji efek segmentasi pada aktivitas rekonstruksi peta konsep untuk dukungan membaca. Expert map dari bahan bacaan tata surya yang terdiri dari 23 konsep dan 22 relasi dipecah menjadi empat segmen mengikuti struktur paragraf bacaan. Sebanyak 53 siswa SMPN 4 Malang dibagi menjadi kelompok kontrol (27 siswa) yang merekonstruksi peta utuh sekaligus dan kelompok eksperimen (26 siswa) yang merekonstruksi peta per segmen secara bertahap. Kelompok eksperimen memperoleh map score lebih tinggi (94,2 berbanding 81,3), waktu pengerjaan lebih singkat (11,8 berbanding 24,6 menit), dan indeks efisiensi lebih baik (0,733 berbanding -0,705); ketiga perbedaan tersebut signifikan dengan p \< 0,05. Jumlah aksi antarkelompok tidak berbeda signifikan, tetapi waktu per aksi kelompok eksperimen lebih singkat (8,24 berbanding 16,6). Indeks efisiensi dihitung dari selisih z-score map score dan z-score waktu pengerjaan mengikuti formula Paas dan Van Merriënboer (1993).

Temuan tersebut menunjukkan bahwa segmentasi berbasis paragraf dapat mengurangi beban kognitif berlebih pada rekonstruksi peta konsep di konteks sekolah Indonesia. Studi ini menjadi pijakan langsung penelitian ini karena mekanisme segmentasi paragrafnya diadopsi sebagai salah satu kondisi eksperimen. Namun, studi tersebut hanya membandingkan rekonstruksi per segmen paragraf dengan rekonstruksi peta utuh dan belum menyertakan posttest khusus untuk mengukur pemahaman bacaan. Temuan ini juga sejalan dengan Cañas et al. (2012) yang mengingatkan bahwa pembatasan struktur dan isi peta konsep dapat menurunkan kesempatan siswa membangun makna, sehingga segmentasi perlu dirancang tanpa mengurangi tanggung jawab kognitif siswa. Studi itu juga belum membandingkan dua konfigurasi segmentasi yang berbeda, sehingga belum dapat menjawab pertanyaan tentang konfigurasi mana yang lebih efektif.

Pinandito et al. (2025) mengembangkan media pembelajaran Kit-Build berbasis knowledge reconstruction dengan evaluasi dan umpan balik otomatis. Rekonstruksi dilakukan secara bertahap sebagai penerapan teori meaningful learning Ausubel, dan sistem memberikan umpan balik ketika siswa mengalami kesulitan atau kelebihan informasi. Hasil pengembangan menunjukkan bahwa penerapan teori meaningful learning dalam pembelajaran Kit-Build dapat meningkatkan pemahaman siswa dan efisiensi aktivitas belajar. Studi ini memperkuat gagasan bahwa tahapan dan dukungan selama rekonstruksi memengaruhi hasil, sekaligus menunjukkan bahwa platform Kit-Build di Indonesia terus berkembang.

Kedua studi tersebut menegaskan relevansi konteks Indonesia, tetapi belum menjawab pertanyaan penelitian ini. Ridwan et al. (2026) membandingkan segmentasi paragraf dengan peta utuh, sedangkan Pinandito et al. (2025) berfokus pada tahapan rekonstruksi dan umpan balik otomatis. Tidak ada studi yang membandingkan Segmentasi Topik dengan Segmentasi Kedalaman pada goal map yang sama, dengan jumlah komponen dan jumlah segmen yang sama. Kekosongan itulah yang diisi penelitian ini.

#place(hide[#heading(level: 3)[2.2.12. Perbandingan Penelitian Terdahulu]])
#subsection-heading([2.2.12. Perbandingan Penelitian Terdahulu])
Penelitian terdahulu yang menjadi pijakan penelitian ini dirangkum pada Tabel 2.2. Tabel tersebut membandingkan fokus, metode, temuan utama, dan perbedaan setiap studi dengan penelitian ini.

#block(sticky: true, above: 0pt, below: 0pt)[
  #table-caption([Tabel~2.2:~Perbandingan penelitian terdahulu])
  #place(hide[#figure([], caption: [Tabel~2.2:~Perbandingan penelitian terdahulu], kind: table, numbering: none)])
]
#text(size: 10pt, table(
  columns: (26.00fr, 19.00fr, 17.00fr, 19.00fr, 19.00fr),
  stroke: none,
  inset: (x: 4pt, y: 3pt),
  align: (left, left, left, left, left),
  table.hline(stroke: 0.8pt),
  table.header([#set par(justify: false, first-line-indent: 0pt)
*Penelitian*], [#set par(justify: false, first-line-indent: 0pt)
*Fokus*], [#set par(justify: false, first-line-indent: 0pt)
*Metode dan sampel*], [#set par(justify: false, first-line-indent: 0pt)
*Temuan utama*], [#set par(justify: false, first-line-indent: 0pt)
*Perbedaan dengan penelitian ini*]),
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Hirashima et al. (2015)], [#set par(justify: false, first-line-indent: 0pt)
Kerangka Kit-Build dan diagnosis otomatis], [#set par(justify: false, first-line-indent: 0pt)
Preliminary use], [#set par(justify: false, first-line-indent: 0pt)
Diagnosis proposisi layak; goal map, kit, dan learner map terdefinisi], [#set par(justify: false, first-line-indent: 0pt)
Tidak memvariasikan segmentasi],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Pailai et al. (2017)], [#set par(justify: false, first-line-indent: 0pt)
Kit-Build untuk asesmen formatif], [#set par(justify: false, first-line-indent: 0pt)
Tiga kasus praktik di sekolah dasar], [#set par(justify: false, first-line-indent: 0pt)
Diagnosis proposisi mendukung umpan balik guru], [#set par(justify: false, first-line-indent: 0pt)
Fokus siklus formatif, bukan desain segmen],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Alkhateeb et al. (2015, 2016a, 2016b)], [#set par(justify: false, first-line-indent: 0pt)
Kit-Build vs scratch-build dan selective underlining], [#set par(justify: false, first-line-indent: 0pt)
Eksperimen dua kelompok dengan CT dan DCT], [#set par(justify: false, first-line-indent: 0pt)
Kit-Build unggul pada retensi dan mencegah gaya kalimat-per-kalimat], [#set par(justify: false, first-line-indent: 0pt)
Pembanding adalah metode lain, bukan basis segmentasi],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Andoko et al. (2020)], [#set par(justify: false, first-line-indent: 0pt)
Kit-Build dengan source connection], [#set par(justify: false, first-line-indent: 0pt)
Eksperimen vs peringkasan pada mahasiswa Indonesia], [#set par(justify: false, first-line-indent: 0pt)
Kit-Build lebih baik untuk pemahaman bacaan], [#set par(justify: false, first-line-indent: 0pt)
Pembanding adalah metode lain],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Khudhur et al. (2026)], [#set par(justify: false, first-line-indent: 0pt)
Expert map completion dengan umpan balik], [#set par(justify: false, first-line-indent: 0pt)
Eksperimen dua kelompok, retensi dua pekan], [#set par(justify: false, first-line-indent: 0pt)
Pemahaman dan retensi lebih baik; waktu bukan prediktor], [#set par(justify: false, first-line-indent: 0pt)
Fokus umpan balik, bukan segmentasi],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Nurmaya et al. (2023)], [#set par(justify: false, first-line-indent: 0pt)
Kit-Build vs scratch-build pada berpikir tingkat tinggi], [#set par(justify: false, first-line-indent: 0pt)
Eksperimen, 54 mahasiswa], [#set par(justify: false, first-line-indent: 0pt)
Kit-Build lebih baik pada soal HOT; kualitas peta berhubungan], [#set par(justify: false, first-line-indent: 0pt)
Pembanding adalah metode lain],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Pinandito et al. (2021); Sadita et al. (2020); Pinandito et al. (2022)], [#set par(justify: false, first-line-indent: 0pt)
Kit-Build kolaboratif, reciprocal, dan pengalaman siswa], [#set par(justify: false, first-line-indent: 0pt)
Studi kelas dan pembelajaran daring], [#set par(justify: false, first-line-indent: 0pt)
Kit-Build efektif; diskusi lebih bermakna; pengalaman positif], [#set par(justify: false, first-line-indent: 0pt)
Fokus kolaborasi dan pengalaman, bukan segmentasi individual],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Rey et al. (2019)], [#set par(justify: false, first-line-indent: 0pt)
Efek segmentasi multimedia], [#set par(justify: false, first-line-indent: 0pt)
Meta-analisis 56 investigasi dan 88 perbandingan], [#set par(justify: false, first-line-indent: 0pt)
Efek kecil hingga menengah pada retensi dan transfer; beban turun], [#set par(justify: false, first-line-indent: 0pt)
Segmen berarti potongan penyajian],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Schneider et al. (2021)], [#set par(justify: false, first-line-indent: 0pt)
Segmentasi tampilan peta konsep], [#set par(justify: false, first-line-indent: 0pt)
Dua eksperimen, N = 104 dan N = 155], [#set par(justify: false, first-line-indent: 0pt)
Segmentasi dengan kedekatan subkonsep meningkatkan belajar], [#set par(justify: false, first-line-indent: 0pt)
Peta dibaca, bukan direkonstruksi],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Khudhur et al. (2024)], [#set par(justify: false, first-line-indent: 0pt)
Dekomposisi parsial pada Kit-Build], [#set par(justify: false, first-line-indent: 0pt)
Eksperimen, 78 partisipan], [#set par(justify: false, first-line-indent: 0pt)
Beban kognitif turun; belajar dan motivasi setara], [#set par(justify: false, first-line-indent: 0pt)
Mengubah jumlah komponen terhubung, bukan batas segmen],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Rismanto et al. (2024)], [#set par(justify: false, first-line-indent: 0pt)
Sub-map scoring untuk menilai proses], [#set par(justify: false, first-line-indent: 0pt)
Analisis data praktik Kit-Build], [#set par(justify: false, first-line-indent: 0pt)
SMS lebih tepat memprediksi learning gain daripada FMS], [#set par(justify: false, first-line-indent: 0pt)
Instrumen penilaian proses, bukan perlakuan segmentasi],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Rismanto et al. (2026)], [#set par(justify: false, first-line-indent: 0pt)
Urutan rekonstruksi dan hasil belajar], [#set par(justify: false, first-line-indent: 0pt)
Studi korelasional], [#set par(justify: false, first-line-indent: 0pt)
Urutan tidak mengubah hasil; berhubungan dengan waktu dan kualitas peta], [#set par(justify: false, first-line-indent: 0pt)
Urutan alami, bukan desain segmen yang diberikan],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Ridwan et al. (2026)], [#set par(justify: false, first-line-indent: 0pt)
Segmentasi paragraf vs peta utuh], [#set par(justify: false, first-line-indent: 0pt)
Eksperimen, 53 siswa SMP di Malang], [#set par(justify: false, first-line-indent: 0pt)
Map score, waktu, dan efisiensi lebih baik pada kelompok tersegmentasi], [#set par(justify: false, first-line-indent: 0pt)
Hanya paragraf vs utuh, bukan dua basis],
  table.hline(stroke: 0.5pt),
  [#set par(justify: false, first-line-indent: 0pt)
Pinandito et al. (2025)], [#set par(justify: false, first-line-indent: 0pt)
Rekonstruksi bertahap dengan umpan balik otomatis], [#set par(justify: false, first-line-indent: 0pt)
Studi pengembangan dan evaluasi], [#set par(justify: false, first-line-indent: 0pt)
Pemahaman dan efisiensi aktivitas meningkat], [#set par(justify: false, first-line-indent: 0pt)
Fokus umpan balik dan tahapan, bukan basis segmentasi],
  table.hline(stroke: 0.8pt),
))
#v(0.6em)
Tabel 2.2 memperlihatkan tiga pola. Pertama, Kit-Build telah diuji pada berbagai konteks dan konsisten menunjukkan manfaat, terutama pada retensi, pemahaman bacaan, dan berpikir tingkat tinggi. Perbandingannya, bagaimanapun, sebagian besar bersifat makro: Kit-Build dibandingkan dengan scratch-build, selective underlining, peringkasan, atau pembelajaran kolaboratif. Kedua, segmentasi dan pengurangan ruang masalah terbukti membantu, baik pada penyajian peta konsep (Schneider et al., 2021), pada dekomposisi parsial (Khudhur et al., 2024), maupun pada rekonstruksi per segmen paragraf (Ridwan et al., 2026). Ketiga, proses rekonstruksi mengandung informasi yang tidak tertangkap oleh skor akhir (Rismanto et al., 2024), dan urutan yang ditempuh siswa berhubungan dengan waktu serta kualitas peta meskipun tidak selalu berhubungan dengan hasil belajar (Rismanto et al., 2026).

Dari tiga pola tersebut, celah penelitian ini menjadi lebih spesifik. Studi yang ada belum membandingkan dua konfigurasi segmentasi goal map di dalam Kit-Build dengan mengendalikan isi peta, komponen kit, dan jumlah segmen. Studi segmentasi peta konsep yang ada memanipulasi tampilan atau tingkat dekomposisi, bukan letak batas antarunit yang harus direkonstruksi. Studi proses yang ada mengamati urutan alami atau menilai kesinambungan sub-map, bukan memberikan desain segmentasi yang berbeda kepada kelompok yang berbeda. Studi-studi tersebut juga belum melaporkan platform yang menyediakan dua konfigurasi segmentasi pada satu goal map, menetapkan satu konfigurasi per siswa, dan mencatat aktivitas per segmen untuk keperluan analisis. Penelitian ini mengisi celah tersebut dengan membandingkan konfigurasi Segmentasi Topik dan Segmentasi Kedalaman pada goal map yang sama, dengan 13 konsep, 14 proposisi, dan empat segmen pada masing-masing konfigurasi.

#place(hide[#heading(level: 2)[2.3. Celah Penelitian]])
#section-heading([2.3.], [Celah Penelitian])
Berdasarkan telaah penelitian terdahulu dan landasan teori, celah penelitian yang dijawab penelitian ini dapat dirumuskan dalam empat butir. Tiga butir pertama menjawab tiga pertanyaan yang dirumuskan pada Subbab 1.1.5, sedangkan butir keempat menjelaskan kebutuhan platform yang memungkinkan pengujian tersebut dilakukan secara terkontrol.

Pertama, penelitian Kit-Build yang ada membandingkan metode secara makro. Kit-Build dibandingkan dengan scratch-build, selective underlining, peringkasan, pembelajaran kolaboratif, atau versi Kit-Build dengan umpan balik tambahan. Perbandingan tersebut menjawab pertanyaan apakah Kit-Build lebih baik daripada metode lain, tetapi tidak menjawab pertanyaan bagaimana Kit-Build sebaiknya dikonfigurasi. Secara khusus, belum ada studi yang membandingkan dua konfigurasi segmentasi goal map di dalam Kit-Build dengan mengendalikan isi peta, komponen kit, dan jumlah segmen.

Kedua, bukti tentang segmentasi peta konsep berasal dari manipulasi tampilan atau tingkat dekomposisi. Schneider et al. (2021) menyegmentasi peta yang dibaca siswa, sedangkan Khudhur et al. (2024) mengubah jumlah komponen yang sudah terhubung sebelum siswa merekonstruksi. Keduanya menunjukkan bahwa mengurangi beban tampilan atau memperkecil ruang masalah dapat membantu, tetapi keduanya tidak memvariasikan letak batas antarunit. Penelitian ini mempertahankan dekomposisi penuh dan memvariasikan desain segmentasi, sehingga dapat membandingkan proses dan hasil belajar tanpa mengubah tingkat dekomposisi.

Ketiga, studi proses dan urutan rekonstruksi menunjukkan bahwa proses mengandung informasi yang tidak tertangkap skor akhir, tetapi desainnya belum eksperimental. Rismanto et al. (2024) mengembangkan sub-map scoring untuk menilai kesinambungan proses, dan Rismanto et al. (2026) mengamati variasi urutan yang muncul secara alami. Keduanya tidak memberikan desain segmentasi yang berbeda kepada kelompok yang berbeda. Penelitian ini memberikan konfigurasi segmentasi yang ditetapkan oleh peneliti, mencatat aktivitas per segmen, dan membandingkan proses antarkelompok. Dengan demikian, penelitian ini dapat menguji apakah perbedaan desain menyebabkan perbedaan proses, bukan hanya mengorelasikan proses dengan hasil.

Keempat, platform Kit-Build yang ada belum menyediakan beberapa konfigurasi segmentasi pada satu goal map sekaligus alur eksperimen terkontrol. LearnMap mengisi celah teknis ini dengan konfigurasi bernama, pemetaan kelompok belajar ke konfigurasi, kebijakan pinned atau student-choice, pencatatan konfigurasi pada setiap learner map, verdict per segmen, penguncian data penelitian setelah pretest pertama, analitik per konfigurasi, Research Dashboard, serta ekspor CSV yang memuat aktivitas segmen. Dukungan teknis tersebut memungkinkan perbandingan dua model segmentasi dilakukan pada materi dan komponen yang identik, sehingga kontrol eksperimen lebih ketat daripada studi-studi sebelumnya.

Dengan demikian, penelitian ini tidak mengulang pertanyaan apakah segmentasi membantu. Pertanyaan tersebut sudah dijawab oleh Ridwan et al. (2026) pada konteks Kit-Build dan oleh Rey et al. (2019) pada konteks multimedia. Penelitian ini menjawab pertanyaan yang lebih spesifik: ketika goal map harus dipotong, model segmentasi mana yang menghasilkan proses rekonstruksi dan hasil belajar yang lebih baik, dan bagaimana perbedaan itu tercermin pada koherensi lokal, waktu, serta persepsi siswa.

#place(hide[#heading(level: 2)[2.4. Kerangka Pemikiran]])
#section-heading([2.4.], [Kerangka Pemikiran])
Kerangka pemikiran penelitian ini menghubungkan masalah praktis, landasan teori, perlakuan, proses yang diamati, dan hasil yang diharapkan, lalu dirangkum pada Gambar 2.9. Masalah praktisnya adalah belum adanya pedoman berbasis bukti tentang cara memotong goal map Kit-Build yang besar. Guru saat ini menentukan segmen berdasarkan intuisi, sementara literatur hanya menunjukkan bahwa segmentasi membantu, bukan konfigurasi mana yang lebih efektif. Ketiadaan pedoman tersebut membuat kualitas aktivitas Kit-Build bergantung pada pengalaman guru dan sulit direplikasi.

Landasan teori yang dipakai terdiri dari tiga lapis. Lapis pertama adalah kerangka Kit-Build yang menjelaskan goal map, kit, learner map, dan diagnosis proposisi (Hirashima et al., 2015). Lapis kedua adalah teori beban kognitif dan prinsip segmentasi yang menjelaskan mengapa pemotongan materi dapat mengurangi beban ekstrinsik dan memberi kesempatan pemrosesan germane (Sweller et al., 2019; Mayer, 2021; Rey et al., 2019). Lapis ketiga adalah gagasan koherensi lokal dan proposisi lintas segmen yang menjelaskan mengapa dua basis pemotongan menuntut proses berbeda. Lapis ketiga ini menghubungkan literatur segmentasi dengan struktur peta konsep yang direkonstruksi.

Perlakuan penelitian adalah dua model segmentasi pada goal map Rantai Makanan yang sama. Konfigurasi Segmentasi Topik bersifat disjoint, dengan koherensi lokal 57% dan ketersediaan proposisi kumulatif 3, 7, 10, dan 14. Konfigurasi Segmentasi Kedalaman bersifat kumulatif, dengan koherensi lokal 14% dan ketersediaan proposisi kumulatif 0, 4, 13, dan 14. Kedua konfigurasi memiliki 13 konsep, 14 proposisi, empat segmen, dan komponen kit yang identik. Setiap siswa hanya mengerjakan satu konfigurasi sesuai kelompok belajarnya; pemetaan kelompok pada assignment dikunci (pinned) untuk mencegah self-selection. Perbedaan antarkelompok karena itu merupakan efek model segmentasi, yaitu kombinasi basis pemotongan dan sifat keanggotaan segmen, bukan efek isi materi, jumlah komponen, atau preferensi siswa. Karena model yang dibandingkan bersifat holistik, penelitian ini tidak mengklaim memisahkan pengaruh basis pemotongan dari pengaruh disjoint versus kumulatif; kombinasi itulah yang diuji sebagai model.

Selama rekonstruksi, platform merekam proses: jumlah segmen yang dikunjungi, waktu aktivitas segmen, waktu total, map score, serta rincian proposisi correct, missing, dan excessive. Setelah rekonstruksi, siswa mengerjakan posttest, kuesioner persepsi, dan TAM; sepekan kemudian mereka mengerjakan delayed posttest. Hasil belajar, map score, waktu, dan persepsi dibandingkan antarkelompok. Data aktivitas segmen dipakai sebagai pemeriksaan manipulasi, yaitu untuk memastikan konfigurasi yang tercatat sesuai kelompok dan siswa benar-benar bekerja di dalam segmen. Seluruh temuan bermuara pada rekomendasi model segmentasi yang lebih efektif bagi guru dan perancang pembelajaran berbasis Kit-Build.

#figure-wrap(image("figures/fig-kerangka-pemikiran.png", width: 82%), [Gambar~2.9:~Kerangka pemikiran])
#place(hide[#figure([], caption: [Gambar~2.9:~Kerangka pemikiran], kind: image, numbering: none)])
#place(hide[#heading(level: 2)[2.5. Hipotesis]])
#section-heading([2.5.], [Hipotesis])
Penelitian ini menguji empat hipotesis pada taraf signifikansi 0,05. Semua hipotesis bersifat dua arah karena literatur belum memberikan dasar yang cukup kuat untuk memprediksi konfigurasi mana yang unggul. Keempat hipotesis tersebut merupakan turunan langsung dari rumusan masalah pada Subbab 1.2: H1 untuk rumusan masalah 1, H2 untuk rumusan masalah 2, H3 untuk rumusan masalah 3, dan H4 untuk rumusan masalah 4. Argumen teoretis untuk kedua arah diuraikan setelah rumusan hipotesis.

#enum(numbering: "1.", indent: 1cm, body-indent: 0.5cm, spacing: 0.25em,
  [H1: Terdapat perbedaan hasil belajar yang signifikan antara kelompok Segmentasi Topik dan kelompok Segmentasi Kedalaman pada posttest dan delayed posttest setelah mengontrol skor pretest.],
  [H2: Terdapat perbedaan map score hasil diagnosis otomatis yang signifikan antara kelompok Segmentasi Topik dan kelompok Segmentasi Kedalaman.],
  [H3: Terdapat perbedaan waktu penyelesaian rekonstruksi peta yang signifikan antara kedua kelompok.],
  [H4: Terdapat perbedaan persepsi kegunaan (perceived usefulness) dan persepsi kemudahan penggunaan (perceived ease of use) yang signifikan antara kedua kelompok.],
)
Karena perlakuan bersifat model-level, H1–H4 menguji perbedaan antara dua model segmentasi utuh dan tidak memisahkan pengaruh basis pemotongan dari pengaruh sifat keanggotaan segmen (Subbab 1.3 butir 3).

Arah perbedaan pada H1 sampai H4 tidak ditetapkan sebelumnya, tetapi mekanismenya dapat diargumentasikan. Di satu sisi, konfigurasi Segmentasi Topik memiliki koherensi lokal lebih tinggi: delapan dari empat belas proposisi dapat diselesaikan di dalam satu segmen, dan kurva ketersediaan proposisi kumulatifnya bertahap, yaitu 3, 7, 10, dan 14. Kondisi ini diprediksi menghasilkan map score lebih tinggi dan waktu rekonstruksi lebih singkat karena siswa jarang menghadapi lompatan besar. Di sisi lain, konfigurasi Segmentasi Kedalaman bersifat kumulatif: D1 belum memuat proposisi, D2 menambahkan empat, D3 menambahkan sembilan, dan D4 menambahkan satu. Tuntutan integrasi lintas lapisan ini dapat meningkatkan beban koordinasi, tetapi juga dapat mendorong pemahaman struktural yang lebih dalam dan berdampak pada posttest atau delayed posttest. Lompatan besar pada D3 juga dapat membuat siswa kehilangan waktu atau meninggalkan proposisi, sehingga arah efeknya belum dapat dipastikan.

Kedua prediksi tersebut masuk akal secara teoretis, dan literatur belum menentukan mana yang lebih kuat. Rey et al. (2019) menunjukkan bahwa segmentasi umumnya membantu, tetapi efeknya bergantung pada pengetahuan awal dan jenis materi. Schneider et al. (2021) menunjukkan bahwa segmentasi dengan subkonsep yang berdekatan lebih menguntungkan, yang mendukung potongan lokal yang koheren. Khudhur et al. (2024) menunjukkan bahwa memperkecil ruang masalah menurunkan beban tanpa menurunkan hasil, yang juga mendukung unit yang lebih kecil. Keduanya tidak menguji model kumulatif. Sebaliknya, Rismanto et al. (2026) menemukan bahwa urutan tidak selalu mengubah hasil belajar, sehingga perbedaan proses belum tentu berujung pada perbedaan posttest. Karena itu, penelitian ini menguji perbedaan pada proses dan hasil sekaligus, bukan hanya salah satunya.

Hipotesis H4 juga bersifat dua arah. Konfigurasi Segmentasi Topik dapat dipersepsikan lebih mudah karena segmennya lebih koheren dan lebih sedikit perpindahan. Konfigurasi Segmentasi Kedalaman dapat dipersepsikan lebih berguna karena strukturnya lebih jelas dan sistematis, meskipun lebih menuntut. Perbandingan PU dan PEoU akan menunjukkan apakah keunggulan proses dan hasil sejalan dengan penerimaan siswa, atau justru bertentangan. Temuan semacam itu penting untuk rekomendasi praktis, karena desain yang efektif tetapi tidak diterima siswa sulit diterapkan di kelas. Kuesioner persepsi segmentasi tujuh butir tidak diuji sebagai hipotesis tambahan; hasilnya dianalisis secara deskriptif untuk memberi konteks pada H4, sesuai tujuan kelima pada Subbab 1.4.

#place(hide[#heading(level: 2)[2.6. Ringkasan Bab]])
#section-heading([2.6.], [Ringkasan Bab])
Bab ini menyajikan landasan teoretis dan penelitian terdahulu bagi penelitian ini. Peta konsep merepresentasikan pengetahuan sebagai proposisi konsep–penghubung–konsep, dan Kit-Build Concept Map membuat konstruksi proposisi menjadi close-ended dan dapat didiagnosis otomatis karena goal map dan learner map memakai komponen yang sama. Teori beban kognitif dan prinsip segmentasi menjelaskan mengapa membagi materi yang kompleks menjadi unit bermakna dapat mendukung pemrosesan, sedangkan konsep koherensi lokal, proposisi lintas segmen, dan ketersediaan proposisi kumulatif menjelaskan bagaimana dua basis pemotongan menuntut rekonstruksi yang berbeda.

Penelitian terdahulu menunjukkan bahwa Kit-Build mendukung retensi, pemahaman bacaan, berpikir tingkat tinggi, kolaborasi, dan asesmen formatif, serta bahwa segmentasi dan pengurangan ruang masalah dapat menurunkan beban. Namun, studi yang ada belum membandingkan dua konfigurasi segmentasi pada goal map yang sama dengan mengendalikan isi peta, komponen kit, dan jumlah segmen, dan belum mengujinya secara eksperimental. Celah penelitian ini adalah perbandingan antara Segmentasi Topik dan Segmentasi Kedalaman pada goal map Rantai Makanan yang sama, yang didukung platform LearnMap dengan dua konfigurasi segmentasi dan alur eksperimen terkontrol. Kerangka pemikiran menghubungkan model segmentasi dengan ukuran proses (segmen dikunjungi, waktu aktivitas segmen, waktu rekonstruksi, map score) dan ukuran hasil (posttest, delayed posttest, serta persepsi TAM), dan empat hipotesis dua arah merumuskan perbandingan yang diuji pada Bab 3.

#pagebreak()
#place(hide[#heading(level: 1)[BAB 3. METODOLOGI PENELITIAN]])
#chapter-heading-tight([BAB 3.], [METODOLOGI PENELITIAN])
#place(hide[#heading(level: 2)[3.1. Jenis dan Desain Penelitian]])
#section-heading-top([3.1.], [Jenis dan Desain Penelitian])
Penelitian ini menggunakan pendekatan kuantitatif dengan desain kuasi-eksperimen _nonequivalent control group design_ yang dilengkapi pretest, posttest, dan delayed posttest. Dua kelas utuh (_intact classes_) dipakai karena jadwal sekolah tidak memungkinkan pengacakan individu. Kelas dipilih secara purposif, sedangkan penugasan kondisi ke kelas dilakukan dengan undian. Desain ini mengikuti logika perbandingan kelompok tidak setara: pretest dipakai untuk memeriksa kesetaraan awal dan, bila diperlukan, mengoreksi perbedaan kemampuan awal melalui analisis kovarians (Cohen et al., 2018; Creswell dan Creswell, 2018).

Studi segmentasi Kit-Build sebelumnya oleh Ridwan et al. (2026) membandingkan rekonstruksi per segmen paragraf dengan rekonstruksi peta utuh pada 53 siswa SMP dan menemukan map score, waktu pengerjaan, serta indeks efisiensi yang lebih baik pada kelompok tersegmentasi, tetapi belum mengukur hasil belajar membaca melalui posttest. Penelitian ini memperluas desain tersebut dengan membandingkan dua model segmentasi pada goal map yang sama dan menambahkan pretest, posttest, serta delayed posttest.

Skema desain penelitian dirangkum pada Tabel 3.1. Kedua kelompok menerima pretest yang sama, perlakuan yang berbeda hanya pada model segmentasi, lalu posttest dan delayed posttest yang sama. Kelompok control bekerja dengan Segmentasi Topik yang bersifat _disjoint_, sedangkan kelompok experiment bekerja dengan Segmentasi Kedalaman yang bersifat kumulatif.

#block(sticky: true, above: 0pt, below: 0pt)[
  #table-caption([Tabel~3.1:~Skema desain penelitian])
  #place(hide[#figure([], caption: [Tabel~3.1:~Skema desain penelitian], kind: table, numbering: none)])
]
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

#place(hide[#heading(level: 2)[3.2. Waktu dan Tempat Penelitian]])
#section-heading([3.2.], [Waktu dan Tempat Penelitian])
Penelitian direncanakan berlangsung sekitar empat pekan pada semester genap. Pekan pertama dipakai untuk memantapkan desain, instrumen, dan materi; pekan kedua untuk finalisasi platform, validasi ahli, dan uji coba instrumen; pekan ketiga untuk revisi, seleksi peserta, dan pelaksanaan sesi pertama; pekan keempat untuk delayed posttest, ekstraksi data, dan analisis awal. Rincian jadwal disajikan pada Subbab 3.12.

Sesi pertama dilaksanakan di laboratorium komputer sekolah mitra. Setiap siswa menggunakan satu komputer atau laptop dengan peramban web dan akun LearnMap yang telah ditautkan ke cohort kelasnya. Platform berbasis web sehingga tidak memerlukan instalasi perangkat lunak khusus. Peneliti memandu jalannya sesi, sedangkan guru mata pelajaran mengawasi dan tidak memberikan bantuan materi selama tes berlangsung.

Delayed posttest dilaksanakan di laboratorium yang sama, tujuh hari setelah sesi pertama, dengan pengawasan guru. Pelaksanaan di lokasi yang sama dipilih agar kondisi perangkat, suasana, dan pengawasan mendekati sesi pertama. Siswa yang berhalangan dapat mengikuti sesi susulan dalam waktu paling lambat 48 jam; waktu, alasan, dan selisih jeda dicatat sebagai variabel pemeriksaan. Jika jeda aktual jauh melewati tujuh hari, data diberi tanda dan dianalisis sebagai analisis sensitivitas.

#place(hide[#heading(level: 2)[3.3. Populasi dan Sampel]])
#section-heading([3.3.], [Populasi dan Sampel])
Populasi target penelitian adalah siswa pada jenjang sekolah menengah di sekolah mitra yang sedang menempuh materi ekosistem, khususnya subbab rantai makanan. Populasi terjangkau adalah siswa pada dua kelas paralel di sekolah mitra yang bersedia mengikuti penelitian dan memiliki laboratorium komputer yang memadai. Pemilihan sekolah dan kelas dilakukan secara purposif dengan pertimbangan kesesuaian materi, izin sekolah, jadwal, dan ketersediaan perangkat. Karena itu, penelitian ini tidak menggunakan probability sampling dan hasilnya tidak dimaksudkan untuk digeneralisasi ke seluruh siswa Indonesia.

Sampel penelitian berjumlah sekitar 60 siswa, dengan sekitar 30 siswa per kelompok. Kedua kelas utuh dipakai sebagai cohort: satu kelas menjadi kelompok control (Segmentasi Topik) dan satu kelas menjadi kelompok experiment (Segmentasi Kedalaman). Penugasan kondisi ke kelas dilakukan dengan undian yang disaksikan guru, bukan berdasarkan pilihan siswa atau penilaian peneliti. Aplikasi LearnMap tidak melakukan pengacakan kelompok; guru atau admin mengisi _study\_group_ siswa sebelum pretest, dan penelitian menetapkan pemetaan tersebut sejak awal. Dengan cara ini, preferensi siswa dan prasangka peneliti tidak menentukan siapa mendapat perlakuan mana, meskipun kesetaraan kelas tetap diperiksa melalui pretest. Setelah pretest pertama dikirim, kelompok, konfigurasi, dan formulir siswa direkam pada tabel _study\_participants_, sehingga perubahan profil kelompok setelahnya tidak mengubah data penelitian.

Dengan taraf signifikansi 0,05 dua sisi dan kekuatan statistik 0,80, 30 siswa per kelompok cukup untuk mendeteksi perbedaan berukuran sedang-besar sekitar _d_ = 0,74 pada uji beda dua kelompok (Faul et al., 2007). Ukuran ini sebanding dengan studi segmentasi Kit-Build sebelumnya yang melibatkan 53 siswa SMP (Ridwan et al., 2026) dan memberi ruang untuk pemeriksaan atrisi. Analisis kovarians dengan pretest yang berkorelasi sedang umumnya memberikan kekuatan statistik lebih tinggi karena varians skor yang disebabkan kemampuan awal dikurangi. Jika jumlah siswa yang datanya valid lebih kecil dari target, kekuatan statistik yang tercapai dilaporkan dan temuan diperlakukan secara lebih eksploratif.

Kriteria inklusi adalah siswa terdaftar di salah satu kelas terpilih, hadir pada sesi pertama, menyelesaikan pretest, mengirim learner map, dan mengerjakan posttest. Kriteria eksklusi adalah siswa yang tidak menyelesaikan komponen inti tersebut, siswa dengan akun ganda, atau siswa yang mengalami gangguan teknis sehingga submit tidak tercatat. Siswa yang tidak hadir pada sesi pertama dapat mengikuti sesi susulan bila memungkinkan; data yang tetap tidak lengkap dikeluarkan dari analisis utama dan jumlahnya dilaporkan. Untuk delayed posttest, siswa yang tidak hadir tetap dimasukkan ke analisis posttest, tetapi dikeluarkan dari analisis retensi; perbandingan karakteristik siswa yang lengkap dan tidak lengkap dilaporkan untuk menilai potensi bias atrisi.

Sebelum pelaksanaan pada sampel sesungguhnya, alur platform diuji secara internal dengan data seed Rantai Makanan. Seed tersebut memuat goal map 13 konsep dan 14 proposisi, dua konfigurasi segmentasi dengan empat segmen masing-masing (Segmentasi Topik yang _disjoint_ dan Segmentasi Kedalaman yang kumulatif), lima form (pretest, posttest, delayed posttest, kuesioner persepsi, dan TAM), serta dua cohort uji dengan akun siswa yang ditautkan. Pemetaan seed terbaru menetapkan control ke Segmentasi Topik dan experiment ke Segmentasi Kedalaman. Pengujian ini memeriksa gerbang pretest, pemetaan kelompok tanpa pemilih konfigurasi, diagnosis proposisi, pencatatan aktivitas segmen, penguncian setelah pretest pertama, dan ekspor data. Data seed adalah kit uji alur, bukan data penelitian, dan tidak dianalisis sebagai temuan.

Uji coba instrumen dilakukan pada kelompok kecil di luar sampel, sekitar 10–15 siswa dari kelas lain atau tahun ajaran sebelumnya. Uji coba dipakai untuk memeriksa keterbacaan butir, waktu pengerjaan, dan analisis butir awal. Siswa pada uji coba tidak dimasukkan ke dalam sampel penelitian. Di samping itu, checklist pilot penelitian menyarankan pilot teknis dengan 2–4 siswa (minimal satu siswa per kelompok) untuk memastikan alur, instruksi, penguncian, dan data pada Sheet Analytics serta ekspor berjalan benar sebelum pengambilan data sebenarnya dimulai dengan assignment baru. Setiap siswa pada eksperimen utama hanya mengerjakan satu konfigurasi segmentasi sesuai kelasnya; tidak ada siswa yang mencoba kedua model. Pemisahan ini mencegah efek latihan silang dan menjaga agar pengalaman satu model tidak mencemari pengalaman model lainnya.

#place(hide[#heading(level: 2)[3.4. Variabel dan Definisi Operasional]])
#section-heading([3.4.], [Variabel dan Definisi Operasional])
Variabel penelitian terdiri dari variabel independen, variabel dependen, kovariat, dan variabel pemeriksaan proses. Definisi operasional dirangkum pada Tabel 3.2. Skor tes dan map score dinyatakan dalam skala 0–100; waktu dinyatakan dalam detik; skor TAM dan kuesioner persepsi menggunakan skala Likert 1–5.

#block(sticky: true, above: 0pt, below: 0pt)[
  #table-caption([Tabel~3.2:~Definisi operasional variabel])
  #place(hide[#figure([], caption: [Tabel~3.2:~Definisi operasional variabel], kind: table, numbering: none)])
]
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

#place(hide[#heading(level: 2)[3.5. Sumber Data dan Teknik Pengumpulan Data]])
#section-heading([3.5.], [Sumber Data dan Teknik Pengumpulan Data])
Data penelitian dikumpulkan melalui tiga jalur yang saling melengkapi. Jalur pertama adalah ekspor analitik LearnMap yang memuat satu baris per peserta per attempt. Sheet Analytics dan Static Analyzer menyajikan kolom Student Name, Student ID, Email, Study Group, Condition, Configuration, Config Selection, Config Chosen At, Attempt, Status, Participant Completeness, Submitted At, Attempt ID, Map Score, Correct, Missing, Excessive, Total Goal Propositions, Build Duration, Segment Visits, Segment Time, Pre-Test, Post-Test, Delayed Test beserta skor dan durasinya, Delta Pre→Post, Questionnaire Mean, TAM Mean, TAM PU Mean, TAM PEoU Mean, serta Notes. Data ini menjadi sumber utama untuk H1 pada posttest, H2, H3, dan pemeriksaan manipulasi.

Ekspor *Export Pre/Post Gain* pada toolbar Static Analyzer menghasilkan satu baris per siswa dengan kolom UserID, StudentID, UserName, UserEmail, AssignmentTitle, StudyGroup, Segmentation, Status, Attempts, FinalMapScore, PreTestRaw, PreTestTotal, PreTestScore, PostTestRaw, PostTestTotal, PostTestScore, Gain, NormalizedGain, DelayedPostTestScore, DelayedGain, ParticipantCompleteness, SegmentConfigID, DelayedPostTestRaw, dan DelayedPostTestTotal. Gain dihitung sebagai posttest dikurangi pretest, sedangkan NormalizedGain memakai rumus Hake (post − pre) / (100 − pre) dan dikosongkan bila pretest bernilai 100. FinalMapScore diambil dari attempt terakhir yang dikirim; draf tidak dihitung, siswa yang belum mulai tetap muncul dengan status _not\_started_, dan siswa yang hanya mengerjakan pretest tetap membawa skor pretest-nya. Tombol Export Pre/Post Gain ditunjukkan pada Gambar 3.2.

Ekspor *Export Anonymous Dataset* pada Research Dashboard dan toolbar Analytics menghasilkan satu baris per peserta dengan kode berurutan P001, P002, dan seterusnya tanpa nama, email, student ID, maupun user ID. Kolomnya mencakup ParticipantCode, AssignmentTitle, StudyGroup, Segmentation, Status, Attempts, FinalMapScore, MapCorrect, MapMissing, MapExcessive, TotalGoalPropositions, MapBuildDurationSeconds, SegmentsVisited, SegmentTimeSeconds, PreTestRaw, PreTestTotal, PreTestScore, PreTestDurationSeconds, PostTestRaw, PostTestTotal, PostTestScore, PostTestDurationSeconds, DelayedPostTestRaw, DelayedPostTestTotal, DelayedPostTestScore, DelayedPostTestDurationSeconds, Gain, NormalizedGain, DelayedGain, ParticipantCompleteness, QuestionnaireMean, TAMMean, TAMPuMean, dan TAMPeouMean. Baris diurutkan menurut kelompok, segmentasi, kelengkapan, lalu ID internal yang tidak ikut diekspor. Tampilan Sheet Analytics dengan status kelengkapan peserta ditunjukkan pada Gambar 3.1.

Jalur kedua adalah ekspor hasil tiap form pada halaman Forms \> Results untuk delayed posttest, kuesioner persepsi, dan TAM. Ekspor ini memuat Student ID, Assignment ID, Study Group, Condition, Segmentation, skor, dan jawaban yang dapat dibaca. Respons form menyimpan assignment yang memiliki form tersebut; respons lama hanya diatribusikan bila form dimiliki satu assignment, dan form penelitian tidak dapat dipakai bersama antarassignment. Ketiga berkas digabungkan dengan UserID atau email yang sama, lalu identitas diubah menjadi kode anonim sebelum analisis. Penggabungan dilakukan dengan skrip yang disimpan bersama dataset agar dapat direproduksi.

Jalur ketiga adalah log aktivitas segmen yang direkam platform ketika siswa membuka segmen dan menghabiskan waktu di dalamnya. Log ini diringkas menjadi jumlah segmen yang dikunjungi dan total waktu aktivitas segmen pada Sheet Analytics dan ekspor. Log dipakai sebagai pemeriksaan manipulasi, bukan sebagai variabel dependen utama. Jika siswa tidak membuka seluruh segmen atau konfigurasi yang tercatat tidak sesuai dengan kelompoknya, kasus tersebut ditandai dan dianalisis secara terpisah. Di luar ketiga jalur ekspor tersebut, tampilan Analyzer menyediakan verdict per segmen sebagai ringkasan diagnosis proposisi baru pada setiap segmen; verdict ini dipakai sebagai informasi diagnostik deskriptif dan tidak menggantikan metrik ekspor.

Seluruh data kuantitatif diekspor dalam format CSV dan diolah tanpa entri ulang. Tanggal ekspor, versi platform, dan nama konfigurasi dicatat untuk menjaga ketertelusuran. Data mentah disimpan dalam folder terkunci; hanya peneliti yang dapat mengakses kunci identitas. Data yang dilaporkan dalam naskah berupa statistik agregat, tabel tanpa nama, dan kutipan jawaban terbuka yang telah dianonimkan.

Data kualitatif berasal dari satu pertanyaan terbuka pada kuesioner persepsi. Pertanyaan tersebut meminta siswa menjelaskan apakah pembagian peta per segmen membantu belajar rantai makanan dan mengapa. Jawaban disalin verbatim ke dalam tabel kerja, lalu diberi kode awal, dikelompokkan menjadi tema, dan diperiksa kembali terhadap kutipan aslinya. Analisis tematik dilakukan dengan prosedur Braun dan Clarke (2006): membiasakan diri dengan data, memberi kode awal, mencari tema, meninjau tema, mendefinisikan tema, dan menuliskan hasil. Kutipan dipilih untuk mengilustrasikan tema, bukan untuk menggeneralisasi.

#figure-wrap(image("figures/fig-learnmap-sheet-analytics.jpg", width: 82%), [Gambar~3.1:~Halaman Sheet Analytics LearnMap dengan baris per peserta])
#place(hide[#figure([], caption: [Gambar~3.1:~Halaman Sheet Analytics LearnMap dengan baris per peserta], kind: image, numbering: none)])
#figure-wrap(image("figures/fig-learnmap-export-prepost-gain.jpg", width: 82%), [Gambar~3.2:~Tombol Export Pre/Post Gain pada halaman Analytics])
#place(hide[#figure([], caption: [Gambar~3.2:~Tombol Export Pre/Post Gain pada halaman Analytics], kind: image, numbering: none)])
#place(hide[#heading(level: 2)[3.6. Instrumen Penelitian]])
#section-heading([3.6.], [Instrumen Penelitian])
Instrumen pertama adalah tes pemahaman rantai makanan yang terdiri dari tiga form pilihan ganda, yaitu pretest, posttest, dan delayed posttest. Setiap form berisi lima butir dengan empat pilihan jawaban dan satu jawaban benar. Ketiga form disusun paralel: pola level kognitifnya sama, tetapi butirnya berbeda untuk mengurangi efek pengulangan. Skor setiap form dihitung dari jumlah jawaban benar dibagi lima, dikalikan 100; jawaban salah tidak diberi nilai negatif. Waktu pengerjaan setiap form adalah 10 menit. Kisi-kisi tes disajikan pada Tabel 3.3.

#block(sticky: true, above: 0pt, below: 0pt)[
  #table-caption([Tabel~3.3:~Kisi-kisi instrumen tes])
  #place(hide[#figure([], caption: [Tabel~3.3:~Kisi-kisi instrumen tes], kind: table, numbering: none)])
]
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

#place(hide[#heading(level: 2)[3.7. Tahapan Penelitian]])
#section-heading([3.7.], [Tahapan Penelitian])
Tahapan penelitian mengikuti alur pada Gambar 3.3, mulai dari studi literatur hingga analisis data. Setiap tahap menghasilkan keluaran yang menjadi masukan tahap berikutnya, sehingga keputusan pada tahap berikutnya dapat ditelusuri.

#figure-wrap(image("figures/fig-flowchart-tahapan.png", width: 82%), [Gambar~3.3:~Diagram alir tahapan penelitian])
#place(hide[#figure([], caption: [Gambar~3.3:~Diagram alir tahapan penelitian], kind: image, numbering: none)])
Gambar 3.3 merangkum alur menjadi tujuh tahap utama; secara rinci, penelitian ini mencakup sepuluh kegiatan. Pertama, studi literatur dan analisis kebutuhan untuk memastikan masalah penelitian, variabel, dan model segmentasi yang diuji. Kedua, perancangan desain eksperimen, instrumen, dan rencana analisis. Ketiga, pengembangan platform LearnMap yang mencakup editor goal map, pembentukan segmen, pembangkitan kit, kanvas rekonstruksi, diagnosis proposisi, form pretest dan posttest, kuesioner, pengelolaan cohort, pemetaan kelompok belajar, penguncian data penelitian, Research Dashboard, serta ekspor data.

Keempat, penyusunan materi Rantai Makanan dan goal map 13 konsep serta 14 proposisi, diikuti pembentukan dua konfigurasi segmentasi dengan empat segmen masing-masing. Kelima, validasi ahli dan uji coba instrumen pada kelompok kecil di luar sampel, termasuk pengujian alur platform dengan data seed. Keenam, revisi instrumen, materi, dan platform berdasarkan catatan validasi dan uji coba. Ketujuh, seleksi peserta, pembagian kelas menjadi cohort control dan experiment, undian penugasan kondisi, penetapan _study\_group_ siswa, serta penyiapan assignment yang dipetakan ke konfigurasi masing-masing kelompok.

Kedelapan, pelaksanaan sesi pertama: pretest, membaca materi, rekonstruksi learner map sesuai konfigurasi, posttest, dan pengisian kuesioner. Kesembilan, pelaksanaan delayed posttest tujuh hari kemudian. Kesepuluh, ekstraksi data dari Sheet Analytics, Export Pre/Post Gain, Export Anonymous Dataset, dan ekspor form, pembersihan data, analisis statistik, analisis tematik jawaban terbuka, dan penarikan kesimpulan. Keluaran tahap kelima dan keenam adalah catatan validasi serta data uji coba; keluaran tahap kesepuluh adalah dataset bersih, tabel hasil, dan interpretasi yang menjawab rumusan masalah.

Sebelum pengambilan data sebenarnya, pilot teknis dijalankan dengan 2–4 siswa (minimal satu siswa per kelompok) pada assignment baru. Pilot memverifikasi bahwa detail assignment menampilkan pemetaan kelompok, tombol Edit Segmentation dan Edit Forms masih aktif sebelum pretest pertama dan nonaktif setelahnya, siswa control hanya melihat konfigurasi Segmentasi Topik, siswa experiment hanya melihat Segmentasi Kedalaman, pengiriman posttest sebelum learner map ditolak, Sheet Analytics memuat satu baris per peserta, ekspor Pre/Post Gain dan Anonymous Dataset sesuai, ekspor anonim tidak memuat identitas langsung, dan perhitungan manual cocok dengan aplikasi. Jika salah satu verifikasi gagal, perbaikan dilakukan dan pilot diulang dengan assignment baru sebelum data penelitian diambil.

#place(hide[#heading(level: 2)[3.8. Skenario Penelitian]])
#section-heading([3.8.], [Skenario Penelitian])
Skenario penelitian dirancang dalam dua sesi. Sesi pertama berlangsung sekitar 80 menit ditambah waktu cadangan 10 menit; sesi kedua berlangsung sekitar 15 menit. Rincian kegiatan disajikan pada Tabel 3.4.

#block(sticky: true, above: 0pt, below: 0pt)[
  #table-caption([Tabel~3.4:~Skenario penelitian])
  #place(hide[#figure([], caption: [Tabel~3.4:~Skenario penelitian], kind: table, numbering: none)])
]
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
#place(hide[#figure([], caption: [Gambar~3.4:~Halaman detail assignment yang terkunci setelah pretest pertama], kind: image, numbering: none)])
Pada sesi pertama, siswa masuk dengan akun masing-masing dan mengerjakan pretest. Platform menahan akses ke kanvas sampai pretest selesai; dengan demikian, siswa tidak melihat kit atau struktur segmen sebelum pretest. Setelah pretest, siswa membaca teks Rantai Makanan pada halaman assignment. Teks, urutan, dan durasi membaca sama untuk kedua kelompok. Siswa tidak menerima penjelasan tambahan tentang hubungan antarkonsep dari guru atau peneliti selama sesi.

Rekonstruksi dilakukan selama 30 menit menggunakan kit yang sama. Kelompok control bekerja dengan empat segmen topik yang tidak tumpang tindih: P1 memuat 4 konsep, P2 memuat 3 konsep, P3 memuat 2 konsep, dan P4 memuat 4 konsep. Setiap konsep muncul pada satu segmen, sehingga siswa menyelesaikan potongan-potongan lokal yang kemudian digabungkan menjadi peta utuh. Siswa dapat berpindah antarsegmen, tetapi pada eksperimen utama tidak dapat beralih ke mode seluruh peta tanpa segmen.

Kelompok experiment bekerja dengan empat lapisan kumulatif. D1 menampilkan konsep akar sebagai orientasi; D2 menambahkan empat konsep sehingga lima konsep tersedia; D3 menambahkan tujuh konsep sehingga dua belas konsep tersedia; D4 menambahkan satu konsep sehingga seluruh tiga belas konsep tersedia. Bingkai segmen menandai konsep yang baru ditambahkan, sedangkan konsep dari lapisan sebelumnya tetap terlihat. Karena lapisan bertumpuk, siswa perlu mempertahankan hubungan yang sudah dibangun sambil menambahkan hubungan baru. D1 tidak memuat proposisi sehingga tidak dinilai sebagai kegagalan; D1 adalah titik awal sebelum siswa membangun proposisi pada D2 dan lapisan berikutnya.

Rekonstruksi dihentikan peneliti setelah 30 menit. Siswa yang belum mengirim learner map sampai batas tersebut dicatat sebagai kasus terpotong (_censored_) untuk analisis waktu dan tidak diberi nilai waktu 30 menit secara arbitrer; learner map yang belum terkirim juga ditandai sebagai data tidak lengkap.

Selama rekonstruksi, kedua kelompok tidak menerima diagnosis benar atau salah. Platform hanya menyediakan konsep, penghubung, kanvas, dan penanda segmen. Siswa dapat menyimpan draf dan mengirim learner map satu kali; setelah dikirim, peta tidak dapat diubah. Guru dan peneliti tidak memberi petunjuk tentang konsep mana yang harus dihubungkan. Diagnosis proposisi, verdict per segmen, dan skor map baru dibuka setelah data terkumpul untuk keperluan analisis dan umpan balik kepada guru.

Setelah submit, siswa mengerjakan posttest 5 butir, lalu kuesioner persepsi dan TAM. Urutan kedua kuesioner sama untuk semua siswa. Posttest tidak dapat dikirim sebelum learner map siswa dikirim, sehingga alur pretest, rekonstruksi, posttest, dan kuesioner terjaga. Pada sesi kedua, tujuh hari kemudian, siswa mengerjakan delayed posttest 5 butir di laboratorium yang sama dengan pengawasan guru. Siswa tidak diberi materi atau pengingat tentang isi peta sebelum delayed posttest. Jika siswa berhalangan, sesi susulan dijadwalkan dalam 48 jam; jeda aktual dicatat.

Kepatuhan terhadap perlakuan diperiksa melalui tiga indikator: konfigurasi yang tercatat harus _pinned_ dan sesuai dengan kelompok pada potret _study\_participants_, jumlah segmen yang dikunjungi, dan total waktu aktivitas segmen. Platform tidak mengunci urutan segmen, sehingga siswa dapat meninjau segmen sebelumnya atau berpindah ke segmen berikutnya. Karena itu, kepatuhan tidak dinilai dari urutan yang kaku, melainkan dari apakah siswa benar-benar bekerja di dalam segmen dan menyelesaikan rekonstruksi. Siswa yang tidak membuka seluruh segmen tetap dianalisis pada analisis utama, tetapi kasusnya ditandai dan dibahas sebagai variasi pelaksanaan.

#place(hide[#heading(level: 2)[3.9. Teknik Analisis Data]])
#section-heading([3.9.], [Teknik Analisis Data])
Analisis data mengikuti rencana yang ditetapkan sebelum pengumpulan data. Pengujian dilakukan dengan taraf signifikansi 0,05 dan uji dua sisi. Setiap hasil inferensial dilaporkan bersama ukuran efek, interval kepercayaan 95%, jumlah kasus yang dianalisis, dan statistik deskriptif kelompok. Analisis dikerjakan dengan R 4.x menggunakan paket _car_, _rstatix_, _effectsize_, dan _boot_, atau dengan JASP, SPSS, dan Jamovi untuk pemeriksaan silang. Skrip analisis disimpan bersama dataset agar hasil dapat direproduksi. Research Dashboard pada LearnMap dipakai untuk pemantauan deskriptif dan pemeriksaan kelengkapan data, bukan sebagai pengganti uji inferensial.

#place(hide[#heading(level: 3)[3.9.1. Pemeriksaan Data dan Uji Prasyarat]])
#subsection-heading([3.9.1. Pemeriksaan Data dan Uji Prasyarat])
Data mentah diperiksa sebelum dianalisis. Baris dengan status _not\_started_, duplikat akun, atau konfigurasi yang tidak sesuai dengan kelompok ditandai. Siswa yang tidak menyelesaikan pretest, tidak mengirim learner map, atau tidak mengerjakan posttest dikeluarkan dari analisis utama; jumlah dan alasannya dilaporkan. Untuk delayed posttest, siswa yang tidak hadir tetap masuk analisis posttest, tetapi tidak masuk analisis retensi. Perbandingan skor pretest dan posttest antara siswa yang lengkap dan tidak lengkap dilaporkan untuk menilai potensi bias atrisi. Jika proporsi data hilang pada suatu luaran melebihi 10%, analisis utama tetap memakai kasus lengkap dan analisis sensitivitas dengan imputasi berganda dilaporkan; pola data hilang dijelaskan sebelum analisis.

Status kelengkapan peserta (Participant Completeness) dibaca dari ekspor dan Sheet Analytics. Token yang mungkin muncul adalah _complete_, _not\_started_, _missing\_pre\_test_, _missing\_map_, _missing\_post\_test_, _missing\_delayed\_test_, dan _possible\_dropout_; Research Dashboard mengelompokkannya menjadi _complete_, _incomplete_, _not\_started_, dan _possible\_dropout_. Peserta dinyatakan _complete_ hanya bila pretest, learner map final (bukan draf), posttest, dan delayed posttest (bila ditautkan) tersedia. Siswa yang hanya mengerjakan pretest tetap muncul dengan skor pretest dan status tidak lengkap; draf tidak dihitung sebagai skor final.

Statistik deskriptif disajikan per kelompok dalam bentuk jumlah, rata-rata, simpangan baku, median, dan rentang antarkuartil. Kesetaraan awal diperiksa dengan membandingkan skor pretest antarkelompok. Jika pretest berbeda secara sistematis, perbedaan tersebut dikoreksi melalui ANCOVA; jika tidak berbeda, uji beda tetap dilaporkan bersama ANCOVA sebagai pemeriksaan tambahan.

Normalitas distribusi diperiksa dengan Shapiro–Wilk per kelompok, dilengkapi grafik Q-Q dan nilai skewness. Homogenitas varians diperiksa dengan Levene. Untuk ANCOVA, homogenitas kemiringan regresi diuji melalui interaksi kelompok dan pretest; jika interaksi signifikan, asumsi kemiringan sejajar dilanggar dan ANCOVA tidak ditafsirkan sebagai efek kelompok yang tunggal (Field, 2018). Independensi pengamatan dibahas melalui desain, karena siswa berada dalam kelas yang sama; efek kelas yang tidak dapat dipisahkan dari perlakuan diakui sebagai batasan.

Jika normalitas residual terganggu, inferensi ANCOVA menggunakan _bootstrap_ 5.000 replikasi. Jika homogenitas varians terganggu, uji Welch dipakai untuk perbandingan dua kelompok. Jika data berbentuk ordinal atau sangat miring, Mann–Whitney U menjadi uji utama. Outlier diperiksa dengan boxplot dan jarak Cook; outlier tidak dihapus secara otomatis, tetapi dianalisis dengan dan tanpa outlier sebagai pemeriksaan sensitivitas. Keputusan analisis didasarkan pada pola pemeriksaan ini, bukan pada satu nilai _p_. Pendekatan nonparametrik ini sejalan dengan Ridwan et al. (2026) yang memakai Kruskal-Wallis untuk membandingkan map score, waktu pengerjaan, dan indeks efisiensi antarkelompok.

#place(hide[#heading(level: 3)[3.9.2. Analisis per Hipotesis]])
#subsection-heading([3.9.2. Analisis per Hipotesis])
Secara ringkas, H1 diuji dengan ANCOVA pada posttest dan delayed posttest; H2 dengan perbandingan map score; H3 dengan perbandingan waktu rekonstruksi; dan H4 dengan perbandingan skor PU dan PEoU. Masing-masing menjawab rumusan masalah 1–4 pada Subbab 1.2 dan hipotesis pada Subbab 2.5. Koreksi Holm dilakukan dalam keluarga uji H1 (dua luaran) dan H4 (dua konstruk), sedangkan H2 dan H3 masing-masing satu uji; tidak ada koreksi lintas keluarga karena pertanyaan penelitiannya berbeda.

H1 diuji dengan ANCOVA pada skor posttest dan delayed posttest, dengan kelompok sebagai faktor dan pretest sebagai kovariat. Model yang dipakai adalah posttest = konstanta + kelompok + pretest + galat; model yang sama diterapkan pada delayed posttest. Dari model ini dilaporkan rata-rata terkoreksi, selisih rata-rata antarkelompok, interval kepercayaan 95%, nilai _p_, dan partial eta-squared. Karena H1 mencakup dua hasil, nilai _p_ dikoreksi dengan prosedur Holm dalam keluarga uji H1; nilai _p_ tanpa koreksi dilaporkan sebagai informasi tambahan. Jika asumsi ANCOVA tidak terpenuhi, hasil _bootstrap_ atau uji Welch pada skor perubahan (posttest dikurangi pretest) dilaporkan sebagai analisis sensitivitas, bukan sebagai pengganti yang disembunyikan.

H2 diuji dengan membandingkan map score antarkelompok menggunakan Welch's t-test bila distribusi cukup normal, atau Mann–Whitney U bila tidak. Ukuran efek dilaporkan sebagai Cohen's d untuk uji parametrik atau korelasi peringkat (rank-biserial) untuk uji nonparametrik. Karena map score diukur setelah perlakuan dan dapat dipengaruhi kemampuan awal, ANCOVA dengan pretest juga dilaporkan sebagai analisis sensitivitas. Hasil H2 ditafsirkan sebagai kualitas rekonstruksi pada saat pengiriman, bukan sebagai hasil belajar jangka panjang. Analisis ini tidak menggandakan pengujian pada rincian correct, missing, dan excessive; rincian tersebut dilaporkan deskriptif per kelompok dan melalui verdict per segmen.

H3 diuji dengan membandingkan waktu rekonstruksi. Karena waktu biasanya miring ke kanan, Mann–Whitney U dengan median dan rentang antarkuartil dipakai sebagai uji utama; Welch's t-test dilaporkan sebagai pendukung bila distribusi waktu mendekati normal. Ukuran efek nonparametrik dilaporkan bersama selisih median. Waktu rekonstruksi memiliki batas 30 menit; siswa yang tidak menyelesaikan pengiriman dalam batas tersebut ditandai sebagai kasus terpotong (_censored_) dan tidak diberi nilai waktu 30 menit secara arbitrer. Proporsi siswa yang menyelesaikan rekonstruksi dalam batas 30 menit dilaporkan per kelompok. Jika proporsi kasus terpotong berbeda antarkelompok, H3 ditafsirkan dengan hati-hati dan analisis sensitivitas tanpa kasus terpotong dilaporkan.

H4 diuji dengan membandingkan skor PU dan PEoU antarkelompok. Kedua konstruk dianalisis terpisah karena mengukur hal yang berbeda; skor total TAM tidak dijumlahkan. Mann–Whitney U dipakai sebagai uji utama untuk data Likert, dengan median, rentang antarkuartil, dan rank-biserial sebagai ukuran efek. Jika distribusi skor cukup normal dan varians homogen, Welch's t-test dilaporkan sebagai pendukung. Karena ada dua konstruk dalam H4, nilai _p_ dikoreksi Holm. Rata-rata dan median per butir dilaporkan untuk melihat butir mana yang paling berbeda, tetapi perbandingan per butir bersifat eksploratif dan tidak menggantikan uji konstruk.

Kuesioner persepsi tujuh butir dianalisis secara deskriptif per butir. Butir-butir tersebut tidak dijumlahkan menjadi satu skor karena mencakup dimensi yang berbeda, sehingga Cronbach's alpha tidak dipakai sebagai syarat analisis utama. Jawaban pertanyaan terbuka dianalisis dengan analisis tematik Braun dan Clarke (2006). Kutipan yang dipilih mewakili tema dan disajikan bersama kode kelompok, bukan sebagai bukti statistik. Analisis tematik dipakai untuk menjelaskan mengapa perbedaan proses atau skor muncul, bukan untuk menguji hipotesis baru.

#place(hide[#heading(level: 3)[3.9.3. Pemeriksaan Manipulasi dan Kualitas Perlakuan]])
#subsection-heading([3.9.3. Pemeriksaan Manipulasi dan Kualitas Perlakuan])
Pemeriksaan manipulasi dilakukan sebelum analisis hipotesis. Pertama, konfigurasi yang tercatat pada dataset harus _pinned_ dan sesuai dengan kelompok pada potret _study\_participants_ yang dibuat saat pretest pertama. Jika ada siswa yang tercatat _chosen_ atau _full_, kasus tersebut ditandai; jika jumlahnya kecil, siswa tetap dianalisis sebagai bagian dari kelompok sesuai potret (analisis _intention-to-treat_), dan analisis _per-protocol_ tanpa kasus tersebut dilaporkan sebagai sensitivitas. Kedua, jumlah segmen yang dikunjungi dan total waktu aktivitas segmen dibandingkan antarkelompok secara deskriptif (median dan rentang antarkuartil) dan dengan Mann–Whitney U sebagai pemeriksaan pelaksanaan; proporsi siswa yang membuka keempat segmen juga dilaporkan. Karena lapisan Segmentasi Kedalaman bertumpuk, waktu aktivitas segmen dapat mencakup peninjauan lapisan sebelumnya; indikator ini tidak dipakai sebagai bukti keberhasilan belajar, hanya sebagai bukti bahwa perlakuan dijalankan.

Ketiga, kepatuhan terhadap alur kumulatif tidak dipaksakan oleh sistem. Platform tidak mengunci urutan segmen, sehingga siswa dapat membuka segmen berikutnya lebih awal atau kembali ke segmen sebelumnya. Karena log yang tersedia adalah jumlah segmen dan total waktu, bukan rekaman urutan penuh, kepatuhan dinilai dari kombinasi instruksi, jumlah segmen yang dibuka, dan waktu aktivitas. Keterbatasan ini dinyatakan pada Subbab 3.11. Keempat, waktu rekonstruksi yang mencapai batas 30 menit diperiksa; jika banyak siswa mencapai batas, skor waktu tidak dapat ditafsirkan sebagai waktu penyelesaian yang wajar.

#place(hide[#heading(level: 3)[3.9.4. Metrik Evaluasi]])
#subsection-heading([3.9.4. Metrik Evaluasi])
Metrik yang dilaporkan dirangkum pada Tabel 3.5. Setiap metrik memiliki sumber data dan fungsi analisis yang jelas, sehingga pembaca dapat membedakan hasil belajar, kualitas proses, efisiensi, dan persepsi.

#block(sticky: true, above: 0pt, below: 0pt)[
  #table-caption([Tabel~3.5:~Metrik evaluasi dan penggunaannya])
  #place(hide[#figure([], caption: [Tabel~3.5:~Metrik evaluasi dan penggunaannya], kind: table, numbering: none)])
]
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

#place(hide[#heading(level: 2)[3.10. Etika Penelitian]])
#section-heading([3.10.], [Etika Penelitian])
Pelaksanaan penelitian memerlukan izin sekolah dan persetujuan guru mata pelajaran. Siswa dan, bila diperlukan, orang tua diberi penjelasan tentang tujuan penelitian, prosedur, durasi, risiko, dan hak untuk berhenti tanpa sanksi akademik. Partisipasi bersifat sukarela. Identitas siswa diganti kode pada dataset; kunci penghubung kode dengan identitas disimpan terpisah dan tidak disertakan dalam laporan. Hanya data agregat dan kutipan anonim yang dipublikasikan. Ekspor Anonymous Dataset memakai kode berurutan P001, P002, dan seterusnya tanpa nama, email, student ID, maupun user ID sehingga analisis dapat dibagikan tanpa membuka identitas langsung.

Peneliti tidak memberikan bantuan materi selama tes dan tidak memberikan insentif yang dapat memengaruhi performa. Data hanya dipakai untuk keperluan penelitian dan tidak dibagikan ke sekolah dalam bentuk yang mengidentifikasi siswa secara individual. Jika siswa mengundurkan diri, datanya dapat dihapus atas permintaan sebelum analisis.

#place(hide[#heading(level: 2)[3.11. Batasan Metodologis]])
#section-heading([3.11.], [Batasan Metodologis])
Penelitian ini memiliki sejumlah batasan yang perlu diperhitungkan saat menafsirkan hasil. Pertama, sampel diambil secara purposif dari dua kelas di satu sekolah mitra, bukan secara acak dari populasi luas. Penugasan kondisi dilakukan dengan undian pada tingkat kelas, tetapi hanya ada satu kelas per kondisi. Aplikasi LearnMap sendiri tidak mengacak kelompok; _study\_group_ ditetapkan guru atau admin sebelum pretest. Akibatnya, efek kelas, jadwal, dan karakteristik guru tidak dapat dipisahkan sepenuhnya dari efek perlakuan. Pretest dan kontrol prosedur mengurangi ancaman ini, tetapi tidak menghilangkannya; generalisasi hasil terbatas pada konteks yang diuji.

Kedua, perlakuan yang dibandingkan adalah model segmentasi secara holistik. Konfigurasi Segmentasi Topik dan Segmentasi Kedalaman berbeda pada basis pemotongan sekaligus pada sifat _disjoint_ versus kumulatif. Penelitian ini tidak dapat memisahkan berapa besar efek berasal dari basis pemotongan dan berapa besar dari sifat kumulatif. Karena itu, kesimpulan berbentuk perbandingan model, bukan penjelasan tentang komponen mana yang paling berpengaruh. Selain itu, validitas semantik pembagian topik bergantung pada peninjauan guru dan pembimbing, bukan hanya validasi struktur oleh server. Pembatasan struktur juga berpotensi mengurangi kebebasan siswa membangun makna (Cañas et al., 2012), sehingga desain segmentasi perlu menjaga keseimbangan antara pengurangan beban dan kesempatan siswa mengorganisasi hubungan.

Ketiga, penelitian tidak memakai kelompok tanpa perlakuan. Kedua kelompok sama-sama menggunakan Kit-Build dan platform LearnMap; yang berbeda hanya segmentasinya. Hasil penelitian tidak dapat dipakai untuk menyimpulkan bahwa Kit-Build lebih baik daripada pembelajaran konvensional, karena pertanyaan tersebut tidak diuji di sini. Perbandingan hanya berlaku untuk dua model segmentasi pada konteks Kit-Build.

Keempat, platform tidak mengunci urutan segmen secara keras. Siswa dapat berpindah segmen, membuka segmen berikutnya lebih awal, atau kembali ke segmen sebelumnya. Log yang dianalisis mencakup jumlah segmen dan total waktu, bukan urutan lengkap setiap klik. Kepatuhan terhadap alur kumulatif karena itu diperiksa secara terbatas melalui instruksi dan aktivitas segmen. Variasi ini dapat melemahkan perbedaan perlakuan yang sebenarnya ingin diuji.

Kelima, pengukuran hasil belajar menggunakan lima butir per form pada satu materi, yaitu rantai makanan. Cakupan materi dan jumlah butir membatasi reliabilitas dan generalisasi ke materi lain. Studi segmentasi sebelumnya juga belum menyertakan posttest pemahaman bacaan dan hanya mengandalkan map score serta waktu (Ridwan et al., 2026), sehingga penelitian ini menambahkan posttest dan delayed posttest meskipun cakupannya tetap terbatas. Delayed posttest tujuh hari mengukur retensi jangka pendek, bukan retensi jangka panjang. Skor TAM dan persepsi bersifat self-report sehingga dapat dipengaruhi keinginan menyenangkan peneliti, meskipun identitas dirahasiakan dan tidak ada nilai akademik yang bergantung pada jawaban. Aplikasi belum memuat instrumen beban kognitif yang tervalidasi; TAM bukan ukuran beban kognitif, sehingga klaim tentang beban kognitif dibatasi pada indikator persepsi dan proses. Selain itu, pretest dan posttest menggunakan form paralel dengan butir berbeda; meskipun demikian, efek latihan dan perbedaan kesukaran antarform tidak dapat dihilangkan sepenuhnya dan menjadi batasan tambahan dalam menafsirkan perubahan skor.

Keenam, peneliti juga mengembangkan platform yang diuji. Posisi ganda ini dapat menimbulkan bias eksperimen. Untuk menguranginya, skor tes dan map dihitung otomatis, prosedur dibacakan dari skrip yang sama untuk kedua kelompok, guru mengawasi tanpa memberi bantuan materi, dan rencana analisis ditetapkan sebelum data dikumpulkan. Penguncian assignment setelah pretest pertama mencegah perubahan pemetaan, formulir, dan segmen selama pengambilan data. Prosedur ini mengurangi, tetapi tidak menghilangkan, kemungkinan bias pada pelaksanaan dan pelaporan.

#place(hide[#heading(level: 2)[3.12. Jadwal Penelitian]])
#section-heading([3.12.], [Jadwal Penelitian])
Rencana jadwal penelitian selama empat pekan dirangkum pada Tabel 3.6. Pekan ketiga memuat sesi pertama, sedangkan pekan keempat memuat delayed posttest dan analisis awal. Jadwal ini memberi jeda tujuh hari antara sesi pertama dan delayed posttest tanpa memisahkan pelaksanaan dari konteks sekolah.

#block(sticky: true, above: 0pt, below: 0pt)[
  #table-caption([Tabel~3.6:~Jadwal penelitian])
  #place(hide[#figure([], caption: [Tabel~3.6:~Jadwal penelitian], kind: table, numbering: none)])
]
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

#place(hide[#heading(level: 2)[3.13. Ringkasan Bab]])
#section-heading([3.13.], [Ringkasan Bab])
Bab ini menjelaskan metodologi penelitian untuk membandingkan kedua konfigurasi segmentasi. Penelitian menggunakan desain kuasi-eksperimen _nonequivalent control group design_ dengan dua kelas utuh, pretest, posttest, delayed posttest, dan penugasan kelas melalui undian. Sekitar 60 siswa dari dua kelas paralel berpartisipasi, dengan kelas control memakai Segmentasi Topik dan kelas experiment memakai Segmentasi Kedalaman pada goal map Rantai Makanan yang sama (13 konsep, 14 proposisi, empat segmen). Perlakuan dijelaskan melalui koherensi lokal 57% versus 14% dan ketersediaan proposisi kumulatif 3, 7, 10, 14 versus 0, 4, 13, 14 (Subbab 2.1.5), sedangkan analisis diarahkan untuk menjawab H1–H4 yang selaras dengan rumusan masalah pada Subbab 1.2.

Data dikumpulkan melalui Sheet Analytics dan ekspor LearnMap (Export Pre/Post Gain, Export Anonymous Dataset), ekspor form, dan log aktivitas segmen, lalu dianalisis menggunakan statistik deskriptif, pemeriksaan asumsi, ANCOVA untuk H1, Welch's t-test atau Mann–Whitney U untuk H2–H4, koreksi Holm, ukuran efek, indeks efisiensi deskriptif, dan analisis tematik untuk jawaban terbuka. Prosedur mencakup pengembangan platform LearnMap, validasi instrumen dan uji coba, pilot teknis 2–4 siswa, penguncian assignment setelah pretest pertama, skenario dua sesi, pemeriksaan manipulasi, dan jadwal empat pekan. Etika penelitian dan batasan metodologis dinyatakan untuk membatasi interpretasi hasil.

#pagebreak()
#plain-heading([DAFTAR PUSTAKA])
#bib-entry([Alkhateeb, M., Hayashi, Y., Rajab, T., dan Hirashima, T. (2015). Comparison between Kit-Build and Scratch-Build Concept Mapping Methods in Supporting EFL Reading Comprehension. _The Journal of Information and Systems in Education_, _14_(1), 13–27. #link("https://doi.org/10.12937/ejsise.14.13")])
#bib-entry([Alkhateeb, M., Hayashi, Y., Rajab, T., dan Hirashima, T. (2016a). Experimental Use of Kit-Build Concept Map System to Support Reading Comprehension of EFL in Comparing with Selective Underlining Strategy. _International Journal of Advanced Computer Science and Applications_, _7_(4), 80–87. #link("https://doi.org/10.14569/IJACSA.2016.070410")])
#bib-entry([Alkhateeb, M., Hayashi, Y., Rajab, T., dan Hirashima, T. (2016b). Experimental Evaluation of the KB-mapping Method to Avoid Sentence-by-Sentence Map-building Style in EFL Reading with Concept Mapping. _The Journal of Information and Systems in Education_, _15_(1), 1–14. #link("https://doi.org/10.12937/ejsise.15.1")])
#bib-entry([Andoko, B. S., Hayashi, Y., Hirashima, T., dan Asri, A. N. (2020). Improving English reading for EFL readers with reviewing kit-build concept map. _Research and Practice in Technology Enhanced Learning_, _15_, 7. #link("https://doi.org/10.1186/s41039-020-00126-8")])
#bib-entry([Braun, V., dan Clarke, V. (2006). Using thematic analysis in psychology. _Qualitative Research in Psychology_, _3_(2), 77–101. #link("https://doi.org/10.1191/1478088706qp063oa")])
#bib-entry([Cañas, A. J., Novak, J. D., dan Reiska, P. (2012). Freedom vs. restriction of content and structure during concept mapping: Possibilities and limitations for construction and assessment. Dalam _Concept Maps: Theory, Methodology, Technology — Proceedings of the Fifth International Conference on Concept Mapping_. University of Malta. #link("https://cmc.ihmc.us/cmc2012papers/cmc2012-p192.pdf")])
#bib-entry([Cohen, L., Manion, L., dan Morrison, K. (2018). _Research methods in education_ (edisi ke-8). Routledge. #link("https://doi.org/10.4324/9781315456539")])
#bib-entry([Creswell, J. W., dan Creswell, J. D. (2018). _Research design: Qualitative, quantitative, and mixed methods approaches_ (edisi ke-5). SAGE.])
#bib-entry([Cronbach, L. J. (1951). Coefficient alpha and the internal structure of tests. _Psychometrika_, _16_(3), 297–334. #link("https://doi.org/10.1007/BF02310555")])
#bib-entry([Davis, F. D. (1989). Perceived Usefulness, Perceived Ease of Use, and User Acceptance of Information Technology. _MIS Quarterly_, _13_(3), 319–340. #link("https://doi.org/10.2307/249008")])
#bib-entry([Faul, F., Erdfelder, E., Lang, A.-G., dan Buchner, A. (2007). G\*Power 3: A flexible statistical power analysis program for the social, behavioral, and biomedical sciences. _Behavior Research Methods_, _39_(2), 175–191. #link("https://doi.org/10.3758/BF03193146")])
#bib-entry([Field, A. (2018). _Discovering statistics using IBM SPSS Statistics_ (edisi ke-5). SAGE.])
#bib-entry([Hirashima, T., Yamasaki, K., Fukuda, H., dan Funaoi, H. (2015). Framework of kit-build concept map for automatic diagnosis and its preliminary use. _Research and Practice in Technology Enhanced Learning_, _10_, 17. #link("https://doi.org/10.1186/s41039-015-0018-9")])
#bib-entry([Katagall, R., Dadde, R., Goudar, R. H., dan Rao, S. (2015). Concept mapping in education and semantic knowledge representation: An illustrative survey. _Procedia Computer Science_, _48_, 638–643. #link("https://doi.org/10.1016/j.procs.2015.04.146")])
#bib-entry([Khudhur, N., Pinandito, A., Hayashi, Y., dan Hirashima, T. (2024). Investigating the efficacy of partial decomposition in Kit-Build concept maps for reducing cognitive load and enhancing reading comprehension. _IEICE Transactions on Information and Systems_, _E107.D_(5), 714–727. #link("https://doi.org/10.1587/transinf.2023EDP7145")])
#bib-entry([Khudhur, N., Furtado, P. G. F., Hayashi, Y., dan Hirashima, T. (2026). From learner-built to expert concept maps: An evaluation of the effects of closed concept map recomposition on learning. _Research and Practice in Technology Enhanced Learning_, _21_, 021. #link("https://doi.org/10.58459/rptel.2026.21021")])
#bib-entry([Mayer, R. E. (2021). _Multimedia learning_ (edisi ke-3). Cambridge University Press.])
#bib-entry([Nesbit, J. C., dan Adesope, O. O. (2006). Learning with concept and knowledge maps: A meta-analysis. _Review of Educational Research_, _76_(3), 413–448. #link("https://doi.org/10.3102/00346543076003413")])
#bib-entry([Novak, J. D. (1990). Concept mapping: A useful tool for science education. _Journal of Research in Science Teaching_, _27_(10), 937–949. #link("https://doi.org/10.1002/tea.3660271003")])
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
