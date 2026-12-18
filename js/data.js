/* Matheinseln – Inhalte (Diagnose, Training, Expertenmissionen).
   Aufgaben lassen sich hier ändern, ohne die Spiellogik anzufassen.
   Antworttypen: num (Zahl), frac (gekürzter Bruch), expr (Term), choice (Auswahl),
   order (Reihenfolge), text (freie Antwort). m = typische Fehler mit Rückmeldung. */
(function (g) {
  'use strict';
  const N = (a, m, u, x) => Object.assign({ k: 'num', a, m, u }, x);
  const F = (n, d, m) => ({ k: 'frac', a: [n, d], m });
  const E = (a, simp, m) => ({ k: 'expr', a, simp, m });
  const Ch = (o, a) => ({ k: 'choice', o, a: a || 0 });
  const O = (items, a, m) => ({ k: 'order', items, a, m });
  const X = { pre: 'x =' };

  const TOPICS = [
    { id: 1, name: 'Rationale Zahlen', isle: 'Vorzeichen-Vulkan', to: 'Zum Vorzeichen-Vulkan', badge: 'Vorzeichen-Kompass',
      tip: 'Verschiedene Vorzeichen: größerer Betrag minus kleinerer Betrag. Beim Malnehmen und Teilen ergeben gleiche Vorzeichen plus.' },
    { id: 2, name: 'Brüche und Dezimalzahlen', isle: 'Bruch-Bucht', to: 'Zur Bruch-Bucht', badge: 'Bruch-Anker',
      tip: 'Plus und minus: erst gleichnamig machen. Mal: Zähler mal Zähler, Nenner mal Nenner. Geteilt: mit dem Kehrwert malnehmen.' },
    { id: 3, name: 'Prozentrechnung', isle: 'Prozent-Hafen', to: 'Zum Prozent-Hafen', badge: 'Prozent-Segel',
      tip: 'Rechne zuerst 1 % oder 10 % aus und rechne dann hoch. Prozentwert = Grundwert · p/100.' },
    { id: 4, name: 'Terme', isle: 'Term-Turm', to: 'Zum Term-Turm', badge: 'Term-Fernrohr',
      tip: 'Fasse nur gleichartige Glieder zusammen. Beim Ausmultiplizieren nimmst du jedes Glied in der Klammer mit dem Faktor davor mal.' },
    { id: 5, name: 'Lineare Gleichungen', isle: 'Waage-Insel', to: 'Zur Waage-Insel', badge: 'Gleichungs-Ruder',
      tip: 'Was du auf einer Seite tust, tust du auch auf der anderen: erst x auf eine Seite, dann die Zahlen auf die andere, dann teilen.' },
  ];

  const SELF = [
    [1, 'mit negativen Zahlen addieren und subtrahieren.'],
    [1, 'mit negativen Zahlen multiplizieren und dividieren.'],
    [1, 'negative Zahlen der Größe nach ordnen.'],
    [2, 'Brüche kürzen und erweitern.'],
    [2, 'Brüche addieren, multiplizieren und dividieren.'],
    [2, 'Brüche in Dezimalzahlen umwandeln.'],
    [3, 'den Prozentwert berechnen (z. B. 20 % von 50 €).'],
    [3, 'den Prozentsatz und den Grundwert berechnen.'],
    [3, 'Rabatte und Preiserhöhungen berechnen.'],
    [4, 'gleichartige Glieder zusammenfassen.'],
    [4, 'Klammern ausmultiplizieren, auch mit Minus davor.'],
    [4, 'einen Term zu einer Situation aufstellen.'],
    [5, 'einfache Gleichungen wie 3x − 5 = 16 lösen.'],
    [5, 'Gleichungen mit x auf beiden Seiten lösen.'],
    [5, 'zu einem Text eine Gleichung aufstellen.'],
  ];

  const REFL = [
    'Bei welchem Thema hast du dich besser eingeschätzt, als du warst? Woran könnte das liegen?',
    'Welcher Fehler ist dir mehr als einmal passiert?',
    'Mein Ziel für die nächsten zwei Förderstunden:',
  ];

  const DIAG = [
    { id: '1a', t: 1, q: '(−7) + 12 =', sol: '12 − 7 = 5', p: [N(5, [
      [-19, 'Du hast die Beträge addiert. Bei verschiedenen Vorzeichen rechnest du: größerer Betrag minus kleinerer Betrag.'],
      [-5, 'Das Vorzeichen stimmt nicht: 12 hat den größeren Betrag, also ist das Ergebnis positiv.']])] },
    { id: '1b', t: 1, q: '−4 − 9 =', sol: '−4 − 9 = −(4 + 9) = −13', p: [N(-13, [
      [-5, 'Du hast die Beträge subtrahiert. Von −4 aus gehst du noch 9 Schritte nach links.'],
      [5, 'Du hast die Beträge subtrahiert. Von −4 aus gehst du noch 9 Schritte nach links.'],
      [13, 'Der Betrag stimmt, aber das Minus fehlt.']])] },
    { id: '1c', t: 1, q: '(−6) · (−8) =', sol: 'Gleiche Vorzeichen ergeben plus: 6 · 8 = 48', p: [N(48, [[-48, 'Minus mal minus ergibt plus.']])] },
    { id: '1d', t: 1, q: '(−36) : 4 =', sol: 'Verschiedene Vorzeichen ergeben minus: 36 : 4 = 9, also −9', p: [N(-9, [[9, 'Minus geteilt durch plus ergibt minus.']])] },
    { id: '1e', t: 1, q: 'Ordne von klein nach groß. Tippe die Zahlen der Reihe nach an.', sol: '−3 < −2,5 < −0,75 < 0,5 < 1. Je weiter links auf dem Zahlenstrahl, desto kleiner.',
      p: [O(['−2,5', '1', '−3', '0,5', '−0,75'], [2, 0, 4, 3, 1], [[[4, 0, 2, 3, 1], 'Du hast die negativen Zahlen wie positive geordnet. Bei negativen Zahlen gilt: Je größer der Betrag, desto kleiner die Zahl.']])] },
    { id: '1f', t: 1, q: 'Morgens sind es −8 °C. Bis mittags steigt die Temperatur um 11 Grad. Wie warm ist es mittags?', sol: '−8 + 11 = 3, also 3 °C', p: [N(3, [
      [-19, 'Die Temperatur steigt. Du musst also addieren: −8 + 11.'],
      [19, 'Die Temperatur steigt von −8 aus. Rechne −8 + 11.'],
      [-3, 'Das Vorzeichen stimmt nicht: 11 hat den größeren Betrag, also ist das Ergebnis positiv.']], '°C')] },

    { id: '2a', t: 2, q: 'Kürze vollständig: 18/24', sol: 'Durch 6 kürzen: 18/24 = 3/4', p: [F(3, 4)] },
    { id: '2b', t: 2, q: '2/3 + 1/4 = (vollständig gekürzt)', sol: '8/12 + 3/12 = 11/12', p: [F(11, 12, [[[3, 7], 'Du hast Zähler und Nenner einzeln addiert. Bringe die Brüche zuerst auf den Nenner 12.']])] },
    { id: '2c', t: 2, q: '3/5 · 10/9 = (vollständig gekürzt)', sol: '30/45, durch 15 kürzen: 2/3', p: [F(2, 3, [
      [[27, 50], 'Du hast über Kreuz multipliziert. Rechne Zähler mal Zähler und Nenner mal Nenner.'],
      [[50, 27], 'Du hast über Kreuz multipliziert. Rechne Zähler mal Zähler und Nenner mal Nenner.']])] },
    { id: '2d', t: 2, q: '4/7 : 2 = (vollständig gekürzt)', sol: 'Teile den Zähler: 4 : 2 = 2, also 2/7', p: [F(2, 7, [[[8, 7], 'Du hast mit 2 multipliziert statt geteilt.']])] },
    { id: '2e', t: 2, q: 'Schreibe 3/8 als Dezimalzahl.', sol: '3 : 8 = 0,375', p: [N(0.375, [
      [0.38, 'Gib den genauen Wert an, nicht gerundet.'],
      [0.4, 'Gib den genauen Wert an, nicht gerundet.'],
      [3.8, 'Rechne 3 : 8. Das Ergebnis ist kleiner als 1.'],
      [2.6667, 'Du hast 8 : 3 gerechnet. Richtig ist Zähler durch Nenner: 3 : 8.']])] },
    { id: '2f', t: 2, q: '0,4 · 0,3 =', sol: '4 · 3 = 12, zwei Nachkommastellen: 0,12', p: [N(0.12, [
      [1.2, 'Zähle die Nachkommastellen: 0,4 und 0,3 haben zusammen zwei.'],
      [0.012, 'Zähle die Nachkommastellen: 0,4 und 0,3 haben zusammen zwei.'],
      [0.7, 'Du hast addiert statt multipliziert.']])] },

    { id: '3a', t: 3, q: 'Schreibe 0,07 in Prozent.', sol: '0,07 = 7/100 = 7 %', p: [N(7, [[0.7, '0,07 sind 7 Hundertstel, also 7 %.'], [70, '0,07 sind 7 Hundertstel, also 7 %.']], '%')] },
    { id: '3b', t: 3, q: 'Wie viel sind 25 % von 80 €?', sol: '25 % = 1/4, also 80 € : 4 = 20 €', p: [N(20, [
      [3.2, '25 % ist ein Viertel. Rechne 80 : 4.'], [320, '25 % ist ein Viertel. Rechne 80 : 4.'],
      [60, 'Du hast 25 % abgezogen. Gefragt ist der Anteil selbst.']], '€')] },
    { id: '3c', t: 3, q: '12 von 48 Kindern fahren mit dem Bus. Wie viel Prozent sind das?', sol: '12/48 = 1/4 = 25 %', p: [N(25, [
      [4, 'Du hast 48 : 12 gerechnet. Der Anteil ist 12 von 48, also 12/48.'],
      [0.25, '0,25 ist der Anteil als Dezimalzahl. In Prozent sind das 25 %.']], '%')] },
    { id: '3d', t: 3, q: 'Ein Pullover kostet 40 €. Er wird um 15 % reduziert. Wie viel kostet er jetzt?', sol: '15 % von 40 € = 6 €; 40 € − 6 € = 34 €', p: [N(34, [
      [6, '6 € ist der Rabatt. Gefragt ist der neue Preis: 40 € − 6 €.'],
      [46, 'Bei einer Reduzierung wird der Rabatt abgezogen, nicht addiert.'],
      [25, 'Es sind 15 Prozent, nicht 15 Euro.']], '€')] },
    { id: '3e', t: 3, q: '30 % einer Ladung sind 18 kg. Wie schwer ist die ganze Ladung?', sol: '30 % = 18 kg, 10 % = 6 kg, 100 % = 60 kg', p: [N(60, [
      [5.4, 'Du hast 30 % von 18 kg berechnet. Hier sind 18 kg schon die 30 %.']], 'kg')] },
    { id: '3f', t: 3, q: 'Ein Preis steigt von 50 € auf 60 €. Um wie viel Prozent ist er gestiegen?', sol: 'Zunahme 10 €; 10/50 = 20 %', p: [N(20, [
      [10, '10 € ist die Zunahme in Euro. In Prozent: 10 von 50.'],
      [16.67, 'Bezugswert ist der alte Preis von 50 €, nicht 60 €.'],
      [120, '120 % ist der neue Preis im Vergleich zum alten. Gefragt ist die Zunahme.']], '%')] },

    { id: '4a', t: 4, q: 'Vereinfache: 3x + 5 + 2x − 8', sol: '3x + 2x = 5x und 5 − 8 = −3, also 5x − 3', p: [E('5x-3', true, [
      ['2x', 'Zahlen und Variablen darfst du nicht zusammenfassen.'], ['5x+3', '5 − 8 = −3, nicht +3.']])] },
    { id: '4b', t: 4, q: 'Vereinfache: 4a · 3b', sol: '4 · 3 = 12, die Variablen dahinter: 12ab', p: [E('12ab', true, [['7ab', 'Bei einem Produkt werden die Zahlen multipliziert: 4 · 3 = 12.']])] },
    { id: '4c', t: 4, q: 'Berechne den Wert von 3x² − x für x = −2.', sol: '3 · (−2)² − (−2) = 3 · 4 + 2 = 14', p: [N(14, [
      [-10, '(−2)² = (−2) · (−2) = +4.'], [10, '− (−2) = +2.'], [38, 'Erst quadrieren, dann mit 3 multiplizieren.']])] },
    { id: '4d', t: 4, q: 'Multipliziere aus: 5(2y − 3)', sol: '5 · 2y = 10y und 5 · (−3) = −15, also 10y − 15', p: [E('10y-15', true, [['10y-3', 'Multipliziere jedes Glied in der Klammer mit 5, also auch die 3.']])] },
    { id: '4e', t: 4, q: 'Multipliziere aus: −2(x − 4)', sol: '−2 · x = −2x und −2 · (−4) = +8, also −2x + 8', p: [E('-2x+8', true, [
      ['-2x-8', '−2 · (−4) = +8.'], ['-2x-4', 'Multipliziere jedes Glied in der Klammer mit −2, also auch die 4.']])] },
    { id: '4f', t: 4, q: 'Ein Rechteck ist a cm lang und 3 cm breit. Gib einen Term für seinen Umfang an.', sol: 'a + 3 + a + 3 = 2a + 6', p: [E('2a+6', false, [
      ['3a', '3a ist der Flächeninhalt. Für den Umfang addierst du alle vier Seiten.'],
      ['a+3', 'Das ist nur der halbe Umfang: Ein Rechteck hat zwei Längen und zwei Breiten.']])] },

    { id: '5a', t: 5, q: 'Löse: x + 7 = 15', sol: 'x + 7 = 15  | − 7 → x = 8', p: [N(8, [[22, 'Um +7 rückgängig zu machen, subtrahierst du 7.']], '', X)] },
    { id: '5b', t: 5, q: 'Löse: 4x = −20', sol: '4x = −20  | : 4 → x = −5', p: [N(-5, [
      [5, 'Achte auf das Vorzeichen: −20 : 4 = −5.'], [-80, 'Teile durch 4, statt mit 4 zu multiplizieren.'], [-24, '4x heißt 4 · x. Teile deshalb durch 4.']], '', X)] },
    { id: '5c', t: 5, q: 'Löse: 3x − 5 = 16', sol: '3x − 5 = 16  | + 5 → 3x = 21  | : 3 → x = 7', p: [N(7, [[3.6667, 'Um −5 rückgängig zu machen, addierst du 5: 3x = 21.']], '', X)] },
    { id: '5d', t: 5, q: 'Löse: 5x + 3 = 2x + 18', sol: '| − 2x → 3x + 3 = 18  | − 3 → 3x = 15  | : 3 → x = 5', p: [N(5, [[3, 'Bringe die x-Glieder mit − 2x auf eine Seite: 3x + 3 = 18.']], '', X)] },
    { id: '5e', t: 5, q: 'Löse: 2(x + 3) = 14', sol: '2x + 6 = 14  | − 6 → 2x = 8  | : 2 → x = 4', p: [N(4, [[5.5, 'Löse die Klammer ganz auf: 2(x + 3) = 2x + 6.']], '', X)] },
    { id: '5f', t: 5, q: 'Ich denke mir eine Zahl, verdreifache sie und addiere 4. Ich erhalte 31. Welche Gleichung passt, und wie heißt die Zahl?', sol: '3x + 4 = 31  | − 4 → 3x = 27  | : 3 → x = 9',
      p: [Ch(['3x + 4 = 31', '3(x + 4) = 31', 'x + 3 · 4 = 31', '4x + 3 = 31']), N(9, [[27, 'Du hast nur 4 abgezogen. Teile noch durch 3.']], '', { pre: 'Die Zahl heißt' })] },
  ];

  const TRAIN = {
    1: {
      rules: [
        'Addieren mit gleichen Vorzeichen: Beträge addieren, Vorzeichen behalten. (−3) + (−5) = −8',
        'Addieren mit verschiedenen Vorzeichen: größerer Betrag minus kleinerer Betrag, das Vorzeichen der Zahl mit dem größeren Betrag. (−9) + 4 = −5',
        'Subtrahieren heißt: die Gegenzahl addieren. 5 − (−3) = 5 + 3 = 8',
        'Multiplizieren und Dividieren: gleiche Vorzeichen ergeben plus, verschiedene Vorzeichen ergeben minus.',
      ],
      ex: { q: '(−4) − (−10) = ?', steps: ['Die Gegenzahl von −10 ist 10. Du rechnest also (−4) + 10.', 'Verschiedene Vorzeichen: 10 − 4 = 6.', 'Die 10 hat den größeren Betrag und ist positiv. Ergebnis: 6'] },
      s1: [
        { q: '−5 + 8 =', p: [N(3)], sol: '8 − 5 = 3' },
        { q: '3 − 11 =', p: [N(-8, [[8, 'Von 3 aus gehst du 11 Schritte nach links, also unter null.']])], sol: '3 − 11 = −8' },
        { q: '−6 − 4 =', p: [N(-10, [[-2, 'Von −6 aus gehst du noch 4 Schritte nach links.']])], sol: '−6 − 4 = −10' },
        { q: '(−7) · 3 =', p: [N(-21, [[21, 'Verschiedene Vorzeichen ergeben minus.']])], sol: '7 · 3 = 21, verschiedene Vorzeichen: −21' },
        { q: '(−42) : (−6) =', p: [N(7, [[-7, 'Gleiche Vorzeichen ergeben plus.']])], sol: '42 : 6 = 7, gleiche Vorzeichen: +7' },
      ],
      s2: [
        { q: '−2,5 + 4 =', p: [N(1.5)], sol: '4 − 2,5 = 1,5' },
        { q: '7 − (−5) =', p: [N(12, [[2, 'Minus minus: Die Gegenzahl von −5 ist 5, also 7 + 5.']])], sol: '7 + 5 = 12' },
        { q: '(−3) · (−2) · (−5) =', p: [N(-30, [[30, 'Drei negative Faktoren: Das Ergebnis ist negativ.']])], sol: '(−3) · (−2) = 6; 6 · (−5) = −30' },
        { q: '(−12 + 4) : (−2) =', p: [N(4, [[-4, '(−8) : (−2): gleiche Vorzeichen ergeben plus.']])], sol: '(−8) : (−2) = 4', tip: 'Rechne zuerst die Klammer aus.' },
        { q: 'Ein Konto steht bei −120 €. Es werden 75 € eingezahlt, danach 40 € abgebucht. Wie ist der neue Kontostand?', p: [N(-85, [[-5, 'Abbuchen heißt abziehen: −45 − 40.'], [-235, 'Einzahlen heißt addieren: −120 + 75.']], '€')], sol: '−120 + 75 = −45; −45 − 40 = −85' },
      ],
    },
    2: {
      rules: [
        'Kürzen: Zähler und Nenner durch dieselbe Zahl teilen. Erweitern: mit derselben Zahl malnehmen.',
        'Addieren und Subtrahieren: erst auf einen gemeinsamen Nenner bringen, dann nur die Zähler rechnen.',
        'Multiplizieren: Zähler mal Zähler, Nenner mal Nenner.',
        'Dividieren: mit dem Kehrwert malnehmen. Der Kehrwert von 4/5 ist 5/4.',
        'Bruch in Dezimalzahl: Zähler durch Nenner teilen. 3/4 = 3 : 4 = 0,75',
      ],
      ex: { q: '3/4 − 1/6 = ?', steps: ['Der kleinste gemeinsame Nenner von 4 und 6 ist 12.', 'Erweitern: 3/4 = 9/12 und 1/6 = 2/12.', 'Nur die Zähler rechnen: 9/12 − 2/12 = 7/12'] },
      s1: [
        { q: 'Kürze vollständig: 15/25', p: [F(3, 5)], sol: 'Durch 5 kürzen: 3/5' },
        { q: '1/2 + 1/3 = (vollständig gekürzt)', p: [F(5, 6, [[[2, 5], 'Zähler und Nenner werden nicht einzeln addiert. Bringe beide auf den Nenner 6.']])], sol: '3/6 + 2/6 = 5/6' },
        { q: '3/4 · 2/5 = (vollständig gekürzt)', p: [F(3, 10)], sol: '6/20 = 3/10' },
        { q: 'Schreibe 0,25 als Bruch (vollständig gekürzt).', p: [F(1, 4)], sol: '0,25 = 25/100 = 1/4' },
        { q: '5/6 − 1/3 = (vollständig gekürzt)', p: [F(1, 2, [[[4, 3], 'Zähler und Nenner werden nicht einzeln subtrahiert. 1/3 = 2/6.']])], sol: '5/6 − 2/6 = 3/6 = 1/2' },
      ],
      s2: [
        { q: '1 1/2 + 2/3 = (als Bruch oder gemischte Zahl)', p: [F(13, 6)], sol: '3/2 + 2/3 = 9/6 + 4/6 = 13/6 = 2 1/6' },
        { q: '5/8 : 3/4 = (vollständig gekürzt)', p: [F(5, 6, [[[15, 32], 'Du hast mal gerechnet. Beim Teilen nimmst du mit dem Kehrwert 4/3 mal.']])], sol: '5/8 · 4/3 = 20/24 = 5/6' },
        { q: 'Wie viel sind 2/5 von 45 €?', p: [N(18, [[9, '9 € ist ein Fünftel. Du brauchst zwei Fünftel.']], '€')], sol: '45 € : 5 = 9 €; 9 € · 2 = 18 €' },
        { q: 'Ordne von klein nach groß. Tippe der Reihe nach an.', p: [O(['0,7', '3/4', '2/3'], [2, 0, 1])], sol: '2/3 ≈ 0,67 und 3/4 = 0,75, also 2/3 < 0,7 < 3/4', tip: 'Wandle die Brüche in Dezimalzahlen um.' },
        { q: '1,2 · 0,05 =', p: [N(0.06, [[0.6, 'Zähle die Nachkommastellen: 1,2 hat eine, 0,05 hat zwei, zusammen drei.']])], sol: '12 · 5 = 60, drei Nachkommastellen: 0,060 = 0,06' },
      ],
    },
    3: {
      rules: [
        'Der Grundwert G ist das Ganze (100 %). Der Prozentwert W ist der Anteil davon. Der Prozentsatz p % sagt, wie viele Hundertstel das sind.',
        'Ohne Formel geht es mit dem Dreisatz: erst 1 % oder 10 % berechnen, dann auf den gesuchten Wert hochrechnen.',
        'Rabatt von 15 %: Es bleiben 85 %, also neuer Preis = alter Preis · 0,85. Erhöhung um 15 %: neuer Preis = alter Preis · 1,15.',
      ],
      formula: 'W = G · p/100',
      ex: { q: '40 % der Klasse sind 12 Kinder. Wie viele Kinder hat die Klasse?', steps: ['40 % sind 12 Kinder.', '10 % sind 12 : 4 = 3 Kinder.', '100 % sind 3 · 10 = 30 Kinder.'] },
      s1: [
        { q: 'Wie viel sind 10 % von 230 m?', p: [N(23, null, 'm')], sol: '230 m : 10 = 23 m' },
        { q: 'Wie viel sind 50 % von 86 €?', p: [N(43, null, '€')], sol: '50 % ist die Hälfte: 43 €' },
        { q: '15 von 60 sind wie viel Prozent?', p: [N(25, [[4, 'Der Anteil ist 15 von 60, also 15/60.']], '%')], sol: '15/60 = 1/4 = 25 %' },
        { q: '1 % sind 4 g. Wie viel sind 100 %?', p: [N(400, null, 'g')], sol: '4 g · 100 = 400 g' },
        { q: 'Schreibe 3/4 in Prozent.', p: [N(75, [[0.75, 'Das ist die Dezimalzahl. In Prozent: mal 100.']], '%')], sol: '3/4 = 0,75 = 75 %' },
      ],
      s2: [
        { q: 'Wie viel sind 35 % von 240 €?', p: [N(84, null, '€')], sol: '10 % = 24 €, 5 % = 12 €; 35 % = 72 € + 12 € = 84 €' },
        { q: 'Ein Fahrrad kostet 480 €. Es gibt 25 % Rabatt. Wie viel kostet es jetzt?', p: [N(360, [[120, '120 € ist der Rabatt. Gefragt ist der neue Preis.']], '€')], sol: '480 € · 0,75 = 360 €' },
        { q: '18 % sind 45 Liter. Berechne den Grundwert.', p: [N(250, [[8.1, 'Du hast 18 % von 45 berechnet. Hier sind 45 Liter schon die 18 %.']], 'l')], sol: '1 % = 45 : 18 = 2,5 l; 100 % = 250 l' },
        { q: 'Eine Miete von 600 € steigt um 4 %. Wie hoch ist die neue Miete?', p: [N(624, [[24, '24 € ist die Erhöhung. Gefragt ist die neue Miete.']], '€')], sol: '600 € · 1,04 = 624 €' },
        { q: '9 von 24 Kindern kommen mit dem Bus. Wie viel Prozent sind das?', p: [N(37.5, null, '%')], sol: '9/24 = 3/8 = 0,375 = 37,5 %' },
      ],
    },
    4: {
      rules: [
        'Nur gleichartige Glieder dürfen zusammengefasst werden: 3x + 2x = 5x, aber 3x + 2 bleibt 3x + 2.',
        'Bei Produkten: Zahlen multiplizieren, Variablen dahinterschreiben. 2a · 5b = 10ab',
        'Ausmultiplizieren: Jedes Glied in der Klammer wird mit dem Faktor davor multipliziert. 3(x + 4) = 3x + 12',
        'Steht ein Minus vor der Klammer, drehen sich alle Vorzeichen in der Klammer um. −(x − 3) = −x + 3',
      ],
      ex: { q: '−3(2a − 5) = ?', steps: ['Multipliziere −3 mit 2a und −3 mit −5.', '−3 · 2a = −6a und −3 · (−5) = +15.', 'Ergebnis: −6a + 15'] },
      s1: [
        { q: 'Vereinfache: 7a + 2a − 4a', p: [E('5a', true)], sol: '7 + 2 − 4 = 5, also 5a' },
        { q: 'Vereinfache: 3x + 4 + x − 1', p: [E('4x+3', true, [['7x', 'Zahlen und Variablen darfst du nicht zusammenfassen.']])], sol: '3x + x = 4x und 4 − 1 = 3' },
        { q: 'Vereinfache: 2x · 5', p: [E('10x', true, [['7x', 'Bei einem Produkt wird multipliziert: 2 · 5 = 10.']])], sol: '2 · 5 = 10, also 10x' },
        { q: 'Multipliziere aus: 4(x + 2)', p: [E('4x+8', true, [['4x+2', 'Multipliziere auch die 2 mit 4.']])], sol: '4 · x + 4 · 2 = 4x + 8' },
        { q: 'Berechne den Wert von 2x + 5 für x = 3.', p: [N(11, [[28, '2x heißt 2 · x, also 2 · 3 = 6.']])], sol: '2 · 3 + 5 = 11' },
      ],
      s2: [
        { q: 'Vereinfache: 5x − 2y + 3x + 6y', p: [E('8x+4y', true)], sol: '5x + 3x = 8x und −2y + 6y = 4y' },
        { q: 'Multipliziere aus: −4(3 − 2b)', p: [E('-12+8b', true, [['-12-8b', '−4 · (−2b) = +8b.']])], sol: '−4 · 3 = −12 und −4 · (−2b) = +8b' },
        { q: 'Vereinfache: 3(x + 2) + 2(x − 1)', p: [E('5x+4', true)], sol: '3x + 6 + 2x − 2 = 5x + 4' },
        { q: 'Vereinfache: 8 − (x − 3)', p: [E('11-x', true, [['5-x', 'Minus vor der Klammer dreht die Vorzeichen um: −(x − 3) = −x + 3.']])], sol: '8 − x + 3 = 11 − x' },
        { q: 'Berechne den Wert von x² − 3x für x = −1.', p: [N(4, [[-2, '(−1)² = +1.'], [-4, '−3 · (−1) = +3.']])], sol: '(−1)² − 3 · (−1) = 1 + 3 = 4' },
      ],
    },
    5: {
      rules: [
        'Eine Gleichung ist wie eine Waage im Gleichgewicht. Was du auf einer Seite tust, tust du auch auf der anderen.',
        'Reihenfolge: Klammern auflösen, jede Seite zusammenfassen, alle x auf eine Seite bringen, alle Zahlen auf die andere, durch die Zahl vor dem x teilen.',
        'Mach immer die Probe: Setze deine Lösung in die Ausgangsgleichung ein.',
      ],
      ex: { q: '4x + 7 = x + 19', steps: ['| − x → 3x + 7 = 19', '| − 7 → 3x = 12', '| : 3 → x = 4', 'Probe: 4 · 4 + 7 = 23 und 4 + 19 = 23. Stimmt.'] },
      s1: [
        { q: 'Löse: x − 6 = 10', p: [N(16, [[4, 'Um −6 rückgängig zu machen, addierst du 6.']], '', X)], sol: '| + 6 → x = 16' },
        { q: 'Löse: 5x = 35', p: [N(7, null, '', X)], sol: '| : 5 → x = 7' },
        { q: 'Löse: 2x + 3 = 11', p: [N(4, [[7, 'Teile am Ende noch durch 2.']], '', X)], sol: '| − 3 → 2x = 8  | : 2 → x = 4' },
        { q: 'Löse: x : 4 = 3', p: [N(12, null, '', X)], sol: '| · 4 → x = 12' },
        { q: 'Löse: 3x − 4 = −19', p: [N(-5, [[-7.6667, 'Um −4 rückgängig zu machen, addierst du 4.'], [5, 'Achte auf das Vorzeichen: −15 : 3 = −5.']], '', X)], sol: '| + 4 → 3x = −15  | : 3 → x = −5' },
      ],
      s2: [
        { q: 'Löse: 6x − 5 = 2x + 15', p: [N(5, null, '', X)], sol: '| − 2x → 4x − 5 = 15  | + 5 → 4x = 20  | : 4 → x = 5' },
        { q: 'Löse: 3(x − 2) = 2x + 1', p: [N(7, null, '', X)], sol: '3x − 6 = 2x + 1  | − 2x → x − 6 = 1  | + 6 → x = 7' },
        { q: 'Löse: 7 − 2x = 3x − 8', p: [N(3, null, '', X)], sol: '| + 2x → 7 = 5x − 8  | + 8 → 15 = 5x  | : 5 → x = 3' },
        { q: 'Löse: x : 2 + 4 = 10', p: [N(12, [[3, 'Erst 4 abziehen, dann mal 2: x : 2 = 6.']], '', X)], sol: '| − 4 → x : 2 = 6  | · 2 → x = 12' },
        { q: 'Paul ist 3 Jahre älter als Lena. Zusammen sind sie 29 Jahre alt. Wie alt sind die beiden?', p: [N(13, [[14.5, 'Lena ist jünger. Gleichung: x + (x + 3) = 29.']], 'Jahre', { pre: 'Lena' }), N(16, null, 'Jahre', { pre: 'Paul' })], sol: 'x + (x + 3) = 29 → 2x + 3 = 29 → x = 13. Lena ist 13, Paul 16.', tip: 'Lena ist x Jahre alt, Paul x + 3. Zusammen: x + (x + 3) = 29.' },
      ],
    },
  };

  const MISSIONS = [
    { id: 1, lvl: 2, title: 'Fehlerdetektiv', teaser: 'Tom und Mia haben sich verrechnet. Finde ihre Fehler.',
      intro: 'Tom und Mia haben ihre Hausaufgaben gemacht. In beiden Rechnungen steckt ein Fehler.', steps: [
        { q: 'Tom rechnet: 5 − 2(x − 3) = 3(x − 3) = 3x − 9. Was ist sein Fehler?', p: [Ch(['Er hat 5 − 2 zuerst gerechnet und damit Punkt vor Strich missachtet.', 'Er hat 3 · (−3) falsch ausgerechnet.', 'Er hat alles richtig gemacht.'])], sol: 'Zuerst wird ausmultipliziert: 5 − 2(x − 3) = 5 − 2x + 6.' },
        { q: 'Rechne Toms Aufgabe richtig: 5 − 2(x − 3) =', p: [E('11-2x', true, [['3x-9', 'Das ist Toms falsches Ergebnis. Multipliziere zuerst −2 mit der Klammer.'], ['-1-2x', '−2 · (−3) = +6, also 5 + 6 = 11.']])], sol: '5 − 2x + 6 = 11 − 2x', tip: 'Punkt vor Strich: Multipliziere zuerst −2 mit jedem Glied in der Klammer.' },
        { q: 'Mia rechnet: 2x + 5 = 3x − 1 → 2x − 3x = −1 − 5 → −x = −6 → x = −6. In welchem Schritt steckt ihr Fehler?', p: [Ch(['Im letzten Schritt: Aus −x = −6 folgt x = 6.', 'Im ersten Schritt: Es müsste −1 + 5 heißen.', 'Mia hat alles richtig gemacht.'])], sol: '−x = −6 heißt (−1) · x = −6. Teile durch −1: x = 6.' },
        { q: 'Welche Lösung hat Mias Gleichung 2x + 5 = 3x − 1?', p: [N(6, [[-6, 'Das ist Mias Fehler. Mach die Probe: 2 · (−6) + 5 = −7, aber 3 · (−6) − 1 = −19.']], '', X)], sol: 'Probe: 2 · 6 + 5 = 17 und 3 · 6 − 1 = 17.' },
      ] },
    { id: 2, lvl: 2, title: 'Die Rabatt-Falle', teaser: 'Erst 20 % teurer, dann 20 % billiger. Wieder gleich?',
      intro: 'Ein Händler erhöht den Preis einer Jacke um 20 %. Eine Woche später senkt er den neuen Preis um 20 %.', steps: [
        { q: 'Die Jacke kostet am Anfang 100 €. Wie viel kostet sie am Ende?', p: [N(96, [[100, 'Rechne Schritt für Schritt: 100 € · 1,2 = 120 €, dann 120 € · 0,8.']], '€')], sol: '100 € · 1,2 = 120 €; 120 € · 0,8 = 96 €', tip: 'Die 20 % Rabatt beziehen sich auf den neuen Preis von 120 €.' },
        { q: 'Lisa sagt: „Dann kostet die Jacke wieder genauso viel wie vorher.“ Hat sie recht?', p: [Ch(['Nein, die Jacke ist am Ende billiger als vorher.', 'Ja, +20 % und −20 % heben sich auf.', 'Nein, die Jacke ist am Ende teurer als vorher.'])], sol: '96 € sind weniger als 100 €.' },
        { q: 'Berechne den Gesamtfaktor 1,2 · 0,8. Er gilt für jeden Anfangspreis.', p: [N(0.96)], sol: '1,2 · 0,8 = 0,96. Der Endpreis ist immer 96 % des Anfangspreises, also 4 % weniger.' },
        { q: 'Um wie viel Prozent hätte der Händler von 120 € senken müssen, damit die Jacke wieder 100 € kostet? Runde auf eine Nachkommastelle.', p: [N(16.7, [[20, 'Bezugswert ist jetzt 120 €. 20 € von 120 € sind weniger als 20 %.']], '%', { tol: 0.06 })], sol: '20 € von 120 €: 20/120 = 1/6 ≈ 16,7 %' },
      ] },
    { id: 3, lvl: 2, title: 'Zahlen in Reihe', teaser: 'Drei Nachbarzahlen, eine Summe – und ein Beweis.',
      intro: 'Drei aufeinanderfolgende natürliche Zahlen haben die Summe 81.', steps: [
        { q: 'n ist die kleinste der drei Zahlen. Welche Gleichung passt?', p: [Ch(['n + (n + 1) + (n + 2) = 81', 'n + n + n = 81', 'n + 1 + 2 = 81'])], sol: 'Die Nachbarzahlen von n sind n + 1 und n + 2.' },
        { q: 'Wie heißen die drei Zahlen?', p: [N(26, [[27, 'Das ist die mittlere Zahl.']], '', { pre: 'kleinste' }), N(27, null, '', { pre: 'mittlere' }), N(28, null, '', { pre: 'größte' })], sol: '3n + 3 = 81 → 3n = 78 → n = 26. Die Zahlen sind 26, 27 und 28.' },
        { q: 'Vereinfache den Term n + (n + 1) + (n + 2).', p: [E('3n+3', true)], sol: 'n + n + n = 3n und 1 + 2 = 3, also 3n + 3' },
        { q: 'Warum ist die Summe von drei aufeinanderfolgenden Zahlen immer durch 3 teilbar?', p: [Ch(['Weil 3n + 3 = 3 · (n + 1) ein Vielfaches von 3 ist.', 'Weil 81 durch 3 teilbar ist.', 'Weil n immer durch 3 teilbar ist.'])], sol: '3n + 3 = 3 · (n + 1): Die Summe ist das Dreifache der mittleren Zahl.' },
      ] },
    { id: 4, lvl: 2, title: 'Das Rechteck', teaser: 'Aus dem Umfang auf Länge und Breite schließen.',
      intro: 'Ein Rechteck ist 4 cm länger als breit. Sein Umfang beträgt 36 cm.', steps: [
        { q: 'b ist die Breite. Welche Gleichung passt zum Umfang?', p: [Ch(['2 · (b + b + 4) = 36', 'b + b + 4 = 36', 'b · (b + 4) = 36'])], sol: 'Umfang = 2 · (Länge + Breite) = 2 · (b + 4 + b)' },
        { q: 'Berechne Breite und Länge.', p: [N(7, [[16, 'Teile durch 2 · 2: 4b + 8 = 36.']], 'cm', { pre: 'Breite' }), N(11, null, 'cm', { pre: 'Länge' })], sol: '4b + 8 = 36 → 4b = 28 → b = 7. Breite 7 cm, Länge 11 cm.' },
        { q: 'Wie groß ist der Flächeninhalt?', p: [N(77, [[36, 'Das ist der Umfang. Der Flächeninhalt ist Länge · Breite.']], 'cm²')], sol: '7 cm · 11 cm = 77 cm²' },
        { q: 'Beide Seiten werden um 1 cm länger. Um wie viel cm² wächst der Flächeninhalt?', p: [N(19, [[96, '96 cm² ist der neue Flächeninhalt. Gefragt ist der Zuwachs.'], [2, 'Rechne den neuen Flächeninhalt 8 cm · 12 cm aus und vergleiche.'], [1, 'Rechne den neuen Flächeninhalt 8 cm · 12 cm aus und vergleiche.']], 'cm²')], sol: '8 cm · 12 cm = 96 cm²; 96 − 77 = 19 cm²' },
      ] },
    { id: 5, lvl: 3, title: 'Welcher Handytarif?', teaser: 'Zwei Tarife, eine Gleichung, eine Empfehlung.',
      intro: 'Tarif A: 4 € Grundgebühr im Monat und 0,09 € pro Minute. Tarif B: 10 € Grundgebühr im Monat und 0,05 € pro Minute.', steps: [
        { q: 'Gib einen Term für die Kosten von Tarif A bei x Minuten an (in €).', p: [E('4+0.09x', false, [['4.09x', 'Die Grundgebühr zahlst du einmal, nicht pro Minute.']])], sol: '4 + 0,09x' },
        { q: 'Gib einen Term für die Kosten von Tarif B bei x Minuten an (in €).', p: [E('10+0.05x', false)], sol: '10 + 0,05x' },
        { q: 'Bei wie vielen Minuten kosten beide Tarife gleich viel?', p: [N(150, [[15, '0,04x = 6. Teile 6 durch 0,04.']], 'Minuten')], sol: '4 + 0,09x = 10 + 0,05x → 0,04x = 6 → x = 150. Dann kosten beide 17,50 €.' },
        { q: 'Jonas telefoniert etwa 200 Minuten im Monat. Welcher Tarif ist für ihn günstiger?', p: [Ch(['Tarif B', 'Tarif A', 'Beide kosten gleich viel.'])], sol: 'A: 4 + 0,09 · 200 = 22 €. B: 10 + 0,05 · 200 = 20 €. Über 150 Minuten ist B günstiger.' },
      ] },
    { id: 6, lvl: 3, title: 'Pizza teilen', teaser: 'Wer hat am meisten gegessen? Brüche vom Rest.',
      intro: 'Ali isst 1/3 einer Pizza. Bea isst die Hälfte vom Rest. Can isst 1/4 von dem, was danach noch übrig ist.', steps: [
        { q: 'Welcher Anteil der Pizza bleibt nach Ali übrig?', p: [F(2, 3)], sol: '1 − 1/3 = 2/3' },
        { q: 'Welchen Anteil der ganzen Pizza isst Bea?', p: [F(1, 3, [[[1, 2], 'Bea isst die Hälfte vom Rest, nicht von der ganzen Pizza: 1/2 · 2/3.']])], sol: '1/2 · 2/3 = 1/3' },
        { q: 'Welchen Anteil der ganzen Pizza isst Can?', p: [F(1, 12, [[[1, 4], 'Can isst 1/4 vom Rest. Nach Bea ist noch 1/3 übrig: 1/4 · 1/3.']])], sol: 'Nach Bea bleibt 1/3. 1/4 · 1/3 = 1/12' },
        { q: 'Welcher Anteil der Pizza bleibt am Ende übrig?', p: [F(1, 4)], sol: '1/3 − 1/12 = 4/12 − 1/12 = 3/12 = 1/4' },
        { q: 'Wer hat am meisten gegessen?', p: [Ch(['Ali und Bea gleich viel', 'Ali', 'Bea', 'Can'])], sol: 'Ali 1/3, Bea 1/3, Can 1/12.' },
      ] },
    { id: 7, lvl: 3, title: 'Magisches Quadrat', teaser: 'Jede Reihe ergibt null. Schaffst du das Rätsel?',
      intro: 'Setze die Zahlen −4 bis 4 so ein, dass jede Zeile, jede Spalte und beide Diagonalen die Summe 0 haben. Jede Zahl kommt genau einmal vor.', steps: [
        { sq: true },
        { q: 'Warum stehen sich über die Mitte hinweg immer Gegenzahlen gegenüber?', p: [Ch(['Jede Linie durch die Mitte hat die Summe a + 0 + b = 0, also ist b = −a.', 'Weil das Quadrat symmetrisch gezeichnet ist.', 'Weil negative Zahlen immer unten stehen.'])], sol: 'a + 0 + b = 0 heißt b = −a.' },
      ] },
    { id: 8, lvl: 2, title: 'Aufgabe erfinden', teaser: 'Schreib selbst eine Textaufgabe zu einer Gleichung.',
      intro: 'Jetzt bist du dran: Erfinde eine Textaufgabe, die zur Gleichung 2x + 15 = 47 passt.', steps: [
        { q: 'Schreibe deine Textaufgabe zu 2x + 15 = 47 auf.', p: [{ k: 'text', pre: 'Meine Aufgabe' }], sol: 'Beispiel: Lea hat 15 € gespart. Sie bekommt zwei Wochen lang dasselbe Taschengeld und spart alles. Danach hat sie 47 €. Wie viel Taschengeld bekommt sie pro Woche?' },
        { q: 'Löse die Gleichung 2x + 15 = 47.', p: [N(16, [[31, 'Teile noch durch 2.'], [32, 'Teile noch durch 2.']], '', X)], sol: '| − 15 → 2x = 32  | : 2 → x = 16' },
        { q: 'Tauscht eure Aufgaben zu zweit und löst sie gegenseitig. Habt ihr beide x = 16 herausbekommen?', p: [Ch(['Ja, wir haben beide 16 heraus.', 'Nein – wir suchen den Fehler gemeinsam und rechnen noch einmal.'], -1)], sol: 'Jede Geschichte, die zu 2x + 15 = 47 passt, hat die Lösung 16.' },
      ] },
  ];

  g.MI_DATA = { TOPICS, SELF, REFL, DIAG, TRAIN, MISSIONS };
})(typeof window !== 'undefined' ? window : globalThis);
