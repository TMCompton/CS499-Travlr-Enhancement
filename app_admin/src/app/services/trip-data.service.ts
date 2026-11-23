import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { Trip, TripSearchResponse } from '../models/trip';

export interface TripSearchParams {
  keyword?: string;
  maxPrice?: number;
  minRating?: number;
  preferredDuration?: number;
  sort?: string;
  page?: number;
  pageSize?: number;
}

@Injectable({
  providedIn: 'root'
})
export class TripDataService {

  constructor(
    private http: HttpClient
  ) {}
  url = 'http://localhost:3000/api/trips';

  getTrips(params?: TripSearchParams): Observable<Trip[] | TripSearchResponse> {
    if (!params) return this.http.get<Trip[]>(this.url);

    let httpParams = new HttpParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        httpParams = httpParams.set(key, String(value));
      }
    });
    return this.http.get<TripSearchResponse>(this.url, { params: httpParams });
  }

  addTrip(formData: Trip) : Observable<Trip> {
    return this.http.post<Trip>(this.url, formData);
  }

  getTrip(tripCode: string) : Observable<Trip[]> {
    return this.http.get<Trip[]>(this.url + '/' + tripCode);
  }

  updateTrip(formData: Trip) : Observable<Trip> {
    return this.http.put<Trip>(this.url + '/' + formData.code, formData);
  }

  deleteTrip(tripCode: string) : Observable<Trip> {
    return this.http.delete<Trip>(this.url + '/' + tripCode);
  }

}