import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DuplicateCustomerModalComponent } from './duplicate-customer-modal.component';

describe('DuplicateCustomerModalComponent', () => {
  let component: DuplicateCustomerModalComponent;
  let fixture: ComponentFixture<DuplicateCustomerModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DuplicateCustomerModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DuplicateCustomerModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
}); 