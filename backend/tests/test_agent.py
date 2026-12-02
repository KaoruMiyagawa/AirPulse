import json

import httpx
import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr

from backend.main import create_app


@pytest.mark.parametrize(("provider", "url"), [
    ("deepseek", "https://api.deepseek.com/chat/completions"),
    ("gemini", "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"),
])
def test_agent_uses_byok_validates_intent_and_sends_only_statistics_for_advice(settings, flight, provider, url):
    settings = settings.model_copy(update={"llm_provider": provider, "llm_model": "test-model",
                                           "llm_api_key": SecretStr("server-key")})

    def llm(request):
        assert str(request.url) == url
        body = json.loads(request.content)
        assert body["model"] == "test-model"
        user = body["messages"][1]["content"]
        if "response_format" in body:
            if user == "没有日期":
                assert request.headers["Authorization"] == "Bearer server-key"
                result = json.dumps({"missing_fields": ["date"]})
            elif user == "invalid reply":
                result = "{}"
            else:
                assert request.headers["Authorization"] == "Bearer client-key"
                assert body["response_format"] == {"type": "json_object"}
                result = json.dumps({"query": flight, "target_price": 950})
        else:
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
        parsed = client.post(path, headers={"X-LLM-API-Key": "client-key"}, json={"prompt": "低于950元提醒我"})
        assert parsed.status_code == 200
        assert parsed.json()["target_price"] == "950"
        watch = client.post("/api/v1/watches", json=parsed.json()).json()
        advice_path = f"/api/v1/watches/{watch['id']}/advice"
        assert client.get(advice_path).status_code == 409
        assert client.post("/api/v1/watches/scan").status_code == 200
        assert client.get(advice_path).json()["advice"] == "目前样本较少，可继续观察。"


def test_agent_without_key_is_explicit_and_does_not_stop_search(settings, flight):
    with TestClient(create_app(settings)) as client:
        assert client.post("/api/v1/agent/parse", json={"prompt": "帮我监控机票"}).status_code == 503
        assert client.get("/api/v1/search", params=flight).status_code == 200
