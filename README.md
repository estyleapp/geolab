# GeoLab PWA – eigenständiges GitHub-Projekt

Diese statische PWA ist ein vollständiges Repository. Sie kann beliebig aus dem übergeordneten GeoLab-Projekt herauskopiert werden. Kein Backend, kein npm-Build und keine Abhängigkeiten vom Elternordner.

## Inhalt

- `index.html`, `style.css`, `app.js`, `guide.js`, `research-v3.js`: Anwendung und Lerninhalte
- `manifest.webmanifest`, `sw.js`, `assets/`: PWA-Installation, Offline-Cache und Icons
- `stand.html`: druckbare Standkarten
- `anleitung.html`, `anleitung.js`: lesbare Bau- und Druckanleitung aus der Markdown-Quelle
- `stl-viewer.js`: interaktive 3D-Vorschau der STL-Druckteile in den Stationen
- `sand-simulation.js`: interaktive 2D-Körnermodelle mit Schwerkraft und Kornkontakten für Gebirgsfaltung, Rippelbildung und Schüttkegel
- `modelle/`: öffentliche STL-/OpenSCAD-Dateien, Druckanleitung und Prüfbericht
- `scripts/`: Build, statische Prüfungen, Playwright-Browsertest
- `.github/workflows/`: eigenständiges CI und GitHub-Pages-Deployment
- `_site/`: beim Build erzeugte öffentliche Website (nicht einchecken)

## Lokal entwickeln

Python 3.10+ und für die statischen Prüfungen Node.js (CI: Node 22). Alle folgenden Befehle werden in diesem PWA-Repository ausgeführt:

```bash
python3 scripts/build_pwa.py
python3 scripts/check_pwa.py
python3 -m http.server 8080 --directory _site
```

Im Browser `http://localhost:8080/` öffnen. Nicht per Doppelklick auf `index.html` starten: Der vollständige Offline-Cache entsteht erst beim Build. Ohne öffentliche URL bleiben die QR-Platzhalter stehen.

## GitHub Pages

Ein neues, leeres Repository `geolab-pwa` anlegen. Nur den Inhalt dieses Ordners einschließlich `.github/` und `.gitignore` einchecken. Aus diesem Ordner:

```bash
git init -b main
git add .
git commit -m "Initial GeoLab PWA"
git remote add origin https://github.com/DEIN-ACCOUNT/geolab-pwa.git
git push -u origin main
```

1. Settings → Pages → Build and deployment → Source → GitHub Actions.
2. Actions → Deploy GeoLab PWA to Pages → Run workflow (Branch `main`).
3. Die unter Settings → Pages angezeigte Website öffnen, beispielsweise `https://DEIN-ACCOUNT.github.io/geolab-pwa/`.

Jeder weitere Push auf `main` startet Build, Prüfungen und Deployment. Pull Requests und Pushes auf andere Branches starten CI. Die Workflows verwenden den Repository-Root dieses PWA-Projekts, nicht den Elternordner. Kein separater `gh-pages`-Branch, kein persönlicher Zugriffstoken. Falls ein anderer Standardbranch gewünscht ist, die Branch-Filter in beiden Workflows ändern.

Veröffentlicht wird ausschließlich die explizite Allowlist in `scripts/build_pwa.py` als `_site/`. Der Deployment-Workflow verwendet für die QR-Codes die HTTPS-Adresse `https://eskyna.de/geolab/`, auch wenn GitHub Pages noch eine HTTP-Adresse meldet, und berechnet die Service-Worker-Version aus den öffentlichen Dateiinhalten. Relative Pfade und Hash-Routing erlauben Projektunterpfade und eigene Domains. Bei einer URL-Änderung `PAGES_URL` in `.github/workflows/deploy-pages.yml` anpassen, erneut deployen und Standkarten neu drucken. HTTPS muss für die gewählte Domain tatsächlich funktionieren; diese Einstellung erzwingt keine HTTPS-Weiterleitung.

## Lokale CI-Tests

```bash
python3 -m pip install -r scripts/requirements-test.txt
python3 -m playwright install chromium
python3 scripts/build_pwa.py --base-url https://example.github.io/geolab-pwa/
python3 scripts/check_pwa.py --base-url https://example.github.io/geolab-pwa/
python3 scripts/smoke_browser.py
```

