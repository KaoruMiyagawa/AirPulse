import httpx

from .models import PricePattern, Watch
from .upstream import UpstreamError, upstream

EXPO_URL = "https://exp.host/--/api/v2/push/send"


class DeviceNotRegistered(UpstreamError):
    pass


class ExpoPush:
    def __init__(self, client: httpx.AsyncClient, access_token: str | None):
        self.client = client
        self.headers = {"Authorization": f"Bearer {access_token}"} if access_token else {}

    async def send(self, token: str, watch: Watch, pattern: PricePattern) -> str:
        route = f"{watch.query.origin} → {watch.query.destination}"
        with upstream("Expo Push"):
            response = await self.client.post(EXPO_URL, headers=self.headers, json={
                "to": token,
                "title": "AirPulse 低价提醒",
                "body": f"{route} · {watch.query.date} · 含税 ¥{pattern.current_total_price:.2f}",
                "data": {"watch_id": str(watch.id), "reasons": pattern.reasons},
                "channelId": "price-alerts",
                "sound": "default",
            })
            body = response.raise_for_status().json()
            ticket = body["data"]
            if ticket["status"] == "ok":
                return ticket["id"]
            code = ticket.get("details", {}).get("error", "UnknownError")
            if code == "DeviceNotRegistered":
                raise DeviceNotRegistered("Expo Push rejected the device token (DeviceNotRegistered)")
            raise UpstreamError(f"Expo Push rejected the notification ({code})")
