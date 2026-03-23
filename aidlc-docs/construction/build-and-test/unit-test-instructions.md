# Unit Test Instructions — Ideation Portal

> Los tests unitarios no requieren AWS — usan mocks locales.

---

## Backend — Jest (ts-jest)

### Ejecutar todos los tests unitarios

```bash
cd ideation-portal-backend
npm run test:unit
```

Equivalente a: `jest tests/unit --runInBand`

### Ejecutar con cobertura

```bash
cd ideation-portal-backend
npx jest tests/unit --runInBand --coverage
```

Reporte generado en `coverage/lcov-report/index.html`.

### Ejecutar un archivo específico

```bash
npx jest tests/unit/auth-service.test.ts --runInBand
```

---

## Estructura de Tests Unitarios (Backend)

```
tests/unit/
├── services/
│   ├── auth-service.test.ts
│   ├── user-service.test.ts
│   ├── idea-service.test.ts
│   ├── evaluation-cycle-service.test.ts
│   ├── scoring-service.test.ts
│   ├── dashboard-service.test.ts
│   ├── analytics-service.test.ts
│   ├── recognition-service.test.ts
│   └── category-service.test.ts
├── handlers/
│   ├── auth-handler.test.ts
│   ├── user-handler.test.ts
│   └── category-handler.test.ts
└── repositories/
    └── audit-repository.test.ts
```

### Patrón de mock para DynamoDB

```typescript
// tests/unit/services/category-service.test.ts
jest.mock('../../src/repositories/category-repository', () => ({
  categoryRepository: {
    findByName: jest.fn(),
    create: jest.fn(),
    getById: jest.fn(),
    list: jest.fn(),
    update: jest.fn(),
    deactivate: jest.fn(),
  },
}));

jest.mock('../../src/services/audit-service', () => ({
  auditService: { logEvent: jest.fn() },
}));

import { categoryService } from '../../src/services/category-service';
import { categoryRepository } from '../../src/repositories/category-repository';

describe('categoryService.createCategory', () => {
  it('throws 409 if name already exists', async () => {
    (categoryRepository.findByName as jest.Mock).mockResolvedValue({ categoryId: 'existing' });
    await expect(categoryService.createCategory('user1', { name: 'Duplicate' }))
      .rejects.toMatchObject({ statusCode: 409 });
  });

  it('creates category when name is unique', async () => {
    (categoryRepository.findByName as jest.Mock).mockResolvedValue(null);
    (categoryRepository.create as jest.Mock).mockResolvedValue({ categoryId: 'new-id', name: 'Innovation' });
    const result = await categoryService.createCategory('user1', { name: 'Innovation' });
    expect(result.categoryId).toBe('new-id');
  });
});
```

### Patrón de mock para AuthMiddleware

```typescript
jest.mock('../../src/middleware/auth-middleware', () => ({
  authMiddleware: jest.fn().mockResolvedValue({ sub: 'user-123', role: 'admin' }),
}));
```

---

## Frontend — Vitest

### Ejecutar todos los tests

```bash
cd ideation-portal-frontend
npm test
```

Equivalente a: `vitest run`

### Ejecutar con cobertura

```bash
cd ideation-portal-frontend
npx vitest run --coverage
```

### Ejecutar un archivo específico

```bash
npx vitest run src/services/category-service.test.ts
```

---

## Estructura de Tests Unitarios (Frontend)

```
tests/unit/
├── setup.ts                          # jest-dom matchers
├── services/
│   ├── auth-service.test.ts
│   ├── category-service.test.ts
│   └── audit-service.test.ts
└── components/
    ├── LoginPage.test.tsx
    └── AdminPage.test.tsx
```

### Setup file requerido

```typescript
// tests/unit/setup.ts
import '@testing-library/jest-dom';
```

### Patrón de mock para axios (api service)

```typescript
// tests/unit/services/category-service.test.ts
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { categoryService } from '../../../src/services/category-service';

vi.mock('../../../src/services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
  },
}));

import api from '../../../src/services/api';

describe('categoryService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('listCategories returns array', async () => {
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: { categories: [{ categoryId: '1', name: 'Test', active: true }] },
    });
    const result = await categoryService.listCategories();
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Test');
  });
});
```

---

## Lint

```bash
# Backend
cd ideation-portal-backend && npm run lint

# Frontend
cd ideation-portal-frontend && npm run lint
```

---

## Criterios de Calidad

| Métrica | Objetivo |
|---|---|
| Cobertura de servicios | ≥ 80% |
| Cobertura de handlers | ≥ 70% |
| Tests fallidos | 0 |
| Errores de lint | 0 |
