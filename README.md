# 1-Minuten-Lesetest

Webseite: https://joetunheim.github.io/lesetest/

Ablauf für die Kinder: anmelden → Klasse wählen → Anweisung anhören → «Ich bin bereit. Jetzt starten»
→ 3-2-1 → Text vorlesen (Aufnahme läuft) → «Fertig» → Datei wird gespeichert.

Die Aufnahme wird als WAV-Datei (Mono, 22 kHz, ca. 2,6 MB pro Minute) gespeichert, zum Beispiel
`6c_Muster_Lena_2026-11-26_10-15.wav`. Die Dateien gehen direkt in OneDrive, GitHub speichert keine Aufnahmen.

Solange in `config.js` keine `clientId` steht, läuft die Seite im **Probemodus**: Das Kind tippt
den Namen ein, und die Aufnahme wird auf dem Gerät heruntergeladen.

## Einrichtung (einmalig)

### 1. Ordner in OneDrive

| Ordner | Wer hat Zugriff |
|---|---|
| `Eingang` | Kinder dürfen hochladen (Freigabelink, siehe Schritt 3) |
| `Aufnahmen` | Simon + Léonie Huck (Bearbeiten) |
| `Backup` | nur Simon (nicht in einem Ordner anlegen, der geteilt ist) |

### 2. App-Registrierung in Microsoft Entra (Informatik oder selbst, falls erlaubt)

1. https://entra.microsoft.com → *App-Registrierungen* → *Neue Registrierung*
   - Name: `1-Minuten-Lesetest`
   - Kontotypen: *Nur Konten in diesem Organisationsverzeichnis*
   - Umleitungs-URI: Plattform **Single-Page-Anwendung (SPA)**, `https://joetunheim.github.io/lesetest/`
     (zusätzlich `https://joetunheim.github.io/lesetest/index.html` eintragen)
2. *API-Berechtigungen* → Microsoft Graph → Delegiert → `Files.ReadWrite.All` hinzufügen
   (`openid`, `profile`, `User.Read` sind Standard).
3. **Administratorzustimmung erteilen** (muss die Informatik machen, falls Kinder selbst nicht zustimmen dürfen).
4. *Anwendungs-ID (Client)* und *Verzeichnis-ID (Mandant)* in `config.js` bei `clientId` und `tenantId` eintragen.

### 3. Freigabelink für den Eingangsordner

OneDrive im Web → Ordner `Eingang` → *Teilen* → *Personen in Volksschule Kriens mit dem Link* → **Bearbeiten**
→ Link kopieren → in `config.js` bei `uploadFolderShareUrl` eintragen.

### 4. Power-Automate-Flow (Standardlizenz genügt)

https://make.powerautomate.com → *Automatisierter Cloud-Flow*

1. Trigger: **OneDrive for Business – Wenn eine Datei erstellt wird (nur Eigenschaften)**, Ordner `Eingang`
2. Aktion: **Datei kopieren** – Datei: *ID* aus dem Trigger, Zielpfad: Ordner `Backup`
3. Aktion: **Datei verschieben oder umbenennen** – Datei: *ID*, Zielpfad: `…/Aufnahmen/` + *Dateiname*

So liegt jede Aufnahme nur kurz im Eingang und die Kinder können die Aufnahmen der anderen nicht anhören.

### 5. Testen

Mit dem eigenen Konto einmal durchspielen. Die Datei muss in `Aufnahmen` und `Backup` erscheinen.

## Neuer Text / neue Anweisung

- Text: `text.js` (Titel und Absätze)
- Anweisung: `anweisung.mp3` ersetzen
- Klassen: `classes` in `config.js`
