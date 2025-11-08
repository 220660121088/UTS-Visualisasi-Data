document.addEventListener('DOMContentLoaded', () => {
    
    // Perbarui referensi chart global
    let dataLengkap = [];
    let chartBatang, chartDonat, chartSebar; // Mengganti chartGaris -> chartDonat

    // 1. Memuat dan Mem-parse Data CSV
    Papa.parse('amazon.csv', {
        download: true,
        header: true,
        dynamicTyping: false,
        skipEmptyLines: true,
        complete: (results) => {
            dataLengkap = results.data;
            console.log("Data berhasil dimuat:", dataLengkap);
            
            isiFilterKategori(dataLengkap);
            visualisasikanData(dataLengkap);

            document.getElementById('filterKategori').addEventListener('change', (event) => {
                const kategoriTerpilih = event.target.value;
                
                let dataTerfilter;
                if (kategoriTerpilih === 'semua') {
                    dataTerfilter = dataLengkap;
                } else {
                    dataTerfilter = dataLengkap.filter(row => {
                        if (!row.category) return false;
                        const kategoriUtama = row.category.split('|')[0];
                        return kategoriUtama === kategoriTerpilih;
                    });
                }
                
                visualisasikanData(dataTerfilter);
            });
        }
    });

    // Fungsi-fungsi helper untuk membersihkan data
    function parseHarga(hargaStr) {
        if (!hargaStr) return null;
        return parseFloat(String(hargaStr).replace(/₹/g, '').replace(/,/g, ''));
    }
    function parseRating(ratingStr) {
        if (!ratingStr) return null;
        return parseFloat(String(ratingStr));
    }
    function parseRatingCount(countStr) {
        if (!countStr) return null;
        return parseFloat(String(countStr).replace(/,/g, ''));
    }

    // Fungsi untuk mengisi pilihan di dropdown filter
    function isiFilterKategori(data) {
        const filterElement = document.getElementById('filterKategori');
        
        const kategoriUnik = [...new Set(data.map(item => {
            if (!item.category) return null;
            return item.category.split('|')[0];
        }).filter(Boolean))];
        
        kategoriUnik.sort();
        
        kategoriUnik.forEach(kategori => {
            const option = document.createElement('option');
            option.value = kategori;
            option.textContent = kategori;
            filterElement.appendChild(option);
        });
    }

    // Fungsi utama untuk menggambar/memperbarui semua visualisasi
    function visualisasikanData(data) {
        // Hancurkan chart lama sebelum menggambar yang baru
        if (chartBatang) chartBatang.destroy();
        if (chartDonat) chartDonat.destroy(); // Perbarui di sini
        if (chartSebar) chartSebar.destroy();

        // Panggil fungsi untuk tiap chart
        buatGrafikBatang(data);
        buatGrafikDonat(data); // Perbarui di sini
        buatGrafikSebar(data);
    }

    // =========================================================
    // VISUALISASI 1: GRAFIK BATANG (Rata-rata Rating per Kategori)
    // (Fungsi ini tidak berubah)
    // =========================================================
    function buatGrafikBatang(data) {
        const grupKategori = {};
        
        data.forEach(row => {
            if (!row.category || !row.rating) return;
            
            const kategoriUtama = row.category.split('|')[0];
            const rating = parseRating(row.rating);

            if (isNaN(rating)) return;

            if (!grupKategori[kategoriUtama]) {
                grupKategori[kategoriUtama] = { totalRating: 0, jumlah: 0 };
            }
            grupKategori[kategoriUtama].totalRating += rating;
            grupKategori[kategoriUtama].jumlah += 1;
        });

        const labels = Object.keys(grupKategori);
        const dataRataRata = labels.map(kategori => {
            return (grupKategori[kategori].totalRating / grupKategori[kategori].jumlah).toFixed(2);
        });

        const ctx = document.getElementById('chartBatang').getContext('2d');
        chartBatang = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Rata-rata Rating',
                    data: dataRataRata,
                    backgroundColor: 'rgba(54, 162, 235, 0.6)',
                }]
            },
            options: {
                scales: { y: { beginAtZero: true, max: 5 } },
                plugins: { tooltip: { enabled: true } }
            }
        });
    }

    // =========================================================
    // VISUALISASI 2 (BARU): GRAFIK DONAT (Distribusi Produk)
    // =========================================================
    function buatGrafikDonat(data) {
        // Proses data: Hitung jumlah produk per kategori
        const grupKategori = {};
        data.forEach(row => {
            if (!row.category) return;
            const kategoriUtama = row.category.split('|')[0];

            if (!grupKategori[kategoriUtama]) {
                grupKategori[kategoriUtama] = 0;
            }
            grupKategori[kategoriUtama] += 1;
        });

        const labels = Object.keys(grupKategori);
        const dataCounts = Object.values(grupKategori);

        // Gambar chart
        const ctx = document.getElementById('chartDonat').getContext('2d'); // Gunakan ID baru
        chartDonat = new Chart(ctx, {
            type: 'doughnut', // Tipe chart baru
            data: {
                labels: labels,
                datasets: [{
                    label: 'Jumlah Produk',
                    data: dataCounts,
                    // Chart.js otomatis memberi warna berbeda untuk tiap bagian doughnut
                    backgroundColor: [ 
                        'rgba(255, 99, 132, 0.6)',
                        'rgba(54, 162, 235, 0.6)',
                        'rgba(255, 206, 86, 0.6)',
                        'rgba(75, 192, 192, 0.6)',
                        'rgba(153, 102, 255, 0.6)',
                        'rgba(255, 159, 64, 0.6)',
                        'rgba(199, 199, 199, 0.6)'
                    ],
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'top', // Tampilkan legenda
                    },
                    tooltip: { enabled: true } // Interaksi Hover
                }
            }
        });
    }

    // =========================================================
    // VISUALISASI 3: SCATTER PLOT (Harga vs Rating)
    // (Fungsi ini tidak berubah)
    // =========================================================
    function buatGrafikSebar(data) {
        const dataPlot = data
            .map(row => {
                const harga = parseHarga(row.discounted_price);
                const rating = parseRating(row.rating);
                if (isNaN(harga) || isNaN(rating)) return null;
                return { x: harga, y: rating };
            })
            .filter(Boolean);

        const ctx = document.getElementById('chartSebar').getContext('2d');
        chartSebar = new Chart(ctx, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: 'Produk (Harga vs Rating)',
                    data: dataPlot,
                    backgroundColor: 'rgba(75, 192, 192, 0.6)'
                }]
            },
            options: {
                scales: {
                    x: { title: { display: true, text: 'Harga (₹)' } },
                    y: { title: { display: true, text: 'Rating' }, min: 1, max: 5 }
                },
                plugins: { tooltip: { enabled: true } }
            }
        });
    }
});