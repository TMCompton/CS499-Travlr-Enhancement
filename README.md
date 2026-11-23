# CS499 Travlr Getaways Enhancement Project

## Original Artifact

**Travlr Getaways** was originally developed as the final project for **CS-465 Full Stack Development I**. The application is a full-stack travel management system that allows users to browse travel packages and enables administrative users to manage trip data through an Angular-based administrative interface.

This repository contains the enhanced version of the original artifact created for **CS499 Computer Science Capstone**.

### Baseline Artifact Tag

```text
original-artifact
```

---

# Technology Stack

## Front End

- Angular
- TypeScript
- Angular Route Guards
- HTTP Interceptors

## Back End

- Node.js
- Express
- Passport
- JSON Web Tokens (JWT)

## Database

- MongoDB
- Mongoose

## Security

- bcrypt password hashing
- JWT authentication
- Role-based authorization
- Input validation
- Centralized error handling

---

# Capstone Enhancement Categories

## Software Engineering and Design

### Milestone Two Enhancement

The Software Engineering enhancement focused on improving authentication, authorization, security, and maintainability while preserving all existing functionality.

### Enhancements Implemented

#### Authentication

- User registration
- User login
- JWT token generation
- JWT expiration enforcement
- JWT issuer validation
- JWT audience validation
- JWT subject validation
- JWT algorithm restrictions
- Logout functionality

#### Authorization

- Role-based access control
- Administrator role verification
- Protected administrative routes
- Protected API endpoints
- Angular authentication guards
- Angular administrator guards

#### Security

- bcrypt password hashing
- Legacy password migration support
- Authentication request validation
- Email validation
- Password validation
- Trip code validation
- Date validation
- Fail-closed JWT verification

#### Application Architecture

- Authentication API service
- Authentication/session management service
- Centralized API error handling
- Request identifier tracking
- Structured JSON security logging
- Separation of authentication and authorization concerns

#### User Interface Improvements

- Protected Add Trip route
- Protected Edit Trip route
- Role-based navigation visibility
- Administrative controls hidden from unauthorized users

#### Testing

- Automated authentication tests
- JWT validation tests
- Password hashing tests
- Legacy password compatibility tests
- Expired token tests
- Invalid token tests

---

## Algorithms and Data Structures Enhancement

The Algorithms and Data Structures enhancement focused on improving how travel packages are searched, filtered, organized, ranked, and presented to users.

### Search, Filtering, Sorting, and Pagination

The application now supports server-side searching, filtering, sorting, and pagination.

#### Supported API Parameters

- `keyword` or `q`
  - Case-insensitive search across:
    - Trip code
    - Trip name
    - Resort
    - Description
    - Trip length

- `maxPrice`
  - Maximum price per traveler

- `minRating`
  - Minimum resort rating

- `sort`
  - `name`
  - `-name`
  - `price`
  - `-price`
  - `rating`
  - `-rating`

- `page`
  - One-based page number

- `pageSize`
  - Results per page (1-100)

#### Example Search Request

```text
GET /api/trips?keyword=reef&maxPrice=1500&minRating=3&sort=price&page=1&pageSize=10
```

#### Example Search Response

```json
{
  "trips": [],
  "pagination": {
    "page": 1,
    "pageSize": 10,
    "total": 0,
    "totalPages": 0
  }
}
```

API calls without search parameters remain fully backward compatible and continue returning the original array response structure.

### Complexity Analysis

| Operation | Complexity |
|-----------|------------|
| Filtering | O(n) |
| Keyword Matching | O(n × t) |
| Sorting | O(n log n) |
| Pagination | O(k) |
| Space Complexity | O(n) |

Where:

- `n` = number of trips
- `t` = number of search terms
- `k` = page size

The implementation favors simplicity, maintainability, and readability while remaining appropriate for small-to-medium catalog sizes.

---

### Recommendation Ranking Engine

The second enhancement introduces a weighted recommendation algorithm that ranks travel packages according to user preferences.

Each matching trip receives a computed `relevanceScore` between `0.0` and `1.0`.

#### Ranking Formula

```text
score =
0.40 keyword relevance +
0.30 price relevance +
0.20 rating relevance +
0.10 duration relevance
```

#### Scoring Components

##### Keyword Relevance (40%)

Matches are weighted according to where the keyword appears:

- Trip name
- Trip code
- Resort
- Duration
- Description

##### Price Relevance (30%)

- Lower-priced trips receive higher scores when a budget constraint is supplied.
- Without a budget constraint, prices are normalized within the candidate result set.

##### Rating Relevance (20%)

Ratings are normalized on a five-star scale.

