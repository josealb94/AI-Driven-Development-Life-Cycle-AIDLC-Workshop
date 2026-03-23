# Build and Test Summary — Ideation Portal

## Stack Técnico

| Capa | Tecnología |
|---|---|
| Backend | Node.js 20 + TypeScript + AWS Lambda |
| IaC | AWS SAM (`template.yaml`) |
| Frontend | React 18 + Vite + TypeScript |
| Base de datos | DynamoDB (14 tablas) |
| Almacenamiento | S3 (attachments + frontend) |
| CDN | CloudFront |
| Secretos | AWS Secrets Manager |
| CI/CD | GitHub Actions |
| AWS Profile | `autoconectado-dev` |

---

## Orden de Ejecución Recomendado

```
1. npm ci (backend)
2. npm run lint (backend)
3. npm run test:unit (backend) ← sin AWS
4. npm run build (backend)
5. sam build --profile autoconectado-dev
6. sam deploy --config-env dev --profile autoconectado-dev
7. npm ci (frontend)
8. npm run lint (frontend)
9. npm test (frontend) ← sin AWS
10. npm run build (frontend)
11. aws s3 sync + cloudfront invalidation
12. npm run test:integration ← requiere stack desplegado
13. artillery run (performance) ← opcional
```

---

## Archivos de Instrucciones

| Archivo | Contenido |
|---|---|
| `build-instructions.md` | Compilación TypeScript, SAM build/deploy, deploy frontend S3+CloudFront |
| `unit-test-instructions.md` | Jest (backend) y Vitest (frontend), patrones de mock, criterios de cobertura |
| `integration-test-instructions.md` | Tests contra AWS dev, helpers de API client, flujos por módulo |
| `performance-test-instructions.md` | Artillery load tests, métricas CloudWatch, umbrales de aceptación |

---

## Comandos Rápidos de Referencia

```bash
# Backend — build completo + deploy
cd ideation-portal-backend
npm ci && npm run lint && npm run test:unit && npm run build
sam build --profile autoconectado-dev
sam deploy --config-env dev --profile autoconectado-dev --no-confirm-changeset

# Frontend — build completo + deploy
cd ideation-portal-frontend
npm ci && npm run lint && npm test && npm run build
aws s3 sync dist/ s3://<BUCKET>/ --delete --profile autoconectado-dev
aws cloudfront create-invalidation --distribution-id <ID> --paths "/*" --profile autoconectado-dev

# Ver logs de una Lambda
aws logs tail /aws/lambda/ideation-<nombre>-dev --follow --profile autoconectado-dev

# Ver estado del stack
aws cloudformation describe-stacks \
  --stack-name ideation-portal-dev \
  --profile autoconectado-dev \
  --query 'Stacks[0].StackStatus'
```

---

## Unidades Construidas

| Unidad | Descripción | Estado |
|---|---|---|
| Unit 0 | Infrastructure Foundation | COMPLETE |
| Unit 1 | Authentication & User Management | COMPLETE |
| Unit 2 | Idea Submission | COMPLETE |
| Unit 3 | Evaluation | COMPLETE |
| Unit 4 | Dashboards & Analytics | COMPLETE |
| Unit 5 | Recognition | COMPLETE |
| Unit 6 | Administration & Audit | COMPLETE |

---

## Notas de Seguridad

- El secreto JWT es generado automáticamente por SAM (`GenerateSecretString`) — nunca se hardcodea
- Todos los buckets S3 tienen `BlockPublicAccess` habilitado
- CloudFront usa OAC (Origin Access Control) para acceder al bucket del frontend
- DynamoDB tiene SSE habilitado en todas las tablas
- En staging/prod, PITR (Point-in-Time Recovery) está habilitado en tablas críticas
