"""Transfer Certificate (TC) generation log.

The certificate itself is laid out and printed in the browser (`/tc` page):
every field is typed in by the office per certificate — nothing is read from
the student record, and nothing about the certificate is stored in its own
table. What the server keeps is the *fact* of issue: one `generate-tc` audit
entry per print, naming the TC number, register number and student, so the
admin's audit log answers "who issued which TC, and when?".

Admin + principal only (`manage_academics`, held by exactly those two roles).
"""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, status
from pydantic import Field, field_validator
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from deps import require_capability
from enums.AuditAction import AuditActionEnum
from models import User
from schemas.base import CamelModel
from services.audit import make_audit
from services.util import commit_or_raise

router = APIRouter(prefix="/tc", tags=["tc"])
_tc = require_capability("manage_academics")


class TcLogPayload(CamelModel):
    """Only what identifies the certificate goes in the log — never the date
    of birth, guardian or other personal fields printed on it."""

    tc_no: Optional[str] = Field(default=None, max_length=50)
    reg_no: Optional[str] = Field(default=None, max_length=50)
    student_name: Optional[str] = Field(default=None, max_length=200)

    @field_validator("tc_no", "reg_no", "student_name", mode="before")
    @classmethod
    def _blank_is_none(cls, v):
        if isinstance(v, str):
            v = v.strip()
            return v or None
        return v


@router.post("/log", status_code=status.HTTP_204_NO_CONTENT)
async def log_tc(
    data: TcLogPayload,
    db: AsyncSession = Depends(get_db),
    actor: User = Depends(_tc),
) -> None:
    parts = [
        f"TC No. {data.tc_no or '—'}",
        f"Reg. No. {data.reg_no or '—'}",
        data.student_name or "(no name)",
    ]
    db.add(make_audit(actor.id, AuditActionEnum.GENERATE_TC, note=" · ".join(parts)))
    await commit_or_raise(db)
