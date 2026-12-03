# Zestawy są pluginami bez treści, które wymieniają inne pluginy

Zestaw to plugin w `src/kits/<zestaw>/` zawierający tylko `plugin.json` z polem `dependencies`. Zestawy tematyczne (`kit-*`) wymieniają pluginy własne i zewnętrzne, a zestaw globalny `home` wymienia zestawy tematyczne. Dodanie pluginu na wszystkich maszynach to edycja jednego pliku w tym repo, a w etapie 2 projekt dostaje wybrane zestawy tym samym mechanizmem.

## Considered Options

- **Płaska lista pluginów w `settings.json`** - lista żyje poza tym repo i nie daje nazwanych grup do przypisania projektom.
- **Skille własne wprost w zestawie** - prefiksem stałaby się nazwa zestawu (`/kit-design:nanobanana`), a zestaw przestałby być czystą listą.
- **Własny plik z profilami i skrypt instalujący** - reimplementacja zależności, które Claude Code ma natywnie.

## Consequences

- Sprawdzone na Claude Code 2.1.335: plugin bez treści jest poprawny, a zależności działają przechodnio (`home` -> `kit-*` -> plugin) przy `claude plugin install home@agent-home`.
- Sama deklaracja `enabledPlugins: { "home@agent-home": true }` w `settings.json` nie doinstalowuje zależności: plugin kończy ze statusem "failed to load". Zależności instaluje tylko `claude plugin install`, które dopisuje każdą z nich do `enabledPlugins`.
- Nazwa pluginu własnego opisuje, co robią skille (`media`); nazwa zestawu opisuje, do jakiej pracy się go włącza (`kit-design`). Nie muszą się pokrywać.
- Usunięcie pluginu z zestawu nie odinstalowuje go z maszyny; służy do tego `claude plugin uninstall --prune`.
