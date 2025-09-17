import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DeletePackageModalComponent } from './delete-package-modal.component';

describe('DeletePackageModalComponent', () => {
  let component: DeletePackageModalComponent;
  let fixture: ComponentFixture<DeletePackageModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DeletePackageModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DeletePackageModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
