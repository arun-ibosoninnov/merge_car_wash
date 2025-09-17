import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface Review {
  id: string;
  title: string;
  rating: number;
  date: string;
  vehicle: string;
  comment: string;
}

@Component({
  selector: 'app-reviews',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './reviews.component.html',
  styleUrls: ['./reviews.component.scss']
})
export class ReviewsComponent implements OnInit {
  
  reviews: Review[] = [
    {
      id: '1',
      title: 'Quick, Efficient, and Super Clean!',
      rating: 5,
      date: '15 March, 2025',
      vehicle: '2022 Porsche 911 GT3 RS',
      comment: 'Booked an appointment online and was in and out in under 30 minutes. The exterior wash was spotless, and they even cleaned the rims really well. Great value for the price!'
    },
    {
      id: '2',
      title: 'Great Service and Attention to Detail!',
      rating: 5,
      date: '26 August, 2024',
      vehicle: '2023 BMW M5 Competition',
      comment: 'I took my car in for a full wash and interior detailing, the team did an amazing job. The staff was friendly, the wait time was short, and my car looked brand new when they were done. Will definitely be comin... more'
    }
  ];

  constructor() { }

  ngOnInit(): void {
  }

  getStarArray(rating: number): boolean[] {
    return Array(5).fill(false).map((_, index) => index < rating);
  }
} 