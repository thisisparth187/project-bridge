"""Database engine/session and dialect-aware vector storage.

PostgreSQL uses a real pgvector column; SQLite (tests/local demo) stores the
same float list as JSON. Embedding model + dimensions are stored per row in
both cases, so vectors from different models are never silently mixed.
"""
import json

from sqlalchemy import JSON, TypeDecorator, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

Base = declarative_base()


class VectorType(TypeDecorator):
    """pgvector on PostgreSQL, JSON float-list elsewhere."""

    impl = JSON
    cache_ok = True

    def __init__(self, dimensions: int = 1536):
        self.dimensions = dimensions
        super().__init__()

    def load_dialect_impl(self, dialect):
        if dialect.name == "postgresql":
            from pgvector.sqlalchemy import Vector

            return dialect.type_descriptor(Vector(self.dimensions))
        return dialect.type_descriptor(JSON())

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        values = [float(v) for v in value]
        if dialect.name == "postgresql":
            return values
        return json.dumps(values)

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        if isinstance(value, str):
            return json.loads(value)
        return [float(v) for v in value]


def make_engine(database_url: str):
    connect_args = {"check_same_thread": False} if database_url.startswith("sqlite") else {}
    return create_engine(database_url, connect_args=connect_args, pool_pre_ping=True)


def make_session_factory(engine):
    return sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
