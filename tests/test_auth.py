USER = {
    "full_name": "Test User",
    "email": "test@example.com",
    "password": "password123",
}


def register(client, **overrides):
    return client.post("/auth/register", json={**USER, **overrides})


def login(client, email=USER["email"], password=USER["password"]):
    # OAuth2PasswordRequestForm expects form data with "username", not JSON.
    return client.post("/auth/login", data={"username": email, "password": password})


def test_register_success(client):
    response = register(client)

    assert response.status_code == 201
    body = response.json()
    assert body["email"] == USER["email"]
    assert body["full_name"] == USER["full_name"]
    assert "id" in body
    assert "created_at" in body
    assert "password" not in body
    assert "hashed_password" not in body


def test_register_duplicate_email(client):
    register(client) #first register

    response = register(client) #second resgiser

    assert response.status_code == 409


def test_register_short_password(client):
    response = register(client, password="short")

    assert response.status_code == 422


def test_register_whitespace_only_full_name(client):
    response = register(client, full_name="   ")

    assert response.status_code == 422


def test_register_strips_full_name(client):
    response = register(client, full_name="  Test User  ")

    assert response.status_code == 201
    assert response.json()["full_name"] == "Test User"


def test_register_password_edge_spaces_kept(client):
    register(client, password="  password123  ")

    assert login(client, password="  password123  ").status_code == 200


def test_login_success(client):
    register(client)

    response = login(client)

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]


def test_login_wrong_password(client):
    register(client)

    response = login(client, password="wrongpassword")

    assert response.status_code == 401


def test_login_unknown_email(client):
    response = login(client, email="nobody@example.com")

    assert response.status_code == 401
