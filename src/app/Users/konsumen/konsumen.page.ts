import { environment } from '../../../environments/environment';
import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api';  // ← PERBAIKI IMPORT

@Component({
  selector: 'app-konsumen-users',
  templateUrl: './konsumen.page.html',
  styleUrls: ['./konsumen.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
})
export class KonsumenUsersPage implements OnInit {
  @ViewChild('fileInput') fileInput!: ElementRef;

  // ===== DATA =====
  konsumenData: any[] = [];
  filteredData: any[] = [];
  isLoading: boolean = false;
  isLoadingModal: boolean = false;

  // ===== FILTER =====
  filterStatus: string = 'semua';
  searchTerm: string = '';

  // ===== MODAL =====
  isModalOpen: boolean = false;
  isEditing: boolean = false;
  editingId: number | null = null;

  // ===== DETAIL MODAL =====
  isDetailModalOpen: boolean = false;
  selectedTransaksi: any = null;

  // ===== IMAGE LIGHTBOX =====
  isImageModalOpen: boolean = false;
  previewImageUrl: string | null = null;

  // ===== FORM =====
  formData: any = {
    nama: '',
    no_telepon: '',
    alamat: '',
    produk: '',
    jumlah_kg: '',
    harga_per_kg: '',
    tanggal: '',
    status: 'selesai',
    keterangan: '',
    gambar: null,
    gambarPreview: null,
    existingGambar: null
  };

  // ===== API URL =====
  apiBaseUrl: string = environment.backendUrl;

  constructor(
    private router: Router,
    private apiService: ApiService
  ) {}

  ngOnInit() {
    const today = new Date().toISOString().split('T')[0];
    this.formData.tanggal = today;
    this.loadData();
  }

  // ============================================
  // LOAD DATA
  // ============================================
  loadData() {
    this.isLoading = true;
    console.log('📤 Memuat data konsumen...');
    
    this.apiService.getKonsumenWithTransaksi().subscribe({
      next: (res: any) => {
        console.log('✅ Data konsumen:', res);
        if (res.status === 'success') {
          this.konsumenData = res.data || [];
          this.applyFilters();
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
  applyFilters() {
    let data = [...this.konsumenData];

    if (this.filterStatus !== 'semua') {
      data = data.filter((t: any) => t.status === this.filterStatus);
    }

    if (this.searchTerm.trim()) {
      const term = this.searchTerm.toLowerCase().trim();
      data = data.filter((t: any) =>
        t.nama.toLowerCase().includes(term) ||
        t.produk.toLowerCase().includes(term) ||
        (t.alamat && t.alamat.toLowerCase().includes(term))
      );
    }

    this.filteredData = data;
  }

  searchKonsumen() {
    this.applyFilters();
  }

  // ============================================
  // MODAL
  // ============================================
  openTambahModal() {
    this.isEditing = false;
    this.editingId = null;
    const today = new Date().toISOString().split('T')[0];
    this.formData = {
      nama: '',
      no_telepon: '',
      alamat: '',
      produk: '',
      jumlah_kg: '',
      harga_per_kg: '',
      tanggal: today,
      status: 'selesai',
      keterangan: '',
      gambar: null,
      gambarPreview: null,
      existingGambar: null
    };
    this.isModalOpen = true;
  }

  editTransaksi(item: any) {
    this.isEditing = true;
    this.editingId = item.id;
    this.formData = {
      nama: item.nama || '',
      no_telepon: item.no_telepon || '',
      alamat: item.alamat || '',
      produk: item.produk,
      jumlah_kg: item.jumlah_kg,
      harga_per_kg: item.harga_per_kg,
      tanggal: item.tanggal,
      status: item.status,
      keterangan: item.keterangan || '',
      gambar: null,
      gambarPreview: item.bukti_gambar ? this.apiBaseUrl + item.bukti_gambar : null,
      existingGambar: item.bukti_gambar
    };
    this.isModalOpen = true;
  }

  closeModal() {
    this.isModalOpen = false;
    this.isLoadingModal = false;
  }

  // ============================================
  // CALCULATE TOTAL
  // ============================================
  calculateTotal() {
    const kg = parseFloat(this.formData.jumlah_kg) || 0;
    const harga = parseFloat(this.formData.harga_per_kg) || 0;
    return kg * harga;
  }

  // ============================================
  // FILE UPLOAD
  // ============================================
  triggerFileInput() {
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('Ukuran gambar maksimal 5MB!');
        return;
      }
      this.formData.gambar = file;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.formData.gambarPreview = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  removeImage(event: Event) {
    event.stopPropagation();
    this.formData.gambar = null;
    this.formData.gambarPreview = null;
    this.formData.existingGambar = null;
    this.fileInput.nativeElement.value = '';
  }

  // ============================================
  // SIMPAN TRANSAKSI
  // ============================================
  simpanTransaksi() {
    if (!this.formData.nama || !this.formData.produk || !this.formData.jumlah_kg || 
        !this.formData.harga_per_kg || !this.formData.tanggal) {
      alert('⚠️ Harap isi semua field yang wajib!');
      return;
    }

    this.isLoadingModal = true;

    const formData = new FormData();
    formData.append('nama', this.formData.nama);
    formData.append('no_telepon', this.formData.no_telepon || '');
    formData.append('alamat', this.formData.alamat || '');
    formData.append('produk', this.formData.produk);
    formData.append('jumlah_kg', this.formData.jumlah_kg);
    formData.append('harga_per_kg', this.formData.harga_per_kg);
    formData.append('tanggal', this.formData.tanggal);
    formData.append('status', this.formData.status);
    formData.append('keterangan', this.formData.keterangan || '');

    if (this.formData.gambar && typeof this.formData.gambar !== 'string') {
      formData.append('gambar', this.formData.gambar);
    }

    if (this.isEditing && this.editingId) {
      // UPDATE
      this.apiService.updateTransaksiKonsumen(this.editingId, formData).subscribe({
        next: (res: any) => {
          this.isLoadingModal = false;
          if (res.status === 'success') {
            alert('✅ Transaksi berhasil diupdate!');
            this.closeModal();
            this.loadData();
          }
        },
        error: (err: any) => {
          this.isLoadingModal = false;
          console.error('❌ Error:', err);
          alert('⚠️ Gagal mengupdate transaksi!');
        }
      });
    } else {
      // CREATE
      this.apiService.createTransaksiKonsumen(formData).subscribe({
        next: (res: any) => {
          this.isLoadingModal = false;
          if (res.status === 'success') {
            alert('✅ Transaksi berhasil ditambahkan!');
            this.closeModal();
            this.loadData();
          }
        },
        error: (err: any) => {
          this.isLoadingModal = false;
          console.error('❌ Error:', err);
          alert('⚠️ Gagal menambahkan transaksi!');
        }
      });
    }
  }

  // ============================================
  // DELETE TRANSAKSI
  // ============================================
  deleteTransaksi(item: any) {
    if (confirm(`Hapus transaksi ini?`)) {
      this.apiService.deleteTransaksiKonsumen(item.id).subscribe({
        next: (res: any) => {
          if (res.status === 'success') {
            alert('🗑️ Transaksi berhasil dihapus!');
            this.loadData();
          }
        },
        error: (err: any) => {
          console.error('❌ Error:', err);
          alert('⚠️ Gagal menghapus transaksi!');
        }
      });
    }
  }

  // ============================================
  // DETAIL
  // ============================================
  viewDetail(item: any) {
    this.selectedTransaksi = item;
    this.isDetailModalOpen = true;
  }

  closeDetailModal() {
    this.isDetailModalOpen = false;
    this.selectedTransaksi = null;
  }

  // ============================================
  // IMAGE LIGHTBOX
  // ============================================
  viewImage(url: string) {
    if (!url) {
      alert('Tidak ada gambar untuk ditampilkan');
      return;
    }
    this.previewImageUrl = this.apiBaseUrl + url;
    this.isImageModalOpen = true;
  }

  closeImageModal() {
    this.isImageModalOpen = false;
    this.previewImageUrl = null;
  }

  // ============================================
  // NAVIGASI
  // ============================================
  goBack() {
    this.router.navigate(['/user-dashboard']);
  }

  // ============================================
  // DATA DUMMY
  // ============================================
  setDummyData() {
    this.konsumenData = [
      {
        id: 1,
        nama: 'Budi Santoso',
        no_telepon: '08123456789',
        alamat: 'Jl. Raya No. 123, Jakarta',
        produk: 'Padi',
        jumlah_kg: 100,
        harga_per_kg: 12000,
        total_harga: 1200000,
        tanggal: new Date().toISOString().split('T')[0],
        status: 'selesai',
        keterangan: 'Pembelian rutin',
        bukti_gambar: null
      },
      {
        id: 2,
        nama: 'Siti Rahayu',
        no_telepon: '08123456788',
        alamat: 'Jl. Mangga No. 45, Bandung',
        produk: 'Jagung',
        jumlah_kg: 50,
        harga_per_kg: 8000,
        total_harga: 400000,
        tanggal: new Date(Date.now() - 86400000).toISOString().split('T')[0],
        status: 'pending',
        keterangan: 'Menunggu pembayaran',
        bukti_gambar: null
      },
      {
        id: 3,
        nama: 'Ahmad Zaki',
        no_telepon: '08123456787',
        alamat: 'Jl. Melati No. 7, Surabaya',
        produk: 'Kedelai',
        jumlah_kg: 75,
        harga_per_kg: 10000,
        total_harga: 750000,
        tanggal: new Date(Date.now() - 172800000).toISOString().split('T')[0],
        status: 'selesai',
        keterangan: 'Pesanan pertama',
        bukti_gambar: null
      }
    ];
    this.applyFilters();
  }
}