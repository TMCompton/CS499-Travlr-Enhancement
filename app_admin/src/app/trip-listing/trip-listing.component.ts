import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TripCardComponent } from '../trip-card/trip-card.component';

import { TripDataService } from '../services/trip-data.service';
import { Trip } from '../models/trip';
import { AuthenticationService } from '../services/authentication.service';

import { Router } from '@angular/router';

@Component({
  selector: 'app-trip-listing',
  standalone: true,
  imports: [CommonModule, FormsModule, TripCardComponent],
  templateUrl: './trip-listing.component.html',
  styleUrl: './trip-listing.component.css',
  providers: [TripDataService]
})

export class TripListingComponent implements OnInit {

  trips: Trip[] = [];
  message: string = '';
  keyword = '';
  maxPrice: number | undefined;
  minRating: number | undefined;
  preferredDuration: number | undefined;
  sort = 'name';
  page = 1;
  pageSize = 10;
  total = 0;
  totalPages = 0;

  constructor(
    private tripDataService: TripDataService,
    private router: Router,
    private authenticationService: AuthenticationService
  ) {
  }

  public isAdmin(): boolean {
    return this.authenticationService.isAdmin();
  }

  public addTrip(): void {
    this.router.navigate(['add-trip']);
  }

  public getStuff(): void {
    this.tripDataService.getTrips({
      keyword: this.keyword,
      maxPrice: this.maxPrice,
      minRating: this.minRating,
      preferredDuration: this.preferredDuration,
      sort: this.sort,
      page: this.page,
      pageSize: this.pageSize
    })
      .subscribe({
        next: (value: any) => {
          if (Array.isArray(value)) {
            this.trips = value;
            this.total = value.length;
            this.totalPages = value.length ? 1 : 0;
          } else {
            this.trips = value.trips;
            this.total = value.pagination.total;
            this.totalPages = value.pagination.totalPages;
            this.page = value.pagination.page;
          }
          if(this.trips.length > 0)
          {
            this.message = 'Showing ' + this.trips.length + ' of ' + this.total + ' trips.';
          }
          else{
            this.message = 'There were no trips retrieved from the database';
          }
        },
        error: (error: any) => {
          this.message = error.error?.error?.message
            || error.error?.message
            || 'Unable to load trips.';
        }
      })
  }

  public search(): void {
    this.page = 1;
    this.getStuff();
  }

  public clearFilters(): void {
    this.keyword = '';
    this.maxPrice = undefined;
    this.minRating = undefined;
    this.preferredDuration = undefined;
    this.sort = 'name';
    this.page = 1;
    this.getStuff();
  }

  public changePage(page: number): void {
    if (page < 1 || page > this.totalPages || page === this.page) return;
    this.page = page;
    this.getStuff();
  }

  ngOnInit(): void {
    this.getStuff();
  }
}