"""Single instance configuration flow. Discovery and settings are handled in Crescendo."""
from homeassistant import config_entries

class CrescendoConfigFlow(config_entries.ConfigFlow, domain="crescendo"):
    VERSION=1
    async def async_step_user(self,user_input=None):
        await self.async_set_unique_id("crescendo")
        self._abort_if_unique_id_configured()
        if user_input is not None:
            return self.async_create_entry(title="Crescendo",data={})
        return self.async_show_form(step_id="user")
