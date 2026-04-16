# BizHub Platform Deployment Diagram Information

This document provides all the necessary information to create a UML Deployment Diagram for the BizHub Platform, a web-based business management system for Sami General Trading.

## 1. List of Hardware / Nodes

- **Client Device** (Desktop PC or Mobile Device): Runs the user interface. OS: Windows (desktop) or Android/iOS (mobile). Execution environment: Web Browser (Chrome, Firefox, Safari).
- **Web Server**: Hosts the frontend application. OS: Linux (Ubuntu). Execution environment: Node.js (for react.js server-side rendering).
- **Application Server**: Hosts the backend API services. OS: Linux (Ubuntu). Execution environment: Node.js.
- **Database Server**: Hosts the relational database. OS: Linux (Ubuntu). Execution environment: MySQL.

## 2. Software Artifacts

- `<<artifact>> frontend-build.zip`: Contains compiled JavaScript, CSS, and HTML files for the Next.js frontend application.
- `<<artifact>> backend-server.js`: Main server file for the Node.js/Express backend application.
- `<<artifact>> backend-package.json`: Dependency manifest for the backend.
- `<<artifact>> database-schema.sql`: SQL schema file defining the database structure.
- `<<artifact>> migrations/*.js`: JavaScript files for database migrations.
- `<<artifact>> seeds/initial_users.js`: Seed data for initial users.

## 3. Components / Services

- **Authentication Service**: Handles user login, registration, JWT token management, and password hashing.
- **User Management Service**: Manages employee data, roles, and permissions (RBAC).
- **Product Management Service**: Handles inventory, product CRUD operations, and stock tracking.
- **Sales Management Service**: Manages sales transactions, sales items, and sales reporting.
- **Expense Management Service**: Tracks and manages company expenses.
- **Idea Management Service**: Handles innovation ideas submission and categorization.
- **Reports Service**: Generates summary reports for sales, expenses, and other metrics.
- **Notifications Service**: Manages system notifications (if implemented).

## 4. Deployment Mapping

- Frontend Application (React.js) runs on Web Server
- Backend API (Node.js/Express) runs on Application Server
- MySQL Database runs on Database Server
- Web Browser runs on Client Device

## 5. Communication Paths

- Client Device (Browser) ↔ Web Server (HTTPS): User accesses the web application, fetches pages and makes API calls.
- Web Server ↔ Application Server (HTTP/REST JSON): Frontend communicates with backend APIs for data operations.
- Application Server ↔ Database Server (MySQL TCP 3306): Backend queries and updates the database.

## Optional Information

- **Network Types**: Internet (for client to servers), LAN (for servers to database).
- **Protocols**: HTTPS (encrypted), HTTP/REST, MySQL.
- **Security**: SSL/TLS encryption, JWT for sessions, rate limiting, RBAC.
- **Load Balancers/Firewalls**: Not specified, but can include if needed for scalability.

## PlantUML Code

```
@startuml Deployment Diagram
node "Client Device" as client {
  [Browser]
}

node "Web Server" as web {
  [Frontend App]
}

node "Application Server" as app {
  [Backend API]
}

node "Database Server" as db {
  [MySQL Database]
}

client --> web : HTTPS
web --> app : HTTP/REST
app --> db : MySQL TCP
@enduml
```

## Mermaid Code

```mermaid
graph TD
    A[Client Device<br/>Browser] -->|HTTPS| B[Web Server<br/>Frontend App]
    B -->|HTTP/REST| C[Application Server<br/>Backend API]
    C -->|MySQL TCP| D[Database Server<br/>MySQL Database]
```

This information should be sufficient to create a clear and accurate deployment diagram for the BizHub Platform.