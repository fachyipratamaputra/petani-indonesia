import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TampilanwebPage } from './tampilanweb.page';

describe('TampilanwebPage', () => {
  let component: TampilanwebPage;
  let fixture: ComponentFixture<TampilanwebPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(TampilanwebPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
