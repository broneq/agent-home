# PRD: agent-home

Status: etapy 0 i 1 zrobione w repo (decyzje: `docs/adr/`), zostały kryteria akceptacji etapu 1 na maszynach. Data: 2026-12-03.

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
- Konfiguracja maszyny (instalacja narzędzi, `settings.json`): zostaje w `dotfiles` (ADR 0004).

## 5. Środowisko

- Maszyny: Mac prywatny, Mac firmowy (zarządzany), w przyszłości VM z Linuxem.
- Harness: Claude Code. Sesje w Herdr, jeden workspace na projekt.
- Narzędzia w repo: Node, pnpm.

## 6. Etapy

### Etap 1: repozytorium treści, instalacja globalna

Wszystko trafia do repo i jest podpięte globalnie. Brak podziału na projekty.

Wymagania R1.1-R1.7 zrobione. Zostały kryteria akceptacji: czekają na `chezmoi apply` na maszynach (`docs/TODO-REMOTE-REPOS.md`).

Kryteria akceptacji:

- Na Macu prywatnym nowa sesja Claude Code w dowolnym projekcie widzi skille własne i instrukcje globalne z tego repo.
- Skill `nanobanana` działa z pluginu z tego repo; zerwany symlink `~/.claude/skills/nanobanana` jest usunięty.
- Edycja skilla w repo jest widoczna w nowej sesji bez dodatkowych kroków.
- `git status` w repo jest czysty po instalacji.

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

## 7. Ryzyka

| Ryzyko                                                                | Skutek                                         | Ograniczenie                                                                                  |
| --------------------------------------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Tryb prywatny nie działa na Macu firmowym                             | Repo firmowe zostaje przy instalacji globalnej | Test ręczny przed etapem 2; instalacja globalna jako akceptowalny plan B                      |
| Skill wyjęty z pluginu zależy od reszty pluginu (skrypty, hooki, MCP) | Skill nie działa w projekcie                   | R2.5 tylko dla samodzielnych skilli; skrypt ostrzega, gdy skill odwołuje się poza swój folder |
| Skrypt z etapu 2 rośnie w drugi menedżer pakietów                     | Koszt utrzymania                               | Zakres ograniczony do R2.1-R2.9; pluginy instalowane natywnie, nie reimplementowane           |
| Zmiana harnessu                                                       | Część pracy do powtórzenia                     | Skille są przenośne jako foldery; hooki i MCP świadomie odłożone                              |
| Repo publiczne a treści firmowe                                       | Wyciek nazw i ścieżek                          | Wpisy firmowe poza repo (`~/.config/agent-home/`)                                             |

## 8. Decyzje już podjęte

- Nazwa i miejsce: `~/projects/agent-home`.
- Claude Code jako jedyny cel na start.
- Źródła w `src/`.
- Kolejność: architektura, treść globalnie, instalacja per projekt, automatyzacja.
- Bez APM i bez marketplace'u generowanego z pakietów APM.
- Dystrybucja przez pluginy: repo jest marketplace'em Claude Code, skille własne są pogrupowane w pluginy, pluginy i skille zewnętrzne są wpisami z przypiętym `sha`.
