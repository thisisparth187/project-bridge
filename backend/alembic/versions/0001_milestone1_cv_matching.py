"""Milestone 1: CV ingestion, taxonomy, evidence, embeddings, matching.

Revision ID: 0001_milestone1
Revises:
Create Date: 2026-12-31

Safe over the pre-existing Phase-1 `users` table (created on Supabase
earlier): existing tables are skipped. On PostgreSQL the pgvector
extension is enabled first (Supabase: also enable `vector` under
Database -> Extensions if CREATE EXTENSION is not permitted).
"""
import sqlalchemy as sa
from alembic import op

from app.db import Base
from app import models  # noqa: F401

revision = "0001_milestone1"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        op.execute("CREATE EXTENSION IF NOT EXISTS vector")
    inspector = sa.inspect(bind)
    existing = set(inspector.get_table_names())
    for table in Base.metadata.sorted_tables:
        if table.name not in existing:
            table.create(bind=bind)


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing = set(inspector.get_table_names())
    for table in reversed(Base.metadata.sorted_tables):
        if table.name != "users" and table.name in existing:
            table.drop(bind=bind)
