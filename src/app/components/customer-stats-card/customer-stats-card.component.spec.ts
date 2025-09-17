import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CustomerStatsCardComponent } from './customer-stats-card.component';

describe('CustomerStatsCardComponent', () => {
  let component: CustomerStatsCardComponent;
  let fixture: ComponentFixture<CustomerStatsCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CustomerStatsCardComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CustomerStatsCardComponent);
    component = fixture.componentInstance;
    
    // Set required input data for testing
    component.data = {
      title: 'Test Title',
      value: '100',
      percentage: '+10%',
      periodText: 'this month',
      gradient: 'linear-gradient(45deg, #A9DF85, #6DA548)'
    };
    
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
}); 