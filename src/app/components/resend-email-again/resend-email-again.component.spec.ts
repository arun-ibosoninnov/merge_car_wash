import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ResendEmailAgainComponent } from './resend-email-again.component';

describe('ResendEmailAgainComponent', () => {
  let component: ResendEmailAgainComponent;
  let fixture: ComponentFixture<ResendEmailAgainComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ResendEmailAgainComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ResendEmailAgainComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
