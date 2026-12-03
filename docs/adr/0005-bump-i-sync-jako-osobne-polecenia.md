# Bump i sync są osobnymi poleceniami nad jedną czystą funkcją planu

Aktualizacja pluginów zewnętrznych (R1.6) to dwie operacje. **Bump** porównuje upstream z przypięciem i zapisuje nowe `sha` w `marketplace.json`: zmienia tylko repo. **Sync** porównuje przypięcie ze stanem zainstalowanym i doprowadza maszynę do stanu z repo: nigdy nie zmienia przypięć. Obie korzystają z funkcji bez I/O, która z trzech stanów (upstream, przypięcie, zainstalowane) liczy listę zmian; `git ls-remote`, odczyt `installed_plugins.json` i wywołania `claude plugin` leżą w cienkiej powłoce wokół niej. Testowana jest funkcja planu.

## Considered Options

- **Jedno polecenie `update`, które robi bump i od razu sync** - druga maszyna po `git pull` i automat z etapu 3 (R3.2) potrzebują samego sync, więc podział i tak by powstał.
- **Skrypt bezpośredni bez wydzielonego planu** - porównanie trzech stanów i obejście z ADR 0002 (`uninstall` + `install` przy zmianie samego `sha`) zostają bez testu.
- **Seamy na git remote i Claude Code CLI z adapterami w pamięci** - adapter istniejący tylko dla testów to seam hipotetyczny; czysta funkcja daje tę samą powierzchnię testów bez fake'ów.

## Consequences

- Podgląd zmian (dry run) to wypisanie planu bez wykonania.
- Powłoka z I/O nie ma testów automatycznych; sprawdzamy ją ręcznie na prawdziwej maszynie.
- Sync jest punktem wyjścia dla uzgadniania projektów w etapie 2 (R2.2).
