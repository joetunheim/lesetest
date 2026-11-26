// Einstellungen für den 1-Minuten-Lesetest.
window.LESETEST_CONFIG = {
  // OneDrive-Link «Dateien anfordern» für den Ordner «Aufnahmen».
  // Leer = Probemodus: Die Aufnahme wird nur auf dem Gerät gespeichert.
  uploadUrl: "https://volksschulekriens-my.sharepoint.com/:f:/g/personal/simon_poland_volksschule-kriens_ch/IgA7aGke0zeGRbLrroCSt1E4ASuZuTReumVAJaz1nh32BVg",

  // Auswahl auf der Startseite (Jahrgang + Klasse)
  classes: ["5a", "6a", "5c", "6c"],

  // Sicherheitsgrenze: Aufnahme stoppt spätestens nach so vielen Sekunden
  maxSeconds: 300,

  // Abtastrate der gespeicherten WAV-Datei (Mono). 22050 Hz reicht für Sprache.
  sampleRate: 22050,
};
