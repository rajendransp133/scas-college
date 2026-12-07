"""Transfer certificates: admin + principal only, and every print is logged.

The certificate is typed in and printed client-side; the server's only job is
the `generate-tc` audit entry naming what was issued — and refusing anyone
else, since a TC is an official document of the college.
"""

from __future__ import annotations

import httpx
import pytest


@pytest.mark.asyncio
async def test_admin_and_principal_log_tc(
    client: httpx.AsyncClient, admin_headers, user_factory, login_as
):
    r = await client.post(
        "/tc/log",
        json={"tcNo": "8839", "regNo": "P22115103", "studentName": "NEELA. K"},
        headers=admin_headers,
    )
    assert r.status_code == 204, r.text

    principal = await user_factory("principal")
    p_headers = await login_as(client, principal["email"], "pass1234")
    # Every field may be blank.
    r = await client.post("/tc/log", json={"tcNo": "", "regNo": None}, headers=p_headers)
    assert r.status_code == 204, r.text

    r = await client.get("/audit", params={"action": "generate-tc"}, headers=admin_headers)
    assert r.status_code == 200, r.text
    items = r.json()["items"]
    assert len(items) == 2
    notes = " | ".join(i["note"] for i in items)
    assert "8839" in notes and "P22115103" in notes and "NEELA. K" in notes


@pytest.mark.asyncio
@pytest.mark.parametrize("role", ["teacher", "hod", "attendance-manager"])
async def test_other_roles_cannot_log_tc(
    client: httpx.AsyncClient, user_factory, login_as, role
):
    user = await user_factory(role)
    headers = await login_as(client, user["email"], "pass1234")
    r = await client.post("/tc/log", json={"tcNo": "1"}, headers=headers)
    assert r.status_code == 403, r.text
