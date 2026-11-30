# Project Coding & Architectural Standards

## 1. Single-Line Imports
- Do NOT split imports across multiple lines.
- Always format destructured named imports on a single line (e.g., `import { Row, Col, Card } from 'library';`).

## 2. NestJS Standards
- Use standard decorators, interceptors, and guards in backend modules.
- Keep core service layer business logic separated from API Controllers.

## 3. Multi-Tenancy Enforcement
- When writing queries, always filter transactions, loans, and users using the client organization ID (`clientId` or `orgId`) to prevent data leaks.

## 4. Financial Calculations Consistency
- All loan computations (principal, balance, paid, interest, penalty) must be kept strictly consistent between the database formulas, NestJS services, and React frontends.

## 5. Routing & Authentication
- Secure backend routes using NestJS `JwtAuthGuard` and `RolesGuard`.
- For React frontends, verify and enforce layouts using `AdminLayout` or `SuperAdminLayout`.

