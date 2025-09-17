import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PauseCampaignModalComponent } from './pause-campaign-modal.component';

describe('PauseCampaignModalComponent', () => {
  let component: PauseCampaignModalComponent;
  let fixture: ComponentFixture<PauseCampaignModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PauseCampaignModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PauseCampaignModalComponent);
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

  it('should emit confirmPause event when onConfirmPause is called with campaign', () => {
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
    spyOn(component.confirmPause, 'emit');
    
    component.onConfirmPause();
    
    expect(component.confirmPause.emit).toHaveBeenCalledWith(mockCampaign);
  });
});
