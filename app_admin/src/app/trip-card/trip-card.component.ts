import { Component, OnInit, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Trip } from '../models/trip';
import { TripDataService } from '../services/trip-data.service';
import { AuthenticationService } from '../services/authentication.service';

@Component({
  selector: 'app-trip-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './trip-card.component.html',
  styleUrl: './trip-card.component.css'
})
export class TripCardComponent implements OnInit {

  @Input('trip') trip: any;
  @Output() tripDeleted = new EventEmitter<void>();

  constructor(
    private router: Router,
    private tripDataService: TripDataService,
    private authenticationService: AuthenticationService
  ) {}

  ngOnInit(): void {

  }

  public isAdmin(): boolean {
    return this.authenticationService.isAdmin();
  }

  public editTrip(trip: Trip) {
    this.router.navigate(['/edit-trip', trip.code]);
  }

  public deleteTrip(trip: Trip) {
    if (confirm('Delete trip ' + trip.name + '?')) {
      this.tripDataService.deleteTrip(trip.code)
        .subscribe({
          next: () => {
            this.tripDeleted.emit();
          },
          error: (error: any) => {
            window.alert(error.error?.error?.message
              || error.error?.message
              || 'Unable to delete the trip.');
          }
        });
    }
  }
}