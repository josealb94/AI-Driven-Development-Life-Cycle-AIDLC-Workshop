# Performance Test Instructions — Ideation Portal

> Aplica solo a los endpoints de mayor carga esperada. Ejecutar contra el entorno `dev` con datos de prueba.

---

## Herramienta Recomendada: Artillery

```bash
npm install -g artillery
```

---

## Prerequisitos

- Stack `ideation-portal-dev` desplegado
- Token JWT de un usuario admin válido
- Al menos 10 ideas en estado `submitted` y 1 ciclo `open`

---

## Escenarios de Performance

### 1. Login (AuthFunction — cold start crítico)

```yaml
# tests/performance/auth-load.yml
config:
  target: "https://<API_GATEWAY_URL>/dev"
  phases:
    - duration: 30
      arrivalRate: 5
      name: "Warm up"
    - duration: 60
      arrivalRate: 20
      name: "Load test"

scenarios:
  - name: "Login flow"
    flow:
      - post:
          url: "/auth/login"
          json:
            username: "employee@test.internal"
            password: "Employee1234!"
          expect:
            - statusCode: 200
```

```bash
artillery run tests/performance/auth-load.yml
```

Umbral aceptable: p95 < 2000ms (incluye cold start de Lambda).

---

### 2. Leaderboard (DashboardFunction — query más costosa)

```yaml
# tests/performance/dashboard-load.yml
config:
  target: "https://<API_GATEWAY_URL>/dev"
  phases:
    - duration: 60
      arrivalRate: 10

scenarios:
  - name: "Get leaderboard"
    flow:
      - get:
          url: "/cycles/<CYCLE_ID>/dashboard"
          headers:
            Authorization: "Bearer <ADMIN_TOKEN>"
          expect:
            - statusCode: 200
```

Umbral aceptable: p95 < 1500ms.

---

### 3. Listado de Ideas (IdeaFunction — GSI query)

```yaml
# tests/performance/ideas-load.yml
config:
  target: "https://<API_GATEWAY_URL>/dev"
  phases:
    - duration: 60
      arrivalRate: 15

scenarios:
  - name: "List ideas"
    flow:
      - get:
          url: "/ideas?status=submitted"
          headers:
            Authorization: "Bearer <EMPLOYEE_TOKEN>"
          expect:
            - statusCode: 200
```

Umbral aceptable: p95 < 800ms.

---

## Métricas a Monitorear en CloudWatch

Durante las pruebas de carga, monitorea en la consola de AWS:

```bash
# Ver métricas de Lambda en tiempo real
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Duration \
  --dimensions Name=FunctionName,Value=ideation-dashboard-dev \
  --start-time $(date -u -v-5M +%Y-%m-%dT%H:%M:%SZ) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%SZ) \
  --period 60 \
  --statistics Average Maximum \
  --profile autoconectado-dev
```

Métricas clave:
- `Duration` — latencia de ejecución
- `Throttles` — throttling de Lambda (límite de concurrencia)
- `Errors` — errores de ejecución
- `ConcurrentExecutions` — concurrencia simultánea

---

## Umbrales de Aceptación

| Endpoint | p50 | p95 | p99 | Error rate |
|---|---|---|---|---|
| POST /auth/login | < 500ms | < 2000ms | < 3000ms | < 0.1% |
| GET /ideas | < 200ms | < 800ms | < 1500ms | < 0.1% |
| GET /cycles/:id/dashboard | < 300ms | < 1500ms | < 2500ms | < 0.1% |
| GET /analytics | < 400ms | < 2000ms | < 3000ms | < 0.1% |
| POST /cycles/:id/ideas/:id/scores | < 300ms | < 1000ms | < 2000ms | < 0.1% |

> Nota: Los tiempos incluyen latencia de red. Los cold starts de Lambda pueden elevar el p99 en entornos dev sin Provisioned Concurrency.
