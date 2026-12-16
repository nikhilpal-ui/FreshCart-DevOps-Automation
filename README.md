# FreshCart — Online Grocery Delivery System (DevOps Project)

A local, group-friendly full-stack grocery ordering application with a Docker Compose development stack and a Jenkins → tests → Docker build → Kubernetes deployment pipeline.

## Stack
- Frontend: React + Vite
- API: Node.js + Express
- Database: PostgreSQL
- Tests: Node test runner + Supertest
- CI/CD: Jenkins
- Quality gate: SonarQube (optional local service)
- Containers: Docker / Docker Compose
- Orchestration: Kubernetes (Minikube or Docker Desktop Kubernetes)
- Monitoring: Prometheus + Grafana (optional extension)

## Prerequisites
Git, Docker Desktop (or Docker Engine + Compose), Node.js 20+, and optionally Minikube + kubectl + Jenkins.

## 1. Run locally with Docker Compose
```bash
cp .env.example .env
docker compose up --build
```
Open:
- Storefront: http://localhost:5174
- API health: http://localhost:50000/api/health
- Products: http://localhost:50000/api/products

The catalogue is checked at API startup and missing sample products are added automatically, including vegetables, fruits, juices, pulses, staples, dry fruits, snacks, and dairy alternatives.

Stop:
```bash
docker compose down
```
Reset database:
```bash
docker compose down -v
docker compose up --build
```

## 2. Optional order confirmation email

The order is saved even if email delivery is not configured or the mail provider is temporarily unavailable. To enable email:
1. Copy `.env.example` to `.env`.
2. For Gmail, enable 2-Step Verification and create a Google App Password.
3. Set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_SECURE=false`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM` in `.env`.
4. Run `docker compose up --build` again.

Use a Gmail App Password, not your normal account password. Never commit `.env` to Git. After checkout, the page reports whether the confirmation email was sent. The API response includes `emailNotification.sent` and a reason when email is not sent.

## 3. Run API tests
```bash
cd backend
npm ci
npm test
```

## 4. Local Kubernetes deployment
Build images from repository root:
```bash
docker build -t freshcart-api:1.0 ./backend
docker build -t freshcart-web:1.0 ./frontend
```
For Minikube, make images visible to the cluster:
```bash
minikube image load freshcart-api:1.0
minikube image load freshcart-web:1.0
```
Deploy:
```bash
kubectl apply -f k8s/
kubectl get pods,svc
```
Access with port-forward:
```bash
kubectl port-forward svc/freshcart-web 8080:80
kubectl port-forward svc/freshcart-api 5000:5000
```
Storefront: http://localhost:8080

> For Docker Desktop Kubernetes, build the images locally and use the same image tags. The manifests use `imagePullPolicy: IfNotPresent`.

## 5. Jenkins pipeline
Create a Jenkins Pipeline job pointing to this repository and use `Jenkinsfile`.
Required Jenkins capabilities/tools:
- Docker CLI and Docker daemon available to the agent
- Node.js 20+
- kubectl (only for the deploy stage)
- Kubernetes kubeconfig credential named `kubeconfig-local` (Secret file) if deploying from Jenkins

Set `DEPLOY_TO_K8S=false` initially. After the cluster and Jenkins agent are connected, set it to `true` and configure the credential. Do not expose kubeconfig in source control.

Pipeline stages: checkout → install → test → build images → optional Kubernetes deploy.
Jenkins can run in Docker with a mounted Docker socket, but that grants substantial host control; use only in a trusted local lab.

## 6. SonarQube (optional)
Run SonarQube separately and configure a project token in Jenkins credentials. The starter Jenkinsfile keeps scanning as an optional commented stage so the core pipeline works without extra infrastructure.

## 7. Group work split (4 members)
1. Frontend: product catalogue, cart UI, responsive styling.
2. Backend: REST API, validation, error handling.
3. Database & testing: schema, seed data, API tests.
4. DevOps: Docker, Jenkins, Kubernetes, monitoring, demo evidence.

For a 3-person team, combine database/testing with backend. Use feature branches and pull requests.

## 8. API endpoints
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/products` | List products |
| POST | `/api/orders` | Create order |
| GET | `/api/orders/:id` | Get order |
| PATCH | `/api/orders/:id/status` | Update order status (admin/demo) |

Example order:
```json
{
  "customerName": "Aarav",
  "customerEmail": "aarav@example.com",
  "items": [{"productId": 1, "quantity": 2}]
}
```

## 9. Final demonstration checklist
- Show storefront and seeded products.
- Add two products to cart and change quantities.
- Place an order and show generated order ID.
- Show order in PostgreSQL (`docker compose exec db psql -U grocery -d grocery`).
- Push a commit and show Jenkins stages passing.
- Show running containers and Kubernetes pods/services.
- Delete an API pod and show Kubernetes recreates it.
- Explain image tags, environment variables, secrets, health checks, and rollback.

## 10. Important project scope notes
This is an educational MVP, not a production commerce system. Payment is intentionally simulated; do not collect real card data. Authentication, role-based access, real payment gateway, delivery partner integration, rate limiting, and production secrets management are future enhancements.
