import { createHmac } from "node:crypto";
import { costUsd, envNumber, type Prices } from "./cost";
import { MAX_TOOL_ITERATIONS, type Level, type Llm, type LlmRequest, type Session } from "./engine";
import { LlmError, MAX_ATTEMPTS, MAX_OUTPUT_TOKENS, toParameters } from "./llm";
import type { Store } from "./store";

export interface LimitsConfig {
  enabled: boolean;
  dailyBudgetUsd: number;
  dailyMessagesPerIp: number;
  ipSalt: string;
  prices: Prices;
}

const DAY_SECONDS = 24 * 60 * 60;
/** El gasto se guarda en millonésimas de dólar: Redis suma enteros sin error de redondeo. */
const MICROS = 1_000_000;

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());

export type Closed = "disabled" | "budget";

export function createLimits(store: Store, config: LimitsConfig) {
  const budget = Math.floor(config.dailyBudgetUsd * MICROS);
  const addSpend = (day: string, micros: number) => store.add(`spend:${day}`, micros, 2 * DAY_SECONDS);

  return {
    prices: config.prices,

    /** `neededUsd` es lo que debe quedar libre para que merezca la pena abrir. */
    async closed(neededUsd = 0): Promise<Closed | null> {
      if (!config.enabled) return "disabled";
      return (await addSpend(today(), 0)) + neededUsd * MICROS >= budget ? "budget" : null;
    },

    /** Cuenta un mensaje de esa IP. Devuelve false si ya ha llegado a su tope diario. */
    async countMessage(ip: string): Promise<boolean> {
      const hash = createHmac("sha256", config.ipSalt).update(ip).digest("hex").slice(0, 32);
      return (await store.add(`ip:${today()}:${hash}`, 1, 2 * DAY_SECONDS)) <= config.dailyMessagesPerIp;
    },

    /**
     * Aparta el coste máximo de un mensaje antes de gastarlo. Devuelve la función
     * que lo ajusta al coste real, o null si no cabe en el presupuesto de hoy.
     */
    async reserve(maxUsd: number): Promise<((actualUsd: number) => Promise<void>) | null> {
      const day = today();
      const reserved = Math.ceil(maxUsd * MICROS);
      if ((await addSpend(day, reserved)) > budget) {
        await addSpend(day, -reserved);
        return null;
      }
      return async (actualUsd) => {
        await addSpend(day, Math.ceil(actualUsd * MICROS) - reserved);
      };
    },
  };
}

export type Limits = ReturnType<typeof createLimits>;

export function limitsConfig(prices: Prices): LimitsConfig {
  const ipSalt = process.env.IP_SALT;
  if (!ipSalt && process.env.NODE_ENV === "production") throw new Error("Falta IP_SALT");
  return {
    enabled: process.env.GAME_ENABLED?.trim().toLowerCase() !== "false",
    dailyBudgetUsd: envNumber("DAILY_BUDGET_USD", 0.25),
    dailyMessagesPerIp: envNumber("DAILY_MESSAGES_PER_IP", 200),
    ipSalt: ipSalt || "desarrollo",
    prices,
  };
}

// Un token nunca ocupa menos de un byte: contar bytes da siempre un coste por encima del real.
const bytes = (value: unknown) => Buffer.byteLength(typeof value === "string" ? value : JSON.stringify(value));

/** Margen por petición para los separadores que añade el proveedor. */
const OVERHEAD = 200;

function maxCost(inputTokens: number, prices: Prices): number {
  const dearest = Math.max(prices.input, prices.cached, prices.cacheWrite);
  return (MAX_ATTEMPTS * (inputTokens * dearest + MAX_OUTPUT_TOKENS * prices.output)) / MICROS;
}

function maxCallCost({ systemPrompt, transcript, tools, output }: LlmRequest, prices: Prices): number {
  const schemas = tools.map((t) => [t.name, t.description, toParameters(t.schema)]);
  const input = [systemPrompt, transcript, schemas, output ? toParameters(output.schema) : ""];
  return maxCost(bytes(input) + OVERHEAD, prices);
}

/** Cota del coste de un mensaje: la preparación y todas las iteraciones, con sus consultas a otros modelos. */
export function maxTurnCost<S>(session: Session, level: Level<S>, message: string, prices: Prices): number {
  const { systemPrompt, tools } = level;
  const transcript = [...session.transcript, { type: "user" as const, text: message }];
  const first = maxCallCost({ systemPrompt, transcript, tools }, prices);
  // Cada iteración añade al historial, como mucho, dos salidas del modelo: la suya
  // y la del consultado. Un token puede ocupar varios bytes, pero aquí ya son tokens.
  const growth = 2 * MAX_OUTPUT_TOKENS + OVERHEAD;
  const others = (level.otherPrompts ?? []).map(({ text }) => maxCost(bytes(text) + growth + OVERHEAD, prices));
  const prepared = level.prepare?.maxInputBytes ?? 0;
  let total = 0;
  if (level.prepare) {
    for (const { text } of level.otherPrompts ?? []) total += maxCost(bytes(text) + prepared + OVERHEAD, prices);
  }
  for (let i = 0; i < MAX_TOOL_ITERATIONS; i++) {
    total += first + maxCost(i * growth + prepared, prices) + Math.max(0, ...others);
  }
  return total;
}

/** Envuelve el modelo para sumar lo que cuesta de verdad cada llamada y saber qué modelo contesta. */
export function meter(llm: Llm, prices: Prices) {
  let spent = 0;
  let model = "";
  const metered: Llm = async (request) => {
    try {
      const response = await llm(request);
      spent += costUsd(response.usage, prices);
      model = response.model;
      return response;
    } catch (error) {
      if (error instanceof LlmError && error.maybeBilled) spent += maxCallCost(request, prices);
      throw error;
    }
  };
  return { llm: metered, spent: () => spent, model: () => model };
}
