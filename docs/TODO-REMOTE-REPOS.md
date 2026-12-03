# Zadania w innych repozytoriach

Zmiany, których wymaga `agent-home`, ale które lądują poza tym repo. Każde robimy osobno.

## `dotfiles`

Stan 2026-12-03: zmiany kodu zrobione w worktree `~/projects/dotfiles-agent-home` (gałąź `feat/agent-home`), w stage, bez commita i bez `chezmoi apply`. Checki i joby CI (`apply` dla obu profili, `agent-home`) przechodzą lokalnie; skrypt sprawdzony z prawdziwym `claude` na czystym `CLAUDE_CONFIG_DIR` (zestaw `home` i 20 zależności, drugi przebieg bez zmian). Zostaje: merge i `chezmoi apply` na obu maszynach; kroków ręcznych dla `dotfiles` nie ma.

### Przełączenie na marketplace `agent-home`

Warunek startu spełniony: `claude plugin install home@agent-home` i `pnpm sync` działają na czystym `CLAUDE_CONFIG_DIR` (etap 1).

Robimy to jedną zmianą. Stary i nowy mechanizm nie mogą działać równolegle, bo `chezmoi apply` nadpisze symlink `~/.claude/CLAUDE.md` kopią.

Dodać:

- [x] Klonowanie `agent-home` do `~/projects/agent-home` (`run_after_50-agent-home.sh.tmpl`, URL w `home/.chezmoidata/agent_home.yaml`). Repo nie ma jeszcze remote'u, więc `remote` jest pusty: skrypt używa checkoutu zrobionego ręcznie, a bez niego wypisuje uwagę i kończy z kodem 0. Po dodaniu remote'u wpisać URL HTTPS w `agent_home.remote`.
- [x] Symlink `~/.claude/CLAUDE.md` do `~/projects/agent-home/src/global/CLAUDE.md` (`home/dot_claude/symlink_CLAUDE.md.tmpl`).
- [x] Skrypt chezmoi: `claude plugin marketplace add ~/projects/agent-home` i `claude plugin install home@agent-home`. Sam wpis `enabledPlugins` nie wystarcza, bo nie doinstalowuje zależności zestawu (ADR 0003 i 0004). Każdy krok najpierw sprawdza stan (`--json`), żaden nie przerywa apply.

Usunąć:

- [x] `home/dot_claude/CLAUDE.md` (kopia instrukcji globalnych).
- [x] `home/.chezmoiscripts/run_after_50-claude-skills.sh.tmpl` i `home/dot_agents/dot_skill-lock.json`, razem z jobem `skills` w `test.yml` i asercją skilli w `install.yml`.
- [x] Pozostałe wpisy `enabledPlugins` i `extraKnownMarketplaces` z `modify_settings.json.tmpl`. CI sprawdza, że merge zostawia klucze pluginów bez zmian.
- [x] ~~Na maszynach ręcznie~~ automatycznie w `chezmoi apply`: `~/.claude/skills/{herdr,lavish,nanobanana}`, `~/.agents/skills` (z `hf-cli`) i `~/.agents/.skill-lock.json` są w `home/.chezmoiremove` (`~/.claude/skills/.trash` Claude Code zostaje). Stare wpisy `enabledPlugins` i `extraKnownMarketplaces` w `settings.json` znikają razem z marketplace'ami (punkt niżej).
- [x] ~~Na maszynach ręcznie~~ automatycznie w `chezmoi apply`: stare marketplace'y (`bdk`, `claude-plugins-official`, `broniszewski`, `last30days-skill`, `addy-agent-skills`, `linkedin-skills`, `ui-ux-pro-max-skill`, `caveman`, plus `claude-code-plugins` i `open-code-review`) są w `retired.marketplaces` w `packages.yaml`. `run_after_50-agent-home` usuwa je `claude plugin marketplace remove` dopiero po instalacji `home@agent-home`; to polecenie samo odinstalowuje ich pluginy i czyści klucze w `settings.json` (sprawdzone na czystym `CLAUDE_CONFIG_DIR`).

Zaktualizować:

- [x] Regułę `.claude/rules/claude-config-sync.md`: lista pluginów żyje w `agent-home`, `dotfiles` instaluje tylko zestaw globalny; zakaz `claude plugin install` zawężony do tego jednego wyjątku.

### Instalacja `deno`

Warunek startu spełniony: `nanobanana` używa `remove_watermark.deno.mjs` (ADR 0006). Bez `deno` skill kończy się kodem 1.

- [x] Pakiet `deno` w `packages.yaml` (oba profile; `install.yml` sprawdza, że się zainstalował).

### Usunięcie `rtk`

- [x] Pakiet i wpis `agent_hooks` w `packages.yaml`, hook dopisany do `retired.hooks`.
- [x] ~~Na maszynach ręcznie~~: `~/.claude/RTK.md` jest w `home/.chezmoiremove`, więc usunie go `chezmoi apply`.

Import `@RTK.md` już zniknął: `src/global/CLAUDE.md` go nie ma.

## Konto Claude

- [ ] Wyłączyć synchronizację `mattpocock-skills` z konta (`~/.claude/plugins/synced/`), gdy plugin jest dostępny z marketplace'u `agent-home`.

## `bdk`

- [ ] Zmerge'ować PR broneq/bdk#447 (opcja `ignore` dla reguły `unused-files`). Po wydaniu `bdk-skill-kit` z tą opcją: w `agent-home` przesunąć przypięcie w `package.json` i włączyć `unused-files` z `ignore: ["evals/**", "**/*.test.mjs", "**/*.test.deno.mjs", "**/testdata/**"]`.
- [ ] Marketplace `bdk` na `main` wskazuje zarchiwizowane repo `broneq/bdk-skill-kit` i `broneq/git-identity`; `agent-home` bierze oba pluginy jako `git-subdir` z monorepo.
- [ ] git-identity jako jeden skill z podkomendami (wersja 1.0.0). Po wydaniu: przesunąć ref wpisu `git-identity` w `agent-home`.

## Porządki z inwentaryzacji (stary `agent-home`)

- [ ] `ai-tools`: usunąć `test-skill`.
- [ ] `bdx`: usunąć `agent-lint` i `skill-lint` (zastąpione przez `skill-check`).
- [ ] `ocean-recap-migration`: martwy fork `bdk`; usunąć skille albo całe repo.
- [ ] `life`: usunąć 3 komendy refleksji.
- [ ] `~/projects/tmp/agent-home`: zarchiwizować albo usunąć po przełączeniu `dotfiles`; cała treść jest już tutaj.
