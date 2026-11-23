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

### Planned Enhancement

Future enhancement work will focus on improving data processing and search functionality.

Planned improvements include:

- Trip recommendation engine
- Search optimization
- Trip ranking algorithms
- Enhanced filtering capabilities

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