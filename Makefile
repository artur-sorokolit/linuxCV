# Variables
CLIENT_DIR = client
SERVER_DIR = server
API_DIR = api
CONTRACT_DIR = contract
CONTRACT_BASE_URL ?= http://localhost:5000
DOCKER_COMPOSE = docker-compose

# Default target
.PHONY: help
help:
	@echo "Available commands:"
	@echo "  make install      - Install dependencies for all parts"
	@echo "  make dev          - Run client and server in development mode"
	@echo "  make server       - Run only server"
	@echo "  make start        - Start server + cloudflared tunnel + deploy client"
	@echo "  make sync         - Sync local code to remote server laptop via SSH (Fast!)"
	@echo "  make build        - Build client for production"
	@echo "  make lint         - Run linter for client, server, api and contract suite"
	@echo "  make test         - Run client, server and api tests, typechecks"
	@echo "  make contract     - Run the API contract suite against CONTRACT_BASE_URL (default http://localhost:5000)"
	@echo "  make format       - Run formatter for client and server"
	@echo "  make format-check - Check formatting for client and server"
	@echo "  make clean        - Remove build artifacts and node_modules"
	@echo "  make up    	   - Start local Postgres for development"
	@echo "  make down         - Stop local Postgres"

# Installation
.PHONY: install
install:
	cd $(CLIENT_DIR) && npm install
	cd $(SERVER_DIR) && npm install
	cd $(API_DIR) && npm install
	cd $(CONTRACT_DIR) && npm install

# Development
.PHONY: dev
dev:
	make -j 2 dev-client dev-server

.PHONY: dev-client
dev-client:
	cd $(CLIENT_DIR) && npm run dev

.PHONY: dev-server
dev-server:
	cd $(SERVER_DIR) && npm run dev

.PHONY: server
server:
	cd $(SERVER_DIR) && npm run dev

# Load local environment variables for deployment/sync if .env exists
ifneq (,$(wildcard ./.env))
    include ./.env
    export
endif

# Self-hosted: server + cloudflared tunnel + deploy
.PHONY: start
start:
	./scripts/start-server.sh

# Sync code to remote server laptop securely
.PHONY: sync
sync:
ifndef REMOTE_SSH_TARGET
	$(error REMOTE_SSH_TARGET is not defined. Please create a root-level .env file with REMOTE_SSH_TARGET=user@host:dir)
endif
	rsync -avz --delete \
		--exclude 'node_modules' \
		--exclude '.git' \
		--exclude 'dist' \
		--exclude '.env' \
		--exclude 'data/database.sqlite' \
		--exclude 'server/data/database.sqlite' \
		./ $(REMOTE_SSH_TARGET)

# Production Build
.PHONY: build
build:
	cd $(CLIENT_DIR) && npm run build

# Linting
.PHONY: lint
lint:
	@echo "Running lint for client..."
	cd $(CLIENT_DIR) && npm run lint
	@echo "Running lint for server..."
	cd $(SERVER_DIR) && npm run lint
	@echo "Running lint for api..."
	cd $(API_DIR) && npm run typecheck && npm run lint
	@echo "Running lint for contract suite..."
	cd $(CONTRACT_DIR) && npm run typecheck && npm run lint

# Testing
.PHONY: test
test:
	cd $(CLIENT_DIR) && npm test
	cd $(SERVER_DIR) && npm run typecheck && npm test
	cd $(API_DIR) && npm run typecheck && npm test

.PHONY: contract
contract:
	cd $(CONTRACT_DIR) && CONTRACT_BASE_URL=$(CONTRACT_BASE_URL) npm test

# Formatting
.PHONY: format
format:
	@echo "Running format for client..."
	cd $(CLIENT_DIR) && npm run format
	@echo "Running format for server..."
	cd $(SERVER_DIR) && npm run format
	@echo "Running format for api..."
	cd $(API_DIR) && npm run format
	@echo "Running format for contract suite..."
	cd $(CONTRACT_DIR) && npm run format

.PHONY: format-check
format-check:
	@echo "Checking format for client..."
	cd $(CLIENT_DIR) && npm run format:check
	@echo "Checking format for server..."
	cd $(SERVER_DIR) && npm run format:check
	@echo "Checking format for api..."
	cd $(API_DIR) && npm run format:check
	@echo "Checking format for contract suite..."
	cd $(CONTRACT_DIR) && npm run format:check

# Cleanup
.PHONY: clean
clean:
	rm -rf $(CLIENT_DIR)/dist
	rm -rf $(CLIENT_DIR)/node_modules

# Local Postgres for development
.PHONY: up
up:
	@echo "Starting local Postgres..."
	$(DOCKER_COMPOSE) up -d
	@echo "Postgres ready on postgresql://linuxcv:linuxcv@localhost:5432/linuxcv"

.PHONY: down
down:
	@echo "Stopping local Postgres..."
	$(DOCKER_COMPOSE) down
