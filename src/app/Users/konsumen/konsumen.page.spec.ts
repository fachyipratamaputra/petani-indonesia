import { ComponentFixture, TestBed } from '@angular/core/testing';
import { KonsumenPage } from './konsumen.page';

describe('KonsumenPage', () => {
  let component: KonsumenPage;
  let fixture: ComponentFixture<KonsumenPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(KonsumenPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
