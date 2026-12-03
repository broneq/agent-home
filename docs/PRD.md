# PRD: agent-home

Status: szkic do sesji architektonicznej (etap 0). Data: 2026-12-03.

## 1. Problem

Pracuję z agentami AI (dziś Claude Code) w kilkudziesięciu repozytoriach, prywatnych i firmowych, na kilku maszynach. Skille, pluginy, instrukcje globalne i mapa repo są rozproszone i dryfują:

- Nie ma jednego miejsca, w którym leżą moje skille i przypięte wersje cudzych.
- Wszystko, co zainstalowane globalnie, zajmuje kontekst w każdym projekcie, także tam, gdzie nie jest potrzebne.
- Nie ma jednego miejsca, które mówi, który projekt dostaje jaki zestaw, ani jednego polecenia, które to wykonuje.
- W repo firmowym nie mogę commitować własnych skilli.
- Poprzednia próba (`~/projects/tmp/agent-home`) działała, ale rozrosła się bez planu. Po jej przeniesieniu symlink `~/.claude/skills/nanobanana` jest zerwany.

## 2. Cel

Jedno repo `agent-home`, które jest źródłem prawdy dla:

1. skilli i pluginów własnych oraz zewnętrznych (z przypiętymi wersjami),
2. instrukcji globalnych (jeden plik podlinkowany jako `~/.claude/CLAUDE.md`),
3. mapy repo,
4. docelowo: przypisania zestawów do projektów i skryptu, który je instaluje.

Miarą sukcesu jest to, że dodanie toolingu do projektu albo aktualizacja skilla na wszystkich maszynach to edycja jednego pliku i jedno polecenie.

## 3. Zasady

- **Prostota przed ogólnością.** Budujemy dla Claude Code. Przenośność na inny harness rozwiązujemy wtedy, gdy problem wystąpi, a nie z góry.
- **Jedno źródło.** Skill istnieje w jednym miejscu. Kopie w projektach są wynikiem instalacji, nigdy źródłem.
- **Lockfile i świadomy update.** Nic zewnętrznego nie aktualizuje się samo; zmiana wersji jest widoczna jako diff w gicie.
- **Etapami.** Każdy etap daje działający stan i można na nim poprzestać.
- **Język.** Treść dla LLM (skille, instrukcje, mapa repo) po angielsku; dokumenty dla człowieka po polsku.

## 4. Poza zakresem

- Microsoft APM, marketplace generowany z pakietów APM, adaptery dla innych harnessów: za dużo ceremonii względem pożytku. Wracamy, gdy pojawi się realna potrzeba migracji. Zwykły marketplace Claude Code (`marketplace.json` w tym repo) jest w zakresie i jest mechanizmem dystrybucji.
- Wzorzec "home repo" (uruchamianie każdej sesji z jednego katalogu).
- Windows.
- Wiki i notatki.
- Konfiguracja maszyny (instalacja narzędzi, `settings.json`): zostaje w `dotfiles`. Granica do potwierdzenia w etapie 0.

## 5. Środowisko

- Maszyny: Mac prywatny, Mac firmowy (zarządzany), w przyszłości VM z Linuxem.
- Harness: Claude Code. Sesje w Herdr, jeden workspace na projekt.
- Narzędzia w repo: Node, pnpm.

## 6. Etapy

### Etap 0: architektura

Sesja architektoniczna, której wynikiem są ADR-y i szkielet repo. Bez przenoszenia treści.

Do rozstrzygnięcia:

| #   | Pytanie                                                                               | Punkt wyjścia                                                                                                                                                                               |
| --- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1  | Układ katalogów. Źródła i robocze rzeczy w `src/`. Co leży w `src/`, a co w korzeniu? | `src/plugins/<plugin>/skills/<skill>/`, `marketplace.json`, konfiguracja i dokumenty w korzeniu                                                                                             |
| A2  | Jak repo wystawia skille globalnie w etapie 1?                                        | Repo jest marketplace'em Claude Code dodanym z lokalnego katalogu; skille własne są pogrupowane w pluginy i ładowane wprost z repo. Stary ADR 0001 (symlink `~/.claude/skills`) nieaktualny |
| A3  | Skille zewnętrzne: vendorowanie w repo czy pobieranie przy instalacji? Jaki lockfile? | Bez vendorowania: wpis w `marketplace.json` wskazuje cudze repo z przypiętym `sha`; `marketplace.json` jest lockfile'em                                                                     |
| A4  | Pluginy zewnętrzne (z hookami lub MCP): gdzie deklarowane i jak przypinane?           | Otwarte. Skill da się skopiować, plugin wymaga natywnej instalacji Claude Code                                                                                                              |
| A5  | Pluginy własne: czy w ogóle są potrzebne, czy wystarczą skille?                       | Dziś tylko skille                                                                                                                                                                           |
| A6  | Instrukcje globalne: nazwa i miejsce pliku, sposób podlinkowania                      | Symlink `~/.claude/CLAUDE.md` do pliku w repo działa; `@import` rozwiązuje się względem celu symlinka                                                                                       |
| A7  | Granica z `dotfiles`: kto klonuje repo i tworzy symlinki na nowej maszynie?           | Poprzednio: `dotfiles` klonuje i linkuje, `agent-home` trzyma treść                                                                                                                         |
| A8  | Repo publiczne czy prywatne?                                                          | Poprzednio publiczne; wpisy firmowe poza repo w `~/.config/agent-home/`                                                                                                                     |
| A9  | Format mapy "projekt - zestaw" i profili (potrzebny w etapie 2, ale wpływa na układ)  | Jeden plik YAML: `profiles`, `projects`, flaga `private`                                                                                                                                    |
| A10 | Zestaw narzędzi jakości i ich zakres                                                  | Patrz sekcja 8                                                                                                                                                                              |

