import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

interface Location {
  id: string;
  branch: string;
  active?: boolean;
  [key: string]: any;
}

@Component({
  selector: 'app-location-management',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './location-management.component.html',
  styleUrls: ['./location-management.component.scss']
})
export class LocationManagementComponent {
  @Input() locations: Location[] = [];
  @Output() locationSelected = new EventEmitter<string>();

  changeView(index: number) {
    this.locations.forEach((location, i) => {
      location.active = i === index;
    });
    this.locationSelected.emit(this.locations[index].id);
  }
}