Unter Linux ggf. `python3 -m playwright install --with-deps chromium`. Mit `CHROMIUM_EXECUTABLE` lässt sich ein vorhandener Chromium-Browser auswählen. Der HTTP-/Offline-Test muss vor Veröffentlichung erfolgreich durchlaufen. Die Beispiel-URL dient nur dem Test und ist keine produktive URL.

## Modelle und Daten

Die CAD-Dateien unter `modelle/` sind eine eigenständige Veröffentlichungskopie der Forschungsoriginale. Bei Änderungen diese Kopie bewusst aktualisieren und die Tests erneut ausführen. Neue öffentliche Dateien in die Build-Allowlist aufnehmen. Der Build benötigt ausschließlich Dateien in diesem Repository.

Browserdaten bleiben lokal und sind an die Origin (Schema, Host, Port) gebunden. Andere Pfade auf derselben Origin teilen den Browserspeicher; daher nur eine produktive GeoLab-Installation je Origin nutzen, wenn Daten getrennt bleiben sollen. V3-Projektdaten vor einem Adresswechsel als JSON sichern und in der Ziel-App wiederherstellen, V1/V2-Messdaten getrennt als CSV exportieren. Keine personenbezogenen oder vertraulichen Forschungsdaten einchecken; lokal z. B. unter `private-data/` sichern (ignoriert). Kein Tracking im Anwendungscode; der Hostinganbieter kann eigene technische Protokolle führen.

Die 3D-Vorschau in jeder Station verwendet WebGL und die mitgelieferten ASCII-STL-Dateien. Das Modell lässt sich per Maus, Touch oder Pfeiltasten drehen und über die Schaltflächen vergrößern. Nach erfolgreicher Offline-Einrichtung funktioniert auch die Vorschau ohne Internet; die Originaldateien bleiben separat herunterladbar. Zusätzlich verwenden die Stationen ein zweidimensionales Körnermodell mit Schwerkraft, Stößen und vereinfachter Reibung. Wählbar sind Quarzsand, Muschel-/Kalksand, Vulkansand/Basalt sowie Rund- und Kantkies. Zu jeder Auswahl zeigt die App einen kurzen Lernimpuls mit einer Beobachtungsfrage. Im Modell unterscheiden sich die Materialien durch angenäherte Dichte, Reibung und Farbe. Korngröße und Simulationsgeschwindigkeit (1×, 2×, 4×; bei GeoRipple auch 8×) lassen sich auch während der laufenden Simulation ändern. Bei GeoFold und GeoRipple kann eine weitere Sandschicht aufgeschüttet werden; neue Körner übernehmen ausgewählte Größe und Material, bereits vorhandene behalten ihre Eigenschaften. Das Simulationstempo verändert nicht die eingestellte Versuchsfrequenz des Taktgebers und kann auf langsameren Geräten geringer ausfallen.

GeoRipple bietet ein horizontales Wasserbecken, einen flach geneigten Strand und ein offenes Meer. Das Meer hat keine seitlichen Wände: Die Sandkörner laufen durch eine periodische Domäne und werden an der Gegenkante fortgesetzt. Wellenhöhe (0,3–1,0 m), Wassertiefe (2–8 m) und Wellenperiode (4–10 s) lassen sich dort einstellen. Die Wellenzahl wird numerisch aus der linearen Dispersionsrelation bestimmt; daraus folgt die bodennahe Orbitalgeschwindigkeit. Eine wellenreibungsabhängige Schubspannung und die dimensionslose Shields-Zahl schätzen ein, wann Korntransport einsetzen kann. Nur exponierte Körner erhalten die berechnete Strömungskraft; unterhalb der kritischen Shields-Schwelle wird kein fluidbedingter Transport angesetzt. Am Strand berücksichtigt die Bodenreibung die Neigung; trockene Körner erhalten keine Strömungskraft. Unter Wasser wird die Gewichtskraft um den hydrostatischen Auftrieb reduziert. Die kritische Shields-Schwelle hängt näherungsweise von der Korngröße ab. Reibungsbeiwert, Formwiderstand und Korndurchmesser bleiben Näherungen. In der umschaltbaren Körneransicht wird die Sandoberfläche aus den Partikelpositionen rekonstruiert; kurze Läufe müssen daher keine deutlich sichtbaren Rippel ergeben. Die grafische Füllung unter den Partikeln ist eine Darstellungshilfe, keine Berechnung von Poren oder Wasser zwischen Körnern.

