import { Component, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-empty-location',
  imports: [],
  templateUrl: './empty-location.component.html',
  styleUrl: './empty-location.component.scss'
})
export class EmptyLocationComponent {
  @Output() addLocation = new EventEmitter<void>();

  onAddLocation() {
    this.addLocation.emit();
  }
}
