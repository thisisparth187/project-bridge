"""External data ingestion interfaces (Milestone 2+).

GitHub REST and LinkedIn export ingestion plug in here. Both require the
user's explicit consent flag; proficiency is never claimed from repository
languages or profile mentions alone — external signals become Evidence rows
assessed by the same evidence rules as CVs.
"""
from dataclasses import dataclass


@dataclass
class ExternalIngestionRequest:
    user_id: int
    source: str  # github | linkedin_export
    consent: bool


class ConsentRequiredError(PermissionError):
    pass


def require_consent(request: ExternalIngestionRequest) -> None:
    if not request.consent:
        raise ConsentRequiredError(
            "External profile ingestion requires explicit user consent."
        )
