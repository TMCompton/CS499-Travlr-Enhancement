const AppError = require('./app-error');

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

function getPrice(trip) {
  if (Number.isFinite(trip.pricePerPerson)) return trip.pricePerPerson;
  const price = Number.parseFloat(trip.perPerson);
  return Number.isFinite(price) ? price : Number.POSITIVE_INFINITY;
}

function getRating(trip) {
  if (Number.isFinite(trip.rating)) return trip.rating;
  const match = String(trip.resort || '').match(/([0-5](?:\.\d+)?)\s*stars?/i);
  return match ? Number.parseFloat(match[1]) : 0;
}

function parsePositiveInteger(value, name, fallback, maximum) {
  if (value === undefined || value === null || value === '') return fallback;
  if (!/^\d+$/.test(String(value))) {
    throw new AppError(`${name} must be a positive integer`, 400, 'VALIDATION_ERROR');
  }
  const parsed = Number.parseInt(value, 10);
  if (parsed < 1 || (maximum && parsed > maximum)) {
    throw new AppError(
      maximum ? `${name} must be between 1 and ${maximum}` : `${name} must be at least 1`,
      400,
      'VALIDATION_ERROR'
    );
  }
  return parsed;
}

function parseNonNegativeNumber(value, name) {
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new AppError(`${name} must be a non-negative number`, 400, 'VALIDATION_ERROR');
  }
  return parsed;
}

function normalizeKeyword(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, ' ')
    .replace(/\s+/g, ' ');
}

function parseQuery(query) {
  const keyword = String(query.keyword ?? query.q ?? '').trim();
  const maxPrice = parseNonNegativeNumber(query.maxPrice, 'maxPrice');
  const minRating = parseNonNegativeNumber(query.minRating, 'minRating');
  if (minRating !== undefined && minRating > 5) {
    throw new AppError('minRating must be between 0 and 5', 400, 'VALIDATION_ERROR');
  }

  const sort = String(query.sort || 'name').trim();
  const supportedSorts = ['price', '-price', 'rating', '-rating', 'name', '-name'];
  if (!supportedSorts.includes(sort)) {
    throw new AppError(
      'sort must be one of price, -price, rating, -rating, name, or -name',
      400,
      'VALIDATION_ERROR'
    );
  }

  return {
    keyword,
    maxPrice,
    minRating,
    sort,
    page: parsePositiveInteger(query.page, 'page', DEFAULT_PAGE),
    pageSize: parsePositiveInteger(query.pageSize, 'pageSize', DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE)
  };
}

function hasSearchParameters(query) {
  return ['keyword', 'q', 'maxPrice', 'minRating', 'sort', 'page', 'pageSize']
    .some(name => Object.prototype.hasOwnProperty.call(query, name));
}

function applyTripSearch(trips, options) {
  const terms = normalizeKeyword(options.keyword).split(' ').filter(Boolean);
  const candidates = trips.filter(trip => {
    if (terms.length) {
      const searchableText = normalizeKeyword([
        trip.code,
        trip.name,
        trip.resort,
        trip.description,
        trip.length
      ].filter(Boolean).join(' '));
      if (!terms.every(term => searchableText.includes(term))) return false;
    }

    const price = getPrice(trip);
    if (options.maxPrice !== undefined && price > options.maxPrice) return false;

    const rating = getRating(trip);
    if (options.minRating !== undefined && rating < options.minRating) return false;

    return true;
  });

  candidates.sort((left, right) => {
    const descending = options.sort.startsWith('-');
    const field = options.sort.replace(/^-/, '');
    let comparison = 0;
    if (field === 'price') {
      comparison = getPrice(left) - getPrice(right);
    } else if (field === 'rating') {
      comparison = getRating(left) - getRating(right);
    } else {
      comparison = String(left.name || '').localeCompare(String(right.name || ''), undefined, {
        sensitivity: 'base'
      });
    }

    if (comparison === 0 && field !== 'name') {
      return String(left.name || '').localeCompare(String(right.name || ''), undefined, {
        sensitivity: 'base'
      });
    }
    return descending ? -comparison : comparison;
  });

  const total = candidates.length;
  const start = (options.page - 1) * options.pageSize;
  const pagedTrips = candidates.slice(start, start + options.pageSize);

  return {
    trips: pagedTrips,
    pagination: {
      page: options.page,
      pageSize: options.pageSize,
      total,
      totalPages: Math.ceil(total / options.pageSize)
    }
  };
}

module.exports = {
  applyTripSearch,
  getPrice,
  getRating,
  hasSearchParameters,
  parseQuery
};
