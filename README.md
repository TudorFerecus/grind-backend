# Forge3D — Backend API

REST API pentru platforma e-commerce Forge3D, construită cu **Express + TypeScript + Prisma + PostgreSQL**.

## Stack

| Layer | Tehnologie |
|-------|-----------|
| Runtime | Node.js 20+ |
| Framework | Express 5 |
| Language | TypeScript 5 |
| ORM | Prisma 6 |
| Database | PostgreSQL 15+ |
| Auth | JWT (access + refresh tokens) |
| Validation | Zod |
| File Upload | Multer |

## Structura proiectului

```
backend/
├── src/
│   ├── app.ts                          # Express app + middleware setup
│   ├── config/
│   │   ├── env.ts                      # Validare env cu Zod
│   │   └── database.ts                 # Prisma singleton
│   ├── middleware/
│   │   ├── auth.middleware.ts          # JWT verify (requireAuth / optionalAuth)
│   │   ├── admin.middleware.ts         # Role check ADMIN
│   │   └── error.middleware.ts         # Global error handler
│   ├── modules/
│   │   ├── auth/                       # Register, Login, Refresh, Me
│   │   ├── categories/                 # CRUD categorii
│   │   ├── products/                   # CRUD produse cu filtrare
│   │   ├── designs/                    # Configurații custom + preț server-side
│   │   │   └── price-calculators/      # lamp.calculator.ts, lithophane.calculator.ts
│   │   ├── orders/                     # Plasare comandă, urmărire, admin status
│   │   └── uploads/                    # Upload imagini litofanii
│   ├── utils/
│   │   └── jwt.ts
│   └── types/
│       └── express.d.ts
└── prisma/
    ├── schema.prisma
    └── seed.ts                         # Date inițiale (categorii + produse)
```

## Setup rapid

### 1. Cerințe
- Node.js 20+
- PostgreSQL 15+

### 2. Instalare
```bash
cd backend
npm install
```

### 3. Configurare baza de date
```bash
# Creează baza de date PostgreSQL
createdb forge3d_db

# Sau cu psql:
psql -U postgres -c "CREATE USER forge3d WITH PASSWORD 'forge3d_password';"
psql -U postgres -c "CREATE DATABASE forge3d_db OWNER forge3d;"
```

### 4. Variabile de mediu
```bash
cp .env.example .env
# Editează .env cu credențialele tale
```

### 5. Migrare + Seed
```bash
npm run db:migrate    # Aplică schema în DB
npm run db:seed       # Populează cu date inițiale
```

### 6. Start dev
```bash
npm run dev
# API disponibil pe http://localhost:3001
# Health check: http://localhost:3001/health
```

## API Endpoints

### Auth
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/refresh` | Public |
| GET | `/api/auth/me` | Auth |

### Categorii
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | `/api/categories` | Public |
| GET | `/api/categories/:slug` | Public |
| POST | `/api/categories` | Admin |
| PUT | `/api/categories/:id` | Admin |
| DELETE | `/api/categories/:id` | Admin |

### Produse
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | `/api/products` | Public |
| GET | `/api/products/:slug` | Public |
| POST | `/api/products` | Admin |
| PUT | `/api/products/:id` | Admin |
| DELETE | `/api/products/:id` | Admin |

Query params pentru GET `/api/products`: `?categoryId=lampi-3d&inStock=true&isCustomizable=false`

### Designs (Customizer)
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/api/designs` | Public/Auth |
| POST | `/api/designs/calculate` | Public |
| GET | `/api/designs` | Auth |
| GET | `/api/designs/:id` | Public/Auth |

### Comenzi
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/api/orders` | Public/Auth |
| GET | `/api/orders` | Auth |
| GET | `/api/orders/:id` | Auth |
| PATCH | `/api/orders/:id/status` | Admin |
| GET | `/api/orders/admin/dashboard` | Admin |

### Uploads
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/api/uploads/image` | Public |

## Note arhitecturale

- **Price Calculator server-side**: Business logic-ul de calcul preț nu rulează în browser ci pe server (`/api/designs/calculate`) — elimină posibilitatea de manipulare client-side
- **Soft delete pentru produse**: Produsele cu comenzi nu se șterg, ci devin `inStock: false`
- **Guest checkout**: Comenzile nu necesită cont — `guestEmail` e suficient
- **Sanitizare upload imagini**: Imaginile base64 din configurația litofaniilor sunt eliminate înainte de stocare în DB — trebuie uploadate separat la `/api/uploads/image`
- **Rate limiting**: 100 req/min general, 10 req/min pe auth
