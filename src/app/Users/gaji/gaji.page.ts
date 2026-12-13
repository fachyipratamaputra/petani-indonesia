import { environment } from '../../../environments/environment';
import { Component, OnInit } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api';

@Component({
  selector: 'app-gaji-users',
  templateUrl: './gaji.page.html',
  styleUrls: ['./gaji.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
})
export class GajiUsersPage implements OnInit {
  // ===== USER =====
  user: any = {
    nama: 'Pekerja',
    id: 'PK-001',
    posisi: 'Pemilik Lahan',
    lahan: 'Lahan A'
  };

  // ===== DATA =====
  dataGaji: any[] = [];
  dataAsli: any[] = [];
  isLoading: boolean = true;
  bulanSekarang: string = '';

  // ===== RINGKASAN =====
  totalGaji: number = 0;
  gajiDibayar: number = 0;
  gajiBelumDibayar: number = 0;
  persentasePembayaran: number = 0;

  // ===== FILTER =====
  filterPeriode: string = 'all';
  filterStatus: string = '';

  // ===== PAGINATION =====
  currentPage: number = 1;
  rowsPerPage: number = 10;
  totalData: number = 0;

  apiBaseUrl: string = environment.backendUrl; // 🔥 dipakai untuk render gambar bukti transfer

  // 🔥 Mapping nama bulan Indonesia -> index bulan (dipakai untuk parsing "periode",
  // karena kolom `periode` di backend disimpan sebagai teks, misal "Juli 2026",
  // bukan sebagai tanggal).
  private bulanMap: { [key: string]: number } = {
    'januari': 0, 'februari': 1, 'maret': 2, 'april': 3, 'mei': 4, 'juni': 5,
    'juli': 6, 'agustus': 7, 'september': 8, 'oktober': 9, 'november': 10, 'desember': 11
  };

  constructor(
    private router: Router,
    private apiService: ApiService
  ) {}

  ngOnInit() {
    this.loadUserAndData();
  }

  // 🔥 FIX: Ionic (ion-router-outlet) meng-cache instance halaman yang sudah
  // pernah dibuka, sehingga ngOnInit() cuma jalan SEKALI seumur hidup instance
  // itu. Kalau user logout lalu login sebagai akun lain, terus buka halaman
  // ini lagi, Ionic reuse instance lama -> ngOnInit() TIDAK jalan lagi ->
  // data akun sebelumnya masih nyangkut di layar.
  // ionViewWillEnter() adalah lifecycle KHUSUS Ionic yang selalu jalan setiap
  // kali halaman ini kembali terlihat, jadi data selalu di-refresh ulang.
  ionViewWillEnter() {
    this.loadUserAndData();
  }

  private loadUserAndData() {
    const userData = localStorage.getItem('user');
    if (userData) {
      this.user = { ...this.user, ...JSON.parse(userData) };
    }

    const now = new Date();
    const bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    this.bulanSekarang = `${bulan[now.getMonth()]} ${now.getFullYear()}`;

    this.loadData();
  }

  // ============================================
  // 🔥 LOAD DATA - sekarang dari /pembayaran/saya
  // (SELALU dari petani_db, sumber data yang sama dipakai admin)
  // ============================================
  loadData() {
    this.isLoading = true;

    this.apiService.getGajiSaya().subscribe({
      next: (res: any) => {
        try {
          const data = res?.data || [];
          this.processData(data);
        } catch (e) {
          console.error('❌ Gagal memproses data gaji:', e);
          this.dataAsli = [];
          this.applyFilter();
        } finally {
          this.isLoading = false;
        }
      },
      error: (err: any) => {
        console.error('❌ Gagal memuat data gaji:', err);
        this.isLoading = false;
        this.dataAsli = [];
        this.applyFilter();
      }
    });
  }

  refreshData() {
    this.loadData();
  }

  // ============================================
  // 🔥 PARSE PERIODE ("Juli 2026") -> Date, untuk filter periode
  // ============================================
  private parsePeriode(periode: string): Date | null {
    if (!periode) return null;
    const parts = periode.trim().split(' ');
    if (parts.length !== 2) return null;

    const namaBulan = parts[0].toLowerCase();
    const tahun = parseInt(parts[1], 10);
    const bulanIndex = this.bulanMap[namaBulan];

    if (bulanIndex === undefined || isNaN(tahun)) return null;

    return new Date(tahun, bulanIndex, 1);
  }

  // ============================================
  // PROCESS DATA
  // 🔥 FIX: field backend sekarang sesuai skema petani_db.pembayaran
  // (bank, no_rekening, gaji, status: belum/proses/berhasil, periode, tanggal_kirim)
  // BUKAN skema lama (jumlah, tanggal_bayar, status: dibayar/pending/gagal)
  // ============================================
  processData(data: any[]) {
    this.dataAsli = data.map((item: any) => ({
      id: item.id,
      periode: item.periode || '-',
      // 🔥 gaji dari MySQL (DECIMAL) dikembalikan sebagai string oleh mysql2,
      // WAJIB di-parseFloat supaya perhitungan total tidak jadi penggabungan teks
      gaji: parseFloat(item.gaji) || 0,
      bank: item.bank || '-',
      no_rekening: item.no_rekening || '-',
      tanggal_kirim: item.tanggal_kirim ? this.formatTanggal(item.tanggal_kirim) : '-',
      status: item.status || 'belum', // 'belum' | 'proses' | 'berhasil'
      bukti_transfer: item.bukti_transfer || null,
      rawDate: this.parsePeriode(item.periode)
    }));

    // Hitung ringkasan
    this.totalGaji = this.dataAsli.reduce((sum: number, item: any) => sum + item.gaji, 0);
    this.gajiDibayar = this.dataAsli
      .filter((item: any) => item.status === 'berhasil')
      .reduce((sum: number, item: any) => sum + item.gaji, 0);
    this.gajiBelumDibayar = this.dataAsli
      .filter((item: any) => item.status !== 'berhasil')
      .reduce((sum: number, item: any) => sum + item.gaji, 0);

    this.persentasePembayaran = this.totalGaji > 0
      ? Math.round((this.gajiDibayar / this.totalGaji) * 100)
      : 0;

    this.applyFilter();
  }

  // ============================================
  // FILTER
  // ============================================
  applyFilter() {
    let filtered = [...this.dataAsli];

    // Filter periode
    if (this.filterPeriode === 'month') {
      const now = new Date();
      filtered = filtered.filter((item: any) => {
        if (!item.rawDate) return false;
        return item.rawDate.getFullYear() === now.getFullYear() && item.rawDate.getMonth() === now.getMonth();
      });
    } else if (this.filterPeriode === '3months') {
      const now = new Date();
      const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);
      filtered = filtered.filter((item: any) => item.rawDate && item.rawDate >= threeMonthsAgo && item.rawDate <= now);
    } else if (this.filterPeriode === '6months') {
      const now = new Date();
      const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, 1);
      filtered = filtered.filter((item: any) => item.rawDate && item.rawDate >= sixMonthsAgo && item.rawDate <= now);
    } else if (this.filterPeriode === 'year') {
      const now = new Date();
      filtered = filtered.filter((item: any) => item.rawDate && item.rawDate.getFullYear() === now.getFullYear());
    }

    // Filter status
    if (this.filterStatus) {
      filtered = filtered.filter((item: any) => item.status === this.filterStatus);
    }

    // Urutkan dari terbaru
    filtered.sort((a: any, b: any) => {
      if (!a.rawDate) return 1;
      if (!b.rawDate) return -1;
      return b.rawDate.getTime() - a.rawDate.getTime();
    });

    this.totalData = filtered.length;
    this.dataAsli_filtered = filtered;
    this.currentPage = 1;
    this.updatePagination();
  }

  // Data hasil filter (sebelum pagination) - dipisah dari dataAsli supaya statistik
  // tetap dihitung dari SEMUA data, bukan cuma yang sedang ditampilkan/difilter
  private dataAsli_filtered: any[] = [];

  // ============================================
  // PAGINATION
  // ============================================
  get startIndex(): number {
    return (this.currentPage - 1) * this.rowsPerPage;
  }

  get endIndex(): number {
    return Math.min(this.startIndex + this.rowsPerPage, this.totalData);
  }

  get totalPages(): number {
    return Math.ceil(this.totalData / this.rowsPerPage) || 1;
  }

  updatePagination() {
    this.dataGaji = this.dataAsli_filtered.slice(this.startIndex, this.endIndex);
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.updatePagination();
    }
  }

  prevPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.updatePagination();
    }
  }

  onRowsPerPageChange() {
    this.currentPage = 1;
    this.updatePagination();
  }

  // ============================================
  // ACTIONS
  // ============================================
  lihatDetail(item: any) {
    console.log('Detail gaji:', item);
  }

  exportData() {
    console.log('Export data gaji');
  }

  // ============================================
  // HELPER FUNCTIONS
  // ============================================
  formatTanggal(dateStr: string): string {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${date.getDate()} ${bulan[date.getMonth()]} ${date.getFullYear()}`;
  }

  getStatusLabel(status: string): string {
    switch (status) {
      case 'berhasil': return '✅ Dibayar';
      case 'proses': return '🔄 Diproses';
      case 'belum': return '⏳ Belum Dibayar';
      default: return status;
    }
  }

  // ============================================
  // NAVIGASI
  // ============================================
  goBack() {
    this.router.navigate(['/user-dashboard']);
  }
}