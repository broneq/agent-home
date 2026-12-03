# Zadania w innych repozytoriach

Zmiany, których wymaga `agent-home`, ale które lądują poza tym repo. Każde robimy osobno.

## `dotfiles`

### Przełączenie na marketplace `agent-home`

Warunek startu: marketplace działa ręcznie na Macu prywatnym (etap 1).

Robimy to jedną zmianą. Stary i nowy mechanizm nie mogą działać równolegle, bo `chezmoi apply` nadpisze symlink `~/.claude/CLAUDE.md` kopią.

Dodać:

- [ ] Klonowanie `agent-home` do `~/projects/agent-home`.
- [ ] Symlink `~/.claude/CLAUDE.md` do `~/projects/agent-home/src/global/CLAUDE.md`.
- [ ] Skrypt chezmoi: `claude plugin marketplace add ~/projects/agent-home` i `claude plugin install home@agent-home`. Sam wpis `enabledPlugins` nie wystarcza, bo nie doinstalowuje zależności zestawu (ADR 0003 i 0004).

Usunąć:

- [ ] `home/dot_claude/CLAUDE.md` (kopia instrukcji globalnych).
- [ ] `home/.chezmoiscripts/run_after_50-claude-skills.sh.tmpl` i `home/dot_agents/dot_skill-lock.json`.
- [ ] Pozostałe wpisy `enabledPlugins` i `extraKnownMarketplaces` z `modify_settings.json.tmpl`.
- [ ] Na maszynach ręcznie: stare wpisy z `~/.claude/settings.json` (merge w `jq` niczego nie kasuje), `~/.claude/skills/{herdr,lavish,nanobanana}`, `~/.agents/skills`.

Zaktualizować:

- [ ] Regułę `.claude/rules/claude-config-sync.md`: lista pluginów żyje w `agent-home`, `dotfiles` instaluje tylko zestaw globalny; zakaz `claude plugin install` zawężony do tego jednego wyjątku.

### Instalacja `deno`

Warunek startu spełniony: `nanobanana` używa `remove_watermark.deno.mjs` (ADR 0006). Bez `deno` skill kończy się kodem 1.

- [ ] Pakiet `deno` w `packages.yaml`.

### Usunięcie `rtk`

- [ ] Pakiet i wpis `agent_hooks` w `packages.yaml`, hook dopisany do `retired.hooks`.
- [ ] Na maszynach ręcznie: `~/.claude/RTK.md`.

Import `@RTK.md` znika z instrukcji globalnych przy ich przenoszeniu do `agent-home`.

## Konto Claude

- [ ] Wyłączyć synchronizację `mattpocock-skills` z konta (`~/.claude/plugins/synced/`), gdy plugin jest dostępny z marketplace'u `agent-home`.
