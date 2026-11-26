# 1-Minuten-Lesetest

Webseite: https://joetunheim.github.io/lesetest/

Ablauf für die Kinder: Vorname und Nachname eintippen → Klasse wählen → Anweisung anhören
→ «Ich bin bereit. Jetzt starten» → 3-2-1 → Text vorlesen (Aufnahme läuft) → «Fertig».
Die Aufnahme wird als WAV-Datei auf dem Computer gespeichert (Ordner «Downloads»),
z. B. `6c_Muster_Lena_2026-11-26_10-15.wav`. Danach gibt das Kind sie über den Knopf
«Aufnahme abgeben» ab: Er öffnet den OneDrive-Link «Dateien anfordern» des Ordners `Aufnahmen`.
Es ist keine Anmeldung nötig, und die Kinder sehen die Dateien der anderen nicht.

GitHub speichert keine Aufnahmen.

## Ordner in OneDrive (`De/1-min-Lesetest`)

| Ordner | Zugriff |
|---|---|
| `Aufnahmen` | Ziel des Abgabe-Links. Mit Léonie Huck teilen (Bearbeiten). |
| `Backup` | Nur Simon. Wird per Power-Automate-Flow befüllt (siehe unten). |

Der Abgabe-Link steht in `config.js` (`uploadUrl`). Ohne Link läuft die Seite im Probemodus.

## Backup per Power Automate (Standardlizenz genügt)

https://make.powerautomate.com → *Automatisierter Cloud-Flow*

1. Trigger: **OneDrive for Business – Wenn eine Datei erstellt wird (nur Eigenschaften)**, Ordner `Aufnahmen`
2. Aktion: **Datei kopieren** – Datei: *ID* aus dem Trigger, Zielordner: `Backup`

## Neuer Text / neue Anweisung

- Text: `text.js` (Titel und Absätze)
- Anweisung: `anweisung.mp3` ersetzen
- Klassen: `classes` in `config.js`
