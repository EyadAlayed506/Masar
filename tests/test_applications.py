from datetime import datetime

from sqlmodel import Session, select

from src.applications.models import Application
from src.auth.models import User
from tests.conftest import engine

URL = "/applications/"


# ---------- helpers ----------

def auth_headers(client, email="user@example.com"):
    # Register + log in a user, and return the header that proves who they are.
    client.post(
        "/auth/register",
        json={"full_name": "Test User", "email": email, "password": "password123"},
    )
    response = client.post("/auth/login", data={"username": email, "password": "password123"})
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def create_application(client, headers, **fields):
    body = {"company_name": "Acme", "position": "Backend Intern", **fields}
    response = client.post(URL, json=body, headers=headers)
    assert response.status_code == 201
    return response.json()


# ---------- create ----------

def test_create_application(client):
    headers = auth_headers(client)

    response = client.post(
        URL,
        json={
            "company_name": "Acme",
            "position": "Backend Intern",
            "employment_type": "internship",
            "work_mode": "remote",
        },
        headers=headers,
    )

    assert response.status_code == 201
    body = response.json()
    assert body["id"] is not None
    assert body["company_name"] == "Acme"
    assert body["position"] == "Backend Intern"
    assert body["employment_type"] == "internship"
    assert body["work_mode"] == "remote"
    assert body["applied_at"] is None
    assert body["status_updated_at"] is not None
    assert "user_id" not in body


def test_create_defaults_status_to_applied(client):
    headers = auth_headers(client)

    body = create_application(client, headers)

    assert body["status"] == "applied"


def test_create_with_status(client):
    headers = auth_headers(client)

    body = create_application(client, headers, status="interview")

    assert body["status"] == "interview"


def test_create_trims_strings(client):
    headers = auth_headers(client)

    body = create_application(client, headers, company_name="  Acme  ")

    assert body["company_name"] == "Acme"


def test_create_missing_required_field(client):
    headers = auth_headers(client)

    response = client.post(URL, json={"position": "Backend Intern"}, headers=headers)

    assert response.status_code == 422


def test_create_whitespace_only_company(client):
    headers = auth_headers(client)

    response = client.post(URL, json={"company_name": "   ", "position": "Dev"}, headers=headers)

    assert response.status_code == 422


def test_create_invalid_enum(client):
    headers = auth_headers(client)

    response = client.post(
        URL, json={"company_name": "Acme", "position": "Dev", "status": "hired"}, headers=headers
    )

    assert response.status_code == 422


# ---------- authentication ----------

def test_requests_without_token_get_401(client):
    assert client.post(URL, json={"company_name": "Acme", "position": "Dev"}).status_code == 401
    assert client.get(URL).status_code == 401
    assert client.get(f"{URL}1").status_code == 401
    assert client.patch(f"{URL}1", json={"status": "offer"}).status_code == 401
    assert client.delete(f"{URL}1").status_code == 401


def test_invalid_token_gets_401(client):
    headers = {"Authorization": "Bearer not-a-real-token"}

    response = client.get(URL, headers=headers)

    assert response.status_code == 401


# ---------- list ----------

def test_list_only_returns_own_applications(client):
    alice = auth_headers(client, "alice@example.com")
    bob = auth_headers(client, "bob@example.com")
    create_application(client, alice, company_name="Alice Co")
    create_application(client, bob, company_name="Bob Co")

    response = client.get(URL, headers=alice)

    assert response.status_code == 200
    names = [app["company_name"] for app in response.json()]
    assert names == ["Alice Co"]


def test_list_filter_by_status(client):
    headers = auth_headers(client)
    create_application(client, headers, company_name="A", status="applied")
    create_application(client, headers, company_name="B", status="interview")

    response = client.get(URL, params={"status": "interview"}, headers=headers)

    assert response.status_code == 200
    assert [app["company_name"] for app in response.json()] == ["B"]


def test_list_filter_by_company_is_partial_and_case_insensitive(client):
    headers = auth_headers(client)
    create_application(client, headers, company_name="Google")
    create_application(client, headers, company_name="Microsoft")

    response = client.get(URL, params={"company": "OOG"}, headers=headers)

    assert response.status_code == 200
    assert [app["company_name"] for app in response.json()] == ["Google"]


def test_list_invalid_status_filter(client):
    headers = auth_headers(client)

    response = client.get(URL, params={"status": "hired"}, headers=headers)

    assert response.status_code == 422


def test_list_sorted_by_status_updated_at_newest_first(client):
    headers = auth_headers(client)
    first = create_application(client, headers, company_name="First")
    create_application(client, headers, company_name="Second")
    create_application(client, headers, company_name="Third")

    # Newest first: Third, Second, First.
    names = [app["company_name"] for app in client.get(URL, headers=headers).json()]
    assert names == ["Third", "Second", "First"]

    # Changing First's status makes it the most recently updated.
    client.patch(f"{URL}{first['id']}", json={"status": "interview"}, headers=headers)

    names = [app["company_name"] for app in client.get(URL, headers=headers).json()]
    assert names == ["First", "Third", "Second"]


