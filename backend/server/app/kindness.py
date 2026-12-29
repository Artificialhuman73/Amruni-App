"""Stops four things before they are posted: insults and cruelty aimed at the
reader, threats, hate against any community, and sexual pestering.

Swearing about your own day is fine, and so is telling what somebody said or
did to you: this place is for that.

The app has the same check (mobile/src/lib/kind.ts) and runs it before sending;
this copy is the one that counts. kind_rules.json is written from the app's
kindRules.ts. Both must pass mobile/tests/kind.json.
"""
import json
import re
import unicodedata
from pathlib import Path

R = json.loads((Path(__file__).parent / "kind_rules.json").read_text(encoding="utf-8"))
START, END = "(?:^|[^a-z])", "(?![a-z])"


def _any(words) -> str:
    return "(?:" + "|".join(words) + ")"


def _starred(word: str) -> str:
    """b**ch and wh*re: any letter after the first may be a star."""
    return word[0] + "".join(r"\s?" if ch == " " else f"[{ch}*#]" for ch in word[1:])


def _names(words) -> str:
    f = R["f"]
    return rf"(?:mother\s?{f}(?:er|a)s?|{f}(?:er|wit|face|tard)s?|{_any(_starred(w) for w in words)}(?:e?s)?)"


LIST = {
    "F": R["f"],
    "NOUN": _names(R["nouns"]),
    "ADJ": _any(a.replace(" ", r"\s+") for a in R["adjectives"]),
    "KIN": _any(R["kin"]),
    "GROUP": _any(R["groups"]),
    "ARE": r"(?:you'?re|you\s+are|you\s+r|ur|u\s+are|u\s+r|you\s+(?:all|people|guys|lot|women|girls|men)\s+are)",
    "FILL": rf"(?:(?:{_any(R['fill'])}|stupid|dumb|ugly|disgusting|pathetic|worthless|useless|fat|{R['f']}(?:ing|in|n)?)\s+)",
}


def _make(patterns) -> list[re.Pattern]:
    return [
        re.compile(("" if p[0] == "^" else START) + "(?:" + re.sub(r"\{([A-Z]+)\}", lambda m: LIST[m.group(1)], p) + ")" + END)
        for p in patterns
    ]


AIMED, HURTFUL, HATE, REPORTED = (_make(R[k]) for k in ("aimed", "hurtful", "groupHate", "reported"))
AFTER = [re.compile(p) for p in R["reportedAfter"]]
SCRIPT = [unicodedata.normalize("NFKC", w) for w in R["script"]]
BARE = re.compile(rf"(?:^|\s)(?:{_names(R['bare'])}|{_any(R['scriptBare'])})(?:$|\s)")
COMFORT = re.compile(rf"{START}{R['comfort']}(?:\s+[a-z']+){{0,3}}\s*$")
EXPLETIVE = re.compile(rf"(?:the|wt)\s*{R['f']}{END}")
SHUT = re.compile(rf"shut\s+the\s+{R['f']}")
_WORD = re.compile(r"[a-z0-9@$!*#]*[a-z][a-z0-9@$!*#]*")
_LETTERS = str.maketrans({"@": "a", "$": "s", "5": "s", "0": "o", "3": "e", "4": "a", "7": "t", "1": "i", "!": "i"})
_SPACED = re.compile(r"(^|[^a-z])((?:[a-z][\s._-]+){2,}[a-z])(?![a-z])")


def _word(m: re.Match) -> str:
    w = m.group(0)
    return w.rstrip("!").translate(_LETTERS) + ("!" if w.endswith("!") else "")


def _plain(text: str) -> str:
    s = unicodedata.normalize("NFKC", text).lower()
    s = re.sub("[\u2019\u2018`]", "'", s)
    s = re.sub("[\u201c\u201d]", '"', s)
    s = re.sub("[\u200b-\u200d\ufeff]", "", s)
    return re.sub(r"([a-z])\1{2,}", r"\1", _WORD.sub(_word, s))


def _joined(s: str) -> str:
    """"f u c k" and "f.u.c.k" are one word."""
    return _SPACED.sub(lambda m: m.group(1) + re.sub(r"[\s._-]+", "", m.group(2)), s)


def _hurts(sentence: str) -> bool:
    s = re.sub(r"\s+", " ", sentence).strip()
    if not s:
        return False
    # "What the fuck" is about the day, "shut the fuck up" is not.
    t = s if SHUT.search(s) else re.sub(
        r"\s+", " ", EXPLETIVE.sub(lambda m: "the" if m.group(0).startswith("the") else "", s)
    ).strip()

    def quoted(at: int) -> bool:
        return any(r.search(t) for r in AFTER) or any(r.search(t[: at + 1]) for r in REPORTED)

    def hit(patterns, care: bool) -> bool:
        for r in patterns:
            m = r.search(t)
            if m and not quoted(m.start()) and not (care and COMFORT.search(t[: m.start() + 1])):
                return True
        return False

    if any(w in t for w in SCRIPT) and not quoted(len(t)):
        return True
    if hit(AIMED, False) or hit(HURTFUL, True) or hit(HATE, False):
        return True
    bare = re.sub(r"\s+", " ", re.sub(r'[,;:"]+', " ", t)).strip()
    return len(bare.split(" ")) <= 2 and bool(BARE.search(bare))


CARE = _make(R["care"])
CARE_SCRIPT = [unicodedata.normalize("NFKC", w) for w in R["careScript"]]


def held_for(*parts: str | None) -> str | None:
    """Why something is not posted: "care" when the writer may be in danger, "unkind"
    when it hurts somebody, or None. Care comes first: help matters more than manners."""
    everything = re.sub(r"\s+", " ", _plain("\n".join(p for p in parts if p)))
    if any(r.search(everything) for r in CARE) or any(w in everything for w in CARE_SCRIPT):
        return "care"
    return "unkind" if is_unkind(*parts) else None


def is_unkind(*parts: str | None) -> bool:
    for p in parts:
        if not p:
            continue
        s = _plain(p)
        if any(_hurts(x) for v in (s, _joined(s)) for x in re.split(r"[.!?\n।]+", v)):
            return True
    return False
