"""Replaceable AI provider abstractions (ADR: all AI ops replaceable).

Embeddings: OpenAI text-embedding-3-small when OPENAI_API_KEY is set,
otherwise a clearly-labelled deterministic local hashing embedding so the
pipeline runs/tests offline. Extraction: LangChain-orchestrated LLM when a
key is set, otherwise deterministic keyword extraction. LLM extraction is
kept strictly separate from deterministic matching.
"""
import hashlib
import json
import math
import re
from dataclasses import dataclass

from .config import Settings
from .taxonomy import ID_TO_NAME, SKILL_SEED, normalize_skill


@dataclass
class EmbeddingResult:
    vector: list[float]
    model: str
    dimensions: int


class LocalHashEmbeddingProvider:
    """Deterministic token-hashing embedding. Labelled local, not semantic-grade."""

    name = "local-hash-v1"

    def __init__(self, dimensions: int = 1536):
        self.dimensions = dimensions

    def embed(self, text: str) -> EmbeddingResult:
        vec = [0.0] * self.dimensions
        tokens = re.findall(r"[a-z0-9+#.]+", text.lower())
        for token in tokens:
            digest = hashlib.sha256(token.encode()).digest()
            idx = int.from_bytes(digest[:4], "little") % self.dimensions
            sign = 1.0 if digest[4] % 2 == 0 else -1.0
            vec[idx] += sign
        norm = math.sqrt(sum(v * v for v in vec)) or 1.0
        return EmbeddingResult([v / norm for v in vec], self.name, self.dimensions)


class OpenAIEmbeddingProvider:
    name = "openai"

    def __init__(self, settings: Settings):
        self.settings = settings

    def embed(self, text: str) -> EmbeddingResult:
        import httpx

        r = httpx.post(
            f"{self.settings.openai_base_url}/embeddings",
            headers={"Authorization": f"Bearer {self.settings.openai_api_key}"},
            json={
                "model": self.settings.embedding_model,
                "input": text[:8000],
                "dimensions": self.settings.embedding_dimensions,
            },
            timeout=30,
        )
        r.raise_for_status()
        vector = r.json()["data"][0]["embedding"]
        return EmbeddingResult(vector, self.settings.embedding_model, len(vector))


def get_embedding_provider(settings: Settings):
    if settings.embedding_provider == "local":
        return LocalHashEmbeddingProvider(settings.embedding_dimensions)
    if settings.openai_api_key and settings.embedding_provider in ("auto", "openai"):
        return OpenAIEmbeddingProvider(settings)
    return LocalHashEmbeddingProvider(settings.embedding_dimensions)


def cosine_similarity(a: list[float], b: list[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a)) or 1.0
    nb = math.sqrt(sum(y * y for y in b)) or 1.0
    return dot / (na * nb)


# ---------------------------------------------------------------- extraction

@dataclass
class ExtractedEvidence:
    skill_id: str
    snippet: str
    span_start: int | None
    span_end: int | None
    evidence_kind: str  # mention | project | role | course
    confidence: float
    method: str


_KIND_PATTERNS = [
    ("role", re.compile(r"\b(intern|internship|engineer|developer|worked|experience|employed|freelance)\b", re.I)),
    ("project", re.compile(r"\b(project|built|developed|implemented|designed|created|deployed|github|hackathon)\b", re.I)),
    ("course", re.compile(r"\b(course|certification|certificate|completed|studied|training)\b", re.I)),
]


def classify_evidence_kind(context: str) -> str:
    for kind, pattern in _KIND_PATTERNS:
        if pattern.search(context):
            return kind
    return "mention"


class KeywordExtractionProvider:
    """Deterministic alias/keyword extraction with provenance spans."""

    name = "keyword"

    def extract(self, text: str) -> list[ExtractedEvidence]:
        results: list[ExtractedEvidence] = []
        low = text.lower()
        for sid, name, _cat, aliases in SKILL_SEED:
            seen_spans = []
            for alias in sorted(set([name.lower(), *aliases]), key=len, reverse=True):
                for m in re.finditer(rf"(?<![a-z0-9]){re.escape(alias)}(?![a-z0-9])", low):
                    if any(abs(m.start() - s) < 5 for s in seen_spans):
                        continue
                    seen_spans.append(m.start())
                    start = max(0, text.rfind("\n", 0, m.start()) + 1)
                    end = text.find("\n", m.end())
                    if end == -1:
                        end = len(text)
                    snippet = text[start:end].strip()[:300]
                    kind = classify_evidence_kind(snippet)
                    results.append(ExtractedEvidence(
                        skill_id=sid, snippet=snippet,
                        span_start=m.start(), span_end=m.end(),
                        evidence_kind=kind,
                        confidence=0.9 if alias == name.lower() else 0.7,
                        method=self.name,
                    ))
                    if len(seen_spans) >= 3:
                        break
                if len(seen_spans) >= 3:
                    break
        return results


class LangChainExtractionProvider:
    """LLM extraction orchestrated via LangChain; falls back to keyword.

    Every returned snippet must be locatable in the source text, otherwise
    the item is discarded — provenance is never fabricated.
    """

    name = "langchain-llm"

    def __init__(self, settings: Settings):
        self.settings = settings
        self.fallback = KeywordExtractionProvider()

    def extract(self, text: str) -> list[ExtractedEvidence]:
        api_key = self.settings.ai_api_key or self.settings.openai_api_key
        if not api_key:
            return self.fallback.extract(text)
        try:
            from langchain_core.messages import HumanMessage, SystemMessage
            from langchain_openai import ChatOpenAI

            llm = ChatOpenAI(
                model=self.settings.llm_model, temperature=0, api_key=api_key,
                base_url=self.settings.ai_base_url,
                model_kwargs={"response_format": {"type": "json_object"}},
            )
            names = ", ".join(ID_TO_NAME.values())
            prompt = (
                "Extract skill evidence from this CV. Use ONLY these canonical "
                f"skills: {names}. For each, quote the exact supporting snippet "
                "from the CV and classify evidence_kind as mention, project, "
                "role or course. Reply JSON only: "
                '{"evidence":[{"skill":"Python","snippet":"...","evidence_kind":"project","confidence":0.8}]}\n\n'
                + text[:8000]
            )
            response = llm.invoke([
                SystemMessage(content="You extract structured skill evidence. JSON only."),
                HumanMessage(content=prompt),
            ])
            data = json.loads(response.content)
            results = []
            for item in data.get("evidence", []):
                skill_id = normalize_skill(str(item.get("skill", "")))
                snippet = str(item.get("snippet", "")).strip()
                if not skill_id or not snippet:
                    continue
                idx = text.find(snippet[:80])
                if idx == -1:
                    continue  # unlocatable provenance -> discard
                kind = item.get("evidence_kind")
                if kind not in ("mention", "project", "role", "course"):
                    kind = classify_evidence_kind(snippet)
                results.append(ExtractedEvidence(
                    skill_id=skill_id, snippet=snippet[:300],
                    span_start=idx, span_end=idx + len(snippet[:80]),
                    evidence_kind=kind,
                    confidence=max(0.0, min(1.0, float(item.get("confidence", 0.7)))),
                    method=self.name,
                ))
            return results or self.fallback.extract(text)
        except Exception:
            return self.fallback.extract(text)


def get_extraction_provider(settings: Settings):
    if settings.llm_provider == "keyword":
        return KeywordExtractionProvider()
    if (settings.ai_api_key or settings.openai_api_key) and settings.llm_provider in ("auto", "langchain"):
        return LangChainExtractionProvider(settings)
    return KeywordExtractionProvider()
