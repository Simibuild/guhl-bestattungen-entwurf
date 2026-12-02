# Guhl Bestattungen, Webseitenentwurf

Statischer Entwurf (HTML, CSS, JavaScript) mit scrollgesteuerter Hände-Szene.

## Ansehen
Die Seite muss über einen lokalen Server geöffnet werden, nicht per Doppelklick auf die Datei:

```bash
python3 -m http.server 8765
```

Dann `http://localhost:8765` im Browser öffnen.

## Aufbau
- `index.html`: Seite mit allen Abschnitten
- `assets/style.css`, `assets/main.js`: Gestaltung und Scroll-Animationen (GSAP, ScrollTrigger, Lenis liegen lokal in `assets/vendor`)
- `assets/frames/d` und `assets/frames/m`: Bildfolge der Hände-Szene (Desktop und Handy), 352 Bilder mit 24 pro Sekunde
- `assets/img`: Fotos. Bilder mit dem Hinweis "Symbolbild" sind KI-Platzhalter

## Offen
- Stimmen von Angehörigen sind Beispieltexte
- Kontaktformular ist noch nicht an ein Postfach angebunden
- Kein eigenes Logo vorhanden, der Name steht als Schriftzug im Header

Webseitenentwurf: Simeon Giesbrecht
