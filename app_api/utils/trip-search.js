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

function getDurationNights(trip) {
  if (Number.isFinite(trip.durationNights)) return trip.durationNights;
  const match = String(trip.length || '').match(/(\d+(?:\.\d+)?)\s*nights?/i);
  if (match) return Number.parseFloat(match[1]);
  const dayMatch = String(trip.length || '').match(/(\d+(?:\.\d+)?)\s*days?/i);
  return dayMatch ? Math.max(0, Number.parseFloat(dayMatch[1]) - 1) : 0;
}

function toPlainTrip(trip) {
  return typeof trip.toObject === 'function' ? trip.toObject() : { ...trip };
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
  const preferredDuration = parseNonNegativeNumber(
    query.preferredDuration ?? query.duration,
    'preferredDuration'
  );
  if (minRating !== undefined && minRating > 5) {
    throw new AppError('minRating must be between 0 and 5', 400, 'VALIDATION_ERROR');
  }

  const sort = String(query.sort || 'name').trim();
  const supportedSorts = [
    'price', '-price',
    'rating', '-rating',
    'name', '-name',
    'relevance', '-relevance'
  ];
  if (!supportedSorts.includes(sort)) {
    throw new AppError(
      'sort must be one of price, -price, rating, -rating, name, -name, relevance, or -relevance',
      400,
      'VALIDATION_ERROR'
    );
  }

  return {
    keyword,
    maxPrice,
    minRating,
    preferredDuration,
    sort,
    page: parsePositiveInteger(query.page, 'page', DEFAULT_PAGE),
    pageSize: parsePositiveInteger(query.pageSize, 'pageSize', DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE)
  };
}

function hasSearchParameters(query) {
  return ['keyword', 'q', 'maxPrice', 'minRating', 'preferredDuration', 'duration', 'sort', 'page', 'pageSize']
    .some(name => Object.prototype.hasOwnProperty.call(query, name));
}

function calculateKeywordRelevance(trip, terms) {
  if (!terms.length) return 1;

  const fields = [
    [normalizeKeyword(trip.name), 1],
    [normalizeKeyword(trip.code), 0.9],
    [normalizeKeyword(trip.resort), 0.75],
    [normalizeKeyword(trip.length), 0.6],
    [normalizeKeyword(trip.description), 0.5]
  ];

  const relevance = terms.reduce((total, term) => {
    const fieldMatch = fields.find(([text]) => text.includes(term));
    return total + (fieldMatch ? fieldMatch[1] : 0);
  }, 0);

  return relevance / terms.length;
}

function calculatePriceStats(candidates) {
  const prices = candidates
    .map(getPrice)
    .filter(price => Number.isFinite(price));
  return {
    minimumPrice: prices.length ? Math.min(...prices) : 0,
    maximumPrice: prices.length ? Math.max(...prices) : 0
  };
}

function calculateRecommendationScore(trip, terms, options, candidates, priceStats) {
  const keywordRelevance = calculateKeywordRelevance(trip, terms);

  const stats = priceStats || calculatePriceStats(candidates);
  const minimumPrice = stats.minimumPrice;
  const maximumPrice = stats.maximumPrice;
  const price = getPrice(trip);

  let priceRelevance;
  if (options.maxPrice !== undefined && price !== Number.POSITIVE_INFINITY) {
    priceRelevance = 1 - (price / options.maxPrice);
  } else if (maximumPrice > minimumPrice && price !== Number.POSITIVE_INFINITY) {
    priceRelevance = 1 - ((price - minimumPrice) / (maximumPrice - minimumPrice));
  } else {
    priceRelevance = price === Number.POSITIVE_INFINITY ? 0 : 1;
  }
  priceRelevance = Math.max(0, Math.min(1, priceRelevance));

  const ratingRelevance = Math.max(0, Math.min(1, getRating(trip) / 5));

  let durationRelevance = 1;
  if (options.preferredDuration !== undefined) {
    const duration = getDurationNights(trip);
    const difference = Math.abs(duration - options.preferredDuration);
    const scale = Math.max(duration, options.preferredDuration, 1);
    durationRelevance = 1 - (difference / scale);
  }
  durationRelevance = Math.max(0, Math.min(1, durationRelevance));

  return Math.round((
    0.40 * keywordRelevance +
    0.30 * priceRelevance +
    0.20 * ratingRelevance +
    0.10 * durationRelevance
  ) * 10000) / 10000;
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

  const priceStats = calculatePriceStats(candidates);
  const scoredCandidates = candidates.map(trip => ({
    trip,
    relevanceScore: calculateRecommendationScore(
      trip,
      terms,
      options,
      candidates,
      priceStats
    )
  }));

  scoredCandidates.sort((leftEntry, rightEntry) => {
    const field = options.sort.replace(/^-/, '');
    const descending = field === 'relevance'
      ? !options.sort.startsWith('-')
      : options.sort.startsWith('-');
    const left = leftEntry.trip;
    const right = rightEntry.trip;
    let comparison = 0;
    if (field === 'relevance') {
      comparison = leftEntry.relevanceScore - rightEntry.relevanceScore;
    } else if (field === 'price') {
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
  const pagedTrips = scoredCandidates
    .slice(start, start + options.pageSize)
    .map(({ trip, relevanceScore }) => {
      const plainTrip = toPlainTrip(trip);
      plainTrip.relevanceScore = relevanceScore;
      return plainTrip;
    });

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
  calculateRecommendationScore,
  calculatePriceStats,
  getPrice,
  getRating,
  getDurationNights,
  hasSearchParameters,
  parseQuery
};
