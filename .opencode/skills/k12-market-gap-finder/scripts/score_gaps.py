#!/usr/bin/env python3
"""Rank K-12 market gaps with the weighted scoring rubric.

Usage:
    python3 score_gaps.py gaps.json
    python3 score_gaps.py gaps.json --format markdown --out ranking.md
    python3 score_gaps.py gaps.json --format json --out scored.json
    cat gaps.json | python3 score_gaps.py - --format json

Input JSON (see references/scoring-rubric.md):
{
  "scope": "optional context string",
  "gaps": [
    {
      "id": "G1",
      "name": "Short specific gap name",
      "age_band": "High school",
      "confidence": "medium",             // high | medium | low
      "ratings": {                         // each 0-10 (half points allowed)
        "pain_urgency": 8,
        "demand_evidence": 7,
        "white_space": 7.5,
        "buyer_budget": 6,
        "reachability": 6,
        "feasibility_compliance": 6,
        "defensibility": 4,
        "timing": 7
      },
      "risk_penalty": 4,                   // 0-20, subtracted after weighting
      "risk_notes": "optional",
      "notes": "optional"
    }
  ]
}

A top-level list of gaps is also accepted. Standard library only.
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path
from typing import Any

CRITERIA: list[tuple[str, str, float]] = [
    ("pain_urgency", "Pain and urgency", 0.18),
    ("demand_evidence", "Demand evidence", 0.16),
    ("white_space", "White space and supply failure", 0.16),
    ("buyer_budget", "Buyer and budget", 0.14),
    ("reachability", "Reachability and distribution", 0.10),
    ("feasibility_compliance", "Feasibility and compliance", 0.10),
    ("defensibility", "Defensibility and right to win", 0.08),
    ("timing", "Timing", 0.08),
]
WEIGHTS = {key: weight for key, _, weight in CRITERIA}
KEY_SET = set(WEIGHTS)
CONFIDENCE_LEVELS = {"high", "medium", "low"}

assert abs(sum(WEIGHTS.values()) - 1.0) < 1e-9, "Weights must sum to 1.0"


class InputError(ValueError):
    """Raised for malformed scoring input."""


def _is_number(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def _number(value: Any, path: str) -> float:
    if not _is_number(value):
        raise InputError(f"{path} must be a finite number, got {value!r}")
    return float(value)


def _text(value: Any, path: str) -> str:
    if not isinstance(value, str):
        raise InputError(f"{path} must be a string, got {type(value).__name__}")
    return value.strip()


def verdict_for(final_score: float, confidence: str, risk_penalty: float) -> str:
    if final_score >= 60 and confidence == "low":
        verdict = "Hypothesis only — cheap test first"
    elif final_score >= 75:
        verdict = "Priority — validate now"
    elif final_score >= 60:
        verdict = "Promising — validate"
    elif final_score >= 45:
        verdict = "Watchlist — gather evidence"
    else:
        verdict = "Pass — do not pursue now"

    if risk_penalty >= 10:
        verdict += " | HIGH RISK — de-risk before build"
    return verdict


def parse_input(payload: Any) -> tuple[str, list[dict[str, Any]]]:
    if isinstance(payload, list):
        scope = ""
        raw_gaps = payload
    elif isinstance(payload, dict):
        scope = payload.get("scope", "")
        if scope is None:
            scope = ""
        if not isinstance(scope, str):
            raise InputError("scope must be a string")
        raw_gaps = payload.get("gaps")
        if raw_gaps is None:
            raise InputError("Input JSON must contain a 'gaps' list")
        if not isinstance(raw_gaps, list):
            raise InputError("'gaps' must be a list")
    else:
        raise InputError("Input JSON must be an object with 'gaps' or a list of gaps")

    if not raw_gaps:
        raise InputError("'gaps' must contain at least one gap")

    seen_ids: set[str] = set()
    gaps: list[dict[str, Any]] = []

    for index, raw in enumerate(raw_gaps, start=1):
        prefix = f"gaps[{index}]"
        if not isinstance(raw, dict):
            raise InputError(f"{prefix} must be an object")

        gap_id = raw.get("id", f"G{index}")
        if not isinstance(gap_id, str) or not gap_id.strip():
            raise InputError(f"{prefix}.id must be a non-empty string")
        gap_id = gap_id.strip()
        if gap_id in seen_ids:
            raise InputError(f"Duplicate gap id: {gap_id!r}")
        seen_ids.add(gap_id)

        name = _text(raw.get("name"), f"{prefix}.name")
        if not name:
            raise InputError(f"{prefix}.name must not be empty")
        age_band = _text(raw.get("age_band", "Unspecified"), f"{prefix}.age_band")

        confidence_raw = raw.get("confidence", "low")
        if not isinstance(confidence_raw, str):
            raise InputError(f"{prefix}.confidence must be high, medium, or low")
        confidence = confidence_raw.strip().lower()
        if confidence not in CONFIDENCE_LEVELS:
            raise InputError(
                f"{prefix}.confidence must be one of {sorted(CONFIDENCE_LEVELS)}, got {confidence_raw!r}"
            )

        ratings_raw = raw.get("ratings")
        if not isinstance(ratings_raw, dict):
            raise InputError(f"{prefix}.ratings must be an object with all eight criteria")

        unknown = sorted(set(ratings_raw) - KEY_SET)
        if unknown:
            raise InputError(f"{prefix}.ratings has unknown criteria: {', '.join(unknown)}")
        missing = [key for key, _, _ in CRITERIA if key not in ratings_raw]
        if missing:
            raise InputError(f"{prefix}.ratings is missing criteria: {', '.join(missing)}")

        ratings: dict[str, float] = {}
        for key, _, _ in CRITERIA:
            value = _number(ratings_raw[key], f"{prefix}.ratings.{key}")
            if value < 0 or value > 10:
                raise InputError(f"{prefix}.ratings.{key} must be between 0 and 10, got {value}")
            ratings[key] = value

        risk_penalty = _number(raw.get("risk_penalty", 0), f"{prefix}.risk_penalty")
        if risk_penalty < 0 or risk_penalty > 20:
            raise InputError(f"{prefix}.risk_penalty must be between 0 and 20, got {risk_penalty}")

        risk_notes = _text(raw.get("risk_notes", ""), f"{prefix}.risk_notes")
        notes = _text(raw.get("notes", ""), f"{prefix}.notes")

        gaps.append(
            {
                "id": gap_id,
                "name": name,
                "age_band": age_band,
                "confidence": confidence,
                "ratings": ratings,
                "risk_penalty": risk_penalty,
                "risk_notes": risk_notes,
                "notes": notes,
                "_index": index - 1,
            }
        )

    return scope.strip(), gaps


def score_gaps(scope: str, gaps: list[dict[str, Any]]) -> dict[str, Any]:
    results: list[dict[str, Any]] = []

    for gap in gaps:
        weighted_points: dict[str, float] = {}
        weighted_total = 0.0
        for key, _, weight in CRITERIA:
            points = gap["ratings"][key] / 10.0 * weight * 100.0
            weighted_points[key] = round(points, 4)
            weighted_total += points

        weighted_total = round(weighted_total, 4)
        final_score = round(max(0.0, weighted_total - gap["risk_penalty"]), 4)

        results.append(
            {
                "id": gap["id"],
                "name": gap["name"],
                "age_band": gap["age_band"],
                "confidence": gap["confidence"],
                "ratings": gap["ratings"],
                "weighted_points": weighted_points,
                "weighted_total": weighted_total,
                "risk_penalty": gap["risk_penalty"],
                "risk_notes": gap["risk_notes"],
                "notes": gap["notes"],
                "final_score": final_score,
                "verdict": verdict_for(final_score, gap["confidence"], gap["risk_penalty"]),
                "_index": gap["_index"],
            }
        )

    results.sort(key=lambda item: (-item["final_score"], -item["weighted_total"], item["_index"]))
    for rank, item in enumerate(results, start=1):
        item["rank"] = rank

    return {
        "scope": scope,
        "criteria": [{"key": key, "label": label, "weight": weight} for key, label, weight in CRITERIA],
        "results": results,
    }


def _json_ready(scored: dict[str, Any]) -> dict[str, Any]:
    results = []
    for item in scored["results"]:
        results.append(
            {
                "rank": item["rank"],
                "id": item["id"],
                "name": item["name"],
                "age_band": item["age_band"],
                "confidence": item["confidence"],
                "weighted_total": round(item["weighted_total"], 2),
                "risk_penalty": round(item["risk_penalty"], 2),
                "final_score": round(item["final_score"], 2),
                "verdict": item["verdict"],
                "ratings": {key: item["ratings"][key] for key, _, _ in CRITERIA},
                "weighted_points": {
                    key: round(item["weighted_points"][key], 2) for key, _, _ in CRITERIA
                },
                "risk_notes": item["risk_notes"],
                "notes": item["notes"],
            }
        )
    return {
        "scope": scored["scope"],
        "criteria": scored["criteria"],
        "results": results,
    }


def _cell(text: str) -> str:
    return text.replace("|", "\\|").replace("\n", " ").strip()


def format_markdown(scored: dict[str, Any]) -> str:
    lines: list[str] = []
    if scored["scope"]:
        lines.append(f"**Scope:** {scored['scope']}")
        lines.append("")

    lines.append("## Gap Ranking")
    lines.append("")
    lines.append("| Rank | ID | Gap | Age band | Final /100 | Confidence | Verdict |")
    lines.append("| --- | --- | --- | --- | ---: | --- | --- |")
    for item in scored["results"]:
        lines.append(
            "| {rank} | {id} | {name} | {band} | {score:.1f} | {conf} | {verdict} |".format(
                rank=item["rank"],
                id=_cell(item["id"]),
                name=_cell(item["name"]),
                band=_cell(item["age_band"]),
                score=item["final_score"],
                conf=item["confidence"].capitalize(),
                verdict=_cell(item["verdict"]),
            )
        )
    lines.append("")

    for item in scored["results"]:
        lines.append(f"### {item['rank']}. {item['id']} — {item['name']}")
        lines.append("")
        lines.append(f"- **Age band:** {item['age_band']}")
        lines.append(
            f"- **Weighted score:** {item['weighted_total']:.1f} / 100 "
            f"(risk penalty −{item['risk_penalty']:.1f})"
        )
        lines.append(f"- **Final score:** {item['final_score']:.1f} / 100")
        lines.append(f"- **Confidence:** {item['confidence']}")
        lines.append(f"- **Verdict:** {item['verdict']}")
        if item["risk_notes"]:
            lines.append(f"- **Risk notes:** {item['risk_notes']}")
        if item["notes"]:
            lines.append(f"- **Notes:** {item['notes']}")
        lines.append("")
        lines.append("| Criterion | Rating /10 | Weight | Weighted points |")
        lines.append("| --- | ---: | ---: | ---: |")
        for key, label, weight in CRITERIA:
            lines.append(
                f"| {label} | {item['ratings'][key]:g} | {weight * 100:.0f}% | "
                f"{item['weighted_points'][key]:.2f} |"
            )
        lines.append(
            f"| **Weighted total** | | **100%** | **{item['weighted_total']:.2f}** |"
        )
        lines.append(
            f"| **Risk penalty** | | | **−{item['risk_penalty']:.2f}** |"
        )
        lines.append(
            f"| **Final score** | | | **{item['final_score']:.2f} / 100** |"
        )
        lines.append("")

    return "\n".join(lines).rstrip() + "\n"


def _read_input(path: str) -> str:
    if path == "-":
        return sys.stdin.read()
    try:
        return Path(path).read_text(encoding="utf-8")
    except OSError as exc:
        raise InputError(f"Could not read {path}: {exc}") from exc


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Rank K-12 market gaps using the weighted rubric."
    )
    parser.add_argument("input", help="Path to gaps JSON, or '-' to read from stdin")
    parser.add_argument(
        "--format",
        choices=("markdown", "json"),
        default="markdown",
        help="Output format (default: markdown)",
    )
    parser.add_argument("--out", help="Write output to this path instead of stdout")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    try:
        raw = _read_input(args.input)
        try:
            payload = json.loads(raw)
        except json.JSONDecodeError as exc:
            raise InputError(f"Invalid JSON: {exc}") from exc

        scope, gaps = parse_input(payload)
        scored = score_gaps(scope, gaps)

        if args.format == "json":
            output = json.dumps(_json_ready(scored), indent=2, ensure_ascii=False) + "\n"
        else:
            output = format_markdown(scored)
    except InputError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 2

    if args.out:
        try:
            out_path = Path(args.out)
            out_path.parent.mkdir(parents=True, exist_ok=True)
            out_path.write_text(output, encoding="utf-8")
        except OSError as exc:
            print(f"Error: could not write {args.out}: {exc}", file=sys.stderr)
            return 1
        print(f"Wrote {args.out}")
    else:
        sys.stdout.write(output)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
