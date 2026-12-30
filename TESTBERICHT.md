# Testbericht – Trennung in zwei Projekte

- Eigenständige Kopie des PWA-Ordners in einem temporären Verzeichnis ohne Elternprojekt getestet.
- Build mit Test-HTTPS-URL: 24 öffentliche Dateien, alle statischen Prüfungen erfolgreich.
- Build ohne URL: 20 öffentliche Dateien, alle statischen Prüfungen erfolgreich.
- CAD-Kopien sind bytegleich mit den Forschungsoriginalen. JavaScript-Syntax, relative Pfade, Manifest, Cache-Dateiliste und QR-Ziel-Links geprüft.
- Beide Workflow-YAML-Dateien syntaktisch eingelesen. In einem temporären Git-Repository geprüft, dass Workflows und fünf STL-Dateien eingecheckt werden und `_site/` ausgeschlossen bleibt.
- Browser-Smoke-Test gestartet, aber lokaler HTTP-Aufruf durch die Browser-Richtlinie blockiert (`ERR_BLOCKED_BY_ADMINISTRATOR`). Echte Offline-Nutzung und Installation bleiben offen; der HTTP-/Offline-Test ist weiterhin verpflichtend vor dem GitHub-Pages-Deployment.
- Kein GitHub-Repository erstellt und kein Remote-Deployment durchgeführt. Die Zieladresse ist noch nicht bekannt. QR-Codes entstehen beim Deployment.
- Die fachlichen Dokumente und physisch noch nicht erprobten Druckmodelle wurden inhaltlich nicht geändert (README-Pfade angepasst). Die PWA enthält eigene öffentliche CAD-Kopien, keine Laufzeit- oder Build-Abhängigkeit zum Elternprojekt.
