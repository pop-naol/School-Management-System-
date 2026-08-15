# Nefra SMS — Backend API

NestJS + PostgreSQL backend for the Nefra School Management System.

## Quick Start

### 1. Prerequisites
- Node.js 18+
- PostgreSQL 13+

### 2. Setup database
```bash
createdb nefra_sms
psql -d nefra_sms -f database/schema.sql
psql -d nefra_sms -f src/database/seed.sql
```

### 3. Configure environment
```bash
cp .env.example .env
# Edit .env with your DB credentials
```

### 4. Install and run
```bash
npm install
npm run start:dev
```

API: http://localhost:3000/api/v1  
Swagger docs: http://localhost:3000/api/docs

## Default Login Credentials

| Role         | Email                        | Password    |
|--------------|------------------------------|-------------|
| Super Admin  | superadmin@nefrasms.com      | Admin@1234  |
| School Admin | admin@nefraacademy.com       | Admin@1234  |

## API Endpoints

### Auth
| Method | Path                        | Description          |
|--------|-----------------------------|----------------------|
| POST   | /auth/login                 | Login                |
| POST   | /auth/logout                | Logout               |
| POST   | /auth/refresh               | Refresh token        |
| GET    | /auth/profile               | Get my profile       |
| POST   | /auth/change-password       | Change password      |

### Users
| Method | Path                        | Description          |
|--------|-----------------------------|----------------------|
| POST   | /users                      | Create user          |
| GET    | /users                      | List users           |
| GET    | /users/:id                  | Get user             |
| PATCH  | /users/:id/activate         | Activate user        |
| PATCH  | /users/:id/deactivate       | Deactivate user      |

### School Setup
| Method | Path                              | Description          |
|--------|-----------------------------------|----------------------|
| GET    | /school                           | Get school info      |
| PUT    | /school                           | Update school info   |
| POST   | /school/academic-years            | Create academic year |
| GET    | /school/academic-years            | List academic years  |
| PUT    | /school/academic-years/:id/activate | Activate year      |
| POST   | /school/semesters                 | Create semester      |
| GET    | /school/semesters                 | List semesters       |
| POST   | /school/grades                    | Create grade         |
| GET    | /school/grades                    | List grades          |
| POST   | /school/sections                  | Create section       |
| GET    | /school/sections                  | List sections        |
| POST   | /school/subjects                  | Create subject       |
| GET    | /school/subjects                  | List subjects        |

### Teachers
| Method | Path                        | Description          |
|--------|-----------------------------|----------------------|
| POST   | /teachers                   | Add teacher          |
| GET    | /teachers                   | List teachers        |
| GET    | /teachers/:id               | Get teacher          |
| PUT    | /teachers/:id               | Update teacher       |
| DELETE | /teachers/:id               | Delete teacher       |

### Students
| Method | Path                        | Description          |
|--------|-----------------------------|----------------------|
| POST   | /students                   | Register student     |
| GET    | /students?search=name       | List / search        |
| GET    | /students/:id               | Get student          |
| PUT    | /students/:id               | Update student       |
| DELETE | /students/:id               | Delete student       |

### Classes
| Method | Path                        | Description          |
|--------|-----------------------------|----------------------|
| POST   | /classes                    | Create class         |
| GET    | /classes                    | List classes         |
| GET    | /classes/:id                | Get class            |
| POST   | /classes/:id/students       | Assign student       |
| GET    | /classes/:id/students       | Get class students   |
| POST   | /classes/:id/subjects       | Assign subject       |
| GET    | /classes/:id/subjects       | Get class subjects   |

## Project Structure

```
src/
├── main.ts                    # Entry point
├── app.module.ts              # Root module
├── common/
│   ├── decorators/            # @CurrentUser, @Roles
│   ├── dto/                   # Shared DTOs (pagination)
│   ├── guards/                # JwtAuthGuard, RolesGuard
│   └── interceptors/
├── database/
│   ├── entities/              # TypeORM entities (15 tables)
│   └── seed.sql               # Bootstrap data
└── modules/
    ├── auth/                  # Login, JWT, refresh tokens
    ├── users/                 # User management
    ├── school/                # School setup (years, grades, etc.)
    ├── teachers/              # Teacher management
    ├── students/              # Student management
    ├── classes/               # Class + enrollment + subjects
    └── audit/                 # Audit log service
```
