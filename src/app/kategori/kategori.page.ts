import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../app/services/api';

@Component({
  selector: 'app-kategori-admin',
  templateUrl: './kategori.page.html',
  styleUrls: ['./kategori.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
})
export class KategoriPage implements OnInit {
  kategoriList: any[] = [];
  isLoading: boolean = false;
  isLoadingModal: boolean = false;

  isModalOpen: boolean = false;
  isEditing: boolean = false;
  editingId: number | null = null;

  formData: any = {
    nama: '',
    icon: ''
  };

  constructor(
    private router: Router,
    private apiService: ApiService
  ) {}

  ngOnInit() {
    this.loadKategori();
  }

  loadKategori() {
    this.isLoading = true;
    this.apiService.getKategori().subscribe({
      next: (res: any) => {
        if (res.status === 'success') {
          this.kategoriList = res.data || [];
        }
        this.isLoading = false;
      },
      error: (err: any) => {
        console.error('❌ Gagal memuat kategori:', err);
        this.isLoading = false;
        this.setDummyData();
      }
    });
  }

  getActiveKategori(): number {
    return this.kategoriList.length;
  }

  openTambahModal() {
    this.isEditing = false;
    this.editingId = null;
    this.formData = { nama: '', icon: '' };
    this.isModalOpen = true;
  }

  editKategori(item: any) {
    this.isEditing = true;
    this.editingId = item.id;
    this.formData = {
      nama: item.nama,
      icon: item.icon || ''
    };
    this.isModalOpen = true;
  }

  closeModal() {
    this.isModalOpen = false;
    this.isLoadingModal = false;
  }

  simpanKategori() {
    if (!this.formData.nama) {
      alert('⚠️ Nama kategori wajib diisi!');
      return;
    }

    this.isLoadingModal = true;

    const data = {
      nama: this.formData.nama,
      icon: this.formData.icon || null
    };

    if (this.isEditing && this.editingId) {
      this.apiService.updateKategori(this.editingId, data).subscribe({
        next: (res: any) => {
          this.isLoadingModal = false;
          if (res.status === 'success') {
            alert('✅ Kategori berhasil diupdate!');
            this.closeModal();
            this.loadKategori();
          }
        },
        error: (err: any) => {
          this.isLoadingModal = false;
          console.error('❌ Error:', err);
          alert('⚠️ Gagal mengupdate kategori!');
        }
      });
    } else {
      this.apiService.createKategori(data).subscribe({
        next: (res: any) => {
          this.isLoadingModal = false;
          if (res.status === 'success') {
            alert('✅ Kategori berhasil ditambahkan!');
            this.closeModal();
            this.loadKategori();
          }
        },
        error: (err: any) => {
          this.isLoadingModal = false;
          console.error('❌ Error:', err);
          alert('⚠️ Gagal menambahkan kategori!');
        }
      });
    }
  }

  hapusKategori(item: any) {
    if (confirm(`Apakah Anda yakin ingin menghapus kategori "${item.nama}"?`)) {
      this.apiService.deleteKategori(item.id).subscribe({
        next: (res: any) => {
          if (res.status === 'success') {
            alert('🗑️ Kategori berhasil dihapus!');
            this.loadKategori();
          }
        },
        error: (err: any) => {
          console.error('❌ Error:', err);
          if (err.error?.message) {
            alert(`⚠️ ${err.error.message}`);
          } else {
            alert('⚠️ Gagal menghapus kategori!');
          }
        }
      });
    }
  }

  setDummyData() {
    this.kategoriList = [
      { id: 1, nama: 'Pertanian', icon: '🌾', created_at: new Date().toISOString() },
      { id: 2, nama: 'Teknologi', icon: '💻', created_at: new Date().toISOString() },
      { id: 3, nama: 'Ekonomi', icon: '💰', created_at: new Date().toISOString() },
      { id: 4, nama: 'Sosial', icon: '👥', created_at: new Date().toISOString() },
      { id: 5, nama: 'Politik', icon: '🏛️', created_at: new Date().toISOString() },
      { id: 6, nama: 'Komunitas', icon: '🤝', created_at: new Date().toISOString() },
      { id: 7, nama: 'Lainnya', icon: '📌', created_at: new Date().toISOString() }
    ];
  }

  goBack() {
    this.router.navigate(['/dashboard']);
  }
}