import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddVehicleCardComponent } from './add-vehicle-card.component';

describe('AddVehicleCardComponent', () => {
  let component: AddVehicleCardComponent;
  let fixture: ComponentFixture<AddVehicleCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ AddVehicleCardComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddVehicleCardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
}); 