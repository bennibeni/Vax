"use client";

import { useEffect, useRef } from "react";
import useP5Sketch from "./useP5Sketch";

const COLORS = {
  susceptible: "#58a6ff",
  vaccinated: "#3fb950",
  infected: "#f85149",
  recovered: "#a371f7",
  deceased: "#8b949e",
};

export default function SvirSketch({
  controllerRef,
  initialLimit,
  onStatsChange,
}) {
  const containerRef = useRef(null);
  const statsCallbackRef = useRef(onStatsChange);
  const initialLimitRef = useRef(initialLimit);

  useEffect(() => {
    statsCallbackRef.current = onStatsChange;
  }, [onStatsChange]);

  useP5Sketch(containerRef, (p, p5) => {
    let balls = [];
    let deathEffects = [];
    let activeContacts = new Set();
    let phase = "preparation";
    let paused = false;
    let ballLimit = initialLimitRef.current;
    let nextId = 0;
    let arenaRadius = 280;
    let growthAccumulator = 0;
    let epidemicElapsed = 0;
    let totalInfections = 0;
    let lastStatsSignature = "";
    const ballRadius = 6;
    const preparationBirthsPerCollision = 8;
    const preparationPulseSeconds = 0.003;

    let epidemicParameters = {
      transmissionProbability: 0.45,
      vaccineEffectiveness: 0.8,
      vaccineProtectionType: "leaky",
      infectionDuration: 5,
      mortalityProbability: 0.05,
    };

    function canvasSize() {
      return Math.max(320, Math.min(680, window.innerWidth - 32));
    }

    function randomVelocity(speed = p.random(125, 175)) {
      const angle = p.random(p.TWO_PI);
      return p.createVector(p.cos(angle) * speed, p.sin(angle) * speed);
    }

    function makeBall(x, y) {
      return {
        id: nextId++,
        position: p.createVector(x, y),
        velocity: randomVelocity(),
        state: "susceptible",
        infectionAge: 0,
        vaccinatedInitially: false,
        everInfected: false,
        fullyProtected: false,
      };
    }

    function countStates() {
      const counts = {
        susceptible: 0,
        vaccinated: 0,
        infected: 0,
        recovered: 0,
        deceased: 0,
        total: balls.length,
        phase,
        elapsedSeconds: Math.round(epidemicElapsed * 10) / 10,
        totalInfections,
        vaccinatedPopulation: 0,
        unvaccinatedPopulation: 0,
        vaccinatedEverInfected: 0,
        unvaccinatedEverInfected: 0,
        vaccinatedRecovered: 0,
        unvaccinatedRecovered: 0,
        vaccinatedDeceased: 0,
        unvaccinatedDeceased: 0,
      };

      balls.forEach((ball) => {
        counts[ball.state] += 1;

        const group = ball.vaccinatedInitially ? "vaccinated" : "unvaccinated";
        counts[`${group}Population`] += 1;
        if (ball.everInfected) counts[`${group}EverInfected`] += 1;
        if (ball.state === "recovered") counts[`${group}Recovered`] += 1;
        if (ball.state === "deceased") counts[`${group}Deceased`] += 1;
      });

      return counts;
    }

    function reportStats(force = false) {
      const stats = countStates();
      const signature = JSON.stringify(stats);

      if (!force && signature === lastStatsSignature) return;
      lastStatsSignature = signature;
      statsCallbackRef.current?.(stats);
    }

    function randomPointInside() {
      const angle = p.random(p.TWO_PI);
      const distance = p.sqrt(p.random()) * (arenaRadius - ballRadius * 2);
      return p.createVector(
        p.cos(angle) * distance,
        p.sin(angle) * distance,
      );
    }

    function isPositionFree(candidate, pending = []) {
      if (candidate.mag() > arenaRadius - ballRadius * 1.2) return false;

      const minimumDistance = ballRadius * 2.15;
      return (
        balls.every(
          (ball) => p5.Vector.dist(candidate, ball.position) >= minimumDistance,
        ) &&
        pending.every(
          (ball) => p5.Vector.dist(candidate, ball.position) >= minimumDistance,
        )
      );
    }

    function findFreePosition(origin = null, pending = []) {
      if (origin) {
        for (let attempt = 0; attempt < 24; attempt += 1) {
          const angle = p.random(p.TWO_PI);
          const distance = ballRadius * (2.3 + attempt * 0.35);
          const candidate = origin.copy().add(
            p.createVector(p.cos(angle), p.sin(angle)).mult(distance),
          );
          if (isPositionFree(candidate, pending)) return candidate;
        }
      }

      for (let attempt = 0; attempt < 100; attempt += 1) {
        const candidate = randomPointInside();
        if (isPositionFree(candidate, pending)) return candidate;
      }

      return null;
    }

    function resetSimulation() {
      balls = [];
      deathEffects = [];
      activeContacts = new Set();
      phase = "preparation";
      paused = false;
      nextId = 0;
      growthAccumulator = 0;
      epidemicElapsed = 0;
      totalInfections = 0;

      for (let index = 0; index < 8; index += 1) {
        const angle = (index / 8) * p.TWO_PI;
        const distance = arenaRadius * 0.38;
        const ball = makeBall(
          p.cos(angle) * distance,
          p.sin(angle) * distance,
        );
        ball.velocity = ball.position.copy().normalize().mult(-155);
        balls.push(ball);
      }

      reportStats(true);
    }

    function keepInside(ball) {
      const maximumDistance = arenaRadius - ballRadius;
      const distance = ball.position.mag();
      if (distance <= maximumDistance) return;

      const normal = ball.position.copy().normalize();
      ball.position = normal.copy().mult(maximumDistance);
      const outwardSpeed = ball.velocity.dot(normal);
      if (outwardSpeed > 0) {
        ball.velocity.sub(normal.mult(2 * outwardSpeed));
      }
    }

    function resolveCollision(first, second, delta, distance) {
      const normal =
        distance > 0.0001
          ? delta.copy().div(distance)
          : randomVelocity(1).normalize();
      const overlap = Math.max(0, ballRadius * 2 - distance);
      const separation = overlap / 2 + ballRadius * 0.22;

      first.position.sub(normal.copy().mult(separation));
      second.position.add(normal.copy().mult(separation));

      const relativeVelocity = p5.Vector.sub(second.velocity, first.velocity);
      const velocityAlongNormal = relativeVelocity.dot(normal);
      if (velocityAlongNormal >= 0) return;

      first.velocity.add(normal.copy().mult(velocityAlongNormal));
      second.velocity.sub(normal.copy().mult(velocityAlongNormal));
      first.velocity.limit(190);
      second.velocity.limit(190);
    }

    function infect(target) {
      target.state = "infected";
      target.infectionAge = 0;
      target.everInfected = true;
      totalInfections += 1;
    }

    function attemptTransmission(first, second) {
      let target;

      if (first.state === "infected") {
        target = second;
      } else if (second.state === "infected") {
        target = first;
      } else {
        return;
      }

      if (target.state !== "susceptible" && target.state !== "vaccinated") {
        return;
      }

      let probability = epidemicParameters.transmissionProbability;
      if (target.state === "vaccinated") {
        if (epidemicParameters.vaccineProtectionType === "all-or-nothing") {
          if (target.fullyProtected) return;
        } else {
          probability *= 1 - epidemicParameters.vaccineEffectiveness;
        }
      }

      if (p.random() < probability) infect(target);
    }

    function addPreparationBirths(origin, amount, pending) {
      for (let index = 0; index < amount; index += 1) {
        if (balls.length + pending.length >= ballLimit) return;
        const position = findFreePosition(origin, pending);
        if (!position) return;
        pending.push(makeBall(position.x, position.y));
      }
    }

    function createDeathExplosion(ball) {
      const particles = Array.from({ length: 24 }, () => {
        const angle = p.random(p.TWO_PI);
        const speed = p.random(65, 155);
        return {
          position: ball.position.copy(),
          velocity: p.createVector(p.cos(angle), p.sin(angle)).mult(speed),
          size: p.random(2.5, 6),
        };
      });

      const borderY = -p.sqrt(
        Math.max(0, arenaRadius ** 2 - ball.position.x ** 2),
      );

      deathEffects.push({
        position: ball.position.copy(),
        crossStart: ball.position.copy(),
        borderY,
        age: 0,
        explosionDuration: 0.9,
        crossDuration: 1.8,
        particles,
      });
    }

    function updateDeathEffects(deltaSeconds) {
      deathEffects.forEach((effect) => {
        effect.age += deltaSeconds;
        effect.particles.forEach((particle) => {
          particle.position.add(particle.velocity.copy().mult(deltaSeconds));
          particle.velocity.mult(Math.pow(0.08, deltaSeconds));
        });
      });

      deathEffects = deathEffects.filter(
        (effect) =>
          effect.age < effect.explosionDuration + effect.crossDuration,
      );
    }

    function updateHealth(deltaSeconds) {
      if (phase !== "epidemic") return;

      epidemicElapsed += deltaSeconds;

      balls.forEach((ball) => {
        if (ball.state !== "infected") return;
        ball.infectionAge += deltaSeconds;

        if (ball.infectionAge < epidemicParameters.infectionDuration) return;

        if (p.random() < epidemicParameters.mortalityProbability) {
          ball.state = "deceased";
          ball.velocity.set(0, 0);
          createDeathExplosion(ball);
        } else {
          ball.state = "recovered";
        }

        ball.infectionAge = 0;
      });
    }

    function updatePhysics(deltaSeconds) {
      balls.forEach((ball) => {
        if (ball.state === "deceased") return;
        ball.position.add(ball.velocity.copy().mult(deltaSeconds));
        keepInside(ball);
      });

      const contactsThisFrame = new Set();
      const births = [];

      for (let i = 0; i < balls.length; i += 1) {
        for (let j = i + 1; j < balls.length; j += 1) {
          const first = balls[i];
          const second = balls[j];
          if (first.state === "deceased" || second.state === "deceased") continue;
          const delta = p5.Vector.sub(second.position, first.position);
          const distance = delta.mag();
          if (distance > ballRadius * 2) continue;

          const contactKey = `${first.id}:${second.id}`;
          contactsThisFrame.add(contactKey);
          resolveCollision(first, second, delta, distance);

          if (!activeContacts.has(contactKey)) {
            if (phase === "preparation") {
              const midpoint = p5.Vector.add(first.position, second.position).mult(0.5);
              addPreparationBirths(
                midpoint,
                preparationBirthsPerCollision,
                births,
              );
            } else if (phase === "epidemic") {
              attemptTransmission(first, second);
            }
          }
        }
      }

      activeContacts = contactsThisFrame;

      if (phase === "preparation") {
        growthAccumulator += deltaSeconds;
        while (growthAccumulator >= preparationPulseSeconds) {
          growthAccumulator -= preparationPulseSeconds;
          addPreparationBirths(null, 1, births);
        }
      }

      if (births.length > 0) balls.push(...births);

      if (phase === "preparation" && balls.length >= ballLimit) {
        balls = balls.slice(0, ballLimit);
        phase = "ready";
        paused = true;
        activeContacts = new Set();
      }

      updateHealth(deltaSeconds);

      if (
        phase === "epidemic" &&
        !balls.some((ball) => ball.state === "infected")
      ) {
        phase = "concluded";
        paused = true;
        activeContacts = new Set();
      }

      balls.forEach(keepInside);
      reportStats();
    }

    function startEpidemic(parameters) {
      if (phase !== "ready" && phase !== "concluded") return;

      epidemicParameters = {
        ...epidemicParameters,
        ...parameters,
      };

      const shuffled = [...balls];
      for (let i = shuffled.length - 1; i > 0; i -= 1) {
        const j = Math.floor(p.random(i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }

      balls.forEach((ball) => {
        ball.state = "susceptible";
        ball.infectionAge = 0;
        ball.vaccinatedInitially = false;
        ball.everInfected = false;
        ball.fullyProtected = false;
        if (ball.velocity.magSq() === 0) ball.velocity = randomVelocity();
      });

      epidemicElapsed = 0;
      totalInfections = 0;

      shuffled
        .slice(0, Math.min(parameters.initialInfected, balls.length))
        .forEach(infect);

      const vaccineStart = Math.min(parameters.initialInfected, balls.length);
      shuffled
        .slice(
          vaccineStart,
          Math.min(vaccineStart + parameters.initialVaccinated, balls.length),
        )
        .forEach((ball) => {
          ball.state = "vaccinated";
          ball.vaccinatedInitially = true;
          ball.fullyProtected =
            epidemicParameters.vaccineProtectionType === "all-or-nothing" &&
            p.random() < epidemicParameters.vaccineEffectiveness;
        });

      phase = "epidemic";
      paused = false;
      deathEffects = [];
      activeContacts = new Set();
      reportStats(true);
    }

    function drawArena() {
      p.push();
      p.translate(p.width / 2, p.height / 2);

      p.noStroke();
      p.fill(9, 15, 27);
      p.circle(0, 0, arenaRadius * 2);

      p.noFill();
      p.stroke(110, 145, 185);
      p.strokeWeight(3);
      p.circle(0, 0, arenaRadius * 2);

      balls.forEach((ball) => {
        if (ball.state === "deceased") return;
        const color = COLORS[ball.state];
        p.noStroke();
        p.fill(`${color}2b`);
        p.circle(ball.position.x, ball.position.y, ballRadius * 3.2);
        p.fill(color);
        p.circle(ball.position.x, ball.position.y, ballRadius * 2);
      });

      deathEffects.forEach((effect) => {
        if (effect.age < effect.explosionDuration) {
          const progress = effect.age / effect.explosionDuration;
          const alpha = Math.round(255 * (1 - progress));

          p.noFill();
          p.stroke(255, 226, 150, alpha);
          p.strokeWeight(3);
          p.circle(
            effect.position.x,
            effect.position.y,
            ballRadius * (2 + progress * 9),
          );

          p.noStroke();
          effect.particles.forEach((particle, index) => {
            if (index % 3 === 0) {
              p.fill(255, 238, 184, alpha);
            } else {
              p.fill(205, 214, 224, alpha);
            }
            p.circle(
              particle.position.x,
              particle.position.y,
              particle.size * (1 - progress * 0.4),
            );
          });
          return;
        }

        const crossProgress = p.constrain(
          (effect.age - effect.explosionDuration) / effect.crossDuration,
          0,
          1,
        );
        const easedProgress = 1 - (1 - crossProgress) ** 2;
        const crossX = effect.crossStart.x;
        const crossY = p.lerp(
          effect.crossStart.y,
          effect.borderY,
          easedProgress,
        );
        const alpha = Math.round(255 * Math.min(1, (1 - crossProgress) * 4));

        p.stroke(255, 245, 210, Math.round(alpha * 0.25));
        p.strokeWeight(7);
        p.line(crossX, crossY - 8, crossX, crossY + 11);
        p.line(crossX - 6, crossY - 2, crossX + 6, crossY - 2);
        p.stroke(255, 250, 228, alpha);
        p.strokeWeight(2.4);
        p.line(crossX, crossY - 8, crossX, crossY + 11);
        p.line(crossX - 6, crossY - 2, crossX + 6, crossY - 2);
      });

      p.pop();
    }

    function resizeSketch() {
      const previousRadius = arenaRadius;
      const size = canvasSize();
      p.resizeCanvas(size, size);
      arenaRadius = size * 0.44;
      const scale = arenaRadius / previousRadius;
      balls.forEach((ball) => {
        ball.position.mult(scale);
        keepInside(ball);
      });
      deathEffects.forEach((effect) => {
        effect.position.mult(scale);
        effect.crossStart.mult(scale);
        effect.borderY *= scale;
        effect.particles.forEach((particle) => particle.position.mult(scale));
      });
    }

    p.setup = () => {
      const size = canvasSize();
      p.createCanvas(size, size);
      arenaRadius = size * 0.44;
      resetSimulation();

      controllerRef.current = {
        reset: resetSimulation,
        setLimit: (nextLimit) => {
          if (phase === "preparation") ballLimit = nextLimit;
        },
        setPaused: (nextPaused) => {
          if (phase === "epidemic") paused = nextPaused;
        },
        startEpidemic,
      };
    };

    p.draw = () => {
      p.background(4, 8, 16);
      const deltaSeconds = Math.min(p.deltaTime / 1000, 0.025);
      if (!paused) updatePhysics(deltaSeconds);
      updateDeathEffects(deltaSeconds);
      drawArena();
    };

    p.windowResized = resizeSketch;

    return () => {
      controllerRef.current = null;
    };
  });

  return <div className="canvas-wrap" ref={containerRef} />;
}
