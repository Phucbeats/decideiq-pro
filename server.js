/**
 * DecideIQ Pro — Backend Server
 * Features: Onboarding, Historie, Statistik, Budget, Vorlagen, Benutzer
 */

const express = require("express");
const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(__dirname + "/public"));

// ─── In-Memory Store ───────────────────────────────────────────
let benutzer = null; // null = noch kein Onboarding
let historie = [];
let theme = "light";

// ─── Benutzer / Onboarding ─────────────────────────────────────
app.get("/benutzer", (req, res) => res.json(benutzer));

app.post("/benutzer", (req, res) => {
  const { name, rolle, firma, ziel, monatsBudget } = req.body;
  if (!name) return res.status(400).json({ error: "Name fehlt." });
  benutzer = {
    name: name.trim(),
    rolle: (rolle || "Analyst").trim(),
    firma: (firma || "").trim(),
    ziel: (ziel || "Bessere Kaufentscheidungen treffen").trim(),
    monatsBudget: parseFloat(monatsBudget) || 0,
    erstelltAm: new Date().toLocaleDateString("de-DE"),
  };
  res.json(benutzer);
});

// ─── Theme ─────────────────────────────────────────────────────
app.get("/theme", (req, res) => res.json({ theme }));
app.post("/theme", (req, res) => {
  theme = req.body.theme || "light";
  res.json({ theme });
});

// ─── Statistik ─────────────────────────────────────────────────
app.get("/statistik", (req, res) => {
  const total    = historie.length;
  const kaufen   = historie.filter(h => h.ergebnis === "kaufen").length;
  const lassen   = historie.filter(h => h.ergebnis === "lassen").length;
  const vorsicht = historie.filter(h => h.ergebnis === "vorsicht").length;
  const avgScore = total > 0
    ? parseFloat((historie.reduce((s, h) => s + h.score, 0) / total).toFixed(1)) : 0;
  const budgetGeplant = historie
    .filter(h => h.ergebnis === "kaufen")
    .reduce((s, h) => s + (h.preis || 0), 0);
  const budgetGespart = historie
    .filter(h => h.ergebnis === "lassen")
    .reduce((s, h) => s + (h.preis || 0), 0);

  // Pro Kategorie
  const katStats = {};
  historie.forEach(h => {
    if (!katStats[h.kategorie]) katStats[h.kategorie] = { kaufen:0, lassen:0, vorsicht:0, total:0 };
    katStats[h.kategorie][h.ergebnis]++;
    katStats[h.kategorie].total++;
  });

  // Zeitverlauf (letzte 7 Einträge)
  const verlauf = historie.slice(0, 7).reverse().map(h => ({
    datum: h.datum, score: h.score, ergebnis: h.ergebnis
  }));

  res.json({ total, kaufen, lassen, vorsicht, avgScore, budgetGeplant, budgetGespart, katStats, verlauf });
});

// ─── Historie ──────────────────────────────────────────────────
app.get("/historie", (req, res) => res.json(historie));

app.post("/entscheidung", (req, res) => {
  const { produkt, preis, ergebnis, score, datum, kategorie, prioritaet, vorlage } = req.body;
  if (!produkt || !ergebnis) return res.status(400).json({ error: "Fehlende Daten." });

  const eintrag = {
    id: Date.now(),
    produkt,
    preis: parseFloat(preis) || 0,
    ergebnis,
    score,
    kategorie: kategorie || "Sonstiges",
    prioritaet: prioritaet || "Mittel",
    vorlage: vorlage || null,
    datum: datum || new Date().toLocaleDateString("de-DE"),
  };

  historie.unshift(eintrag);
  if (historie.length > 50) historie.pop();
  res.status(201).json(eintrag);
});

app.delete("/entscheidung/:id", (req, res) => {
  const id = parseInt(req.params.id);
  historie = historie.filter(h => h.id !== id);
  res.json({ success: true });
});

// ─── Vorlagen ──────────────────────────────────────────────────
const vorlagen = [
  {
    id: "technik",
    name: "Technik-Kauf",
    icon: "💻",
    beschreibung: "Optimiert für Elektronik & Software",
    felder: { kategorie: "Technik", nutzen: "hoch", dringlichkeit: "mittel" }
  },
  {
    id: "investment",
    name: "Investment",
    icon: "📈",
    beschreibung: "Für Finanz- & Sachwert-Entscheidungen",
    felder: { kategorie: "Investment", nutzen: "hoch", dringlichkeit: "niedrig" }
  },
  {
    id: "weiterbildung",
    name: "Weiterbildung",
    icon: "📚",
    beschreibung: "Kurse, Bücher, Zertifikate",
    felder: { kategorie: "Bildung", nutzen: "hoch", dringlichkeit: "mittel" }
  },
  {
    id: "lifestyle",
    name: "Lifestyle",
    icon: "✨",
    beschreibung: "Mode, Wohnen, Freizeit",
    felder: { kategorie: "Mode", nutzen: "mittel", dringlichkeit: "niedrig" }
  },
];

app.get("/vorlagen", (req, res) => res.json(vorlagen));

app.listen(PORT, "0.0.0.0", () => {
  console.log(`✅ DecideIQ Pro läuft auf http://localhost:${PORT}`);
});