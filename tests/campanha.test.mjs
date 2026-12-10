// Regras dos fluxos em massa do /remarketing (supabase/functions/_shared/campanha.mjs).
// Rodar: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  campConferir, campInicioBR, campEstimar, campEspera, campJanela, campStatusDoTurbo, campPessoaDoTurbo,
  campSelo, campDiaHora, CAMP_PADRAO,
} from "../supabase/functions/_shared/campanha.mjs";

const FLUXO = "7d0b6c1e-2f3a-4b5c-8d9e-0a1b2c3d4e5f";
const AGORA = Date.parse("2026-12-10T19:00:00Z"); // quinta, 16h em Brasília
const base = { nome: " Remarketing  vencidas ", fluxo_id: FLUXO, fluxo_nome: "Retomada", instancia: "pessoal",
  intervalo_min: 120, intervalo_max: 300, dias: [6, 1, 2, 3, 4, 5, 1], hora_inicio: 9, hora_fim: 19 };

test("confere o pedido e arruma nome e dias", () => {
  const r = campConferir(base, AGORA);
  assert.equal(r.ok, true);
  assert.deepEqual(r.dados, { nome: "Remarketing vencidas", fluxo_id: FLUXO, fluxo_nome: "Retomada", instancia: "pessoal",
    intervalo_min: 120, intervalo_max: 300, dias: [1, 2, 3, 4, 5, 6], hora_inicio: 9, hora_fim: 19, inicio_em: null });
});

test("recusa o que o Turbo recusaria", () => {
  assert.equal(campConferir({ ...base, intervalo_min: 10 }, AGORA).ok, false);
  assert.equal(campConferir({ ...base, intervalo_min: 300, intervalo_max: 120 }, AGORA).ok, false);
  assert.equal(campConferir({ ...base, intervalo_max: 9000 }, AGORA).ok, false);
  assert.equal(campConferir({ ...base, dias: [] }, AGORA).ok, false);
  assert.equal(campConferir({ ...base, dias: [7] }, AGORA).ok, false);
  assert.equal(campConferir({ ...base, hora_inicio: 19, hora_fim: 9 }, AGORA).ok, false);
  assert.equal(campConferir({ ...base, instancia: "debora" }, AGORA).ok, false);
  assert.equal(campConferir({ ...base, fluxo_id: "x" }, AGORA).ok, false);
  assert.equal(campConferir({ ...base, nome: " " }, AGORA).ok, false);
  assert.equal(campConferir({ ...base, inicio_em: "2027-12-01T12:00:00Z" }, AGORA).ok, false);
});

test("início no passado ou daqui a menos de 1 min vira agora", () => {
  assert.equal(campConferir({ ...base, inicio_em: "2026-12-10T18:00:00Z" }, AGORA).dados.inicio_em, null);
  assert.equal(campConferir({ ...base, inicio_em: campInicioBR("2026-12-11", "08:30") }, AGORA).dados.inicio_em, "2026-12-11T11:30:00.000Z");
});

test("data e hora de Brasília viram ISO", () => {
  assert.equal(campInicioBR("2026-12-11", "08:30"), "2026-12-11T11:30:00.000Z");
  assert.equal(campInicioBR("2026-12-11", ""), null);
  assert.equal(campInicioBR("11/12/2026", "08:30"), null);
});

test("a estimativa respeita os dias e as horas", () => {
  // começa quinta 16h BRT; 3 h até as 19h; passo médio de 240 s (210 + 30)
  const e = campEstimar(100, 120, 300, [1, 2, 3, 4, 5, 6], 9, 19, AGORA);
  assert.equal(e.primeiro, AGORA);
  assert.equal(e.por_dia, 150);
  // 45 na quinta (16h–19h), 150 na sexta: o 100º sai na sexta
  assert.equal(campDiaHora(e.ultimo).slice(0, 5), "11/12");
  // fora da janela: começa no próximo dia permitido às 9h (sábado 12/12)
  const tarde = Date.parse("2026-12-11T23:30:00Z"); // sexta 20h30 BRT
  assert.equal(campDiaHora(campEstimar(1, 60, 60, [6], 9, 19, tarde).primeiro), "12/12 09:00");
  // domingo fora: o sábado à noite pula para segunda
  const sab = Date.parse("2026-12-12T23:00:00Z"); // sábado 20h BRT
  assert.equal(campDiaHora(campEstimar(1, 60, 60, [1, 2, 3, 4, 5, 6], 9, 19, sab).primeiro), "14/12 09:00");
  assert.equal(campEstimar(0, 60, 60, [1], 9, 19, AGORA), null);
});

test("textos curtos de espera e janela", () => {
  assert.equal(campEspera(45), "45 s");
  assert.equal(campEspera(120), "2 min");
  assert.equal(campEspera(150), "2,5 min");
  assert.equal(campJanela([1, 2, 3, 4, 5, 6], 9, 19), "seg a sáb, 9h às 19h");
  assert.equal(campJanela([0, 1, 2, 3, 4, 5, 6], 0, 24), "todo dia, 0h às 24h");
  assert.equal(campJanela([1, 3, 5], 8, 12), "seg, qua, sex, 8h às 12h");
  assert.deepEqual(CAMP_PADRAO.dias, [1, 2, 3, 4, 5, 6]);
});

test("traduz o que o Turbo devolve", () => {
  assert.equal(campStatusDoTurbo("draft"), "preparando");
  assert.equal(campStatusDoTurbo("completed"), "concluida");
  assert.equal(campStatusDoTurbo("x"), null);
  assert.equal(campPessoaDoTurbo("sent"), "enviado");
  assert.equal(campPessoaDoTurbo("processing"), "na_fila");
});

test("selo da pessoa: a campanha ativa vence o envio antigo", () => {
  const camps = {
    a: { status: "concluida", nome: "Novembro", inicio_em: null },
    b: { status: "rodando", nome: "Dezembro", inicio_em: "2026-12-11T12:00:00Z" },
    c: { status: "pausada", nome: "Pausada", inicio_em: null },
  };
  const enviado = { campanha_id: "a", status: "enviado", enviado_em: "2026-11-20T15:00:00Z" };
  assert.equal(campSelo([enviado], camps, AGORA).curto, "Fluxo enviado 20/11");
  assert.equal(campSelo([enviado, { campanha_id: "b", status: "na_fila" }], camps, AGORA).curto, "Fluxo a partir de 11/12 09:00");
  assert.equal(campSelo([{ campanha_id: "b", status: "na_fila" }], camps, Date.parse("2026-12-11T13:00:00Z")).curto, "Fluxo na fila");
  assert.equal(campSelo([{ campanha_id: "c", status: "na_fila" }], camps, AGORA).tipo, "pausada");
  assert.equal(campSelo([{ campanha_id: "a", status: "falhou" }], camps, AGORA).tipo, "falhou");
  assert.equal(campSelo([], camps, AGORA), null);
});
