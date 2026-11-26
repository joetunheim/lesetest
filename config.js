// Einstellungen für den 1-Minuten-Lesetest.
// Solange clientId leer ist, läuft die Seite im Probemodus:
// Name wird eingetippt, die Aufnahme wird auf dem Gerät gespeichert statt in OneDrive.
window.LESETEST_CONFIG = {
  // Microsoft-Entra-App-Registrierung (Plattform „Single-page application“)
  clientId: "",
  // Tenant-ID oder Domain der Volksschule Kriens; "organizations" = jedes Schul-/Firmenkonto
  tenantId: "organizations",

  // Freigabelink des Eingangsordners in deinem OneDrive
  // („Personen in Volksschule Kriens mit dem Link“ – Bearbeiten erlaubt)
  uploadFolderShareUrl: "",

  // Auswahl auf der Startseite (Jahrgang + Klasse)
  classes: ["5a", "6a", "5c", "6c"],

  // Sicherheitsgrenze: Aufnahme stoppt spätestens nach so vielen Sekunden
  maxSeconds: 300,

  // Abtastrate der gespeicherten WAV-Datei (Mono). 22050 Hz reicht für Sprache.
  sampleRate: 22050,
};
