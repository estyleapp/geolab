# GeoLab V1 - Drei Mitmach-Demonstratoren

Stand: 29.12.2026. **Erste Prototypen, nicht physisch getestet.** Alle 5 STL-Dateien wurden aus den enthaltenen parametrischen OpenSCAD-Dateien exportiert und auf geschlossene, zusammenhaengende, korrekt orientierte Netze geprueft. Passungen, Druckbarkeit auf dem jeweiligen Drucker, Funktion, Dauer und Lerneffekt sind noch experimentell zu pruefen.

## Drucken

- 0,4-mm-Duese, 0,2-mm-Schichthoehe; STL in Millimetern importieren (100 %).
- Alle Teile bereits in vorgesehener Druckorientierung; keine Stuetzen vorgesehen. Slicer-Vorschau kontrollieren.
- GeoFold / GeoSlope: PLA oder PETG, 3-4 Waende, 15-25 % Infill. GeoRipple: PETG, 4 Waende, moeglichst 100 % Infill (Auftrieb reduzieren).
- Kontrastreiche, eher neutrale Farben: z.B. hellgrau oder dunkelblau. GeoSlope-Winkelmarkierungen bei Bedarf mit abwischbarer Kontrastfarbe nachziehen.
- GeoFold: Schlitzbreite 2,5 mm; Fenster 2,0 mm stark. Toleranzen ggf. im OpenSCAD-Modell anpassen; Kanten der Fenster entgraten. Acryl/PET-Platten nicht von Kindern schneiden lassen.

## 01 GeoFold: Gebirge erschaffen

**Druck:** GeoFold_Base.stl (180 x 82 x 63 mm) und GeoFold_Pusher.stl (66,2 x 54 x 34 mm).
**Zusaetzlich:** zwei transparente, starre, entgratete Scheiben 170,5 x 60 x 2 mm, 2-3 Farben gewaschener, trockener, staubarmer Sand aehnlicher Koernung (z.B. 0,2-0,6 mm), kleiner Loeffel, Lineal, Auffangwanne. Bei Bedarf Fenster oben aussen mit Klebeband gegen Herausdruecken sichern.

1. Scheiben in die beiden Laengsnuten setzen. Schieber mit flacher Seite zum festen Endanschlag einstellen (Griff zeigt vom Sand weg). Anfangs ca. 130 mm Abstand zwischen Schieberflaeche und Endwand.
2. Zwischen Schieber und Endwand vier bis sechs gleichmaessige, horizontale Lagen von 3-4 mm Dicke einfuellen. Glattstreichen ohne festzudruecken.
3. Schieber langsam, moeglichst gerade, 40-60 mm nach vorn bewegen, zwischendurch anhalten. Nicht gegen blockierten Schieber druecken. Seitlich die Verformung beobachten.
4. Horizontale Verkuerzung und maximale Hoehe messen. Versuche mit gleicher Ausgangslaenge und Schichtdicke wiederholen.
5. Neustart: Sand in eine Auffangwanne entleeren, Schieber zuruecksetzen, mit neuem Schichtsand fuellen. Gemischten Sand getrennt sammeln, nicht versuchen am Stand zu trennen.

**Hypothese:** Bei zunehmender Verkuerzung entstehen staerkere Verformungen. Das Modell zeigt granulare Verformung und Ueberschiebungen; keine vollstaendige physikalische Skalierung realer Plattentektonik.

## 02 GeoRipple: Sandrippel erzeugen

**Druck:** GeoRipple_Tray.stl (155 x 76 x 75 mm, integrierter Griff).
**Zusaetzlich:** steife transparente Box mit flachem Boden (Innenmasse im Bewegungsbereich ca. 210-240 x 85-100 x mindestens 70 mm; Grifffreiheit und Bewegung pruefen), gewaschener, moeglichst gleichkoerniger Sand ca. 0,2-0,4 mm, Wasser, Handtuch/Auffangwanne, Lineal und Klebeband, Metronom optional. Keine Motoren.

1. Sandschale einsetzen, Sand ca. 5-6 mm hoch glatt einfuellen. Wasser vorsichtig an der Boxwand einfuellen, ca. 25-35 mm ueber Sand. Griff muss herausragen.
2. Zwei Klebebandmarken aussen an der Box anbringen, zunaechst 30 mm Abstand (Hub = gesamte Weglaenge von links nach rechts; Amplitude = halber Hub).
3. Schale am Griff gleichmaessig horizontal zwischen den Markierungen hin und her bewegen. Nicht die ganze Box schuetteln. Start: 0,7-1 Hz (eine vollstaendige Hin-und-her-Bewegung pro Sekunde bei 1 Hz), 100-300 Zyklen als Testfenster. Falls kein Muster: Hub/Frequenz einzeln aendern, z.B. 20/30/40 mm und 0,5/0,8/1,1 Hz, ohne Anschlagen oder Spritzen. Die Werte sind Startvorschlaege, keine validierte Rezeptur.
4. Bewegungsrichtung und Rippelabstand dokumentieren. Mit Lineal ueber mehrere Wellenkaemme messen (Abstand erster bis letzter Kamm geteilt durch Zahl der Zwischenraeume). Falls kein erkennbares Muster entsteht: als Nullergebnis notieren.
5. Neustart: Schale herausheben, Sand in der Schale vorsichtig glatten, erneut einsetzen. Wasser bei Bedarf wechseln. Am Stand ein eigenes Foto eines gelungenen Vorversuchs oder eine zweite Probe zeigen, wenn die Rippelbildung zu lange dauert.

