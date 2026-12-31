# Mistral Sudoku

Eine Sudoku-Web-App im Browser ohne externe Abhängigkeiten.

## Funktionen

- Sudoku-Generierung mit eindeutiger Lösung
- Schwierigkeitsstufen Leicht, Mittel und Schwer
- Validierung von Fehlern und doppelten Zahlen
- Hinweise, Fehlerzähler und Timer
- Neues Spiel und Zurücksetzen des aktuellen Rätsels
- Bedienung per Maus, Nummernfeld oder Tastatur

## Lokal starten

```bash
npm start
```

Die App ist anschließend unter [http://127.0.0.1:3000](http://127.0.0.1:3000) erreichbar.

## Tests

```bash
npm test
```

## Projektstruktur

- `src/sudoku.js`: Generator, Solver und Validierungslogik
- `src/app.js`: Spielzustand und Browser-Interaktionen
- `index.html` und `styles.css`: Oberfläche
- `server.js`: lokaler statischer Server
- `tests/sudoku.test.js`: automatisierte Tests
