"""Genius 0.3.x adapter: live monitored target, never fuzzy names."""
from homeassistant.helpers import entity_platform,entity_registry as er
from homeassistant.loader import async_get_integration, IntegrationNotFound

def association(hass,player,override=None):
    registry=er.async_get(hass)
    sensors={e.id:e for e in registry.entities.values() if e.platform=="genius_lyrics" and e.entity_id.startswith("sensor.") and not e.disabled_by}
    if override:
        return sensors.get(override), "manual" if override in sensors else "unmatched"
    matches=[]
    # Upstream GeniusLyricsSensor explicitly stores the entity it subscribes to.
    # If an upstream version changes this contract, fail closed to manual mapping.
    for platform in entity_platform.async_get_platforms(hass,"genius_lyrics"):
        for sensor in platform.entities.values():
            if getattr(sensor,"_media_player_id",None)!=player["entity"]:continue
            reg=registry.async_get(sensor.entity_id)
            if reg and reg.id in sensors:matches.append(reg)
    return (matches[0],"automatic") if len(matches)==1 else (None,"ambiguous" if matches else "unmatched")

async def status(hass,player,override):
    try:await async_get_integration(hass,"genius_lyrics")
    except IntegrationNotFound:return None,"absent"
    if not hass.config_entries.async_entries("genius_lyrics") or not hass.services.has_service("genius_lyrics","search_lyrics"):return None,"unconfigured"
    return association(hass,player,override)
