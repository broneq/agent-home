# Biome lintuje plik, dependency-cruiser pilnuje importów, a skill jest zamkniętym folderem

Każda reguła jakości ma jednego właściciela. **Biome** jest jedynym formatterem i linterem i trzyma reguły, które da się ocenić w obrębie jednego pliku. **dependency-cruiser** trzyma wszystkie reguły o importach między plikami. `skill-check` sprawdza kształt i treść skilla, `claude plugin validate` marketplace i manifesty, shellcheck pliki `*.sh`. Każda włączona reguła blokuje commit: w Biome wszystkie mają poziom `error` i zawsze działa `--error-on-warnings`. Listy reguł z uzasadnieniem żyją w komentarzach `biome.jsonc` i `.dependency-cruiser.mjs`, nie w tym dokumencie.

Granice importów wynikają z tego, jak plugin trafia na maszynę (ADR 0001) i do projektu (R2.5):

- Skill importuje tylko z własnego folderu, a plugin tylko z własnego katalogu. Wspólnego kodu między skillami nie ma.
- Skrypt Node w pluginie używa tylko modułów `node:`. Claude Code ładuje plugin o źródle względnym wprost z repo i niczego w nim nie instaluje.
- Skrypt pluginu, który potrzebuje biblioteki, jest skryptem Deno: plik `*.deno.mjs`, importy `npm:pakiet@dokładna-wersja`, shebang `deno run --no-config` z minimalnymi `--allow-*`. Zależność jest zapisana w samym pliku, więc nie wymaga instalacji i przeżywa skopiowanie skilla. Testy takich skryptów to `*.test.deno.mjs`.
- Skrypty repo (`scripts/`) nie importują z `src/` i odwrotnie. Biorą zależności z `package.json`.
- Wspólny kod skryptów repo leży w `scripts/lib`. Lib nie importuje swoich konsumentów, a plik w lib musi mieć co najmniej dwóch konsumentów spoza lib.

## Considered Options

- **oxlint jako linter, Biome tylko jako formatter** (plan z PRD) - dwa narzędzia z pokrywającymi się regułami nad około 300 liniami `.mjs`; każdą regułę trzeba by przypisać do jednego z nich.
- **`src/lib` ze wspólnym kodem dla skilli** - import wychodzący poza folder skilla działa tylko przy ładowaniu z repo; po skopiowaniu skilla do projektu (etap 2) przestaje. Wymagałby bundlowania.
- **Node z `npm install` w hooku `SessionStart` do `${CLAUDE_PLUGIN_DATA}`** (wzorzec z dokumentacji Claude Code) - zmienne nie istnieją w środowisku poleceń Bash, skrypt musiałby sam szukać `node_modules`, a skill przestaje być samodzielnym folderem.
- **Bun z auto-install** - sprawdzone na Bun 1.4.2: wewnątrz repo z `node_modules` auto-install jest wyłączony, a wymuszony (`--install=force`) nie przyjmuje wersji w imporcie.
- **Python z `uv run` jako ścieżka dla skryptów z zależnościami** - działa tak samo dobrze jak Deno, ale wprowadza drugi język dla każdego kolejnego skryptu z biblioteką.

## Consequences

- Sprawdzone na Deno 2.9.7: bez `--no-config` Deno uruchomione wewnątrz repo szuka pakietu w `node_modules` repo i kończy błędem; z `--no-config` działa i nie zostawia `deno.lock`.
- Skrypt Deno nie ma lockfile'a: przypięta jest wersja pakietu z importu, zależności przechodnie nie.
- `deno` dochodzi do wymaganych narzędzi na maszynie, ale tylko dla skilli, które mają skrypt `*.deno.mjs`.
- `remove_watermark.py` (OpenCV) jest przy przenoszeniu w etapie 1 przepisywany na skrypt Deno. Jeśli port OpenCV nie da tego samego wyniku, zostaje w Pythonie jako jedyny wyjątek, a właścicielem `*.py` staje się ruff.
- dependency-cruiser widzi tylko importy JS. Odwołanie poza folder skilla zapisane w `SKILL.md`, `*.sh` lub `*.py` nie jest przez niego wykrywane.
- Reguła "funkcja planu nie importuje modułów I/O" (ADR 0005) powstaje razem z pierwszą funkcją planu (R1.6), bo dopiero wtedy ustalimy konwencję nazwy pliku.
- Reguła `noFloatingPromises` pochodzi z grupy `nursery` Biome i może zmienić zachowanie przy bumpie Biome.
