# Build Instructions — Ideation Portal

> AWS profile usado en todos los comandos: `--profile autoconectado-dev`

---

## Prerequisitos

| Herramienta | Versión mínima | Verificar |
|---|---|---|
| Node.js | 20.x | `node --version` |
| npm | 10.x | `npm --version` |
| AWS CLI | 2.x | `aws --version` |
| AWS SAM CLI | 1.100+ | `sam --version` |
| AWS Profile | autoconectado-dev | `aws sts get-caller-identity --profile autoconectado-dev` |

---

## Paso 1 — Preparación del secreto JWT (solo primera vez)

El stack de SAM genera el secreto automáticamente via `AWS::SecretsManager::Secret` con `GenerateSecretString`. No necesitas crearlo manualmente — SAM lo crea en el primer deploy.

Después del primer deploy, obtén el ARN del secreto generado:

```bash
aws secretsmanager describe-secret \
  --secret-id ideation-portal/dev/jwt-secret \
  --profile autoconectado-dev \
  --query 'ARN' \
  --output text
```

Actualiza `samconfig.toml` reemplazando el placeholder con el ARN real:

```toml
# ideation-portal-backend/samconfig.toml
[dev.deploy.parameters]
parameter_overrides = "Environment=dev JwtSecretArn=arn:aws:secretsmanager:us-east-1:<ACCOUNT_ID>:secret:ideation-portal/dev/jwt-secret-XXXXXX"
```

---

## Paso 2 — Build del Backend

```bash
cd ideation-portal-backend

# Instalar dependencias
npm ci

# Compilar TypeScript → dist/
npm run build

# Verificar que dist/ se generó correctamente
ls dist/handlers/
```

Salida esperada en `dist/handlers/`:
```
auth-handler.js
user-handler.js
idea-handler.js
comment-handler.js
cycle-handler.js
score-handler.js
dashboard-handler.js
analytics-handler.js
recognition-handler.js
category-handler.js
audit-handler.js
```

---

## Paso 3 — SAM Build

```bash
# Desde ideation-portal-backend/
sam build --profile autoconectado-dev
```

SAM empaqueta los handlers compilados y la shared layer en `.aws-sam/build/`.

---

## Paso 4 — Deploy a Dev (primer deploy)

```bash
sam deploy \
  --config-env dev \
  --profile autoconectado-dev \
  --no-confirm-changeset
```

El primer deploy puede tardar ~5 minutos (crea todas las tablas DynamoDB, S3 buckets, CloudFront, IAM roles, Lambdas).

Al finalizar, SAM imprime los Outputs del stack. Anota:
- `ApiGatewayUrl` — URL base del API Gateway
- `CloudFrontUrl` — URL del frontend
- `FrontendBucketName` — nombre del bucket S3 del frontend

---

## Paso 5 — Build del Frontend

```bash
cd ideation-portal-frontend

# Instalar dependencias
npm ci

# Crear archivo .env.local con la URL del API
echo "VITE_API_URL=https://<API_GATEWAY_URL>" > .env.local

# Build de producción
npm run build
```

El output se genera en `dist/`.

---

## Paso 6 — Deploy del Frontend a S3 + CloudFront

```bash
# Subir archivos al bucket S3
aws s3 sync dist/ s3://<FRONTEND_BUCKET_NAME>/ \
  --delete \
  --profile autoconectado-dev

# Invalidar caché de CloudFront
aws cloudfront create-invalidation \
  --distribution-id <CLOUDFRONT_DISTRIBUTION_ID> \
  --paths "/*" \
  --profile autoconectado-dev
```

El `CLOUDFRONT_DISTRIBUTION_ID` se obtiene del output del stack:

```bash
aws cloudformation describe-stacks \
  --stack-name ideation-portal-dev \
  --profile autoconectado-dev \
  --query 'Stacks[0].Outputs[?OutputKey==`CloudFrontDistributionId`].OutputValue' \
  --output text
```

---

## Paso 7 — Seed de Categorías Iniciales

Después del primer deploy, carga las categorías iniciales:

```bash
cd ideation-portal-backend
AWS_PROFILE=autoconectado-dev npm run seed
```

---

## Deploys Subsiguientes

```bash
# Backend
cd ideation-portal-backend
npm run build
sam build --profile autoconectado-dev
sam deploy --config-env dev --profile autoconectado-dev --no-confirm-changeset

# Frontend
cd ideation-portal-frontend
npm run build
aws s3 sync dist/ s3://<FRONTEND_BUCKET_NAME>/ --delete --profile autoconectado-dev
aws cloudfront create-invalidation --distribution-id <ID> --paths "/*" --profile autoconectado-dev
```

---

## Verificar el Stack Desplegado

```bash
# Ver todos los outputs del stack
aws cloudformation describe-stacks \
  --stack-name ideation-portal-dev \
  --profile autoconectado-dev \
  --query 'Stacks[0].Outputs'

# Verificar que las tablas DynamoDB existen
aws dynamodb list-tables \
  --profile autoconectado-dev \
  --query 'TableNames[?contains(@, `ideation`)]'

# Health check del API
curl https://<API_GATEWAY_URL>/dev/categories
```

---

## Destruir el Stack (cleanup)

```bash
sam delete \
  --stack-name ideation-portal-dev \
  --profile autoconectado-dev \
  --no-prompts
```

> Nota: Los buckets S3 con contenido deben vaciarse manualmente antes de eliminar el stack.
