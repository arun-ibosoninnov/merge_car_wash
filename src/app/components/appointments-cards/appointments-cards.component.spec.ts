import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AppointmentsCardsComponent } from './appointments-cards.component';

describe('AppointmentsCardsComponent', () => {
  let component: AppointmentsCardsComponent;
  let fixture: ComponentFixture<AppointmentsCardsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppointmentsCardsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AppointmentsCardsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display title and count', () => {
    component.title = 'Test Title';
    component.count = '42';
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.appointment-title')?.textContent).toContain('Test Title');
    expect(compiled.querySelector('.count')?.textContent).toContain('42');
  });

  it('should apply card class', () => {
    component.cardClass = 'card-1';
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.top-panel')?.classList).toContain('card-1');
  });
});