Wynik etapu:

- ADR-y dla A1-A8, szkic dla A9.
- Szkielet repo z narzędziami z sekcji 8, pre-commit działa na pustym repo.
- `README.md` z układem katalogów.

### Etap 1: repozytorium treści, instalacja globalna

Wszystko trafia do repo i jest podpięte globalnie. Brak podziału na projekty.

Wymagania:

- **R1.1** Skille własne przeniesione ze starego projektu (sekcja 7), z testami i ewaluacjami. Przy przenoszeniu dopuszczalne ulepszenia, każde osobnym commitem. Razem z pierwszym pluginem: `skill-check.config.mjs` wyprowadza cele z wpisów `marketplace.json` o źródle względnym, a katalog w `src/plugins` bez wpisu jest błędem.
- **R1.2** Skille zewnętrzne zainstalowane z przypiętą wersją według decyzji A3. Lista do przeglądu w sekcji 7; nie przenosimy automatycznie wszystkiego.
- **R1.3** Pluginy zewnętrzne zadeklarowane według decyzji A4.
- **R1.4** Jeden plik instrukcji globalnych w repo, podlinkowany jako `~/.claude/CLAUDE.md`. Żadnej drugiej kopii.
- **R1.5** Mapa repo `REPOS.md` przeniesiona; wpisy firmowe poza repo.
- **R1.6** Świadomy update zewnętrznych źródeł: jedno polecenie pokazuje, co się zmieni, zmiana ląduje w lockfile. Kształt: ADR 0005.
- **R1.7** Nowa maszyna: klon repo i jedno polecenie (albo `dotfiles`) dają działający stan.

Kryteria akceptacji:

- Na Macu prywatnym nowa sesja Claude Code w dowolnym projekcie widzi skille własne i instrukcje globalne z tego repo.
- Skill `nanobanana` działa z pluginu z tego repo; zerwany symlink `~/.claude/skills/nanobanana` jest usunięty.
- Edycja skilla w repo jest widoczna w nowej sesji bez dodatkowych kroków.
- `git status` w repo jest czysty po instalacji.
- Pre-commit przechodzi.

### Etap 2: instalacja per projekt

Skrypt instaluje zestawy do projektów według mapy. Przestajemy instalować wszystko globalnie.

Wymagania:

- **R2.1** Jeden plik w repo opisuje profile (nazwane zestawy) i przypisanie projektów do profili oraz pojedynczych skilli.
- **R2.2** Jedno polecenie doprowadza wszystkie projekty obecne na maszynie do stanu z pliku: doinstalowuje, aktualizuje, usuwa to, co samo zainstalowało, a czego nie ma już w mapie.
- **R2.3** Projekt jest identyfikowany tak, żeby ta sama mapa działała na każdej maszynie (punkt wyjścia: adres `origin`).
- **R2.4** Tryb prywatny dla repo firmowych: instalacja nie zostawia śladu w gicie projektu.
- **R2.5** Pojedynczy skill z większego źródła można przypisać do projektu bez reszty.
- **R2.6** Skrypt nie nadpisuje skilla zmienionego lokalnie w projekcie; zgłasza różnicę.
- **R2.7** Skrypt nie dotyka niczego, czego sam nie zainstalował, ani projektów spoza mapy.
- **R2.8** Tryb podglądu (dry run) i czytelny raport.
- **R2.9** Globalnie zostaje tylko to, co świadomie oznaczone jako globalne.

Kryteria akceptacji:

- Dwa projekty prywatne z różnymi profilami i jeden projekt w trybie prywatnym dostają dokładnie swoje zestawy po jednym poleceniu.
- W projekcie w trybie prywatnym `git status` jest czysty.
- Usunięcie skilla z mapy usuwa go z projektu przy następnym uruchomieniu.
- Ponowne uruchomienie bez zmian niczego nie modyfikuje.

Do sprawdzenia przed implementacją (krótki test ręczny, bez pisania skryptu):

