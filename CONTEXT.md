# agent-home

Osobiste źródło prawdy do pracy z agentami: pluginy własne, przypięte pluginy zewnętrzne, instrukcje globalne i mapa repo.

## Pluginy

**Plugin własny**:
Grupa skilli utrzymywana w tym repo; jednostka włączania i źródło prefiksu nazw skilli. Może zawierać jeden skill.
_Avoid_: skill osobisty, paczka, grupa

**Plugin zewnętrzny**:
Cudzy plugin albo cudze skille opakowane wpisem w marketplace; nigdy nie jest tu edytowany.
_Avoid_: skill zewnętrzny, third-party, vendor

**Zestaw**:
Plugin bez własnej treści, który tylko wymienia inne pluginy. Włączenie zestawu włącza wszystko, co wymienia.
_Avoid_: profil, meta plugin, bundle

**Zestaw globalny**:
Zestaw włączony na każdej maszynie we wszystkich projektach.
_Avoid_: home, plugin główny

**Przypięcie**:
Para: śledzona gałąź lub tag oraz dokładny commit pluginu zewnętrznego. Zmiana przypięcia jest jedynym sposobem aktualizacji pluginu zewnętrznego.
_Avoid_: lock, wersja

**Bump**:
Zmiana **przypięcia** na aktualny commit śledzonej gałęzi lub tagu. Zmienia tylko repo i jest widoczny jako diff; maszyny nie dotyka.
_Avoid_: update, upgrade, aktualizacja

**Sync**:
Doprowadzenie maszyny do stanu zapisanego w repo. Nigdy nie zmienia **przypięć**.
_Avoid_: update, instalacja, apply

## Praca między repo

**Zlecenie**:
Zadanie wysłane z jednego repo do innego repo z **mapy repo**. Zadania w obrębie jednego repo to delegacje Capitana, nie zlecenia.
_Avoid_: delegacja, handoff, dispatch (to nazwa skilla, nie pojęcia)

## Kontekst

**Instrukcje globalne**:
Instrukcje właściciela ładowane w każdej sesji agenta, niezależnie od projektu.
_Avoid_: globalny CLAUDE.md, prompt systemowy, memory

**Instrukcje projektowe**:
Instrukcje, które żyją w repo projektu i obowiązują tylko przy pracy w nim.
_Avoid_: lokalny CLAUDE.md

**Mapa repo**:
Spis repozytoriów właściciela (nazwa, opis, ścieżka, źródło klonowania) czytany na żądanie, nie ładowany w każdej sesji. Jednostką jest repo; projekty w podkatalogach są opisane we wpisie swojego repo.
_Avoid_: rejestr repo, wskaźniki, mapa projektów

## Odpowiedniki angielskie

Dokumenty pisane po angielsku (README, ADR-y) używają jednego stałego odpowiednika każdego pojęcia.

| Pojęcie             | Odpowiednik angielski |
| ------------------- | --------------------- |
| Plugin własny       | own plugin            |
| Plugin zewnętrzny   | external plugin       |
| Zestaw              | kit                   |
| Zestaw globalny     | global kit            |
| Przypięcie          | pin                   |
| Bump                | bump                  |
| Sync                | sync                  |
| Zlecenie            | cross-repo task       |
| Instrukcje globalne | global instructions   |
| Mapa repo           | repo map              |
