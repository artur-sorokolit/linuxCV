# Variables
CLIENT_DIR = client
SERVER_DIR = server
API_DIR = api
CONTRACT_DIR = contract
API_PORT ?= 5000
CONTRACT_BASE_URL ?= http://localhost:$(API_PORT)
DOCKER_COMPOSE = docker-compose

# Default target
.PHONY: help
help:
	@echo "Available commands:"
	@echo "  make install       - Install dependencies for client, api and contract suite"
	@echo "  make dev           - Run the client (localhost:5173) and the API Worker (localhost:$(API_PORT))"
	@echo "  make dev-api       - Run only the API Worker, with local D1 migrations applied first"
	@echo "  make migrate-local - Apply D1 migrations to the local database"
	@echo "  make deploy-api    - Apply D1 migrations remotely and deploy the API Worker"
	@echo "  make logs-api      - Stream the production Worker logs"
	@echo "  make build         - Build client for production"
	@echo "  make lint          - Typecheck and lint client, api and contract suite"
	@echo "  make test          - Run client and api tests"
	@echo "  make contract      - Run the API contract suite against CONTRACT_BASE_URL (default $(CONTRACT_BASE_URL))"
	@echo "  make format        - Format client, api and contract suite"
	@echo "  make format-check  - Check formatting for client, api and contract suite"
	@echo "  make clean         - Remove build artifacts and node_modules"
	@echo ""
	@echo "Legacy Express server (rollback only, until Render and Neon are turned off):"
	@echo "  make legacy-install, legacy-dev, legacy-test, legacy-db-up, legacy-db-down"

# Installation
.PHONY: install
install:
	cd $(CLIENT_DIR) && npm install
	cd $(API_DIR) && npm install
	cd $(CONTRACT_DIR) && npm install

# Development
.PHONY: dev
dev:
	$(MAKE) -j 2 dev-client dev-api

.PHONY: dev-client
dev-client:
	cd $(CLIENT_DIR) && npm run dev

.PHONY: migrate-local
migrate-local:
	cd $(API_DIR) && npm run db:migrate:local

.PHONY: dev-api
dev-api: migrate-local
	cd $(API_DIR) && npx wrangler dev --port $(API_PORT)

# API deployment
.PHONY: deploy-api
deploy-api:
	cd $(API_DIR) && npx wrangler d1 migrations apply linuxcv --remote
	cd $(API_DIR) && npx wrangler deploy

.PHONY: logs-api
logs-api:
	cd $(API_DIR) && npx wrangler tail linuxcv-api --format pretty

# Production Build
.PHONY: build
build:
	cd $(CLIENT_DIR) && npm run build

# Linting
.PHONY: lint
lint:
	@echo "Running lint for client..."
	cd $(CLIENT_DIR) && npm run lint
	@echo "Running lint for api..."
	cd $(API_DIR) && npm run typecheck && npm run lint
	@echo "Running lint for contract suite..."
	cd $(CONTRACT_DIR) && npm run typecheck && npm run lint

# Testing
.PHONY: test
test:
	cd $(CLIENT_DIR) && npm test
	cd $(API_DIR) && npm run typecheck && npm test

.PHONY: contract
contract:
	cd $(CONTRACT_DIR) && CONTRACT_BASE_URL=$(CONTRACT_BASE_URL) npm test

# Formatting
.PHONY: format
format:
	@echo "Running format for client..."
	cd $(CLIENT_DIR) && npm run format
	@echo "Running format for api..."
	cd $(API_DIR) && npm run format
	@echo "Running format for contract suite..."
	cd $(CONTRACT_DIR) && npm run format

.PHONY: format-check
format-check:
	@echo "Checking format for client..."
	cd $(CLIENT_DIR) && npm run format:check
	@echo "Checking format for api..."
	cd $(API_DIR) && npm run format:check
	@echo "Checking format for contract suite..."
	cd $(CONTRACT_DIR) && npm run format:check

# Cleanup
.PHONY: clean
clean:
	rm -rf $(CLIENT_DIR)/dist
	rm -rf $(CLIENT_DIR)/node_modules
	rm -rf $(API_DIR)/node_modules
	rm -rf $(CONTRACT_DIR)/node_modules

# Legacy Express server and its local Postgres (rollback only)
.PHONY: legacy-install
legacy-install:
	cd $(SERVER_DIR) && npm install

.PHONY: legacy-dev
legacy-dev:
	cd $(SERVER_DIR) && npm run dev

.PHONY: legacy-test
legacy-test:
	cd $(SERVER_DIR) && npm run typecheck && npm run lint && npm test

.PHONY: legacy-db-up
legacy-db-up:
	@echo "Starting local Postgres..."
	$(DOCKER_COMPOSE) up -d
	@echo "Postgres ready on postgresql://linuxcv:linuxcv@localhost:5432/linuxcv"

.PHONY: legacy-db-down
legacy-db-down:
	@echo "Stopping local Postgres..."
	$(DOCKER_COMPOSE) down
