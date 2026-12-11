#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CALLER_PWD="$PWD"

BACKUP_DIR="${BACKUP_DIR:-$CALLER_PWD/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
COMPOSE_PROJECT="${COMPOSE_PROJECT:-ariwatch}"

if [ -z "${COMPOSE_FILE:-}" ]; then
  if [ -f "$CALLER_PWD/docker-compose.vps.yml" ]; then
    COMPOSE_FILE="$CALLER_PWD/docker-compose.vps.yml"
  elif [ -f "$ROOT_DIR/docker-compose.vps.yml" ]; then
    COMPOSE_FILE="$ROOT_DIR/docker-compose.vps.yml"
  else
    COMPOSE_FILE="$ROOT_DIR/deploy/docker-compose.vps.yml"
  fi
fi

mkdir -p "$BACKUP_DIR"

if [ -f "$CALLER_PWD/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  source "$CALLER_PWD/.env"
  set +a
elif [ -f "$ROOT_DIR/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT_DIR/.env"
  set +a
fi

PG_USER="${POSTGRES_USER:-luxe_user}"
PG_DB="${POSTGRES_DB:-luxe_watches}"

echo "Backing up PostgreSQL database ($PG_DB)..."
docker compose -p "$COMPOSE_PROJECT" -f "$COMPOSE_FILE" exec -T db \
  pg_dump -U "$PG_USER" -d "$PG_DB" --no-owner --no-acl | gzip > "$BACKUP_DIR/db-${TIMESTAMP}.sql.gz"

echo "Backing up catalog_media uploads..."
docker compose -p "$COMPOSE_PROJECT" -f "$COMPOSE_FILE" exec -T backend \
  tar -czf - -C /app/uploads catalog > "$BACKUP_DIR/media-${TIMESTAMP}.tar.gz"

echo "Pruning backups older than ${RETENTION_DAYS} days..."
find "$BACKUP_DIR" -type f \( -name 'db-*.sql.gz' -o -name 'media-*.tar.gz' \) -mtime "+${RETENTION_DAYS}" -delete

echo "Backup completed:"
ls -lh "$BACKUP_DIR/db-${TIMESTAMP}.sql.gz" "$BACKUP_DIR/media-${TIMESTAMP}.tar.gz"
