"""Gently Yonder MCP server: checked travel rules for AI assistants (free, CC BY 4.0 data).

Gives an assistant read-only tools over Gently Yonder's open data: dated travel rule changes (taxes, fees, entry rules),
rule tables (tourist taxes and VAT on stays, duty-free allowances, driving, pet entry, digital nomad / working holiday / student visas, short-term rental
rules by city, park and site reservations, rail passes) and every checked fact for a place. Each answer carries the
official source and the date it was checked. Data: https://gentlyyonder.com/developers.html

Install:  pip install "mcp[cli]"
Run:      python gentlyyonder_mcp.py            (stdio)
Claude Desktop config:  {"mcpServers": {"gentlyyonder": {"command": "python", "args": ["/path/to/gentlyyonder_mcp.py"]}}}
"""
from __future__ import annotations

import json
import urllib.parse
import urllib.request

from mcp.server.fastmcp import FastMCP

API = "https://gentlyyonder.com/api/v1/"
TOPICS = {"customs": "duty-free allowances", "driving": "driving a hire car", "pets": "pet entry rules",
          "visa-long": "nomad, working holiday and student visas", "str": "short-term rental rules by city", "railpass": "rail passes", "reserve": "park and site reservations", "tax": "tourist taxes and VAT on stays"}
mcp = FastMCP("gentlyyonder")


def _get(path: str) -> dict:
    req = urllib.request.Request(API + path, headers={"User-Agent": "gentlyyonder-mcp/1.0"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.loads(r.read().decode("utf-8"))


def _fmt(f: dict) -> str:
    src = (f.get("sources") or [{}])[0].get("url", "")
    return f"- {f['claim']} (official source: {src}; checked {f.get('checked', '')})"


@mcp.tool()
def rule_changes(place: str = "") -> str:
    """Dated changes to travel taxes, fees and entry rules. place: a city or country (empty = all upcoming)."""
    rows = _get("changes.json")["changes"]
    q = place.lower().strip()
    rows = [c for c in rows if not q or q in c["place"].lower() or q == c.get("country", "").lower()]
    if not rows:
        return f"No dated changes on the Gently Yonder tracker for {place or 'any place'}."
    return "\n".join(f"- {c['when']} · {c['place']}: {c['change']} ({c['status']}; source: {c['source']}; checked {c['checked']})"
                     for c in rows) + "\nSource: Gently Yonder travel changes tracker, https://gentlyyonder.com/travel-changes.html (CC BY 4.0)"


@mcp.tool()
def travel_rules(topic: str, place: str = "") -> str:
    """Checked rules for one table. topic: customs | driving | pets | visa-long | str | railpass | reserve | tax. place: a country (for str, a city; for tax, a country or city)."""
    if topic not in TOPICS:
        return "Unknown topic. Use one of: " + ", ".join(TOPICS)
    facts = _get(f"topics/{urllib.parse.quote(topic)}.json")["facts"]
    q = place.lower().strip()

    def where(f: dict) -> str:
        if topic in ("str", "tax"):
            seg = f["id"].split(".")[1].replace("-", " ") if f["id"].count(".") > 1 else ""
            return f"{f.get('city') or seg} {f['place']}".lower()
        return f["place"].lower()

    rows = [f for f in facts if not q or where(f) == q or q in where(f)]
    if not rows:
        return f"No checked {TOPICS[topic]} for {place} yet."
    return "\n".join(_fmt(f) for f in rows[:40]) + "\nSource: Gently Yonder open data (CC BY 4.0). Confirm with the official source before relying on it."


@mcp.tool()
def place_facts(place: str) -> str:
    """Every checked fact Gently Yonder holds for a country or city (taxes, fares, transport, entry, prices, hours)."""
    idx = _get("index.json")["endpoints"]["places"]
    key = next((k for k in idx if k.lower() == place.lower().strip()), None)
    if not key:
        return "Not covered. Places: " + ", ".join(sorted(idx))
    facts = _get(idx[key].replace(API, ""))["facts"]
    return "\n".join(_fmt(f) for f in facts[:60]) + f"\n({len(facts)} facts; full list {idx[key]})"


if __name__ == "__main__":
    mcp.run()