# ---------- get one ----------

def test_get_application(client):
    headers = auth_headers(client)
    created = create_application(client, headers)

    response = client.get(f"{URL}{created['id']}", headers=headers)

    assert response.status_code == 200
    assert response.json() == created


def test_get_missing_application_404(client):
    headers = auth_headers(client)

    response = client.get(f"{URL}9999", headers=headers)

    assert response.status_code == 404


# ---------- another user's application ----------

def test_other_users_application_returns_404(client):
    alice = auth_headers(client, "alice@example.com")
    bob = auth_headers(client, "bob@example.com")
    alice_app = create_application(client, alice)
    url = f"{URL}{alice_app['id']}"

    assert client.get(url, headers=bob).status_code == 404
    assert client.patch(url, json={"status": "offer"}, headers=bob).status_code == 404
    assert client.delete(url, headers=bob).status_code == 404

    # Bob's attempts changed nothing.
    response = client.get(url, headers=alice)
    assert response.status_code == 200
    assert response.json()["status"] == "applied"


# ---------- patch ----------

def test_patch_only_changes_sent_fields(client):
    headers = auth_headers(client)
    created = create_application(client, headers, work_mode="remote")

    response = client.patch(f"{URL}{created['id']}", json={"position": "Senior Dev"}, headers=headers)

    assert response.status_code == 200
    body = response.json()
    assert body["position"] == "Senior Dev"
    assert body["company_name"] == created["company_name"]
    assert body["work_mode"] == "remote"
    assert body["status"] == "applied"


def test_patch_empty_body_422(client):
    headers = auth_headers(client)
    created = create_application(client, headers)

    response = client.patch(f"{URL}{created['id']}", json={}, headers=headers)

    assert response.status_code == 422


def test_patch_null_required_fields_422(client):
    headers = auth_headers(client)
    created = create_application(client, headers)
    url = f"{URL}{created['id']}"

    for field in ("company_name", "position", "status"):
        response = client.patch(url, json={field: None}, headers=headers)
        assert response.status_code == 422, field


def test_patch_null_optional_fields_allowed(client):
    headers = auth_headers(client)
    created = create_application(
        client, headers,
        employment_type="internship", work_mode="remote", applied_at="2026-11-01T10:00:00Z",
    )

    response = client.patch(
        f"{URL}{created['id']}",
        json={"employment_type": None, "work_mode": None, "applied_at": None},
        headers=headers,
    )

    assert response.status_code == 200
    body = response.json()
    assert body["employment_type"] is None
    assert body["work_mode"] is None
    assert body["applied_at"] is None


def test_patch_status_change_updates_status_updated_at(client):
    headers = auth_headers(client)
    created = create_application(client, headers)

    response = client.patch(f"{URL}{created['id']}", json={"status": "interview"}, headers=headers)

    assert response.status_code == 200
    assert response.json()["status"] == "interview"
    # Compare as datetimes, not strings (string order can be wrong for timestamps).
    before = datetime.fromisoformat(created["status_updated_at"])
    after = datetime.fromisoformat(response.json()["status_updated_at"])
    assert after > before


def test_patch_same_status_keeps_status_updated_at(client):
    headers = auth_headers(client)
    created = create_application(client, headers)

    response = client.patch(f"{URL}{created['id']}", json={"status": "applied"}, headers=headers)

    assert response.status_code == 200
    assert response.json()["status_updated_at"] == created["status_updated_at"]


def test_patch_other_fields_keep_status_updated_at(client):
    headers = auth_headers(client)
    created = create_application(client, headers)

    response = client.patch(f"{URL}{created['id']}", json={"position": "Dev"}, headers=headers)

    assert response.status_code == 200
    assert response.json()["status_updated_at"] == created["status_updated_at"]


# ---------- delete ----------

def test_delete_application(client):
    headers = auth_headers(client)
    created = create_application(client, headers)
    url = f"{URL}{created['id']}"

    response = client.delete(url, headers=headers)

    assert response.status_code == 204
    assert response.content == b""
    assert client.get(url, headers=headers).status_code == 404


def test_delete_missing_application_404(client):
    headers = auth_headers(client)

    response = client.delete(f"{URL}9999", headers=headers)

    assert response.status_code == 404


# ---------- cascade ----------

def test_deleting_user_deletes_their_applications(client):
    headers = auth_headers(client)
    create_application(client, headers, company_name="A")
    create_application(client, headers, company_name="B")

    # There's no delete-user endpoint in V1, so delete the user in the database
    # directly. ON DELETE CASCADE should remove their applications too.
    with Session(engine) as session:
        user = session.exec(select(User).where(User.email == "user@example.com")).one()
        user_id = user.id
        session.delete(user)
        session.commit()

        remaining = session.exec(select(Application).where(Application.user_id == user_id)).all()
        assert remaining == []
