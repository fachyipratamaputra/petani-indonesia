import { Component, OnInit } from '@angular/core';
import { IonicModule, ViewWillEnter } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api';

@Component({
  selector: 'app-absensi-users',
  templateUrl: './absen.page.html',
  styleUrls: ['./absen.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
})
export class AbsensiUsersPage implements OnInit, ViewWillEnter {
  // ===== USER =====
  // 🔥 FIX: hapus data dummy default — biarkan kosong sampai
  // data ASLI dari localStorage/backend masuk
  user: any = {};

  // ===== STATISTIK =====
  totalLahan: number = 0;
  totalHadir: number = 0;
  totalTidakHadir: number = 0;
  persentaseKehadiran: number = 0;

  // ===== DATA =====
  dataKehadiran: any[] = [];
  dataAsli: any[] = [];
  isLoading: boolean = true;

  // ===== FILTER =====
  filterLahan: string = '';
  filterStatus: string = '';
  filterPeriode: string = 'month';
  daftarLahan: string[] = ['Lahan A', 'Lahan B', 'Lahan C'];

  // ===== PAGINATION =====
  currentPage: number = 1;
  rowsPerPage: number = 10;
  totalData: number = 0;

  constructor(
    private router: Router,
    private apiService: ApiService
  ) {}

  ngOnInit() {
    this.loadUserFromStorage();
    this.loadData();
  }

  // ============================================
  // 🔥 FIX: Ionic gak selalu menghancurkan halaman lama saat pindah
  // halaman (page disimpan tetap hidup di memori demi transisi mulus).
  // Kalau user logout lalu login pakai akun LAIN tanpa halaman ini
  // benar-benar dibuat ulang, this.user bisa nyangkut dari akun
  // sebelumnya. ionViewWillEnter selalu jalan tiap kali halaman ini
  // tampil lagi ke layar, jadi kita refresh data user & kehadiran
  // di sini juga, bukan cuma sekali di ngOnInit.
  // ============================================
  ionViewWillEnter() {
    this.loadUserFromStorage();
    this.loadData();
  }

  loadUserFromStorage() {
    const userData = localStorage.getItem('user');
    if (userData) {
      this.user = { ...this.user, ...JSON.parse(userData) };
    }
  }

  // ============================================
  // LOAD DATA
  // ============================================
  loadData() {
    this.isLoading = true;

    // 🔥 FIX: pakai pekerjaId (dari tabel pekerja), BUKAN user.id (dari tabel users)
    const pekerjaId = this.user?.pekerjaId;

    if (!pekerjaId) {
      console.error('pekerjaId tidak ditemukan. Silakan logout dan login ulang.');
      this.isLoading = false;
      this.dataAsli = [];
      this.applyFilter();
      return;
    }

    this.apiService.getKehadiranByPekerja(pekerjaId).subscribe({
      next: (res: any) => {
        try {
          const data = res?.data ?? res ?? [];
          this.processData(data);
        } catch (procErr) {
          console.error('Gagal memproses data kehadiran:', procErr);
          this.dataAsli = [];
          this.applyFilter();
        } finally {
          this.isLoading = false;
        }
      },
      error: (err: any) => {
        console.error('Gagal memuat data:', err);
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
  // PROCESS DATA
  // ============================================
  processData(data: any) {
    // 🔥 FIX: pastikan selalu array, apapun bentuk response dari backend
    // (bisa jadi backend balikin objek tunggal, null, atau array)
    let arr: any[];
    if (Array.isArray(data)) {
      arr = data;
    } else if (data) {
      arr = [data];
    } else {
      arr = [];
    }

    // Mapping data ke format tabel
    this.dataAsli = arr.map((item: any) => ({
      id: item.id || Math.random(),
      lahan: item.lahan || '-',
      tanaman: item.tanaman || '-',
      kegiatan: item.kegiatan || '-',
      tanggal: this.formatTanggal(item.tanggal),
      status: item.status || 'belum',
      rawDate: item.tanggal
    }));

    // Hitung statistik
    this.totalLahan = [...new Set(this.dataAsli.map((d: any) => d.lahan))].length;
    this.totalHadir = this.dataAsli.filter((d: any) => d.status === 'hadir').length;
    this.totalTidakHadir = this.dataAsli.filter((d: any) => d.status === 'tidak' || d.status === 'alfa').length;

    const total = this.dataAsli.length;
    this.persentaseKehadiran = total > 0 ? Math.round((this.totalHadir / total) * 100) : 0;

    // Terapkan filter
    this.applyFilter();
  }

  // ============================================
  // FILTER
  // ============================================
  applyFilter() {
    let filtered = [...this.dataAsli];

    // Filter lahan
    if (this.filterLahan) {
      filtered = filtered.filter((d: any) => d.lahan === this.filterLahan);
    }

    // Filter status
    if (this.filterStatus) {
      filtered = filtered.filter((d: any) => d.status === this.filterStatus);
    }

    // Filter periode
    if (this.filterPeriode === 'today') {
      const today = new Date().toISOString().split('T')[0];
      filtered = filtered.filter((d: any) => d.rawDate === today);
    } else if (this.filterPeriode === 'week') {
      const now = new Date();
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - now.getDay());
      const weekEnd = new Date(now);
      weekEnd.setDate(now.getDate() + (6 - now.getDay()));
      filtered = filtered.filter((d: any) => {
        const date = new Date(d.rawDate);
        return date >= weekStart && date <= weekEnd;
      });
    } else if (this.filterPeriode === 'month') {
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      filtered = filtered.filter((d: any) => {
        const date = new Date(d.rawDate);
        return date >= monthStart && date <= monthEnd;
      });
    }

    // Urutkan dari terbaru
    filtered.sort((a: any, b: any) => {
      return new Date(b.rawDate).getTime() - new Date(a.rawDate).getTime();
    });

    this.totalData = filtered.length;
    this.dataKehadiran = filtered;

    // Pagination
    this.currentPage = 1;
    this.updatePagination();
  }

  resetFilter() {
    this.filterLahan = '';
    this.filterStatus = '';
    this.filterPeriode = 'month';
    this.applyFilter();
  }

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
    return Math.ceil(this.totalData / this.rowsPerPage);
  }

  updatePagination() {
    this.dataKehadiran = this.dataAsli.slice(this.startIndex, this.endIndex);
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
  // ABSEN
  // ============================================
  absen(status: string) {
    // 🔥 FIX: pakai pekerjaId yang benar
    const pekerjaId = this.user?.pekerjaId;

    if (!pekerjaId) {
      alert('⚠️ Data pekerja tidak ditemukan. Silakan logout dan login ulang.');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const now = new Date();
    const waktu = now.toTimeString().slice(0, 5);

    // Cek apakah sudah absen hari ini
    const sudahAbsen = this.dataAsli.some((d: any) => d.rawDate === today);
    if (sudahAbsen) {
      alert('Anda sudah absen hari ini');
      return;
    }

    const data = {
      pekerja_id: pekerjaId,
      tanggal: today,
      status: status,
      waktu: waktu,
      lahan: this.user?.lahan || null,
      tanaman: this.user?.tanaman || null,
      kegiatan: this.user?.kegiatan || null
    };

    this.apiService.absen(data).subscribe({
      next: (res: any) => {
        console.log('Absen berhasil:', res);
        this.loadData();
      },
      error: (err: any) => {
        // 🔥 FIX: sebelumnya di sini ada fallback yang push data dummy
        // ke tampilan meskipun absen GAGAL di backend — itu bikin
        // seolah-olah berhasil padahal datanya gak pernah kesimpen.
        // Sekarang tampilkan error yang sebenarnya ke user.
        console.error('Gagal absen:', err);
        const pesan = err?.error?.message || 'Gagal menyimpan absen. Coba lagi.';
        alert('⚠️ ' + pesan);
      }
    });
  }

  ubahStatus(item: any) {
    console.log('Ubah status:', item);
    // Implementasi edit status
  }

  // ============================================
  // EXPORT
  // ============================================
  exportData() {
    console.log('Export data');
    // Implementasi export ke CSV/Excel
  }

  // ============================================
  // HELPER FUNCTIONS
  // ============================================
  formatTanggal(dateStr: string): string {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    const bulan = [
      'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
      'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
    ];
    return `${date.getDate()} ${bulan[date.getMonth()]} ${date.getFullYear()}`;
  }

  // ============================================
  // NAVIGASI
  // ============================================
  goBack() {
    this.router.navigate(['/user-dashboard']);
  }
}