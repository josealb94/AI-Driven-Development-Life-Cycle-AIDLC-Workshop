# Integration Test Instructions — Ideation Portal

> Los tests de integración requieren el stack desplegado en AWS con el perfil `autoconectado-dev`.

---

## Prerequisitos

- Stack `ideation-portal-dev` desplegado y operativo
- `API_BASE_URL` apuntando al API Gateway de dev
- Un usuario admin creado (ver Paso 1)

---

## Variables de Entorno

Crea el archivo `ideation-portal-backend/tests/integration/.env.test`:

```bash
API_BASE_URL=https://<API_GATEWAY_ID>.execute-api.us-east-1.amazonaws.com/dev
AWS_PROFILE=autoconectado-dev
TEST_ADMIN_EMAIL=admin@test.internal
TEST_ADMIN_PASSWORD=Admin1234!
```

Obtén la URL del API:

```bash
aws cloudformation describe-stacks \
  --stack-name ideation-portal-dev \
  --profile autoconectado-dev \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiGatewayUrl`].OutputValue' \
  --output text
```

---

## Paso 1 — Crear Usuario Admin de Test (solo primera vez)

Inserta directamente en DynamoDB (bootstrap inicial):

```bash
aws dynamodb put-item \
  --table-name ideation-users-dev \
  --profile autoconectado-dev \
  --item '{
    "userId": {"S": "test-admin-001"},
    "email": {"S": "admin@test.internal"},
    "name": {"S": "Test Admin"},
    "department": {"S": "IT"},
    "role": {"S": "admin"},
    "status": {"S": "active"},
    "passwordHash": {"S": "<hash-generado-con-argon2id>"},
    "createdAt": {"S": "2026-03-22T00:00:00Z"},
    "updatedAt": {"S": "2026-03-22T00:00:00Z"}
  }'
```

> Para generar el hash: usa el script `scripts/hash-password.ts` o ejecuta el endpoint de creación de usuario desde un admin existente.

---

## Ejecutar Tests de Integración

```bash
cd ideation-portal-backend
npm run test:integration
```

Equivalente a: `jest tests/integration --runInBand`

---

## Estructura de Tests de Integración

```
tests/integration/
├── helpers/
│   ├── api-client.ts       # axios client con base URL
│   └── auth-helper.ts      # login y obtención de token
├── auth.integration.test.ts
├── users.integration.test.ts
├── ideas.integration.test.ts
├── categories.integration.test.ts
├── cycles.integration.test.ts
├── scores.integration.test.ts
├── recognition.integration.test.ts
└── audit.integration.test.ts
```

---

## Flujos de Test por Módulo

### Auth
```
POST /auth/login → 200 con token
POST /auth/login (credenciales inválidas) → 401
POST /auth/refresh → 200 con nuevo token
POST /auth/logout → 200
```

### Categories (Admin)
```
GET /categories → 200 (lista vacía o con datos)
POST /categories { name: "Innovation" } → 201
POST /categories { name: "Innovation" } → 409 (duplicado)
PUT /categories/:id { name: "Updated" } → 200
PUT /categories/:id/deactivate → 200
PUT /categories/:id/deactivate → 200 (idempotente)
GET /categories → lista sin la categoría desactivada
```

### Ideas (Employee)
```
POST /ideas → 201 (draft)
GET /ideas/:ideaId → 200
PUT /ideas/:ideaId → 200 (actualizar draft)
POST /ideas/:ideaId/submit → 200
GET /ideas → lista con idea submitted
```

### Ciclo completo de Evaluación
```
POST /cycles → 201 (admin crea ciclo con ideas y panel members)
PUT /cycles/:id/open → 200
POST /cycles/:id/ideas/:ideaId/scores → 201 (panel member puntúa)
GET /cycles/:id/dashboard → 200 (leaderboard)
PUT /cycles/:id/close → 200
POST /cycles/:id/recognition/award → 200
GET /recognition → 200 (recognition wall)
```

### Audit Log
```
GET /audit?startDate=2026-03-01&endDate=2026-03-22 → 200
GET /audit?actionType=category.created → 200 (filtrado)
GET /audit (sin token) → 401
GET /audit (token de employee) → 403
```

---

## Helper de API Client

```typescript
// tests/integration/helpers/api-client.ts
import axios from 'axios';
import * as dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '.env.test') });

export const apiClient = axios.create({
  baseURL: process.env.API_BASE_URL,
  validateStatus: () => true, // no lanzar en 4xx/5xx
});

export function withAuth(token: string) {
  return { headers: { Authorization: `Bearer ${token}` } };
}
```

```typescript
// tests/integration/helpers/auth-helper.ts
import { apiClient } from './api-client';

export async function loginAs(email: string, password: string): Promise<string> {
  const res = await apiClient.post('/auth/login', { username: email, password });
  if (res.status !== 200) throw new Error(`Login failed: ${JSON.stringify(res.data)}`);
  return res.data.token as string;
}
```

---

## Limpieza Post-Test

Los tests de integración deben limpiar los datos que crean. Usa `afterAll` para eliminar items de DynamoDB:

```typescript
afterAll(async () => {
  // Eliminar categorías de test
  await dynamoClient.send(new DeleteCommand({
    TableName: `ideation-categories-dev`,
    Key: { categoryId: createdCategoryId },
  }));
});
```

O usa un prefijo de nombre para identificar datos de test: `[TEST] Innovation`.

---

## Verificación de Logs en CloudWatch

Si un test falla con 500, revisa los logs de la Lambda correspondiente:

```bash
aws logs tail /aws/lambda/ideation-categories-dev \
  --follow \
  --profile autoconectado-dev \
  --since 10m
```

Lambdas disponibles:
- `ideation-auth-dev`
- `ideation-users-dev`
- `ideation-ideas-dev`
- `ideation-comments-dev`
- `ideation-cycles-dev`
- `ideation-scores-dev`
- `ideation-dashboard-dev`
- `ideation-analytics-dev`
- `ideation-recognition-dev`
- `ideation-categories-dev`
- `ideation-audit-dev`
