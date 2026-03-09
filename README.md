# E-Commerce Platform with Microservices Architecture

A production-ready e-commerce platform built on a microservices architecture, containerised with Docker, deployed to AWS EKS via Terraform, and managed using GitOps principles with ArgoCD. Monitoring is provided by Prometheus and Grafana.

---

## Table of Contents

- [E-Commerce Platform with Microservices Architecture](#e-commerce-platform-with-microservices-architecture)
  - [Table of Contents](#table-of-contents)
  - [Architecture Overview](#architecture-overview)
  - [Tech Stack](#tech-stack)
  - [Project Structure](#project-structure)
  - [Prerequisites](#prerequisites)
  - [Getting Started](#getting-started)
    - [1. Clone the Repository](#1-clone-the-repository)
    - [2. Microservices Setup](#2-microservices-setup)
    - [3. Build and Push Docker Images](#3-build-and-push-docker-images)
    - [4. Provision Infrastructure with Terraform](#4-provision-infrastructure-with-terraform)
    - [5. Install ArgoCD](#5-install-argocd)
    - [6. Deploy Microservices via ArgoCD](#6-deploy-microservices-via-argocd)
    - [7. Configure API Gateway (Ingress)](#7-configure-api-gateway-ingress)
    - [8. Monitoring with Prometheus and Grafana](#8-monitoring-with-prometheus-and-grafana)
  - [Microservices](#microservices)
    - [Product Service](#product-service)
    - [Cart Service](#cart-service)
    - [Order Service](#order-service)
  - [Kubernetes Manifests](#kubernetes-manifests)
  - [ArgoCD GitOps Workflow](#argocd-gitops-workflow)
  - [API Endpoints](#api-endpoints)
  - [Terraform Infrastructure](#terraform-infrastructure)
  - [CI/CD Pipeline](#cicd-pipeline)
  - [Cleanup](#cleanup)
  - [Troubleshooting](#troubleshooting)
- [STEPS TAKEN](#steps-taken)

---

## Architecture Overview

```
                          ┌─────────────────────────────────────────┐
                          │              AWS EKS Cluster             │
                          │                                          │
  Client Requests ──────► │  NGINX Ingress (API Gateway)            │
                          │       │                                  │
                          │       ├──► product-service (port 3000)  │
                          │       ├──► cart-service    (port 3001)  │
                          │       └──► order-service   (port 3002)  │
                          │                                          │
                          │  ArgoCD (GitOps) ◄── GitHub Repo        │
                          │  Prometheus + Grafana (Monitoring)       │
                          └─────────────────────────────────────────┘
                                         │
                          ┌──────────────┴──────────────┐
                          │         AWS (us-east-1)      │
                          │  VPC │ Private Subnets        │
                          │  NAT Gateway │ Node Groups    │
                          └─────────────────────────────┘
```

The platform consists of three independent microservices, each with its own Docker container, Kubernetes deployment, and ArgoCD-managed sync from GitHub. Infrastructure is fully defined as code using Terraform.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Microservices | Node.js + Express |
| Containerisation | Docker |
| Container Registry | Docker Hub |
| Orchestration | Kubernetes (AWS EKS) |
| Infrastructure as Code | Terraform |
| GitOps / CD | ArgoCD |
| API Gateway | NGINX Ingress Controller |
| Monitoring | Prometheus + Grafana |
| Logging (optional) | Elasticsearch + Fluentd + Kibana (EFK) |
| Cloud Provider | AWS (us-east-1) |
| Version Control | GitHub |

---

## Project Structure

```
ecommerce-platform/
├── product-service/
│   ├── index.js
│   ├── package.json
│   └── Dockerfile
├── cart-service/
│   ├── index.js
│   ├── package.json
│   └── Dockerfile
├── order-service/
│   ├── index.js
│   ├── package.json
│   └── Dockerfile
├── k8s/
│   ├── namespace.yaml
│   ├── ingress.yaml
│   ├── product-service/
│   │   └── deployment.yaml
│   ├── cart-service/
│   │   └── deployment.yaml
│   ├── order-service/
│   │   └── deployment.yaml
│   └── argocd-apps/
│       ├── product-app.yaml
│       ├── cart-app.yaml
│       └── order-app.yaml
└── terraform/
    ├── main.tf
    └── outputs.tf
```

---

## Prerequisites

Ensure the following tools are installed and configured before proceeding:

- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- [kubectl](https://kubernetes.io/docs/tasks/tools/)
- [Terraform](https://developer.hashicorp.com/terraform/install) (v1.5+)
- [AWS CLI](https://aws.amazon.com/cli/) configured with profile `samjean`
- [Helm](https://helm.sh/docs/intro/install/) (v3.12+)
- A [Docker Hub](https://hub.docker.com/) account
- A GitHub account with this repository forked/cloned

**Verify your AWS identity:**
```bash
aws sts get-caller-identity --profile samjean
```

---

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/Samjean50/ecommerce-platform.git
cd ecommerce-platform
```

---

### 2. Microservices Setup

Each service is a lightweight Node.js/Express API. No additional configuration is needed — dependencies are installed automatically during the Docker build.

---

### 3. Build and Push Docker Images

```bash
docker login

# Build all images
docker build -t samjean50/product-service:latest ./product-service
docker build -t samjean50/cart-service:latest ./cart-service
docker build -t samjean50/order-service:latest ./order-service

# Push to Docker Hub
docker push samjean50/product-service:latest
docker push samjean50/cart-service:latest
docker push samjean50/order-service:latest
```

---

### 4. Provision Infrastructure with Terraform

The Terraform configuration provisions a VPC and EKS cluster in `us-east-1`, and grants your IAM user admin access to the cluster.

```bash
cd terraform
terraform init
terraform plan
terraform apply -auto-approve
```

Once complete, configure `kubectl`:

```bash
aws eks update-kubeconfig \
  --region us-east-1 \
  --name ecommerce-cluster \
  --profile samjean

kubectl get nodes   # Verify cluster access
```

---

### 5. Install ArgoCD

```bash
kubectl create namespace argocd
kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml

# Wait for all pods to be ready
kubectl wait --for=condition=Ready pods --all -n argocd --timeout=300s

# Access the ArgoCD UI
kubectl port-forward svc/argocd-server -n argocd 8080:443

# Retrieve the initial admin password
kubectl get secret argocd-initial-admin-secret -n argocd \
  -o jsonpath="{.data.password}" | base64 -d
```

Open `https://localhost:8080` and log in with username `admin` and the retrieved password.

---

### 6. Deploy Microservices via ArgoCD

```bash
# Create the ecommerce namespace
kubectl apply -f k8s/namespace.yaml

# Apply all three ArgoCD Application manifests
kubectl apply -f k8s/argocd-apps/

# Verify sync status
kubectl get applications -n argocd
kubectl get pods -n ecommerce
```

ArgoCD will automatically sync deployments from the GitHub repository. Any push to `main` triggers a reconciliation.

---

### 7. Configure API Gateway (Ingress)

```bash
# Install NGINX Ingress Controller
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/main/deploy/static/provider/aws/deploy.yaml

# Apply Ingress routing rules
kubectl apply -f k8s/ingress.yaml

# Get the external load balancer address
kubectl get svc -n ingress-nginx
```

---

### 8. Monitoring with Prometheus and Grafana

```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update

helm install kube-prometheus-stack prometheus-community/kube-prometheus-stack \
  --version 65.1.1 \
  --namespace monitoring \
  --create-namespace

# Verify pods are running
kubectl get pods -n monitoring

# Access Grafana dashboard
kubectl port-forward svc/kube-prometheus-stack-grafana -n monitoring 3000:80
```

Open `http://localhost:3000` and log in with:
- **Username:** `admin`
- **Password:** `prom-operator`

---

## Microservices

### Product Service

Manages the product catalogue.

- **Port:** `3000`
- **Image:** `samjean50/product-service:latest`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/products` | List all products |
| POST | `/products` | Add a new product |

### Cart Service

Manages user shopping carts.

- **Port:** `3001`
- **Image:** `samjean50/cart-service:latest`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/cart/:userId` | Get cart for a user |
| POST | `/cart/:userId` | Add item to cart |
| DELETE | `/cart/:userId/:itemId` | Remove item from cart |

### Order Service

Handles order creation and retrieval.

- **Port:** `3002`
- **Image:** `samjean50/order-service:latest`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/orders` | List all orders |
| POST | `/orders` | Create a new order |
| GET | `/orders/:id` | Get a specific order |

---

## Kubernetes Manifests

All services are deployed as Kubernetes `Deployment` resources with 2 replicas and exposed internally via `ClusterIP` services. Traffic is routed externally through the NGINX Ingress Controller.

| Resource | Namespace | Purpose |
|---|---|---|
| Namespace | `ecommerce` | Isolates application workloads |
| Deployment (x3) | `ecommerce` | Runs each microservice with 2 replicas |
| Service (x3) | `ecommerce` | Internal ClusterIP routing |
| Ingress | `ecommerce` | External HTTP routing via NGINX |
| Application (x3) | `argocd` | GitOps sync definitions |

---

## ArgoCD GitOps Workflow

This project follows a GitOps model — Kubernetes is the desired state, and GitHub is the source of truth.

```
Developer pushes to main
        │
        ▼
  GitHub Repository
        │
        ▼
  ArgoCD detects drift
        │
        ▼
  ArgoCD syncs cluster state
        │
        ▼
  Pods updated in EKS
```

ArgoCD applications are configured with `automated` sync, `prune: true`, and `selfHeal: true` — meaning any manual changes to the cluster are automatically reverted to match the Git state.

---

## API Endpoints

Once the Ingress load balancer is provisioned, retrieve the external address with:

```bash
kubectl get ingress -n ecommerce
```

Then test endpoints:

```bash
# Products
curl http://<LOAD_BALANCER_ADDRESS>/products

# Cart
curl http://<LOAD_BALANCER_ADDRESS>/cart/user123

# Orders
curl http://<LOAD_BALANCER_ADDRESS>/orders
```

---

## Terraform Infrastructure

| Resource | Details |
|---|---|
| VPC | `10.0.0.0/16`, 2 AZs |
| Private Subnets | `10.0.1.0/24`, `10.0.2.0/24` |
| Public Subnets | `10.0.101.0/24`, `10.0.102.0/24` |
| NAT Gateway | Single, in public subnet |
| EKS Cluster | `ecommerce-cluster`, Kubernetes 1.29 |
| Node Group | 2–3 x `t3.medium` instances |
| IAM Access | Admin access granted to `samjean` IAM user |

**Key Terraform files:**

- `terraform/main.tf` — VPC and EKS module configuration
- `terraform/outputs.tf` — Cluster name and endpoint outputs

---

## CI/CD Pipeline

Recommended GitHub Actions workflow for automating image builds on push to `main`:

```yaml
# .github/workflows/build-push.yml
name: Build and Push Docker Images

on:
  push:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        service: [product-service, cart-service, order-service]
    steps:
      - uses: actions/checkout@v3
      - name: Log in to Docker Hub
        uses: docker/login-action@v2
        with:
          username: ${{ secrets.DOCKER_USERNAME }}
          password: ${{ secrets.DOCKER_PASSWORD }}
      - name: Build and push
        uses: docker/build-push-action@v4
        with:
          context: ./${{ matrix.service }}
          push: true
          tags: samjean50/${{ matrix.service }}:latest
```

Add `DOCKER_USERNAME` and `DOCKER_PASSWORD` as GitHub repository secrets.

---

## Cleanup

To avoid ongoing AWS charges, destroy all infrastructure when finished:

```bash
# Remove Kubernetes resources
kubectl delete -f k8s/argocd-apps/
kubectl delete -f k8s/namespace.yaml

# Destroy Terraform-provisioned infrastructure
cd terraform
terraform destroy -auto-approve
```

---

## Troubleshooting

**`kubectl` returns Unauthorized**
```bash
# Re-grant cluster access
aws eks create-access-entry \
  --cluster-name ecommerce-cluster \
  --principal-arn arn:aws:iam::872515281253:user/samjean \
  --region us-east-1 --profile samjean

aws eks associate-access-policy \
  --cluster-name ecommerce-cluster \
  --principal-arn arn:aws:iam::872515281253:user/samjean \
  --policy-arn arn:aws:eks::aws:cluster-access-policy/AmazonEKSClusterAdminPolicy \
  --access-scope type=cluster \
  --region us-east-1 --profile samjean
```

**Docker build fails with `ENOENT: package.json not found`**

Ensure each service directory contains both `index.js` and `package.json` before running `docker build`.

**Helm install fails with `unclosed action` parse error**

Update Helm repos and pin to a stable chart version:
```bash
helm repo update
helm install kube-prometheus-stack prometheus-community/kube-prometheus-stack \
  --version 65.1.1 --namespace monitoring --create-namespace
```

**ArgoCD apps stuck in `OutOfSync`**

Check that the `repoURL` in your ArgoCD Application YAMLs matches your actual GitHub repository URL exactly, and that all manifests have been pushed to the `main` branch.

# STEPS TAKEN
![steps](images/1.png)
![steps](images/2.png)
![steps](images/3.png)
![steps](images/4.png)
![steps](images/5.png)
![steps](images/6.png)
![steps](images/7.png)
![steps](images/8.png)
![steps](images/9.png)
![steps](images/10.png)
![steps](images/11.png)
![steps](images/12.png)
![steps](images/13.png)
![steps](images/14.png)
![steps](images/15.png)
![steps](images/16.png)
![steps](images/17.png)
![steps](images/18.png)
![steps](images/19.png)
![steps](images/20.png)
![steps](images/21.png)