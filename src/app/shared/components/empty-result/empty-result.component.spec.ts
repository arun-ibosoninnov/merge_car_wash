import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EmptyResultComponent } from './empty-result.component';

describe('EmptyResultComponent', () => {
  let component: EmptyResultComponent;
  let fixture: ComponentFixture<EmptyResultComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmptyResultComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmptyResultComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display title when provided', () => {
    component.title = 'Test Title';
    fixture.detectChanges();
    
    const titleElement = fixture.nativeElement.querySelector('.empty-result-title');
    expect(titleElement).toBeTruthy();
    expect(titleElement.textContent).toContain('Test Title');
  });

  it('should display description when provided', () => {
    component.description = 'Test Description';
    fixture.detectChanges();
    
    const descriptionElement = fixture.nativeElement.querySelector('.empty-result-description');
    expect(descriptionElement).toBeTruthy();
    expect(descriptionElement.textContent).toContain('Test Description');
  });

  it('should display action button when showAction is true', () => {
    component.showAction = true;
    component.actionText = 'Test Action';
    fixture.detectChanges();
    
    const actionButton = fixture.nativeElement.querySelector('.empty-result-btn');
    expect(actionButton).toBeTruthy();
    expect(actionButton.textContent).toContain('Test Action');
  });

  it('should not display action button when showAction is false', () => {
    component.showAction = false;
    fixture.detectChanges();
    
    const actionButton = fixture.nativeElement.querySelector('.empty-result-btn');
    expect(actionButton).toBeFalsy();
  });

  it('should call actionClick when action button is clicked', () => {
    let clicked = false;
    component.showAction = true;
    component.actionText = 'Test Action';
    component.actionClick = () => { clicked = true; };
    fixture.detectChanges();
    
    const actionButton = fixture.nativeElement.querySelector('.empty-result-btn');
    actionButton.click();
    
    expect(clicked).toBeTrue();
  });
});
