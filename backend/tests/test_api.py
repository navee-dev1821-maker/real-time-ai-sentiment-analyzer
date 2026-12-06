def test_health_and_settings(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["project_code"] == "CS-B-G11"

    status_res = client.get("/api/settings/status")
    assert status_res.status_code == 200
    assert "live_sources" in status_res.json()


def test_auth_register_login_and_me(client):
    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Naveenkumar S",
            "email": "naveen@csbg11.dev",
            "password": "securepassword123",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "naveen@csbg11.dev"


def test_analyze_text_history_summary_and_pdf(client):
    resp = client.post(
        "/api/analyze/text",
        json={"text": "We achieved an awesome and brilliant milestone!", "source": "pytest"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["predicted_sentiment"] == "Positive"
    record_id = data["id"]

    summary = client.get("/api/analytics/summary")
    assert summary.status_code == 200
    assert summary.json()["total_analyzed"] >= 1

    history = client.get("/api/history?sentiment=Positive")
    assert history.status_code == 200
    assert any(item["id"] == record_id for item in history.json()["items"])

    pdf = client.get("/api/reports/pdf")
    assert pdf.status_code == 200
    assert pdf.headers["content-type"] == "application/pdf"
    assert pdf.content[:4] == b"%PDF"


def test_csv_upload_and_demo_live(client):
    csv_bytes = b"text,author\nI love this fast dashboard,user1\nWorst crash ever,user2\n"
    res = client.post(
        "/api/analyze/csv",
        files={"file": ("test.csv", csv_bytes, "text/csv")},
        data={"text_column": "text"},
    )
    assert res.status_code == 200
    assert res.json()["processed_rows"] == 2

    live_demo = client.post(
        "/api/analyze/live",
        json={"source_type": "demo", "query_or_url": "demo", "limit": 3},
    )
    assert live_demo.status_code == 200
    assert live_demo.json()["is_demo"] is True
    assert live_demo.json()["fetched_count"] == 3


def test_websocket_connection(client):
    with client.websocket_connect("/ws/sentiment") as ws:
        greeting = ws.receive_json()
        assert greeting["event"] == "connected"
        ws.send_text("ping")
        pong = ws.receive_json()
        assert pong["event"] == "pong"
