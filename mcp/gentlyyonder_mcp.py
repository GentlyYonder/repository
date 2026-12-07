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
    req = urllib.request.Request(API + path, headers={"User-Agent": "gentlyyonder-mcp/1.1"})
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


@mcp.tool()
def japan_stay_rules(place: str) -> str:
    """Every tax and minpaku (short-term rental) rule that applies where a guest stays in Japan: the place's own, the
    prefecture's or city's around it, and Japan's national ones. place: a city, ward, town or prefecture (e.g. Kyoto,
    Shinjuku, Niseko, Okinawa). Returns a rules file in the Gently Yonder Travel Rules Schema v1 (JSON)."""
    places = _get("jp/index.json")["places"]
    q = place.lower().strip().replace(" city", "").replace(" ward", "").replace(" prefecture", "")
    hit = next((p for p in places if p["place"].lower().split(" (")[0].replace(" city", "").replace(" ward", "")
                .replace(" prefecture", "") == q), None) or next((p for p in places if q and q in p["place"].lower()), None)
    if not hit:
        return "Not covered yet. Places: " + ", ".join(p["place"] for p in places)
    return json.dumps(_get(hit["url"].replace(API, "")), ensure_ascii=False, indent=1)


@mcp.tool()
def rule_records(place: str, topic: str = "") -> str:
    """Travel rules for a country or city as records in the Gently Yonder Travel Rules Schema v1 (JSON), each with its
    official source, verbatim evidence where held and the date checked. topic: tax | entry | customs | driving | pets |
    visa-long | str (empty = all)."""
    req = urllib.request.Request("https://gentlyyonder.com/data/travel-rules-v1.json",
                                 headers={"User-Agent": "gentlyyonder-mcp/1.1"})
    with urllib.request.urlopen(req, timeout=30) as r:
        doc = json.loads(r.read().decode("utf-8"))
    q = place.lower().strip()
    rows = [x for x in doc["rules"] if (not topic or x["topic"] == topic) and q and
            (q == x["jurisdiction"]["name"].lower() or q == (x["jurisdiction"].get("locality") or "").lower()
             or q == x["id"].split(".")[1].replace("-", " "))]
    if not rows:
        return f"No rules held for {place}{' on ' + topic if topic else ''}."
    out = {k: doc[k] for k in ("schema", "version", "publisher", "license")}
    out.update(name=f"Gently Yonder Travel Rules Ledger: {place}", count=len(rows[:40]), rules=rows[:40])
    return json.dumps(out, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    mcp.run()
