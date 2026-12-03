# Zadania w innych repozytoriach

Zmiany, których wymaga `agent-home`, ale które lądują poza tym repo. Każde robimy osobno.

## Maszyny

`dotfiles` przełączone na `agent-home` (broneq/dotfiles#4).

- [ ] `chezmoi apply` na Macu prywatnym, potem sprawdzić kryteria akceptacji etapu 1 z `docs/PRD.md`.
- [ ] `chezmoi apply` na Macu firmowym.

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
- [ ] `~/projects/tmp/agent-home`: zarchiwizować albo usunąć po `chezmoi apply` na obu maszynach; cała treść jest już tutaj.
