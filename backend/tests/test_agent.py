import json
from uuid import uuid4

import httpx
import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr

from backend.main import create_app


@pytest.mark.parametrize(("provider", "url"), [
    ("deepseek", "https://api.deepseek.com/chat/completions"),
    ("gemini", "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"),
])
def test_agent_uses_server_key_caches_advice_and_sends_only_statistics(settings, flight, provider, url):
    settings = settings.model_copy(update={"llm_provider": provider, "llm_model": "test-model",
                                           "llm_api_key": SecretStr("server-key")})
    advice_calls = 0

    def llm(request):
        nonlocal advice_calls
        assert str(request.url) == url
        assert request.headers["Authorization"] == "Bearer server-key"
        body = json.loads(request.content)
        assert body["model"] == "test-model"
        user = body["messages"][1]["content"]
        if "response_format" in body:
            if user == "没有日期":
                result = json.dumps({"missing_fields": ["date"]})
            elif user == "invalid reply":
                result = "{}"
            else:
                assert body["response_format"] == {"type": "json_object"}
                result = json.dumps({"query": flight, "target_price": 950})
        else:
            advice_calls += 1
            stats = json.loads(user)
            assert "historical_low" in stats and "query" not in stats
            assert stats["prior_30d_samples"] == 0
            result = "目前样本较少，可继续观察。"
        return httpx.Response(200, json={"choices": [{"message": {"content": result}}]})

    with TestClient(create_app(settings, transport=httpx.MockTransport(llm))) as client:
        path = "/api/v1/agent/parse"
        assert client.post(path, json={"prompt": "没有日期"}).json() == {"missing_fields": ["date"]}
        invalid = client.post(path, json={"prompt": "invalid reply"})
        assert invalid.status_code == 502
        # Client-supplied X-LLM-API-Key header must be ignored in favor of server-key
        parsed = client.post(path, headers={"X-LLM-API-Key": "client-key"}, json={"prompt": "低于950元提醒我"})
        assert parsed.status_code == 200
        assert parsed.json()["target_price"] == "950"
        watch = client.post("/api/v1/watches", json=parsed.json()).json()
        advice_path = f"/api/v1/watches/{watch['id']}/advice"
        assert client.get(advice_path).status_code == 409
        assert client.post("/api/v1/watches/scan").status_code == 200
        assert client.get(advice_path).json()["advice"] == "目前样本较少，可继续观察。"
        # Second call with unchanged snapshots hits cache without calling LLM again
        assert client.get(advice_path).json()["advice"] == "目前样本较少，可继续观察。"
        assert advice_calls == 1


def test_agent_without_key_falls_back_for_advice_and_does_not_stop_search(settings, flight):
    with TestClient(create_app(settings)) as client:
        assert client.post("/api/v1/agent/parse", json={"prompt": "帮我监控机票"}).status_code == 503
        assert client.get("/api/v1/search", params=flight).status_code == 200
        watch = client.post("/api/v1/watches", json={"query": flight, "target_price": 950}).json()
        assert client.post("/api/v1/watches/scan").status_code == 200
        advice_res = client.get(f"/api/v1/watches/{watch['id']}/advice")
        assert advice_res.status_code == 200
        assert "当前含税总价" in advice_res.json()["advice"]


def test_advice_falls_back_when_llm_upstream_fails(settings, flight):
    settings = settings.model_copy(update={"llm_provider": "deepseek", "llm_model": "test-model",
                                           "llm_api_key": SecretStr("server-key")})

    def failing_llm(request):
        return httpx.Response(500, json={"error": "boom"})

    with TestClient(create_app(settings, transport=httpx.MockTransport(failing_llm))) as client:
        watch = client.post("/api/v1/watches", json={"query": flight, "target_price": 950}).json()
        assert client.post("/api/v1/watches/scan").status_code == 200
        advice_res = client.get(f"/api/v1/watches/{watch['id']}/advice")
        assert advice_res.status_code == 200
        assert "当前含税总价" in advice_res.json()["advice"]


def test_agent_rate_limit_enforced_per_device(settings):
    settings = settings.model_copy(update={
        "llm_provider": "deepseek",
        "llm_model": "test-model",
        "llm_api_key": SecretStr("server-key"),
        "agent_rate_limit_per_minute": 2,
        "agent_rate_limit_per_day": 10,
    })

    def llm(request):
        return httpx.Response(200, json={"choices": [{"message": {"content": json.dumps({"missing_fields": ["date"]})}}]})

    dev_a = {"X-Device-Id": str(uuid4())}
    dev_b = {"X-Device-Id": str(uuid4())}
    with TestClient(create_app(settings, transport=httpx.MockTransport(llm))) as client:
        path = "/api/v1/agent/parse"
        assert client.post(path, headers=dev_a, json={"prompt": "去北京"}).status_code == 200
        assert client.post(path, headers=dev_a, json={"prompt": "去北京"}).status_code == 200
        assert client.post(path, headers=dev_a, json={"prompt": "去北京"}).status_code == 429
        # Another device is not blocked by dev_a's quota
        assert client.post(path, headers=dev_b, json={"prompt": "去北京"}).status_code == 200
