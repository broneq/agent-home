# Repo jest marketplace'em Claude Code dodanym z lokalnego katalogu

Skille własne żyją w pluginach (`src/plugins/<plugin>/skills/<skill>/`), a repo jest marketplace'em dodanym na każdej maszynie ze ścieżki `~/projects/agent-home`. Plugin o źródle względnym w takim marketplace'ie ładuje się wprost z repo, bez kopii w cache, więc edycja skilla działa w nowej sesji, a `git pull` jest aktualizacją. Plugin jest jednostką włączania i daje prefiks nazw (`/media:nanobanana`), co usuwa kolizje nazw z pluginami zewnętrznymi i przygotowuje instalację per projekt.

## Considered Options

- **`~/.claude/skills` jako symlink do katalogu w repo** (poprzedni projekt) - brak prefiksów, brak jednostki włączania per projekt, osobny mechanizm dla skilli i osobny dla pluginów.
- **Marketplace ze źródłem GitHub** - plugin trafia do cache; każda edycja wymaga commita, pusha i update'u.
- **Jeden plugin ze wszystkimi skillami** - nie da się włączyć części w projekcie.

## Consequences

- Pluginy własne nie mają pola `version`; wersją jest stan checkoutu.
- Niedokończona edycja skilla jest od razu widoczna we wszystkich projektach na tej maszynie.
- Skill musi fizycznie leżeć w katalogu swojego pluginu: symlinki wychodzące poza plugin są pomijane.
- Repo musi leżeć pod tą samą ścieżką na każdej maszynie.