- Skill ukryty przez `.git/info/exclude` jest widoczny dla Claude Code tak samo jak commitowany.
- Plugin w scope `local` działa (zgłoszony błąd anthropics/claude-code#27247).
- Ograniczenia zarządzanych ustawień na Macu firmowym.

### Etap 3: automatyzacja (opcjonalny)

- **R3.1** Cykliczne uruchomienie instalacji z etapu 2 (cron, `launchd` albo hook na start sesji).
- **R3.2** Automat nigdy nie zmienia wersji zewnętrznych źródeł; tylko doprowadza maszynę do stanu z repo.
- **R3.3** Błąd automatu jest widoczny (log, powiadomienie), nie znika po cichu.

Decyzja, czy etap jest potrzebny, po kilku tygodniach pracy z etapem 2.

## 7. Treść do przeniesienia

Źródło: `~/projects/tmp/agent-home`.

Skille własne:

| Skill              | Co robi                                | Uwagi                                                                                                                           |
| ------------------ | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `repos/dispatch`   | Zlecenie do innego repo przez Herdr    | `dispatch.mjs` z testami. Sprawdzony w praktyce: nowa sesja, stop i trasa do Capitana działały. Routing według starego ADR 0002 |
| `repos/add-repo`   | Dopisuje bieżące repo do mapy repo     |                                                                                                                                 |
| `media/nanobanana` | Obraz z Gemini przez zalogowany Chrome | Jedyny skill używany dziś globalnie                                                                                             |

Konfiguracja wspólna:

| Plik               | Co zawiera                        | Uwagi                                                                                                           |
| ------------------ | --------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `REPOS.md`         | Mapa 8 repo z neutralnymi opisami | Wpisy firmowe poza repo                                                                                         |
| `global/AGENTS.md` | Kopia instrukcji globalnych       | Nikt jej dziś nie importuje. Źródłem prawdy jest aktualny `~/.claude/CLAUDE.md`; przy przenoszeniu porównać oba |

Skille zewnętrzne ze starego projektu, do przeglądu w etapie 1 (zostawić, usunąć albo przypisać do profilu w etapie 2):

- `mattpocock/skills`: `domain-modeling`, `grilling`, `grill-with-docs`
- `herdrdev/herdr`: `herdr`
- `kunchenguid/lavish-axi`: `lavish`
- `broneq/capitan` (gałąź `release`): `capitan`, `capitan-delegate`
- `broneq/bdk` (git-identity): `use`, `status`, `profile-add`

Dokumenty do przejrzenia, nie do kopiowania 1:1: `DIRECTION.md`, `GLOSSARY.md`, `docs/adr/0001`, `docs/adr/0002`, `docs/todo.md`. Słownik pojęć (skill projektowy, osobisty, produktowy, zewnętrzny, awans, zlecenie) przenosimy, jeśli etap 0 go potwierdzi.

## 8. Narzędzia

| Narzędzie                       | Rola                                               | Stan w starym projekcie    |
| ------------------------------- | -------------------------------------------------- | -------------------------- |
| pnpm, blokada npm i yarn        | Menedżer pakietów (`packageManager`, `devEngines`) | Jest                       |
| lefthook                        | Pre-commit                                         | Jest                       |
| `node --test`                   | Testy skryptów w skillach                          | Jest                       |
| `skill-check` (`bdk-skill-kit`) | Walidacja skilli                                   | Jest, przypięty do commita |
| shellcheck                      | Skrypty shell                                      | Jest                       |
| oxlint                          | Linter                                             | Planowany                  |
| Biome                           | Formatter (`*.mjs`, `*.json`, `*.md`)              | Planowany                  |
| dependency-cruiser              | Granice: skill nie importuje z innego skilla       | Planowany                  |

Ostateczny zestaw w etapie 0 (A10). Dopuszczalne inne narzędzia, jeśli zastępują kilka z listy.

## 9. Ryzyka

| Ryzyko                                                                | Skutek                                         | Ograniczenie                                                                                  |
| --------------------------------------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Tryb prywatny nie działa na Macu firmowym                             | Repo firmowe zostaje przy instalacji globalnej | Test ręczny przed etapem 2; instalacja globalna jako akceptowalny plan B                      |
| Skill wyjęty z pluginu zależy od reszty pluginu (skrypty, hooki, MCP) | Skill nie działa w projekcie                   | R2.5 tylko dla samodzielnych skilli; skrypt ostrzega, gdy skill odwołuje się poza swój folder |
| Skrypt z etapu 2 rośnie w drugi menedżer pakietów                     | Koszt utrzymania                               | Zakres ograniczony do R2.1-R2.9; pluginy instalowane natywnie, nie reimplementowane           |
| Zmiana harnessu                                                       | Część pracy do powtórzenia                     | Skille są przenośne jako foldery; hooki i MCP świadomie odłożone                              |
| Repo publiczne a treści firmowe                                       | Wyciek nazw i ścieżek                          | Wpisy firmowe poza repo; decyzja A8                                                           |

## 10. Decyzje już podjęte

- Nazwa i miejsce: `~/projects/agent-home`.
- Claude Code jako jedyny cel na start.
- Źródła w `src/`.
- Kolejność: architektura, treść globalnie, instalacja per projekt, automatyzacja.
- Bez APM i bez marketplace'u generowanego z pakietów APM.
- Dystrybucja przez pluginy: repo jest marketplace'em Claude Code, skille własne są pogrupowane w pluginy, pluginy i skille zewnętrzne są wpisami z przypiętym `sha`.
