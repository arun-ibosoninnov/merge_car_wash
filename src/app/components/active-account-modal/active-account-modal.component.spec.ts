import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ActiveAccountModalComponent } from './active-account-modal.component';

describe('ActiveAccountModalComponent', () => {
  let component: ActiveAccountModalComponent;
  let fixture: ComponentFixture<ActiveAccountModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ActiveAccountModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ActiveAccountModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