Die Hauptansicht startet mit dem schematischen **Rippelmodell**; die Rippel-Lupe zeigt dasselbe Bett stärker vertikal vergrößert. Die Schaltfläche „Körneransicht“ wechselt zur getrennt berechneten Partikelsimulation, ohne den Modellzustand zurückzusetzen. Ein vereinfachter, massenerhaltender Austausch zwischen benachbarten Bettzellen verstärkt kleine Unebenheiten und begrenzt ihr Wachstum; die Parameter sind für die Darstellung gewählt, nicht empirisch kalibriert. Die lokale Mobilität verwendet dieselben Wellen und die Eigenschaften der jeweils obersten Körner; bei Unterschreiten der Transportgrenze oder trockenem Bett erfolgt kein Austausch. Im Meer ist das Modell periodisch, sonst an den Seiten geschlossen. Das Bettmodell berechnet keine Strömungswirbel und ist nicht mit der Kornbewegung rückgekoppelt: Das angezeigte Muster ist weder eine Vergrößerung der Körneransicht noch eine Vorhersage für einen echten Versuch. Pause, Zurücksetzen und Umgebungswechsel gelten für beide Modelle.

Im Rippelmodell werden die vorhandenen Körner mit ihrer jeweiligen Größe und Materialfarbe zur Veranschaulichung auf die modellierte Bettform übertragen. Die Lupe zeigt eine Auswahl dieser Körner zusätzlich vergrößert. Die gezeichneten Positionen sind nicht die berechneten Positionen der Körnersimulation. Eine geänderte Auswahl gilt für hinzugefügte Schichten; „Zurücksetzen“ erzeugt ein neues Bett mit der aktuellen Auswahl.

Der Hinweis über dem Becken zeigt an, ob die Welle im Rippelmodell überhaupt Sand bewegt; bei zu schwacher Anregung bleibt das Bett unverändert. Hub und Frequenz können während des Laufens geändert werden, ohne die Simulation zu pausieren oder die bereits erreichten Wellenzyklen neu zu berechnen.

Bei GeoSlope lassen sich Material und Schüttmenge variieren. Kornform, Materialparameter und sämtliche Simulationsumgebungen sind stark vereinfacht. Die Simulation ist nicht validiert, nicht maßstabsgetreu und liefert keine Messvorhersagen. Die HTML-Anleitung wird aus `modelle/START_HIER.md` angezeigt. Sie unterstützt Überschriften, Absätze, Listen, Fettschrift und HTTPS-Links.

Die Sandsimulation kann über „Vollbild öffnen“ in einer bildschirmfüllenden Ansicht betrachtet werden. „Vollbild schließen“ oder Esc beendet sie wieder; wenn der Browser echtes Vollbild nicht unterstützt, verwendet GeoLab eine erweiterte Dialogansicht.

Die Körnerphysik wird in festen Zeitschritten mit begrenzter Nachberechnung ausgeführt, damit Animation und Berechnung bei unterschiedlichen Bildraten stabiler bleiben. Kontakte verwenden gedämpfte Impulse, lastabhängige Coulomb-Reibung und eine massengewichtete Überlappungskorrektur; für die Masse gilt eine 2D-Näherung proportional zur Kreisfläche. Reibung an der geneigten Strandfläche wird ebenfalls mit Coulomb-Reibung angenähert. Die Reibung eines Korns bleibt auch erhalten, wenn später weiteres Material hinzugefügt wird. Das bleibt ein vereinfachtes zweidimensionales Modell, keine validierte DEM- oder Strömungssimulation.

Eine farbige Grundfläche verbindet die dargestellten Körner optisch zu einer durchgängigen Sandschicht. Das ist eine transparente Darstellungshilfe; Porenräume oder Wasserströmung zwischen den Körnern werden dadurch nicht simuliert.

Physische Drucke, QR-Scan, iOS-/Android-Installation, tatsächlichen Offline-Betrieb und Standablauf vor dem Wettbewerb prüfen. Die Modelle sind nicht physisch erprobt.
