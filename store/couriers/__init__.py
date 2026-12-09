from .base import BaseCourierAdapter
from .tcs import TCSAdapter
from .leopards import LeopardsAdapter
from .trax import TraxAdapter
from .postex import PostExAdapter


class ManualCourierAdapter(BaseCourierAdapter):
    provider_slug = 'manual'
    display_name = 'Manual / Other Courier'


COURIER_ADAPTERS: dict[str, BaseCourierAdapter] = {
    'tcs': TCSAdapter(),
    'leopards': LeopardsAdapter(),
    'trax': TraxAdapter(),
    'postex': PostExAdapter(),
    'manual': ManualCourierAdapter(),
}


def get_courier_adapter(provider_slug: str) -> BaseCourierAdapter:
    slug = (provider_slug or 'manual').strip().lower()
    return COURIER_ADAPTERS.get(slug, COURIER_ADAPTERS['manual'])
