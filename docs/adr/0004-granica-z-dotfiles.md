# `agent-home` trzyma treść i listę pluginów, `dotfiles` tylko podłącza repo do maszyny

`dotfiles` robi na maszynie trzy rzeczy: klonuje to repo do `~/projects/agent-home`, tworzy symlink `~/.claude/CLAUDE.md` do `src/global/CLAUDE.md` oraz dodaje marketplace i instaluje jeden plugin: `claude plugin install home@agent-home`. Wszystko inne (które pluginy, w jakich wersjach, w jakich zestawach, treść instrukcji globalnych i mapy repo) jest w tym repo. Dzięki temu zmiana toolingu nigdy nie wymaga edycji dwóch repo.

## Considered Options

- **Lista pluginów w `settings.json` zarządzanym przez `dotfiles`** (dotychczas) - dwa repo do edycji, brak przypięcia wersji.
- **Sam wpis `enabledPlugins: { "home@agent-home": true }` zamiast polecenia** - nie doinstalowuje zależności zestawu (ADR 0003).
- **Instrukcje globalne wstrzykiwane hookiem `SessionStart` z pluginu** - plugin nie dostarcza `CLAUDE.md`, a hook miesza instrukcje właściciela z wyjściem narzędzia; symlink jest natywnym mechanizmem.
- **Własny skrypt instalacyjny w `agent-home`** - niepotrzebny, dopóki wystarczają dwa natywne polecenia.

## Consequences

- `dotfiles` wywołuje `claude plugin install`, czego jego dotychczasowa reguła zabraniała; reguła zostaje zawężona do tego jednego pluginu.
- `settings.json` nadal należy do `dotfiles` (model, uprawnienia, hooki narzędzi); wpisy `enabledPlugins` dopisuje tam samo Claude Code przy instalacji.
- Ścieżka `~/projects/agent-home` jest stała na każdej maszynie: zależą od niej marketplace, symlink i odwołanie do mapy repo w instrukcjach globalnych.
