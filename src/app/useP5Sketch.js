"use client";

import { useEffect, useRef } from "react";

/**
 * Gestisce il ciclo di vita di uno sketch p5.js dentro un componente React.
 * Importa p5.js soltanto nel browser, monta il canvas nel contenitore indicato
 * e rimuove automaticamente l'istanza quando React smonta il componente.
 *
 * @param {object} containerRef Ref React del contenitore DOM dello sketch.
 * @param {(p: object, p5: object) => void | (() => void)} createSketch
 *   Funzione che configura setup, draw e gli altri callback p5.js. Può
 *   restituire una propria funzione di pulizia.
 */
export default function useP5Sketch(containerRef, createSketch) {
  const createSketchRef = useRef(createSketch);

  // Conserva la versione più recente della factory senza ricreare lo sketch
  // quando il componente React esegue un nuovo rendering.
  useEffect(() => {
    createSketchRef.current = createSketch;
  }, [createSketch]);

  useEffect(() => {
    let instance;
    let sketchCleanup;
    let cancelled = false;

    // Importa p5.js e avvia lo sketch soltanto se il contenitore è ancora montato.
    async function startSketch() {
      const { default: p5 } = await import("p5");

      if (cancelled || !containerRef.current) return;

      instance = new p5((p) => {
        sketchCleanup = createSketchRef.current(p, p5);
      }, containerRef.current);
    }

    startSketch();

    return () => {
      cancelled = true;
      sketchCleanup?.();
      instance?.remove();
    };
  }, [containerRef]);
}
