# Architecture

The system uses a small layered API and a role-based React workspace.

```mermaid
flowchart LR
  UI[React role workspace] --> API[Express routes]
  API --> MW[Auth, role, and zod middleware]
  MW --> C[Controllers]
  C --> S[Services and business rules]
  S --> R[Repositories and parameterized SQL]
  R --> DB[(PostgreSQL)]
```

Each backend feature keeps HTTP handling in its controller, business rules in its service, and database access in its repository. The allotment, room change, leave decision, mess billing, and payment flows use transactions where a check and write must stay consistent.

The frontend stores the access token and user profile in the auth context, applies the token through one Axios client, and routes each role to its available workspace pages.
