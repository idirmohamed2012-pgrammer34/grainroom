# -*- coding: utf-8 -*-
"""Loads per-language tool translations. Each i18n_tools_<lang>.py exposes tool(t) -> dict | None
(name, title, desc, h1, lead, steps, faqs). A tool without a translation is simply not built in that language."""
import importlib
_MODS = {}
for _l in ('fr', 'ar'):
    try: _MODS[_l] = importlib.import_module('i18n_tools_' + _l)
    except ImportError: _MODS[_l] = None

def get(lang, t):
    m = _MODS.get(lang)
    return m.tool(t) if m else None
