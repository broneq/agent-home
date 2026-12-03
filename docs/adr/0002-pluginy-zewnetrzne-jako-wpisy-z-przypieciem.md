# Pluginy zewnętrzne są wpisami z przypięciem w naszym marketplace'ie

Każdy cudzy plugin i każdy cudzy luźny skill jest wpisem w `.claude-plugin/marketplace.json` ze źródłem `github` / `git-subdir`, śledzonym `ref` i dokładnym `sha`. `marketplace.json` jest lockfile'em: nic zewnętrznego nie zmienia się bez diffu w tym repo, a maszyna zna tylko jeden marketplace. Repo bez `plugin.json` (np. sam katalog `skills/`) staje się pluginem przez pole `skills` we wpisie, więc niczego nie vendorujemy.

## Considered Options

- **Vendorowanie skilli w repo z `skills-lock.json`** (poprzedni projekt) - działa tylko dla skilli, nie dla pluginów z hookami lub MCP; wymaga przeglądu licencji w publicznym repo.
- **Cudze marketplace'y deklarowane w `settings.json`** (dotychczas w `dotfiles`) - brak przypięcia wersji, lista rozproszona po sześciu marketplace'ach.
- **Zależności między marketplace'ami** - wymaga allowlisty, deklaracji każdego marketplace'u i tagów `<plugin>--v<wersja>` w cudzych repo.

## Consequences

- Wpis przepisuje metadane z cudzego marketplace'u (ścieżkę, czasem listę skilli); przy zmianie układu upstreamu wpis trzeba poprawić ręcznie.
- Sprawdzone na Claude Code 2.1.335: `claude plugin update` wykrywa zmianę tylko wtedy, gdy zmieniła się wersja w cudzym `plugin.json`. Zmiana samego `sha` przy tej samej wersji wymaga `uninstall` + `install`. Polecenie aktualizacji w tym repo musi porównywać `gitCommitSha` z `installed_plugins.json` z przypięciem, a nie polegać na wersji.
- Zależności npm pluginu zewnętrznego z lockfile'em pnpm lub yarn nie są instalowane przez Claude Code.
