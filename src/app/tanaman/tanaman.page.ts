import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../services/api';

@Component({
  selector: 'app-tanaman',
  templateUrl: './tanaman.page.html',
  styleUrls: ['./tanaman.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
})
export class TanamanPage implements OnInit {
  // ===== DATA =====
  tanaman: any[] = [];
  filteredTanaman: any[] = [];
  daftarLahan: any[] = []; // 🔥 daftar lahan asli, buat dropdown di modal
  isLoading: boolean = true;

  // ===== STATISTIK =====
  tanamanAktif: number = 0;
  tanamanPanen: number = 0;
  totalProduksi: number = 0;

  // ===== FILTER =====
  showFilter: boolean = false;
  selectedStatus: string = 'semua';
  selectedLahan: string = 'semua';

  // ===== PAGINATION =====
  rowsPerPage: number = 10;
  currentPage: number = 1;
  totalPages: number = 1;

  // ===== MODAL =====
  isModalOpen: boolean = false;
  isEditing: boolean = false;
  isSaving: boolean = false;
  formData: any = {
    nama: '',
    varietas: '',
    lahan_id: '',
    luas: '',
    progress: '',
    status: 'aktif',
    warna: '#2e7d32'
  };
  editId: number | null = null;

  constructor(
    private router: Router,
    private apiService: ApiService
  ) {}

  ngOnInit() {
    this.loadData();
  }

  // ============================================
  // 🔥 LOAD DATA DARI BACKEND
  // ============================================
  loadData() {
    this.isLoading = true;

    this.apiService.getTanaman().subscribe({
      next: (res: any) => {
        const data = res?.data || [];

        // Mapping field backend -> field yang dipakai di template
        this.tanaman = data.map((item: any) => ({
          id: item.id,
          nama: item.nama,
          varietas: item.varietas || '-',
          lahan_id: item.lahan_id,
          lahan: item.lahan_nama || 'Belum ada lahan', // 🔥 nama lahan hasil JOIN dari backend
          luas: parseFloat(item.luas) || 0,
          progress: parseInt(item.progress) || 0,
          status: item.status || 'aktif',
          warna: item.warna || '#2e7d32'
        }));

        this.filterData();
        this.hitungStatistik();
        this.calculatePagination();
        this.isLoading = false;
      },
      error: (err: any) => {
        console.error('❌ Gagal memuat data tanaman:', err);
        this.isLoading = false;
        alert('⚠️ Gagal memuat data tanaman dari server!');
      }
    });

    // 🔥 Ambil daftar lahan asli buat dropdown pilih lahan di modal
    this.apiService.getLahan().subscribe({
      next: (res: any) => {
        this.daftarLahan = res?.data || [];
      },
      error: (err: any) => {
        console.error('❌ Gagal memuat daftar lahan:', err);
      }
    });
  }

  refreshData() {
    this.loadData();
  }

  // ============================================
  // STATISTIK
  // ============================================
  hitungStatistik() {
    this.tanamanAktif = this.tanaman.filter(t => t.status === 'aktif').length;
    this.tanamanPanen = this.tanaman.filter(t => t.status === 'panen').length;
    this.totalProduksi = this.tanaman.reduce((sum, t) => sum + (t.luas * 500), 0);
  }

  // ============================================
  // FILTER
  // ============================================
  toggleFilter() { this.showFilter = !this.showFilter; }

  onFilterChange() {
    this.currentPage = 1;
    this.filterData();
    this.calculatePagination();
  }

  filterData() {
    let data = [...this.tanaman];
    if (this.selectedStatus !== 'semua') {
      data = data.filter(item => item.status === this.selectedStatus);
    }
    if (this.selectedLahan !== 'semua') {
      data = data.filter(item => item.lahan === this.selectedLahan);
    }
    this.filteredTanaman = data;
  }

  // ============================================
  // PAGINATION
  // ============================================
  calculatePagination() {
    this.totalPages = Math.ceil(this.filteredTanaman.length / this.rowsPerPage);
    if (this.totalPages === 0) this.totalPages = 1;
    if (this.currentPage > this.totalPages) this.currentPage = this.totalPages;
  }

  get paginatedData(): any[] {
    const start = (this.currentPage - 1) * this.rowsPerPage;
    const end = start + this.rowsPerPage;
    return this.filteredTanaman.slice(start, end);
  }

  getPaginationText(): string {
    const start = this.filteredTanaman.length === 0 ? 0 : (this.currentPage - 1) * this.rowsPerPage + 1;
    const end = Math.min(this.currentPage * this.rowsPerPage, this.filteredTanaman.length);
    return `${start} - ${end} of ${this.filteredTanaman.length}`;
  }

  prevPage() { if (this.currentPage > 1) this.currentPage--; }
  nextPage() { if (this.currentPage < this.totalPages) this.currentPage++; }
  onRowsPerPageChange() { this.currentPage = 1; this.calculatePagination(); }

  // ============================================
  // MODAL - TAMBAH / EDIT
  // ============================================
  openTambahModal() {
    this.isEditing = false;
    this.editId = null;
    this.formData = { nama: '', varietas: '', lahan_id: '', luas: '', progress: '', status: 'aktif', warna: '#2e7d32' };
    this.isModalOpen = true;
  }

  editTanaman(item: any) {
    this.isEditing = true;
    this.editId = item.id;
    this.formData = {
      nama: item.nama,
      varietas: item.varietas === '-' ? '' : item.varietas,
      lahan_id: item.lahan_id || '',
      luas: item.luas,
      progress: item.progress,
      status: item.status,
      warna: item.warna
    };
    this.isModalOpen = true;
  }

  closeModal() {
    this.isModalOpen = false;
    this.isSaving = false;
  }

  // ============================================
  // 🔥 SIMPAN TANAMAN - beneran ke backend
  // ============================================
  simpanTanaman() {
    if (!this.formData.nama || !this.formData.varietas || !this.formData.lahan_id || !this.formData.luas || this.formData.progress === '' || !this.formData.status) {
      alert('⚠️ Harap isi semua field yang wajib (*)!');
      return;
    }

    const progress = Number(this.formData.progress);
    if (progress < 0 || progress > 100) {
      alert('⚠️ Progress harus antara 0-100!');
      return;
    }

    this.isSaving = true;
    const payload = { ...this.formData };

    if (this.isEditing && this.editId !== null) {
      this.apiService.updateTanaman(this.editId, payload).subscribe({
        next: () => {
          alert(`✅ ${this.formData.nama} berhasil diupdate!`);
          this.isSaving = false;
          this.closeModal();
          this.loadData();
        },
        error: (err: any) => {
          console.error('❌ Gagal update tanaman:', err);
          alert('⚠️ Gagal mengupdate tanaman!');
          this.isSaving = false;
        }
      });
    } else {
      this.apiService.createTanaman(payload).subscribe({
        next: () => {
          alert(`✅ ${this.formData.nama} berhasil ditambahkan!`);
          this.isSaving = false;
          this.closeModal();
          this.loadData();
        },
        error: (err: any) => {
          console.error('❌ Gagal menambah tanaman:', err);
          alert('⚠️ Gagal menambahkan tanaman!');
          this.isSaving = false;
        }
      });
    }
  }

  // ============================================
  // 🔥 HAPUS TANAMAN - beneran ke backend
  // ============================================
  hapusTanaman(item: any) {
    if (confirm(`Apakah Anda yakin ingin menghapus ${item.nama}?`)) {
      this.apiService.deleteTanaman(item.id).subscribe({
        next: () => {
          alert(`✅ ${item.nama} berhasil dihapus!`);
          this.loadData();
        },
        error: (err: any) => {
          console.error('❌ Gagal menghapus tanaman:', err);
          alert('⚠️ Gagal menghapus tanaman!');
        }
      });
    }
  }

  // ============================================
  // EXPORT
  // ============================================
  exportData() { alert('📥 Data berhasil diekspor!'); }

  // ============================================
  // NAVIGASI
  // ============================================
  goBack() { this.router.navigate(['/dashboard']); }
}