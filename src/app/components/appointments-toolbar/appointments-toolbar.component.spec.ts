import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AppointmentsToolbarComponent } from './appointments-toolbar.component';

describe('AppointmentsToolbarComponent', () => {
  let component: AppointmentsToolbarComponent;
  let fixture: ComponentFixture<AppointmentsToolbarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppointmentsToolbarComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AppointmentsToolbarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit search change event', () => {
    spyOn(component.searchChanged, 'emit');
    const event = { target: { value: 'test search' } } as any;
    
    component.onSearchChange(event);
    
    expect(component.searchTerm).toBe('test search');
    expect(component.searchChanged.emit).toHaveBeenCalledWith('test search');
  });

  it('should emit view change event', () => {
    spyOn(component.viewChanged, 'emit');
    
    component.onViewSelect('list');
    
    expect(component.selectedView).toBe('list');
    expect(component.viewChanged.emit).toHaveBeenCalledWith('list');
  });

  it('should toggle location dropdown', () => {
    expect(component.isLocationDropdownOpen).toBeFalsy();
    
    component.toggleLocationDropdown();
    
    expect(component.isLocationDropdownOpen).toBeTruthy();
  });

  it('should emit location change event', () => {
    spyOn(component.locationChanged, 'emit');
    component.isLocationDropdownOpen = true;
    
    component.onLocationSelect('brooklyn');
    
    expect(component.selectedLocation).toBe('brooklyn');
    expect(component.isLocationDropdownOpen).toBeFalsy();
    expect(component.locationChanged.emit).toHaveBeenCalledWith('brooklyn');
  });

  it('should emit filter click event', () => {
    spyOn(component.filterClicked, 'emit');
    
    component.onFilterClick();
    
    expect(component.filterClicked.emit).toHaveBeenCalled();
  });

  it('should return correct location label', () => {
    component.selectedLocation = 'harlem';
    
    const label = component.getSelectedLocationLabel();
    
    expect(label).toBe('Harlem');
  });
});
