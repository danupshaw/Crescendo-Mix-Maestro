"""Music Assistant queue and existing favorites adapter.

Use HA actions first, use the installed MA SDK only for its native move operation.
No new authentication, transport, or universal queue is created.
"""
from .model import clean

DOMAIN = "music_assistant"
FAVORITE_TYPES = ("playlist", "radio", "album", "track")

def queue_details(response, entity):
    details = response.get(entity, response) if isinstance(response, dict) else {}
    if not isinstance(details, dict):
        raise ValueError("No accessible queue")
    items = details.get("queue_items", details.get("items", []))
    if not isinstance(items, list):
        items = []
    return {
        "queue_id": clean(details.get("queue_id"), 512),
        "items": [
            {"id": clean(x.get("queue_item_id"), 512),
             "name": clean(x.get("name") or (x.get("media_item") or {}).get("name")) or "Queue item"}
            for x in items if isinstance(x, dict)
        ],
        "current_id": clean((details.get("current_item") or {}).get("queue_item_id"), 512),
        "total": details.get("items") if type(details.get("items")) is int else None,
    }

def favorite_items(response):
    if not isinstance(response, dict):
        return []
    items = response.get("items", [])
    return [{"uri": clean(x.get("uri"), 2048), "name": clean(x.get("name"))}
            for x in items if isinstance(x, dict) and clean(x.get("uri"), 2048)]

class MusicAssistantAdapter:
    def __init__(self, hass):
        self.hass = hass

    def available(self, player):
        return player["platform"] == DOMAIN and self.hass.services.has_service(DOMAIN, "get_queue")

    def _entry(self, player):
        from homeassistant.helpers import entity_registry
        entity = entity_registry.async_get(self.hass).async_get(player["entity"])
        if not entity or entity.id != player["id"] or entity.platform != DOMAIN or not entity.config_entry_id:
            raise ValueError("Music Assistant player identity has changed")
        entry = self.hass.config_entries.async_get_entry(entity.config_entry_id)
        if not entry or entry.domain != DOMAIN:
            raise ValueError("Music Assistant is unavailable")
        return entry

    def move_api(self, player):
        try:
            entry = self._entry(player)
            from homeassistant.components.music_assistant.helpers import user_from_context
            move = entry.runtime_data.mass.player_queues.move_item
            if callable(move):
                return move, user_from_context
        except (ImportError, AttributeError, ValueError):
            pass
        return None

    async def queue(self, player, context, offset=0):
        if not self.available(player):
            raise ValueError("Queue unavailable")
        if type(offset) is not int or not 0 <= offset <= 100000:
            raise ValueError("Invalid queue offset")
        response = await self.hass.services.async_call(
            DOMAIN, "get_queue", {"entity_id": player["entity"], "limit": 100, "offset": offset},
            blocking=True, return_response=True, context=context)
        q = queue_details(response, player["entity"])
        q["offset"] = offset
        q["actions"] = [action for action, service in (("play", "play_queue_item"), ("remove", "remove_queue_item"))
                        if self.hass.services.has_service(DOMAIN, service)]
        if self.move_api(player):
            q["actions"].append("move")
        return q

    async def edit(self, player, payload, context):
        current = await self.queue(player, context, payload.get("offset", 0))
        item, action = payload.get("item"), payload.get("action")
        if not item or not current["queue_id"] or current["queue_id"] != payload.get("queue_id"):
            raise ValueError("Queue changed; reload before editing")
        if item not in {x["id"] for x in current["items"]}:
            raise ValueError("Queue item changed; reload before editing")
        if action not in current["actions"]:
            raise ValueError("Queue action unavailable")
        if action == "move":
            shift = payload.get("shift")
            if type(shift) is not int or shift not in (-1, 1):
                raise ValueError("Invalid queue movement")
            if item == current["current_id"]:
                raise ValueError("Cannot reorder the currently playing item")
            move, user_from_context = self.move_api(player)
            await move(current["queue_id"], item, shift, user=user_from_context(context))
        else:
            if action == "remove" and item == current["current_id"]:
                raise ValueError("Cannot remove the currently playing item")
            await self.hass.services.async_call(DOMAIN, {"play":"play_queue_item","remove":"remove_queue_item"}[action],
                {"entity_id":player["entity"], "queue_item_id":item}, blocking=True, context=context)
        return {"submitted": True}

    async def favorites(self, player, kind, context, offset=0):
        if player["platform"] != DOMAIN or kind not in FAVORITE_TYPES or not self.hass.services.has_service(DOMAIN,"get_library"):
            raise ValueError("Favorites unavailable for this player")
        if type(offset) is not int or not 0 <= offset <= 100000:
            raise ValueError("Invalid favorites offset")
        response = await self.hass.services.async_call(DOMAIN,"get_library",{
            "config_entry_id":self._entry(player).entry_id, "media_type":kind, "favorite":True,
            "limit":100, "offset":offset}, blocking=True, return_response=True, context=context)
        return favorite_items(response)

    async def play_favorite(self, player, favorite, context):
        # A saved reference must still exist in the provider's favorites, not a user-supplied URL.
        for offset in range(0, 10000, 100):
            items = await self.favorites(player, favorite["kind"], context, offset)
            if any(item["uri"] == favorite["uri"] for item in items):
                await self.hass.services.async_call(DOMAIN,"play_media",{
                    "entity_id":player["entity"],"media_id":favorite["uri"],"media_type":favorite["kind"],"enqueue":"replace"},
                    blocking=True,context=context)
                return
            if len(items) < 100: break
        raise ValueError("Saved favorite is no longer available")