```text
rating / 5
```

##### Duration Relevance (10%)

When users specify a preferred duration:

```text
preferredDuration=4
```

Trips closer to the desired duration receive higher scores.

#### Example Recommendation Request

```text
GET /api/trips?keyword=reef&maxPrice=1500&preferredDuration=4&sort=relevance&page=1&pageSize=10
```

#### Example Response Fragment

```json
{
  "relevanceScore": 0.92
}
```

#### Relevance Sorting

```text
sort=relevance
sort=-relevance
```

### Complexity Analysis

| Operation | Complexity |
|-----------|------------|
| Candidate Filtering | O(n × t) |
| Price Normalization | O(n) |
| Score Calculation | O(n × t) |
| Recommendation Sorting | O(n log n) |
| Pagination | O(k) |
| Overall Complexity | O(n × t + n log n) |
| Space Complexity | O(n) |

Recommendation scores are calculated once and cached before sorting to avoid repeated scoring operations.

### Data Structures Used

#### Arrays

Used for:

- Trip collections
- Filtered candidate sets
- Sorted recommendation results
- Paginated responses

#### Objects

Used for:

- Query parameters
- Recommendation metadata
- Pagination metadata
- Search configuration

### Algorithms Used

#### Linear Search

Used for evaluating trips against filter criteria.

**Complexity:** `O(n)`

#### Keyword Matching

Case-insensitive text searching across multiple fields.

**Complexity:** `O(n × t)`

#### Comparison-Based Sorting

Used to order results by:

- Name
- Price
- Rating
- Recommendation score

**Complexity:** `O(n log n)`

#### Weighted Recommendation Ranking

Custom relevance-scoring algorithm combining multiple weighted factors.

**Complexity:** `O(n × t)`

#### Pagination

Returns only the requested subset of records.

**Complexity:** `O(k)`

### Design Trade-Offs

#### Advantages

- Deterministic ranking behavior
- Explainable recommendation logic
- Easy to test and maintain
- Backward-compatible API design
- Minimal database complexity

#### Trade-Offs

- Linear catalog scans become less efficient as data volume grows
- Sorting requires `O(n log n)` time
- Additional memory is required for candidate and score storage

Potential future optimizations include:

- MongoDB indexing
- Precomputed search attributes
- Inverted search indexes
- Search engine integration

### Validation and Testing

The Algorithms and Data Structures enhancement was verified using automated and manual testing.

#### Results

- 12 recommendation and search Jest tests passed
- 6 existing security tests passed
- Angular TypeScript compilation passed
- Backend syntax validation passed
- API compatibility verified
- Recommendation ranking verified
- Search and filtering behavior verified
- Pagination functionality verified

---

## Databases

### Planned Enhancement

The Database enhancement will focus on expanding application data management and reporting functionality.

Planned improvements include:

- Reservation management
- User collections
- Reservation collections
- Reporting dashboard
- Analytics and aggregation pipelines

---

# Security Architecture

The enhanced application uses a layered security model.

## Client Side

Angular route guards restrict access to protected pages and improve user experience.

## Server Side

Express middleware serves as the authoritative security boundary by enforcing:

- JWT authentication
- Role verification
- Account status validation
- Route protection

Administrative actions cannot be performed without successful server-side authorization.

---

# Project Structure

```text
app_admin/
    Angular application

app_api/
    API routes
    Controllers
    Middleware
    Models
    Authentication
    Authorization

app_server/
    Server configuration

data/
    Application data

public/
    Public assets

test/
    Automated tests
```

---

# Running the Application

## Install Dependencies

```bash
npm install
```

## Start the Application

```bash
npm start
```

## Angular Development Environment

```bash
cd app_admin
npm install
ng serve
```

---

# CS499 Program Outcomes Demonstrated

This enhancement contributes to the following Computer Science program outcomes:

## Outcome 2

Design, develop, and deliver professional-quality technical communication through documentation, testing, complexity analysis, and project reporting.

## Outcome 3

Design and evaluate computing solutions using algorithmic principles through:

- Search algorithms
- Filtering algorithms
- Sorting algorithms
- Recommendation ranking algorithms
- Complexity analysis
- Trade-off evaluation

## Outcome 4

Demonstrate innovative computing techniques and tools through:

- Angular
- Express
- MongoDB
- Automated testing
- API development
- Software enhancement and maintenance

## Outcome 5

Develop a security mindset through:

- Authentication
- Authorization
- Input validation
- Password security
- Route protection
- Administrative access controls

---

# Author

**Travis Compton**

SNHU Computer Science Capstone (CS499)