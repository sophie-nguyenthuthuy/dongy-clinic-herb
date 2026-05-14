.PHONY: help install up down dev migrate seed reset test lint build docker-build

help:
	@awk 'BEGIN{FS=":.*##"; printf "Targets:\n"} /^[a-zA-Z_-]+:.*?##/ {printf "  \033[36m%-15s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

install: ## install dependencies
	pnpm install

up: ## bring up local Postgres / MinIO / MailHog
	docker compose -f ops/docker/compose.yml up -d

down: ## stop local services
	docker compose -f ops/docker/compose.yml down

dev: ## run the web app in dev mode
	pnpm dev

migrate: ## apply pending migrations
	pnpm db:migrate

seed: ## seed dev data
	pnpm db:seed

reset: ## blow away local DB volume and reseed
	docker compose -f ops/docker/compose.yml down -v
	$(MAKE) up
	@echo "Waiting 5s for Postgres..."
	@sleep 5
	$(MAKE) migrate
	$(MAKE) seed

test: ## run all unit tests
	pnpm test

lint: ## lint + typecheck + format check
	pnpm format:check
	pnpm lint
	pnpm typecheck

build: ## production build of all packages
	pnpm build

docker-build: ## build the web Docker image
	docker build -f ops/docker/Dockerfile -t dongy-web:dev .
