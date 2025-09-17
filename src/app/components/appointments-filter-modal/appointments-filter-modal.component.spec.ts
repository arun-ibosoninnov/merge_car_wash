import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AppointmentsFilterModalComponent } from './appointments-filter-modal.component';

describe('AppointmentsFilterModalComponent', () => {
  let component: AppointmentsFilterModalComponent;
  let fixture: ComponentFixture<AppointmentsFilterModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppointmentsFilterModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AppointmentsFilterModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
