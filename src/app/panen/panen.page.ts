import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../services/api';

@Component({
  selector: 'app-panen',
  templateUrl: './panen.page.html',
  styleUrls: ['./panen.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
})
export class PanenPage implements OnInit {
  // ===== DATA =====
  panen: any[] = [];
  filteredPanen: any[] = [];
  lahanList: any[] = [];
  tanamanList: any[] = [];
  isLoading: boolean = false;
  isLoadingModal: boolean = false;

  // ===== STATISTIK =====
  panenBerhasil: number = 0;
  panenProses: number = 0;
  totalProduksi: number = 0;

  // ===== FILTER =====
  showFilter: boolean = false;
  selectedStatus: string = 'semua';
  selectedTanaman: string = 'semua';

  // ===== PAGINATION =====
  rowsPerPage: number = 10;
  currentPage: number = 1;
  totalPages: number = 1;

  // ===== MODAL =====
  isModalOpen: boolean = false;
  isEditing: boolean = false;
  editingId: number | null = null;
  formData: any = {
    id_tanaman: '',
    tanggal_panen: '',
    jumlah_panen: '',
    id_lahan: '',
    kualitas: 'berhasil',
    satuan: 'Kg',
    keterangan: ''
  };

  // Palet warna buat icon tanaman (frontend saja, backend tidak simpan warna)
  private warnaPalette = ['#2e7d32', '#f57c00', '#c62828', '#7b1fa2', '#0277bd', '#00838f', '#ad1457', '#5d4037'];

  constructor(
    private router: Router,
    private apiService: ApiService
  ) {}

  ngOnInit() {
    this.loadLahan();
    this.loadTanaman();
    this.loadPanen();
  }

  // ============================================
  // LOAD MASTER DATA (lahan & tanaman, untuk dropdown)
  // ============================================
  loadLahan() {
    this.apiService.getLahan().subscribe({
      next: (res: any) => {
        this.lahanList = res.data || [];
      },
      error: (err: any) => {
        console.error('❌ Gagal memuat lahan:', err);
      }
    });
  }

  loadTanaman() {
    this.apiService.getTanaman().subscribe({
      next: (res: any) => {
        this.tanamanList = res.data || [];
      },
      error: (err: any) => {
        console.error('❌ Gagal memuat tanaman:', err);
      }
    });
  }

  // ============================================
  // LOAD PANEN (dari database)
  // ============================================
  loadPanen() {
    this.isLoading = true;
    const status = this.selectedStatus !== 'semua' ? this.selectedStatus : undefined;
    const idTanaman = this.selectedTanaman !== 'semua' ? this.selectedTanaman : undefined;

    this.apiService.getPanen(status, idTanaman).subscribe({
      next: (res: any) => {
        const rows = res.data || [];
        this.panen = rows.map((item: any) => ({
          ...item,
          warna: this.getWarna(item.id_tanaman)
        }));
        this.filteredPanen = [...this.panen];
        this.hitungStatistik();
        this.calculatePagination();
        this.isLoading = false;
      },
      error: (err: any) => {
        console.error('❌ Gagal memuat panen:', err);
        this.isLoading = false;
      }
    });
  }

  getWarna(idTanaman: number): string {
    if (!idTanaman) return this.warnaPalette[0];
    return this.warnaPalette[idTanaman % this.warnaPalette.length];
  }

  // ============================================
  // STATISTIK
  // ============================================
  hitungStatistik() {
    this.panenBerhasil = this.panen.filter(p => p.kualitas === 'berhasil').length;
    this.panenProses = this.panen.filter(p => p.kualitas === 'proses').length;
    this.totalProduksi = this.panen.reduce((sum, p) => sum + (Number(p.jumlah_panen) || 0), 0);
  }

  // ============================================
  // FILTER (langsung refetch ke backend)
  // ============================================
  toggleFilter() { this.showFilter = !this.showFilter; }

  onFilterChange() {
    this.currentPage = 1;
    this.loadPanen();
  }

  // ============================================
  // PAGINATION (client-side, dari hasil filter backend)
  // ============================================
  calculatePagination() {
    this.totalPages = Math.ceil(this.filteredPanen.length / this.rowsPerPage);
    if (this.totalPages === 0) this.totalPages = 1;
    if (this.currentPage > this.totalPages) this.currentPage = this.totalPages;
  }

  get paginatedData(): any[] {
    const start = (this.currentPage - 1) * this.rowsPerPage;
    const end = start + this.rowsPerPage;
    return this.filteredPanen.slice(start, end);
  }

  getPaginationText(): string {
    const start = (this.currentPage - 1) * this.rowsPerPage + 1;
    const end = Math.min(this.currentPage * this.rowsPerPage, this.filteredPanen.length);
    return `${start} - ${end} of ${this.filteredPanen.length}`;
  }

  prevPage() { if (this.currentPage > 1) this.currentPage--; }
  nextPage() { if (this.currentPage < this.totalPages) this.currentPage++; }
  onRowsPerPageChange() { this.currentPage = 1; this.calculatePagination(); }

  // ============================================
  // MODAL - TAMBAH / EDIT
  // ============================================
  openTambahModal() {
    this.isEditing = false;
    this.editingId = null;
    this.formData = {
      id_tanaman: '',
      tanggal_panen: '',
      jumlah_panen: '',
      id_lahan: '',
      kualitas: 'berhasil',
      satuan: 'Kg',
      keterangan: ''
    };
    this.isModalOpen = true;
  }

  editPanen(item: any) {
    this.isEditing = true;
    this.editingId = item.id;
    this.formData = {
      id_tanaman: item.id_tanaman,
      tanggal_panen: item.tanggal_panen,
      jumlah_panen: item.jumlah_panen,
      id_lahan: item.id_lahan,
      kualitas: item.kualitas,
      satuan: item.satuan || 'Kg',
      keterangan: item.keterangan || ''
    };
    this.isModalOpen = true;
  }

  closeModal() {
    this.isModalOpen = false;
    this.isLoadingModal = false;
  }

  simpanPanen() {
    if (!this.formData.id_tanaman || !this.formData.tanggal_panen || !this.formData.jumlah_panen || !this.formData.id_lahan) {
      alert('⚠️ Harap isi semua field yang wajib (*)!');
      return;
    }

    this.isLoadingModal = true;

    if (this.isEditing && this.editingId) {
      this.apiService.updatePanen(this.editingId, this.formData).subscribe({
        next: (res: any) => {
          this.isLoadingModal = false;
          if (res.status === 'success') {
            alert('✅ Panen berhasil diupdate!');
            this.closeModal();
            this.loadPanen();
          }
        },
        error: (err: any) => {
          this.isLoadingModal = false;
          console.error('❌ Error:', err);
          alert('⚠️ Gagal mengupdate panen!');
        }
      });
    } else {
      this.apiService.createPanen(this.formData).subscribe({
        next: (res: any) => {
          this.isLoadingModal = false;
          if (res.status === 'success') {
            alert('✅ Panen berhasil ditambahkan!');
            this.closeModal();
            this.loadPanen();
          }
        },
        error: (err: any) => {
          this.isLoadingModal = false;
          console.error('❌ Error:', err);
          alert('⚠️ Gagal menambahkan panen!');
        }
      });
    }
  }

  // ============================================
  // HAPUS PANEN
  // ============================================
  hapusPanen(item: any) {
    if (confirm(`Apakah Anda yakin ingin menghapus panen "${item.nama_tanaman}"?`)) {
      this.apiService.deletePanen(item.id).subscribe({
        next: (res: any) => {
          if (res.status === 'success') {
            alert('✅ Panen berhasil dihapus!');
            this.loadPanen();
          }
        },
        error: (err: any) => {
          console.error('❌ Error:', err);
          alert('⚠️ Gagal menghapus panen!');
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