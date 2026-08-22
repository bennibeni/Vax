"use client";

import { useRef, useState } from "react";
import SvirSketch from "./SvirSketch";

const INITIAL_STATS = {
  susceptible: 0,
  vaccinated: 0,
  infected: 0,
  recovered: 0,
  deceased: 0,
  total: 0,
  phase: "preparation",
  elapsedSeconds: 0,
  totalInfections: 0,
  vaccinatedPopulation: 0,
  unvaccinatedPopulation: 0,
  vaccinatedEverInfected: 0,
  unvaccinatedEverInfected: 0,
  vaccinatedRecovered: 0,
  unvaccinatedRecovered: 0,
  vaccinatedDeceased: 0,
  unvaccinatedDeceased: 0,
};

export default function SvirApp() {
  const controllerRef = useRef(null);
  const [stats, setStats] = useState(INITIAL_STATS);
  const [limit, setLimit] = useState(240);
  const [initialInfected, setInitialInfected] = useState(6);
  const [initialVaccinated, setInitialVaccinated] = useState(80);
  const [transmission, setTransmission] = useState(45);
  const [vaccineEffectiveness, setVaccineEffectiveness] = useState(80);
  const [vaccineProtectionType, setVaccineProtectionType] = useState("leaky");
  const [infectionDuration, setInfectionDuration] = useState(5);
  const [mortalityProbability, setMortalityProbability] = useState(5);
  const [paused, setPaused] = useState(false);
  const [vaccineInfoOpen, setVaccineInfoOpen] = useState(false);

  const ready = stats.phase === "ready";
  const epidemic = stats.phase === "epidemic";
  const concluded = stats.phase === "concluded";
  const availableForVaccination = Math.max(0, limit - initialInfected);

  function changeLimit(nextLimit) {
    setLimit(nextLimit);
    controllerRef.current?.setLimit(nextLimit);
    setInitialVaccinated((current) =>
      Math.min(current, Math.max(0, nextLimit - initialInfected)),
    );
  }

  function startEpidemic() {
    controllerRef.current?.startEpidemic({
      initialInfected,
      initialVaccinated,
      transmissionProbability: transmission / 100,
      vaccineEffectiveness: vaccineEffectiveness / 100,
      vaccineProtectionType,
      infectionDuration,
      mortalityProbability: mortalityProbability / 100,
    });
    setPaused(false);
  }

  function togglePause() {
    if (concluded) {
      startEpidemic();
      return;
    }

    const nextPaused = !paused;
    setPaused(nextPaused);
    controllerRef.current?.setPaused(nextPaused);
  }

  return (
    <main className="app-shell">
      <header className="hero">
        <p className="eyebrow">React + p5.js</p>
        <h1>VAX</h1>
        <p>
          <span>
            Un modello S–V–I–R distingue individui suscettibili, vaccinati,
            infetti e guariti (o deceduti)
          </span>
          <span>Il contagio avviene attraverso le collisioni</span>
        </p>
      </header>

      <section className="phase-card" data-phase={stats.phase}>
        <strong>
          {stats.phase === "preparation" && "Fase 1 · crescita accelerata"}
          {stats.phase === "ready" && "Popolazione pronta"}
          {stats.phase === "epidemic" && "Epidemia S–V–I–R"}
          {stats.phase === "concluded" && "Epidemia conclusa"}
        </strong>
        <span>{stats.total} agenti</span>
      </section>

      {concluded && (
        <section className="final-results" aria-live="polite">
          <div className="results-banner">
            <strong>Risultati finali</strong>
            <span>Durata: {stats.elapsedSeconds.toFixed(1)}s</span>
            <span>Contagi complessivi: {stats.totalInfections}</span>
            <span>
              Mortalità effettiva: {stats.totalInfections
                ? ((stats.deceased / stats.totalInfections) * 100).toFixed(1)
                : "0.0"}%
            </span>
          </div>

          <div className="cohort-comparison">
            <h2>Confronto per gruppo vaccinale iniziale</h2>
            <div className="comparison-scroll">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Gruppo vaccinale iniziale</th>
                    <th scope="col">Totale</th>
                    <th scope="col">Contagiati</th>
                    <th scope="col">Guariti</th>
                    <th scope="col">Deceduti</th>
                  </tr>
                </thead>
                <tbody>
                  <ComparisonRow
                    label="Vaccinati"
                    total={stats.vaccinatedPopulation}
                    infected={stats.vaccinatedEverInfected}
                    recovered={stats.vaccinatedRecovered}
                    deceased={stats.vaccinatedDeceased}
                  />
                  <ComparisonRow
                    label="Non vaccinati"
                    total={stats.unvaccinatedPopulation}
                    infected={stats.unvaccinatedEverInfected}
                    recovered={stats.unvaccinatedRecovered}
                    deceased={stats.unvaccinatedDeceased}
                  />
                </tbody>
              </table>
            </div>
            <p>
              Le percentuali sono calcolate rispetto al totale iniziale di
              ciascun gruppo.
            </p>
          </div>
        </section>
      )}

      <section className="stats" aria-label="Stato attuale della popolazione">
        <h2 className="stats-title">Stato attuale</h2>
        <article className="stat susceptible">
          <span>Suscettibili</span><strong>{stats.susceptible}</strong>
        </article>
        <article className="stat vaccinated">
          <span>Vaccinati</span><strong>{stats.vaccinated}</strong>
        </article>
        <article className="stat infected">
          <span>Infetti</span><strong>{stats.infected}</strong>
        </article>
        <article className="stat recovered">
          <span>Guariti</span><strong>{stats.recovered}</strong>
        </article>
        <article className="stat deceased">
          <span>Deceduti</span><strong>{stats.deceased}</strong>
        </article>
      </section>

      <section className="current-stats-banner" aria-live="polite">
        <strong>Percentuali dello stato attuale</strong>
        <span>
          Suscettibili {stats.total ? Math.round((stats.susceptible / stats.total) * 100) : 0}%
        </span>
        <span>
          Vaccinati {stats.total ? Math.round((stats.vaccinated / stats.total) * 100) : 0}%
        </span>
        <span>
          Infetti {stats.total ? Math.round((stats.infected / stats.total) * 100) : 0}%
        </span>
        <span>
          Guariti {stats.total ? Math.round((stats.recovered / stats.total) * 100) : 0}%
        </span>
        <span>
          Deceduti {stats.total ? Math.round((stats.deceased / stats.total) * 100) : 0}%
        </span>
      </section>

      <section className="controls" aria-label="Parametri della simulazione">
        <label>
          Popolazione: {limit}
          <input
            type="range" min="60" max="500" step="20" value={limit}
            disabled={epidemic}
            onChange={(event) => changeLimit(Number(event.target.value))}
          />
        </label>
        <label>
          Infetti iniziali: {initialInfected}
          <input
            type="range" min="1" max="30" value={initialInfected}
            disabled={epidemic}
            onChange={(event) => {
              const value = Number(event.target.value);
              setInitialInfected(value);
              setInitialVaccinated((current) => Math.min(current, limit - value));
            }}
          />
        </label>
        <label>
          Vaccinati iniziali: {initialVaccinated}
          <input
            type="range" min="0" max={availableForVaccination} step="5"
            value={initialVaccinated} disabled={epidemic}
            onChange={(event) => setInitialVaccinated(Number(event.target.value))}
          />
        </label>
        <label>
          Trasmissione per urto: {transmission}%
          <input
            type="range" min="0" max="100" value={transmission}
            disabled={epidemic}
            onChange={(event) => setTransmission(Number(event.target.value))}
          />
        </label>
        <label>
          Tipo di protezione
          <select
            value={vaccineProtectionType}
            disabled={epidemic}
            onChange={(event) => setVaccineProtectionType(event.target.value)}
          >
            <option value="leaky">Leaky</option>
            <option value="all-or-nothing">All-or-nothing</option>
          </select>
        </label>
        <label>
          <span className="control-label-with-info">
            Efficacia vaccino: {vaccineEffectiveness}%
            <button
              type="button"
              className="info-button"
              aria-label="Informazioni sul rischio cumulativo del contagio"
              aria-expanded={vaccineInfoOpen}
              aria-controls="vaccine-risk-info"
              onClick={() => setVaccineInfoOpen((current) => !current)}
            >
              i
            </button>
          </span>
          <input
            type="range" min="0" max="100" value={vaccineEffectiveness}
            disabled={epidemic}
            onChange={(event) => setVaccineEffectiveness(Number(event.target.value))}
          />
        </label>
        {vaccineInfoOpen && (
          <aside className="vaccine-info" id="vaccine-risk-info">
            <button
              type="button"
              className="info-close"
              aria-label="Chiudi informazioni"
              onClick={() => setVaccineInfoOpen(false)}
            >
              ×
            </button>
            <p className="definitions">
              Lo <strong>stato attuale</strong> — Suscettibile, Vaccinato,
              Infetto, Guarito o Deceduto — descrive la condizione presente di
              un individuo e può cambiare nel tempo. Il <strong>gruppo vaccinale
              iniziale</strong> — Vaccinati o Non vaccinati — viene invece
              assegnato all’inizio e non cambia mai.
            </p>
            <p>
              Le modalità Leaky e All-or-nothing possono produrre risultati
              differenti anche con la stessa efficacia nominale.
            </p>
            <h3>Leaky</h3>
            <p>
              Anche se il vaccino ha efficacia elevata, ogni vaccinato può
              subire numerosi urti con persone infette. La riduzione del rischio
              viene applicata a ogni singolo urto, quindi il rischio cumulativo
              aumenta:
            </p>
            <p className="formula">
              P(non contagiarsi dopo n urti) = (1 − p)^n
            </p>
            <p>
              Per esempio, con probabilità effettiva del 9% per collisione,
              dopo 20 collisioni la probabilità di non essere contagiati è
              circa il 15%. Per questo è possibile che molti vaccinati vengano
              infettati nel corso della simulazione.
            </p>
            <p>
              Quando una persona del gruppo vaccinale iniziale “Vaccinati” viene
              contagiata, il suo stato attuale passa da “Vaccinato” a “Infetto”
              e successivamente a “Guarito” oppure “Deceduto”. Per questo, nel
              modello Leaky, il numero dello stato attuale “Vaccinati” può essere
              inferiore al numero del gruppo vaccinale iniziale “Vaccinati”. La
              persona resta comunque nel gruppo vaccinale iniziale “Vaccinati”
              nella tabella conclusiva.
            </p>
            <h3>All-or-nothing</h3>
            <p>
              All’inizio dell’elaborazione, una percentuale dei vaccinati pari
              all’efficacia impostata riceve una protezione completa. I restanti
              vaccinati non ricevono protezione contro il contagio.
            </p>
            <p>
              Per esempio, con efficacia dell’80%, circa 80 vaccinati su 100
              risultano completamente protetti, mentre gli altri 20 conservano
              lo stesso rischio dei non vaccinati.
            </p>
            <p>
              Nel modello All-or-nothing, le persone completamente protette del
              gruppo vaccinale iniziale “Vaccinati” rimangono nello stato attuale
              “Vaccinato”. Quelle alle quali non è stata assegnata la protezione
              completa possono invece passare a “Infetto”, quindi a “Guarito” o
              “Deceduto”. Anche in questa modalità, quindi, il numero dello stato
              attuale “Vaccinati” può essere inferiore al numero del gruppo
              vaccinale iniziale “Vaccinati”; la tabella conclusiva conserva la
              coorte originaria.
            </p>
          </aside>
        )}
        <label>
          Durata dell’infezione: {infectionDuration}s
          <input
            type="range" min="1" max="20" value={infectionDuration}
            disabled={epidemic}
            onChange={(event) => setInfectionDuration(Number(event.target.value))}
          />
        </label>
        <label>
          Probabilità di decesso: {mortalityProbability}%
          <input
            type="range" min="0" max="100" value={mortalityProbability}
            disabled={epidemic}
            onChange={(event) => setMortalityProbability(Number(event.target.value))}
          />
        </label>

        <div className="actions">
          <button type="button" onClick={startEpidemic} disabled={!ready}>
            Elabora
          </button>
          <button
            type="button"
            onClick={togglePause}
            disabled={!epidemic && !concluded}
          >
            {concluded ? "Nuova elaborazione" : paused ? "Riprendi" : "Pausa"}
          </button>
        </div>
      </section>

      <SvirSketch
        controllerRef={controllerRef}
        initialLimit={limit}
        onStatsChange={setStats}
      />

      <aside className="note">
        Modello dimostrativo: il vaccino riduce la probabilità di contagio
        secondo la modalità selezionata, ma non modifica la probabilità di
        guarigione o decesso di una persona infetta. Al termine della durata
        impostata, ogni infetto guarisce oppure decede secondo la probabilità di
        mortalità selezionata. Un individuo guarito acquisisce un’immunità
        completa per il resto dell’elaborazione e non può essere contagiato
        nuovamente, indipendentemente dalla sua condizione vaccinale iniziale e
        dal tipo di protezione scelto.
      </aside>

      <footer className="projects-footer">
        <a href="https://links-page-bennibeni.vercel.app/">← All projects</a>
      </footer>
    </main>
  );
}

function ComparisonRow({ label, total, infected, recovered, deceased }) {
  const result = (value) =>
    `${value} (${total ? ((value / total) * 100).toFixed(1) : "0.0"}%)`;

  return (
    <tr>
      <th scope="row">{label}</th>
      <td>{total}</td>
      <td>{result(infected)}</td>
      <td>{result(recovered)}</td>
      <td>{result(deceased)}</td>
    </tr>
  );
}
