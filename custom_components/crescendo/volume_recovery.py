"""Explicit owner-requested recovery of Alexa Media Player's missing volume.

The integration may restore an unknown volume to 50%. Never call this from
background discovery. No speculative volume_set or playback commands.
"""
import asyncio
import time


def alexa_recovery_eligible(player, state):
    return (player.get("platform") == "alexa_media"
            and player.get("volume_status") in ("unknown", "last-known")
            and "mute" in player.get("caps", ())
            and "volume" in player.get("caps", ())
            and state is not None
            and state.state not in ("unavailable", "unknown")
            and state.attributes.get("volume_level") is None
            and state.attributes.get("is_volume_muted") is False)


def throttled(error):
    return any(x in str(error).lower() for x in ("throttl", "rate limit", "429"))


async def recover_alexa_volume(read_state, set_mute, reported_volume, *, wait=4):
    """Return a status; require a fresh HA report of unmute + valid volume.
    
    A submitted action confirms neither device execution nor an actual reading.
    Recheck eligibility immediately before calling this routine. If mute was
    accepted (or observed despite an exception), always attempt unmute.
    """
    before = read_state()
    async def observed(predicate, timeout):
        end = time.monotonic() + timeout
        while True:
            state = read_state()
            if state and state.last_reported > before.last_reported and predicate(state):
                return state
            if time.monotonic() >= end:
                return None
            await asyncio.sleep(.1)

    mute_error = None
    try:
        await asyncio.wait_for(set_mute(True), 10)
    except Exception as err:
        mute_error = err
        state = read_state()
        if not state or state.attributes.get("is_volume_muted") is not True:
            return "rate-limited" if throttled(err) else "failed"
    # Await completed service and, where available, its HA state report.
    await observed(lambda s: s.attributes.get("is_volume_muted") is True, min(wait, 2))
    unmute_error = None
    for attempt in range(2):
        try:
            await asyncio.wait_for(set_mute(False), 10)
            unmute_error = None
            break
        except Exception as err:
            unmute_error = err
            if throttled(err) or attempt:
                break
            await asyncio.sleep(.3)
    result = await observed(lambda s: s.attributes.get("is_volume_muted") is False
                            and reported_volume(s.attributes) is not None, wait)
    if result:
        return "reported"
    state = read_state()
    if unmute_error or not state or state.attributes.get("is_volume_muted") is not False:
        return "unmute-unconfirmed"
    return "unknown" if reported_volume(state.attributes) is None else "unconfirmed"
