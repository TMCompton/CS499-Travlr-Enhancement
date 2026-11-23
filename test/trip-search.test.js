const {
  applyTripSearch,
  parseQuery
} = require('../app_api/utils/trip-search');

const trips = [
  {
    code: 'REEF-1',
    name: 'Coral Reef Escape',
    resort: 'Lagoon Resort, 3 Stars',
    perPerson: '799.00',
    pricePerPerson: 799,
    rating: 3,
    description: 'A relaxing reef getaway',
    length: '4 nights'
  },
  {
    code: 'REEF-2',
    name: 'Dawson Reef',
    resort: 'Blue Lagoon, 4 Stars',
    perPerson: '1199.00',
    pricePerPerson: 1199,
    rating: 4,
    description: 'Snorkeling and diving',
    length: '5 nights'
  },
  {
    code: 'CITY-1',
    name: 'City Adventure',
    resort: 'Central Hotel, 5 Stars',
    perPerson: '1599.00',
    pricePerPerson: 1599,
    rating: 5,
    description: 'Museums and dining',
    length: '3 nights'
  }
];

test('searches keywords using all terms', () => {
  const result = applyTripSearch(trips, parseQuery({ keyword: 'reef lagoon', pageSize: 10 }));
  expect(result.trips.map(trip => trip.code)).toEqual(['REEF-1', 'REEF-2']);
});

test('applies maximum price and minimum rating filters', () => {
  const result = applyTripSearch(trips, parseQuery({
    maxPrice: '1200',
    minRating: '4',
    sort: '-rating',
    pageSize: 10
  }));
  expect(result.trips.map(trip => trip.code)).toEqual(['REEF-2']);
});

test('sorts prices from low to high and supports pagination', () => {
  const result = applyTripSearch(trips, parseQuery({
    sort: 'price',
    page: '2',
    pageSize: '1'
  }));
  expect(result.trips.map(trip => trip.code)).toEqual(['REEF-2']);
  expect(result.pagination).toEqual({
    page: 2,
    pageSize: 1,
    total: 3,
    totalPages: 3
  });
});

test('sorts ratings from high to low', () => {
  const result = applyTripSearch(trips, parseQuery({ sort: '-rating', pageSize: 10 }));
  expect(result.trips.map(trip => trip.code)).toEqual(['CITY-1', 'REEF-2', 'REEF-1']);
});

test('sorts trip names alphabetically', () => {
  const result = applyTripSearch(trips, parseQuery({ sort: 'name', pageSize: 10 }));
  expect(result.trips.map(trip => trip.code)).toEqual(['CITY-1', 'REEF-1', 'REEF-2']);
});

test('falls back to legacy perPerson and resort fields', () => {
  const legacyTrips = [{
    code: 'LEGACY',
    name: 'Legacy Trip',
    resort: 'Legacy Resort, 4 Stars',
    perPerson: '550.50',
    description: '',
    length: '2 nights'
  }];
  const result = applyTripSearch(legacyTrips, parseQuery({
    maxPrice: '600',
    minRating: '4',
    sort: 'price'
  }));
  expect(result.trips).toHaveLength(1);
});

test('rejects invalid pagination and sort values', () => {
  expect(() => parseQuery({ page: '0' })).toThrow('page must be at least 1');
  expect(() => parseQuery({ pageSize: '101' })).toThrow('pageSize must be between 1 and 100');
  expect(() => parseQuery({ sort: 'random' })).toThrow('sort must be one of');
});
