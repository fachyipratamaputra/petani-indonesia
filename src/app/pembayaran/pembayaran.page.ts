import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../app/services/api';

@Component({
  selector: 'app-pembayaran',
  templateUrl: './pembayaran.page.html',
  styleUrls: ['./pembayaran.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
})
export class PembayaranPage implements OnInit {
  @ViewChild('buktiInput') buktiInput!: ElementRef;

  // ===== DATA =====
  karyawan: any[] = [];
  filteredKaryawan: any[] = [];
  paginatedData: any[] = [];
  isLoading: boolean = false;
  isLoadingKirimSemua: boolean = false;
  isSavingEdit: boolean = false;

  // ===== INFO =====
  namaPetani: string = 'PT. Tani Makmur';
  nikPetani: string = '1234567890123456';
  periodeGaji: string = 'Juli 2026';
  statusPembayaran: string = 'Belum Dibayar';
  totalGaji: string = 'Rp 0';
  totalGajiBersih: number = 0;
  todayDate: Date = new Date();

  // ===== STATISTIK =====
  totalKaryawan: number = 0;
  totalBelum: number = 0;
  totalProses: number = 0;
  totalBerhasil: number = 0;

  // ===== FILTER =====
  showFilter: boolean = false;
  selectedStatus: string = 'semua';
  selectedBank: string = 'semua';

  // ===== PAGINATION =====
  currentPage: number = 1;
  rowsPerPage: number = 5;
  totalPages: number = 1;

  // ===== EDIT MODAL =====
  isEditModalOpen: boolean = false;
  editForm: any = {
    id: null,
    nama: '',
    bank: '',
    no_rekening: '',
    gaji: 0,
    bukti: null,
    buktiPreview: null,
    existingBukti: null
  };

  // ===== BUKTI MODAL =====
  isBuktiModalOpen: boolean = false;
  previewBuktiUrl: string | null = null;

  // ===== API URL =====
  apiBaseUrl: string = 'http://localhost:3000';

  // ===== WARNING =====
  showWarning: boolean = false;
  pesanPeringatan: string = '';

  constructor(
    private router: Router,
    private apiService: ApiService
  ) {}

  ngOnInit() {
    this.loadData();
  }

  // ============================================
  // LOAD DATA
  // ============================================
  loadData() {
    this.isLoading = true;
    this.apiService.getPembayaran().subscribe({
      next: (res: any) => {
        console.log('✅ Data pembayaran:', res);
        if (res.status === 'success') {
          this.karyawan = res.data || [];
          this.applyFilters();
          this.calculateStats();
        }
        this.isLoading = false;
      },
      error: (err: any) => {
        console.error('❌ Gagal memuat data:', err);
        this.isLoading = false;
        this.setDummyData();
      }
    });
  }

  // ============================================
  // FILTER
  // ============================================
  toggleFilter() {
    this.showFilter = !this.showFilter;
  }

  onFilterChange() {
    this.applyFilters();
  }

  applyFilters() {
    let data = [...this.karyawan];

    if (this.selectedStatus !== 'semua') {
      data = data.filter((item: any) => item.status === this.selectedStatus);
    }

    if (this.selectedBank !== 'semua') {
      data = data.filter((item: any) => item.bank === this.selectedBank);
    }

    this.filteredKaryawan = data;
    this.totalPages = Math.ceil(this.filteredKaryawan.length / this.rowsPerPage);
    this.currentPage = 1;
    this.updatePagination();
  }

  // ============================================
  // PAGINATION
  // ============================================
  updatePagination() {
    const startIndex = (this.currentPage - 1) * this.rowsPerPage;
    const endIndex = Math.min(startIndex + this.rowsPerPage, this.filteredKaryawan.length);
    this.paginatedData = this.filteredKaryawan.slice(startIndex, endIndex);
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
    this.totalPages = Math.ceil(this.filteredKaryawan.length / this.rowsPerPage);
    this.updatePagination();
  }

  getPaginationText(): string {
    const start = (this.currentPage - 1) * this.rowsPerPage + 1;
    const end = Math.min(this.currentPage * this.rowsPerPage, this.filteredKaryawan.length);
    return `${start}-${end} of ${this.filteredKaryawan.length}`;
  }

  // ============================================
  // CALCULATE STATS
  // ============================================
  calculateStats() {
    this.totalKaryawan = this.karyawan.length;
    this.totalBelum = this.karyawan.filter((k: any) => k.status === 'belum').length;
    this.totalProses = this.karyawan.filter((k: any) => k.status === 'proses').length;
    this.totalBerhasil = this.karyawan.filter((k: any) => k.status === 'berhasil').length;

    // 🔥 FIX: bungkus k.gaji dengan Number(). Kolom `gaji` di MySQL bertipe
    // DECIMAL, dan driver mysql2 mengembalikannya sebagai STRING, bukan number.
    // Tanpa Number(), operator + di reduce() melakukan concat teks
    // ("0" + "0.00" = "00.00"), bukan penjumlahan — itu sebabnya Total Gaji
    // sebelumnya muncul angka aneh seperti "00.000.000.000.000.000.00".
    const totalGaji = this.karyawan.reduce((sum: number, k: any) => sum + (Number(k.gaji) || 0), 0);
    this.totalGajiBersih = totalGaji;
    this.totalGaji = `Rp ${totalGaji.toLocaleString()}`;
  }

  hitungPersentase(status: string): number {
    const total = this.totalKaryawan;
    if (total === 0) return 0;
    let count = 0;
    if (status === 'belum') count = this.totalBelum;
    else if (status === 'proses') count = this.totalProses;
    else if (status === 'berhasil') count = this.totalBerhasil;
    return Math.round((count / total) * 100);
  }

  // ============================================
  // STATUS ICON
  // ============================================
  getStatusIcon(status: string): string {
    const icons: { [key: string]: string } = {
      belum: 'time-outline',
      proses: 'sync-outline',
      berhasil: 'checkmark-circle-outline'
    };
    return icons[status] || 'time-outline';
  }

  // ============================================
  // EDIT MODAL
  // ============================================
  openEditModal(item: any) {
    this.editForm = {
      id: item.id,
      nama: item.nama,
      bank: item.bank || '',
      no_rekening: item.no_rekening || '',
      gaji: item.gaji || 0,
      bukti: null,
      buktiPreview: item.bukti_tf ? this.apiBaseUrl + item.bukti_tf : null,
      existingBukti: item.bukti_tf || null
    };
    this.isEditModalOpen = true;
  }

  closeEditModal() {
    this.isEditModalOpen = false;
    this.isSavingEdit = false;
    this.editForm = {
      id: null,
      nama: '',
      bank: '',
      no_rekening: '',
      gaji: 0,
      bukti: null,
      buktiPreview: null,
      existingBukti: null
    };
  }

  // ============================================
  // BUKTI UPLOAD
  // ============================================
  triggerBuktiInput() {
    this.buktiInput.nativeElement.click();
  }

  onBuktiSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('Ukuran gambar maksimal 5MB!');
        return;
      }
      this.editForm.bukti = file;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.editForm.buktiPreview = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  removeBukti(event: Event) {
    event.stopPropagation();
    this.editForm.bukti = null;
    this.editForm.buktiPreview = null;
    this.editForm.existingBukti = null;
    this.buktiInput.nativeElement.value = '';
  }
// ============================================
  // SIMPAN EDIT REKENING
  // ============================================
  simpanEditRekening() {
    if (!this.editForm.bank || !this.editForm.no_rekening || !this.editForm.gaji) {
      alert('⚠️ Harap isi semua field yang wajib!');
      return;
    }

    this.isSavingEdit = true;

    const formData = new FormData();
    formData.append('bank', this.editForm.bank);
    formData.append('no_rekening', this.editForm.no_rekening);
    formData.append('gaji', this.editForm.gaji.toString());

    if (this.editForm.bukti && typeof this.editForm.bukti !== 'string') {
      formData.append('bukti_tf', this.editForm.bukti);
      formData.append('status', 'berhasil');
    }

    this.apiService.updatePembayaran(this.editForm.id, formData).subscribe({
      next: (res: any) => {
        this.isSavingEdit = false;
        if (res.status === 'success') {
          alert('✅ Data berhasil diupdate!');
          this.closeEditModal();
          this.loadData();
        }
      },
      error: (err: any) => {
        this.isSavingEdit = false;
        console.error('❌ Error:', err);
        alert('⚠️ Gagal mengupdate data!');
      }
    });
  }

  // ============================================
  // HAPUS PEMBAYARAN
  // ============================================
  hapusPembayaran(item: any) {
    if (confirm(`Hapus data pembayaran untuk "${item.nama}"?`)) {
      this.apiService.deletePembayaran(item.id).subscribe({
        next: (res: any) => {
          if (res.status === 'success') {
            alert('🗑️ Data berhasil dihapus!');
            this.loadData();
          }
        },
        error: (err: any) => {
          console.error('❌ Error:', err);
          alert('⚠️ Gagal menghapus data!');
        }
      });
    }
  }

  // ============================================
  // KIRIM GAJI
  // ============================================
  kirimGaji(item: any) {
    if (item.status === 'proses') return;

    if (!confirm(`Kirim gaji untuk "${item.nama}"?`)) return;

    this.apiService.kirimGaji(item.id, 'proses').subscribe({
      next: (res: any) => {
        if (res.status === 'success') {
          alert('✅ Gaji sedang diproses!');
          this.loadData();
        }
      },
      error: (err: any) => {
        console.error('❌ Error:', err);
        alert('⚠️ Gagal mengirim gaji!');
      }
    });
  }

  // ============================================
  // KIRIM SEMUA GAJI
  // ============================================
  kirimSemuaGaji() {
    if (this.totalBelum === 0) return;

    if (!confirm(`Kirim semua gaji untuk ${this.totalBelum} karyawan?`)) return;

    this.isLoadingKirimSemua = true;

    this.apiService.kirimSemuaGaji().subscribe({
      next: (res: any) => {
        this.isLoadingKirimSemua = false;
        if (res.status === 'success') {
          alert('✅ Semua gaji sedang diproses!');
          this.loadData();
        }
      },
      error: (err: any) => {
        this.isLoadingKirimSemua = false;
        console.error('❌ Error:', err);
        alert('⚠️ Gagal mengirim semua gaji!');
      }
    });
  }

  // ============================================
  // UPLOAD BUKTI (dari tabel)
  // ============================================
  uploadBukti(item: any) {
    this.openEditModal(item);
  }

  // ============================================
  // VIEW BUKTI
  // ============================================
  viewBukti(url: string) {
    if (!url) return;
    this.previewBuktiUrl = this.apiBaseUrl + url;
    this.isBuktiModalOpen = true;
  }

  closeBuktiModal() {
    this.isBuktiModalOpen = false;
    this.previewBuktiUrl = null;
  }

  // ============================================
  // EXPORT
  // ============================================
  exportData() {
    alert('📤 Fitur Export segera hadir!');
  }

  // ============================================
  // NAVIGASI
  // ============================================
  goBack() {
    this.router.navigate(['/dashboard']);
  }

  // ============================================
  // DATA DUMMY
  // ============================================
  setDummyData() {
    this.karyawan = [
      {
        id: 1,
        nama: 'Budi Santoso',
        posisi: 'Pemilik Lahan',
        bank: 'BCA',
        no_rekening: '1234567890',
        gaji: 3500000,
        status: 'belum',
        bukti_tf: null
      },
      {
        id: 2,
        nama: 'Siti Rahayu',
        posisi: 'Pekerja',
        bank: 'Mandiri',
        no_rekening: '0987654321',
        gaji: 2500000,
        status: 'proses',
        bukti_tf: null
      },
      {
        id: 3,
        nama: 'Ahmad Zaki',
        posisi: 'Pekerja',
        bank: 'BNI',
        no_rekening: '5678901234',
        gaji: 2800000,
        status: 'berhasil',
        bukti_tf: null
      }
    ];
    this.applyFilters();
    this.calculateStats();
  }
}