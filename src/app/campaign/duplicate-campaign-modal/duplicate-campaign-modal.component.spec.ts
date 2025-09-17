import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DuplicateCampaignModalComponent } from './duplicate-campaign-modal.component';

describe('DuplicateCampaignModalComponent', () => {
  let component: DuplicateCampaignModalComponent;
  let fixture: ComponentFixture<DuplicateCampaignModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DuplicateCampaignModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DuplicateCampaignModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit close event when onClose is called', () => {
    spyOn(component.close, 'emit');
    
    component.onClose();
    
    expect(component.close.emit).toHaveBeenCalled();
  });

  it('should emit confirmDuplicate event when onConfirmDuplicate is called with campaign', () => {
    const mockCampaign = {
      id: '1',
      campaign_name: 'Test Campaign',
      status: 'active',
      location: 'Test Location',
      user_segment: 'Test Segment',
      promo_code: 'TEST123',
      start_date: '2024-01-01',
      platforms: ['Email'],
      performance: {
        impressions: '100',
        clicks: '10',
        conversions: '5',
        revenue: '$100'
      },
      goals: {
        car_wash_booked: '50',
        subscription_purchased: '10',
        offer_used: '25',
        more_goals: '5'
      },
      created_at: '2024-01-01',
      updated_at: '2024-01-01'
    };

    component.campaign = mockCampaign;
    spyOn(component.confirmDuplicate, 'emit');
    
    component.onConfirmDuplicate();
    
    expect(component.confirmDuplicate.emit).toHaveBeenCalledWith(mockCampaign);
  });
});
