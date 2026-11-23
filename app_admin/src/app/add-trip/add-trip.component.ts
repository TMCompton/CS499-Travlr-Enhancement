import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { TripDataService } from '../services/trip-data.service';

@Component({
  selector: 'app-add-trip',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './add-trip.component.html',
  styleUrl: './add-trip.component.css'
})

export class AddTripComponent implements OnInit {
  public addForm!: FormGroup;
  submitted = false;
  formError = '';

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private tripService: TripDataService
  ) { }

  ngOnInit() {
    this.addForm = this.formBuilder.group({
      _id: [],
      code: ['', Validators.required],
      name: ['', Validators.required],
      length: ['', Validators.required],
      start: ['', Validators.required],
      resort: ['', Validators.required],
      perPerson: ['', Validators.required],
      image: ['', Validators.required],
      description: ['', Validators.required],
    })
  }

  public onSubmit() {
    this.submitted = true;
    if(this.addForm.valid){
      this.tripService.addTrip(this.addForm.value)
      .subscribe( {
        next: (data: any) => {
          this.router.navigate(['']);
        },
        error: (error: any) => {
          this.formError = error.error?.error?.message
            || error.error?.message
            || 'Unable to add the trip.';
        }});
    }
  }
  // get the form short name to access the form fields
  get f() { return this.addForm.controls; }
}