**Hypothese:** Der Hub beeinflusst die sich ausbildende Rippelwellenlaenge; die Geschwindigkeit bestimmt mit, ob Sand ueberhaupt mobilisiert wird. Kleine Behaelter und Randeffekte koennen die Ergebnisse beeinflussen. Vor dem Stand unbedingt erproben; bei fehlender Reproduzierbarkeit nur als Prototyp mit dokumentiertem Vorversuch zeigen oder durch GeoSlope ersetzen.

## 03 GeoSlope: Hangstabilitaet verstehen

**Druck:** GeoSlope_Tube.stl (Innendurchmesser 44 mm, Hoehe 55 mm) und GeoSlope_Gauge.stl (82 x 71 x 2,6 mm).
**Zusaetzlich:** flache Auffangwanne (mindestens ca. 160 x 160 mm), trockener Sand und feiner Kies (z.B. gerundet und kantig), Lineal, ggf. Smartphone fuer Seitenfotos. Fuer die Messreihe nur trockene, lose Materialien verwenden; feuchter Sand kann zusammenhaengende, nicht konische Formen erzeugen.

1. Rohr senkrecht auf waagerechte Wanne stellen (breite Griffkante oben). Mit lockerem Material bis zur Oberkante fuellen, nicht verdichten.
2. Rohr langsam gerade nach oben abheben. Ein Schuettkegel entsteht.
3. Winkelmesser neben oder hinter dem Kegel auf gleicher Ebene senkrecht halten; von der Seite auf Hoehe des Kegels schauen. Lange Linien alle 10 Grad, kurze Linien dazwischen alle 5 Grad. Alternativ Hoehe h und mittleren Basisdurchmesser D messen: alpha = atan(2*h/D), in Grad. Nur fuer annaehernd symmetrische Kegel. Winkelmessung am Foto moeglich.
4. Mit anderem Material und gleicher Einfuellhoehe wiederholen. Optional in getrenntem Schauexperiment trockenen und leicht feuchten Sand vergleichen (keine direkte Kegelwinkelauswertung, falls Klumpen/Zylinder stehen bleiben).
5. Neustart: Material in den Vorratsbehaelter zurueckgeben, Rohr wieder aufstellen.

**Hypothese:** Kornform und Oberflaechenreibung beeinflussen den Schuettwinkel. Ein Schuettkegel ist ein vereinfachtes Modell granularer Stabilitaet, nicht eine Simulation aller Ursachen realer Erdrutsche.

## Standbetrieb und eigene Forschung

- Erst GeoFold und GeoSlope sicher funktionsfaehig bekommen. GeoRipple als drittes Highlight nach erfolgreichem Test.
- Nur gewaschene, staubarme Materialien verwenden, nichts einatmen oder verschlucken; trockenen Sand nicht aufwirbeln, keine losen Kleinteile fuer kleine Kinder. Wasser in Auffangwanne, sofort wegwischen. Keine Elektrik am Wasser. Schieber langsam bewegen und Finger von Spalten fernhalten.
- Pro Versuch eine Groesse aendern und die anderen konstant halten. Mindestens 5 Wiederholungen pro Bedingung; bei GeoRipple besonders auf Ausfaelle, Zyklenzahl und Wiederholbarkeit achten.
- Ergebnisse als eigene Messwerte zeigen, nicht als vorgegebene Erfolgszahlen. Notiere auch Fehlversuche und Aenderungen am Design.
- Gemeinsam fuer alle Demonstratoren erfassen: Druckmaterial, tatsaechliche Materialkosten, Aufbauzeit, Versuchsdauer, Ruecksetzzeit, Erfolg/Fehlversuch.

## Quellen zur fachlichen Grundlage

- GFZ, Geowissenschaftliche Experimente: https://www.gfz.de/presse/gfz-schuelerlabor/geowissenschaftliche-experimente
- Leibniz-IPN, System Erde, Plattentektonik und Vulkanismus (Sandkastenexperimente): https://archiv.leibniz-ipn.de/System_Erde/pdf/05_Begleittext_oL.pdf
- USGS, Making Waves and Ripples in a Giant Flume in Japan: https://www.usgs.gov/node/279080
- Smith & Sleath (2005), Transient ripples in oscillatory flows: https://www.sciencedirect.com/science/article/abs/pii/S0278434304002948
- Western Oregon University, Angle of Repose (Unterrichtsexperiment): https://people.wou.edu/~taylors/g322/angle_of_repose_activity.pdf
