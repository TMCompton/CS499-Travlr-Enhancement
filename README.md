# CS499 Travlr Getaways Enhancement Project

## Original Artifact

**Travlr Getaways** was originally developed as the final project for **CS-465 Full Stack Development I**. The application is a full-stack travel management system that allows users to browse travel packages and enables administrative users to manage trip data through an Angular-based administrative interface.

This repository contains the enhanced version of the original artifact created for **CS499 Computer Science Capstone**.

Baseline artifact tag:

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

## Algorithms and Data Structures

### Phase One Enhancement

Milestone Three adds server-side trip search, filtering, sorting, and pagination.

Supported API parameters:

- `keyword` or `q`: case-insensitive keyword search across code, name, resort, description, and length
- `maxPrice`: maximum price per person
- `minRating`: minimum resort rating
- `sort`: `name`, `-name`, `price`, `-price`, `rating`, or `-rating`
- `page`: one-based result page
- `pageSize`: results per page, from 1 to 100

Example:

```text
GET /api/trips?keyword=reef&maxPrice=1500&minRating=3&sort=price&page=1&pageSize=10
```

Calls without search parameters remain compatible and return the original array response. Calls with search parameters return:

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

The implementation uses linear filtering and an in-place comparison sort. Filtering examines each trip once, giving \(O(n)\) time and \(O(n)\) worst-case space for the filtered candidate array. Sorting adds \(O(n \log n)\) time with \(O(n)\) auxiliary space in the JavaScript engine. Pagination then slices the sorted result in \(O(k)\), where `k` is `pageSize`. Keyword matching checks every normalized term for every candidate, producing approximately \(O(n \cdot t)\) text work, where `t` is the number of terms.

The approach is appropriate for a small to medium travel catalog and avoids premature database-specific complexity. MongoDB-backed sorting and an inverted index would become preferable as the catalog grows significantly.

### Phase Two Enhancement

Phase Two adds weighted recommendation scoring to paginated search results.

Each matching trip receives a `relevanceScore` from 0 to 1:

```text
score =
0.40 keyword relevance +
0.30 price relevance +
0.20 rating relevance +
0.10 duration relevance
```

The score components are calculated as follows:

- **Keyword relevance:** terms found in the trip name receive 1.0, with lower weights for the code, resort, duration, and description.
- **Price relevance:** with `maxPrice`, a lower price receives a higher value. Without `maxPrice`, price is normalized against the minimum and maximum candidate prices.
- **Rating relevance:** the rating is divided by five.
- **Duration relevance:** when `preferredDuration` or `duration` is supplied, duration closeness is normalized by the larger of the trip and preferred durations. When it is omitted, duration is neutral.

Use `sort=relevance` for descending recommendation score or `sort=-relevance` for ascending score.

Example:

```text
GET /api/trips?keyword=reef&maxPrice=1500&preferredDuration=4&sort=relevance&page=1&pageSize=10
```

Each returned trip includes `relevanceScore`. Search results without query parameters remain unchanged and do not add ranking fields.

#### Complexity Analysis

For `n` trips and `t` keyword terms:

- Candidate filtering is **O(n × t)**.
- Price normalization scans the candidate list once in **O(n)**.
- Keyword, price, rating, and duration components are calculated once for each candidate in **O(n × t)**.
- Sorting precomputed recommendation scores is **O(n log n)**.
- Pagination is **O(k)** for `k` returned rows.
- Total search complexity is **O(n × t + n log n)**.
- Space complexity is **O(n)** for candidate and score storage.

The weights are explicit and explainable, making them easier to test and defend than opaque machine-learning recommendations. The trade-off is that a linear catalog scan and comparator rescoring are not ideal for very large inventories. MongoDB indexes, precomputed normalized attributes, or an inverted keyword index would improve scalability but add synchronization and migration complexity.

---

## Databases

### Planned Enhancement

Future enhancement work will focus on expanding database functionality and reporting capabilities.

Planned improvements include:

- Reservation management
- User collections
- Reservation collections
- Reporting dashboard
- Analytics and aggregation pipelines

---

# Security Architecture

The enhanced application uses a layered security model.

### Client Side

Angular route guards restrict access to protected pages and improve user experience.

### Server Side

Express middleware serves as the authoritative security boundary by enforcing:

- JWT authentication
- Role verification
- Account status validation
- Route protection

Administrative operations cannot be performed without successful server-side authorization.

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

Install dependencies:

```bash
npm install
```

Start the application:

```bash
npm start
```

Angular development environment:

```bash
cd app_admin
npm install
ng serve
```

---

# CS499 Program Outcomes Demonstrated

This enhancement contributes to the following Computer Science program outcomes:

1. Design and evaluate computing solutions.
2. Deliver professional-quality technical communication.
3. Demonstrate innovative computing techniques and tools.
4. Develop a security mindset through vulnerability mitigation and secure application design.

---

# Author

Travis Compton

SNHU Computer Science Capstone (CS499)