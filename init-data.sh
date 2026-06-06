#!/bin/bash
# =============================================================
#  BranchWise — First-time data initialization script
#  Run this AFTER `docker compose up -d` on a fresh deployment
# =============================================================

set -e

echo "================================================"
echo "  BranchWise — Initializing Data"
echo "================================================"

echo ""
echo "[1/3] Populating PostgreSQL database..."
docker compose exec backend python repopulate_db.py

echo ""
echo "[2/3] Generating plain text descriptions..."
docker compose exec backend python plain_text.py

echo ""
echo "[3/3] Uploading vectors to Qdrant..."
docker compose exec backend python upload_to_qdrant.py

echo ""
echo "================================================"
echo "  ✅ Data initialization complete!"
echo "  Frontend: http://localhost"
echo "  Backend:  http://localhost:8000"
echo "  Qdrant:   http://localhost:6333/dashboard"
echo "================================================"
