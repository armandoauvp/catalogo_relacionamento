/*
 * Cenas reaproveitáveis dos vídeos da Caixinha AUVP.
 *
 * Cada cena recebe o vídeo (`v`, de CX.Video), a <section> onde se monta e
 * opções de texto. O tempo vem do `data-start` da própria seção: o HTML da
 * composição é a fonte única dos tempos. As trocas entre cenas ficam na
 * composição, que conhece a ordem.
 *
 * Área de trabalho: a legenda fica à esquerda (x 140–760), a interface à
 * direita (x 800–1800) e a Caixinha embaixo da legenda (CANTO).
 */
(function () {
  const { el, olho, selo, cartao, foto, tabela, PRESENTES } = CX;
  const P = Object.fromEntries(PRESENTES.map((p) => [p.slug, p]));
  const VINHO = P["vinho-el-enemigo"];
  const MOCHILA = P["kit-mochila-auvp"];
  const LIVRO = P["livro-a-psicologia-financeira"];

  const CANTO = { x: 120, y: 770 };
  // Onde o cursor clica, medido no navegador (centro de cada controle já
  // assentado). Ao mexer no layout de uma cena, meça de novo: as posições
  // dependem da largura real do texto com as fontes da marca.
  const ALVO = {
    bebida: { x: 978, y: 143 }, adicionar: { x: 1396, y: 649 },
    motivo: { x: 1056, y: 189 }, continuar: { x: 1259, y: 634 },
    caixaTopo: { x: 828, y: 298 }, aprovar: { x: 1717, y: 635 },
    marcarComprado: { x: 1662, y: 592 }, marcarEntregue: { x: 1662, y: 302 },
    recebeu: { x: 975, y: 508 }, enviarPedido: { x: 1440, y: 656 },
    prio: { x: 1372, y: 322 }, resp: { x: 1522, y: 322 }, fase: { x: 1665, y: 322 },
  };
  const inicio = (sec) => Number(sec.dataset.start);
  const add = (pai, html) => { const e = el(html); pai.appendChild(e); return e; };
  /** Dois selos empilhados na mesma célula: o atual e o próximo. */
  const seloDuplo = (atual, proximo, tam = 21) =>
    `<span class="pilha" style="position:relative;display:inline-flex">
       <span class="atual">${selo(atual, undefined, tam)}</span>
       <span class="proximo" style="position:absolute;left:0;top:0;opacity:0">${selo(proximo, undefined, tam)}</span>
     </span>`;

  // -------------------------------------------------------------------
  // Abertura: o gancho. Verde da marca, a caixa estoura e o catálogo sai
  // de dentro dela. É o único momento enfático do filme.
  // -------------------------------------------------------------------
  function abertura(v, sec, { titulo = "Caixinha AUVP", sub = "Sistema integrado de logística", acima = "" } = {}) {
    const t = inicio(sec);
    const tl = v.tl;
    const BOCA = { x: 960, y: 513 };
    add(sec, `<div class="abs" style="inset:0;background:hsl(var(--primary))"></div>`);
    const revela = add(sec, `<div class="abs" style="inset:0;background-color:hsl(var(--background));background-image:radial-gradient(hsl(var(--border)) 2px, transparent 2px);background-size:40px 40px;clip-path:circle(0px at ${BOCA.x}px ${BOCA.y}px)"></div>`);
    const raios = add(sec, `<div></div>`);
    const leque = add(sec, `<div></div>`);
    const LEQUE = [
      { x: -620, y: -10, r: -14 }, { x: -330, y: -40, r: -7 }, { x: 330, y: -40, r: 7 },
      { x: 620, y: -10, r: 14 }, { x: -430, y: 330, r: -10 }, { x: 430, y: 330, r: 10 },
    ];
    PRESENTES.slice(0, 6).forEach((p) => {
      const w = add(leque, `<div class="abs" style="left:${960 - 130}px;top:${540 - 220}px"></div>`);
      w.appendChild(cartao(p, 260));
    });
    const card = add(sec, `
      <div class="abs" style="inset:0;display:flex;align-items:center;justify-content:center">
        <div class="titulo card" style="display:flex;flex-direction:column;align-items:center;padding:56px 80px;border-radius:40px;border:0;box-shadow:0 40px 80px -30px rgba(11,41,5,.45)">
          ${acima ? `<div class="acima ui primario" style="font-size:30px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;margin-bottom:14px">${acima}</div>` : olho(170)}
          <div class="display primario" style="font-size:${titulo.length > 16 ? 104 : 130}px;font-weight:700;line-height:1;margin-top:18px;white-space:nowrap">${titulo}</div>
          <div class="sub ui muted" style="font-size:36px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;margin-top:22px">${sub}</div>
        </div>
      </div>`);

    // Estado inicial fora da linha do tempo: um set na posição 0 não vale
    // para o quadro 0, e o gancho é justamente o primeiro quadro.
    const GRANDE = 1.6;
    v.m.posicionaJa(BOCA.x - 120 * v.m.K * GRANDE, BOCA.y - 104 * v.m.K * GRANDE, GRANDE);
    gsap.set("#m-pupilas", { x: 0, y: -5 });

    [0.12, 0.3].forEach((d) => {
      tl.to("#m-bob", { rotation: 5, transformOrigin: "50% 94%", duration: 0.05, ease: "sine.out" }, t + d);
      tl.to("#m-bob", { rotation: -5, transformOrigin: "50% 94%", duration: 0.07, ease: "sine.inOut" }, t + d + 0.05);
      tl.to("#m-bob", { rotation: 0, transformOrigin: "50% 94%", duration: 0.05, ease: "sine.in" }, t + d + 0.12);
    });
    tl.to("#m-bob", { scaleY: 0.92, scaleX: 1.05, transformOrigin: "50% 94%", duration: 0.12, ease: "power2.out" }, t + 0.48);
    tl.to("#m-bob", { scaleY: 1, scaleX: 1, transformOrigin: "50% 94%", duration: 0.25, ease: "power2.out" }, t + 0.6);

    const POP = t + 0.6;
    v.m.abreTampa(POP, POP + 0.5, { altura: 62, giro: -14 });
    v.m.feliz(POP, POP + 0.95);
    v.m.bracosPraCima(POP, POP + 0.55);
    tl.to("#m-pupilas", { y: 0, duration: 0.2 }, POP);

    for (let i = 0; i < 10; i++) {
      const r = add(raios, `<div class="abs" style="left:${BOCA.x}px;top:${BOCA.y}px;width:0;height:0;rotate:${i * 36 + 18}deg"><div class="raio" style="position:absolute;left:-6px;top:-80px;width:12px;height:64px;border-radius:6px;background:#F2A93B;opacity:0;transform-origin:50% 100%"></div></div>`);
      const rr = r.firstElementChild;
      const tr = POP + 0.02 + (i % 2) * 0.04;
      tl.fromTo(rr, { y: 40, scaleY: 0.2, opacity: 0 }, { y: -150, scaleY: 1, opacity: 1, duration: 0.3, ease: "power2.out" }, tr);
      tl.to(rr, { y: -260, scaleY: 0.2, opacity: 0, duration: 0.3, ease: "power1.in" }, tr + 0.3);
    }
    tl.fromTo(revela, { clipPath: `circle(0px at ${BOCA.x}px ${BOCA.y}px)` },
      { clipPath: `circle(1250px at ${BOCA.x}px ${BOCA.y}px)`, duration: 0.65, ease: "power2.inOut" }, POP + 0.06);
    [...leque.children].forEach((w, i) => {
      const a = LEQUE[i];
      tl.fromTo(w, { x: 0, y: -20, rotation: 0, scale: 0.25, opacity: 0 },
        { x: a.x, y: a.y, rotation: a.r, scale: 1, opacity: 1, duration: 0.85, ease: v.SAI }, POP + 0.1 + i * 0.04);
      tl.to(w, { scale: 0.9, opacity: 0.7, duration: 0.7, ease: v.SAI }, t + 1.3);
    });
    // A Caixinha sai do centro antes de o título subir, para não passar por cima dele.
    v.m.anda(t + 0.95, t + 1.4, 860, 770, 1);
    v.entra(card.querySelector(".titulo"), t + 1.35, { y: 40, dur: 0.8 });
    v.entra(card.querySelector(".sub"), t + 1.6, { y: 14 });
    v.m.pisca(t + 1.75);
    v.m.acena(t + 2.3, 1);
  }

  // -------------------------------------------------------------------
  // O que é: as duas metades da plataforma.
  // -------------------------------------------------------------------
  function oQueE(v, sec) {
    const t = inicio(sec);
    const titulo = add(sec, `<div class="abs display primario" style="left:0;right:0;top:110px;text-align:center;font-size:76px;font-weight:700">Um lugar só para duas coisas</div>`);
    const lado = (x, rotulo, chamada, miolo, rodape) => add(sec, `
      <div class="abs card" style="left:${x}px;top:300px;width:680px;padding:36px 44px;box-shadow:0 30px 60px -30px rgba(11,41,5,.35)">
        <div class="ui primario" style="font-size:24px;font-weight:700;letter-spacing:.16em;text-transform:uppercase">${rotulo}</div>
        <div class="display" style="font-size:46px;font-weight:700;line-height:1.1;margin-top:8px">${chamada}</div>
        <div style="height:150px;margin-top:22px;display:flex;align-items:center;gap:18px">${miolo}</div>
        <div class="muted" style="font-size:27px;line-height:1.3;margin-top:22px">${rodape}</div>
      </div>`);
    const presentes = lado(230, "Presentes", "para os clientes da AUVP",
      [VINHO, MOCHILA, P["kit-presente-granado"]].map((p) => foto(p, 150, 16)).join(""),
      "do pedido do consultor até a casa do cliente");
    const barras = [0.5, 0.8, 0.6, 1, 0.7].map((h) => `<div style="width:34px;height:${140 * h}px;border-radius:6px 6px 0 0;background:hsl(var(--serie))"></div>`).join("");
    const pontos = ["Recebido", "Em execução", "Concluído"].map((r) => `<div style="display:flex;align-items:center;gap:10px"><div style="width:22px;height:22px;border-radius:50%;background:hsl(var(--primary))"></div><span style="font-size:22px;font-weight:600">${r}</span></div>`).join("");
    const logistica = lado(1010, "Logística", "para o trabalho da empresa",
      `<div style="display:flex;flex-direction:column;gap:18px;flex:1">${pontos}</div><div style="display:flex;align-items:flex-end;gap:10px;height:140px">${barras}</div>`,
      "pedidos de toda a AUVP, num painel só");

    v.entra(titulo, t + 0.3, { y: 30 });
    v.entra(presentes, t + 0.8, { y: 40 });
    v.entra(logistica, t + 1.5, { y: 40 });
    v.m.olha(t + 0.8, -6, 0);
    v.m.olha(t + 1.5, 6, 0);
    v.m.olha(t + 2.6, 0, 0);
    v.m.pisca(t + 3.0);
  }

  // -------------------------------------------------------------------
  // Escolher: o catálogo, com filtro por grupo e a rota de cada presente.
  // -------------------------------------------------------------------
  function escolher(v, sec, { verbo = "Escolha.", frase = "o presente certo, no catálogo da área", cap = "<b>1</b> · Presentes" } = {}) {
    const t = inicio(sec);
    const tl = v.tl;
    if (cap) v.capitulo(sec, t, cap);
    v.legenda(sec, t, verbo, frase);
    const chips = add(sec, `<div class="abs" style="left:800px;top:120px;display:flex;gap:14px">
      ${["Todos", "Bebida", "Personalizado AUVP", "Livro"].map((c, i) => `<span class="chip${i === 0 ? " ligado" : ""}" style="font-size:22px;padding:8px 22px">${c}</span>`).join("")}
    </div>`);
    // Quatro cartões grandes, legíveis no vídeo: duas bebidas sob pedido e
    // dois personalizados em estoque (a Caneca sem preço, "valor a definir").
    const VITRINE = [P["kit-cafe-orfeu-com-prensa-francesa"], MOCHILA, VINHO, P["caneca-auvp"]];
    const grade = add(sec, `<div class="abs" style="left:800px;top:200px;display:grid;grid-template-columns:repeat(4,235px);gap:20px"></div>`);
    const ESCOLHIDO = 2; // Vinho El Enemigo
    VITRINE.forEach((p, i) => {
      const extra = i === ESCOLHIDO
        ? `<div style="margin-top:12px;position:relative;height:42px">
             <span class="add btn" style="font-size:16px;height:42px;padding:0 18px">Adicionar</span>
             <span class="ok badge success" style="position:absolute;left:0;top:4px;font-size:19px;padding:5px 14px;opacity:0">✓ Adicionado</span>
           </div>`
        : "";
      const c = cartao(p, 235, extra);
      c.style.height = "485px";
      const w = add(grade, `<div class="item"></div>`);
      w.appendChild(c);
    });
    const noPedido = add(sec, `<div class="abs" style="right:110px;top:120px;opacity:0">${selo("1 presente no pedido", "", 22)}</div>`);
    // A rota explicada embaixo: é ela que decide se o Financeiro entra.
    const rotas = add(sec, `
      <div class="abs card" style="left:800px;top:730px;width:1000px;padding:22px 30px;display:flex;gap:48px;box-shadow:none">
        <div><span class="rota estoque" style="font-size:24px">● Em estoque</span><div class="muted" style="font-size:22px;margin-top:4px">sai direto para o envio</div></div>
        <div><span class="rota pedido" style="font-size:24px">● Sob pedido</span><div class="muted" style="font-size:22px;margin-top:4px">o Financeiro compra antes</div></div>
      </div>`);

    [...grade.children].forEach((it, i) => v.entra(it, t + 0.3 + i * 0.07, { y: 30 }));
    v.entra(chips, t + 0.25, { y: -10 });

    // Filtra por Bebida: o selo de grupo é o filtro (FiltroDoGrupo).
    const fBebida = t + 1.9;
    const ok = t + 3.4;
    const [cTodos, cBebida] = chips.children;
    v.cursor(sec, [
      { t: t + 1.3, x: 1700, y: 1000 },
      { t: fBebida - 0.15, x: ALVO.bebida.x, y: ALVO.bebida.y },
      { t: ok - 0.2, x: ALVO.adicionar.x, y: ALVO.adicionar.y },
    ], [fBebida, ok]);
    tl.to(cTodos, { backgroundColor: "#fff", borderColor: "hsl(120 10% 88%)", color: "hsl(110 78% 9%)", duration: 0.2 }, fBebida);
    tl.to(cBebida, { backgroundColor: "hsl(155 93% 11%)", borderColor: "hsl(155 93% 11%)", color: "#fff", duration: 0.2 }, fBebida);
    VITRINE.forEach((p, i) => {
      if (p.categoria !== "Bebida") tl.to(grade.children[i], { opacity: 0.3, duration: 0.35 }, fBebida + 0.05);
    });

    // Adiciona o vinho.
    const item = grade.children[ESCOLHIDO];
    v.aperta(item, ok);
    tl.set(item.firstElementChild, { boxShadow: "0 0 0 4px hsl(155 93% 11%)" }, ok + 0.06);
    tl.to(item.querySelector(".add"), { opacity: 0, duration: 0.15 }, ok + 0.06);
    tl.fromTo(item.querySelector(".ok"), { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.35, ease: v.SAI }, ok + 0.1);
    v.entra(noPedido, ok + 0.2, { y: -12 });
    v.entra(rotas, ok + 0.6, { y: 20 });

    v.m.olha(t + 1.4, 5, -2, 0.6);
    v.m.comemora(ok + 0.15, 0.8);
    v.m.olha(ok + 1.1, 5, 3, 0.4);
    v.m.pisca(t + 5.8);
  }

  // -------------------------------------------------------------------
  // Escrever: motivo, carta a partir do modelo, prévia e limite do mês.
  // -------------------------------------------------------------------
  function escrever(v, sec, { verbo = "Escreva.", frase = "a carta, com modelo e prévia" } = {}) {
    const t = inicio(sec);
    const tl = v.tl;
    v.legenda(sec, t, verbo, frase);
    const form = add(sec, `
      <div class="abs card" style="left:800px;top:110px;width:580px;padding:30px 32px;box-shadow:none">
        <div class="rotulo-campo">Motivo</div>
        <div class="motivos" style="display:flex;gap:10px">
          ${["Aniversário", "Primeiro milhão", "Casamento"].map((m) => `<span class="chip" style="font-size:18px">${m}</span>`).join("")}
        </div>
        <div class="rotulo-campo" style="margin-top:22px">Carta</div>
        <div class="campo" style="height:230px;line-height:1.35;white-space:pre-wrap"><span class="texto"></span><span class="caret" style="display:inline-block;width:3px;height:30px;margin-left:2px;vertical-align:middle;background:hsl(var(--primary))"></span></div>
        <div class="rotulo-campo" style="margin-top:22px">Limite do mês</div>
        <div class="trilho"><div class="enche" style="width:100%;transform:scaleX(.573)"></div></div>
        <div class="saldo muted" style="font-size:20px;margin-top:8px">R$ 860 de R$ 1.500 usados</div>
        <div style="margin-top:20px;display:flex;justify-content:flex-end"><span class="continuar btn" style="opacity:.45;font-size:18px;height:54px;padding:0 28px">Continuar</span></div>
      </div>`);
    const previa = add(sec, `
      <div class="abs" style="left:1440px;top:140px;rotate:3deg">
        <div style="width:360px;height:500px;padding:36px;background:#fff;border-radius:4px;box-shadow:0 30px 60px -20px rgba(11,41,5,.4)">
          ${olho(64)}
          <div class="texto display" style="font-size:27px;line-height:1.4;margin-top:22px;white-space:pre-wrap"></div>
          <div class="assina muted" style="opacity:0;font-size:20px;margin-top:24px">Com carinho, Bia</div>
        </div>
      </div>`);

    v.entra(form, t + 0.2, { y: 40 });
    v.entra(previa, t + 0.35, { y: 40 });
    const milhao = form.querySelector(".motivos").children[1];
    const btn = form.querySelector(".continuar");
    const clMotivo = t + 1.3;
    const clContinuar = t + 4.45;
    v.cursor(sec, [
      { t: t + 0.8, x: 1700, y: 1000 },
      { t: clMotivo - 0.15, x: ALVO.motivo.x, y: ALVO.motivo.y },
      { t: t + 3.6, x: ALVO.motivo.x, y: ALVO.motivo.y },
      { t: clContinuar - 0.15, x: ALVO.continuar.x, y: ALVO.continuar.y },
    ], [clMotivo, clContinuar]);
    tl.to(milhao, { backgroundColor: "hsl(155 93% 11%)", borderColor: "hsl(155 93% 11%)", color: "#fff", duration: 0.2 }, clMotivo);
    const CARTA = "Olá, Ana!\nParabéns pelo primeiro milhão! Que este vinho brinde a sua conquista.";
    v.digita(CARTA, clMotivo + 0.15, t + 3.5, form.querySelector(".texto"), previa.querySelector(".texto"));
    [3.6, 4.1].forEach((d) => { tl.set(form.querySelector(".caret"), { opacity: 0 }, t + d); tl.set(form.querySelector(".caret"), { opacity: 1 }, t + d + 0.2); });
    tl.to(previa.querySelector(".assina"), { opacity: 1, duration: 0.3 }, t + 3.5);
    // O limite conta o pedido atual junto: R$ 860 + R$ 300.
    tl.to(form.querySelector(".enche"), { scaleX: 1160 / 1500, duration: 0.6, ease: v.SAI }, t + 3.6);
    const saldo = form.querySelector(".saldo");
    tl.set(saldo, { textContent: "R$ 860 de R$ 1.500 usados" }, t);
    tl.set(saldo, { textContent: "Com este pedido: R$ 1.160 de R$ 1.500" }, t + 3.65);
    tl.to(btn, { opacity: 1, duration: 0.25 }, t + 3.6);
    v.aperta(btn, clContinuar);

    // A carta sai da prévia e voa até a mão da Caixinha, que a segura.
    const voo = clContinuar + 0.1;
    const mao = v.m.ponto(CANTO.x, CANTO.y, 1, 212, 104);
    tl.to(previa, { opacity: 0.35, duration: 0.3 }, voo);
    tl.set("#carta-voando", { x: 1520, y: 380, scale: 1.4, rotation: 3, transformOrigin: "0 0" }, t);
    tl.to("#carta-voando", { opacity: 1, duration: 0.12 }, voo);
    tl.to("#carta-voando", { x: mao.x, y: mao.y, scale: 0.42, rotation: 8, duration: 0.5, ease: "power2.inOut" }, voo);
    v.m.olha(voo, 4, -4, 0.2);
    tl.to("#m-braco-dir", { rotation: -70, duration: 0.3, ease: "power2.out" }, voo + 0.25);
    tl.set("#carta-voando", { opacity: 0 }, voo + 0.5);
    tl.set("#m-carta", { opacity: 1 }, voo + 0.5);
    v.m.feliz(voo + 0.5, voo + 1.0);
    v.m.olha(t + 0.5, 6, -3, 0.5);
    v.m.pisca(t + 2.4);
  }

  // -------------------------------------------------------------------
  // Aprovar em lote, pelo "Para aprovar".
  // -------------------------------------------------------------------
  function aprovar(v, sec, { verbo = "Aprove.", frase = "em lote, sem abrir um por um" } = {}) {
    const t = inicio(sec);
    const tl = v.tl;
    v.legenda(sec, t, verbo, frase);
    const caixa = `<span class="caixa"><span class="v" style="opacity:0">✓</span></span>`;
    const presente = (p) => `${foto(p, 56, 10)}<span style="font-weight:600">${p.nome}</span>`;
    const linhas = [
      [caixa, presente(VINHO), "Ana Souza", "Bia", "R$ 300,00", seloDuplo("Pendente", "Aguardando compra")],
      [caixa, presente(MOCHILA), "Roberto Lima", "Caio", "R$ 135,00", seloDuplo("Pendente", "Organizando envio")],
      [caixa, presente(LIVRO), "Juliana Dias", "Bia", "R$ 35,00", seloDuplo("Pendente", "Aguardando compra")],
    ];
    const tab = tabela([
      { titulo: caixa, largura: "34px" }, { titulo: "Presente", largura: "2.1fr" }, { titulo: "Cliente", largura: "1.2fr" },
      { titulo: "Consultor", largura: ".75fr" }, { titulo: "Valor", largura: ".95fr" }, { titulo: "Status", largura: "2fr" },
    ], linhas, { tam: 23 });
    const card = add(sec, `
      <div class="abs" style="left:790px;top:200px;width:1010px">
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:18px">
          <div class="display" style="font-size:46px;font-weight:700">Para aprovar</div>${selo("3", "warning", 22)}
        </div>
      </div>`);
    card.appendChild(tab);
    const rodape = add(card, `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:16px;opacity:0" class="rodape">
        <span class="muted" style="font-size:22px">3 selecionadas</span>
        <span class="aprovar btn" style="font-size:18px;height:54px;padding:0 28px">Aprovar 3</span>
      </div>`);

    v.entra(card, t + 0.2, { y: 40 });
    const marca = t + 1.5;
    const clAprovar = t + 2.6;
    v.cursor(sec, [
      { t: t + 1.0, x: 1700, y: 1000 },
      { t: marca - 0.15, x: ALVO.caixaTopo.x, y: ALVO.caixaTopo.y },
      { t: clAprovar - 0.2, x: ALVO.aprovar.x, y: ALVO.aprovar.y },
    ], [marca, clAprovar]);
    tab.querySelectorAll(".caixa").forEach((c, i) => {
      const quando = marca + i * 0.05;
      tl.to(c, { backgroundColor: "hsl(155 93% 11%)", borderColor: "hsl(155 93% 11%)", duration: 0.15 }, quando);
      tl.to(c.querySelector(".v"), { opacity: 1, duration: 0.15 }, quando);
    });
    v.entra(rodape, marca + 0.25, { y: 10 });
    v.aperta(rodape.querySelector(".aprovar"), clAprovar);
    tab.querySelectorAll(".pilha").forEach((p, i) => v.trocaSelo(p.querySelector(".atual"), p.querySelector(".proximo"), clAprovar + 0.2 + i * 0.12));
    tl.to(rodape, { opacity: 0, duration: 0.3 }, clAprovar + 0.6);
    tab.querySelectorAll(".caixa").forEach((c) => {
      tl.to(c, { backgroundColor: "#fff", borderColor: "hsl(120 10% 88%)", duration: 0.2 }, clAprovar + 0.6);
      tl.to(c.querySelector(".v"), { opacity: 0, duration: 0.2 }, clAprovar + 0.6);
    });
    v.m.olha(t + 0.4, 6, -2, 0.5);
    v.m.comemora(clAprovar + 0.35, 0.8);
  }

  // -------------------------------------------------------------------
  // Comprar: a rota de cada presente e a fila de compras do Financeiro.
  // -------------------------------------------------------------------
  function comprar(v, sec, { verbo = "Compre.", frase = "só o que não está em estoque" } = {}) {
    const t = inicio(sec);
    const tl = v.tl;
    v.legenda(sec, t, verbo, frase);
    const ramo = (y, p, destino, nota) => add(sec, `
      <div class="abs" style="left:800px;top:${y}px;width:1000px;display:flex;align-items:center;gap:18px">
        ${foto(p, 70, 12)}
        <div style="width:300px"><div style="font-size:24px;font-weight:600">${p.nome}</div>${CX.rota(p, 18)}</div>
        <div class="linha-ramo" style="flex:1;height:4px;border-radius:2px;background:hsl(var(--border));transform-origin:left"></div>
        <div style="display:flex;flex-direction:column;align-items:flex-start;gap:6px;width:270px">${selo(destino, undefined, 20)}<span class="muted" style="font-size:19px">${nota}</span></div>
      </div>`);
    const a = ramo(120, MOCHILA, "Organizando envio", "direto para o envio");
    const b = ramo(240, VINHO, "Aguardando compra", "passa pelo Financeiro");
    const tab = tabela([
      { titulo: "Data", largura: ".55fr" }, { titulo: "Produto", largura: "1.9fr" }, { titulo: "Valor", largura: ".9fr" },
      { titulo: "Site", largura: "1.7fr" }, { titulo: "", largura: "1.6fr" },
    ], [[
      "17/11", `${foto(VINHO, 56, 10)}<span style="font-weight:600">${VINHO.nome}</span>`, "R$ 300,00",
      `<span style="color:hsl(var(--info));text-decoration:underline;font-size:20px">casadabebida.com.br</span>`,
      `<span class="acao" style="position:relative;display:inline-flex;height:48px;align-items:center">
         <span class="b1 btn" style="font-size:15px;height:44px;padding:0 16px">Marcar comprado</span>
         <span class="b2 btn" style="position:absolute;left:0;font-size:15px;height:44px;padding:0 16px;opacity:0">Liberar para envio</span>
         <span class="s3" style="position:absolute;left:0;opacity:0">${selo("Organizando envio", undefined, 18)}</span>
       </span>`,
    ]], { tam: 23 });
    const fila = add(sec, `<div class="abs" style="left:790px;top:420px;width:1010px">
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:18px"><div class="display" style="font-size:46px;font-weight:700">Fila de compras</div><span class="muted" style="font-size:22px">· Financeiro</span></div>
    </div>`);
    fila.appendChild(tab);

    v.entra(a, t + 0.25, { x: -20, y: 0 });
    v.entra(b, t + 0.45, { x: -20, y: 0 });
    tl.fromTo(a.querySelector(".linha-ramo"), { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: v.SAI }, t + 0.6);
    tl.fromTo(b.querySelector(".linha-ramo"), { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: v.SAI }, t + 0.8);
    v.entra(fila, t + 1.5, { y: 40 });
    const c1 = t + 2.7;
    const c2 = t + 3.7;
    v.cursor(sec, [
      { t: t + 2.0, x: 1750, y: 1000 },
      { t: c1 - 0.15, x: ALVO.marcarComprado.x, y: ALVO.marcarComprado.y },
      { t: c2 - 0.15, x: ALVO.marcarComprado.x, y: ALVO.marcarComprado.y },
    ], [c1, c2]);
    const acao = tab.querySelector(".acao");
    v.aperta(acao.querySelector(".b1"), c1);
    tl.to(acao.querySelector(".b1"), { opacity: 0, duration: 0.15 }, c1 + 0.12);
    tl.to(acao.querySelector(".b2"), { opacity: 1, duration: 0.2 }, c1 + 0.2);
    v.aperta(acao.querySelector(".b2"), c2);
    tl.to(acao.querySelector(".b2"), { opacity: 0, duration: 0.15 }, c2 + 0.12);
    tl.fromTo(acao.querySelector(".s3"), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3, ease: v.SAI }, c2 + 0.2);
    v.m.olha(t + 0.3, 6, -4, 0.4);
    v.m.olha(t + 1.6, 6, 2, 0.4);
    v.m.pisca(t + 4.6);
  }

  // -------------------------------------------------------------------
  // Enviar: fila da expedição, o pedido vai ao Tiny e o rastreio volta.
  // -------------------------------------------------------------------
  function enviar(v, sec, { verbo = "Envie.", frase = "o Tiny recebe o pedido sozinho" } = {}) {
    const t = inicio(sec);
    const tl = v.tl;
    v.legenda(sec, t, verbo, frase);
    const tab = tabela([
      { titulo: "Presente", largura: "2.1fr" }, { titulo: "Cliente", largura: "1.7fr" },
      { titulo: "Rastreio", largura: "1.6fr" }, { titulo: "Status", largura: "1.6fr" },
    ], [[
      `${foto(VINHO, 56, 10)}<span style="font-weight:600">${VINHO.nome}</span>`,
      `<div><div style="font-weight:600">Ana Souza</div><div class="muted" style="font-size:16px">Rua das Flores, 120 · São Paulo</div></div>`,
      `<span class="rastreio ui" style="font-weight:600;font-size:20px;letter-spacing:.02em"></span>`,
      `<span class="st" style="position:relative;display:inline-flex;align-items:center">
         ${seloDuplo("Organizando envio", "Entregue", 20)}
         <span class="marcar btn" style="position:absolute;left:0;top:50%;translate:0 -50%;font-size:15px;height:44px;padding:0 16px;opacity:0">Marcar entregue</span>
       </span>`,
    ]], { tam: 23 });
    const fila = add(sec, `<div class="abs" style="left:790px;top:130px;width:1010px">
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:18px"><div class="display" style="font-size:46px;font-weight:700">Fila da expedição</div><span class="muted" style="font-size:22px">· Logística</span></div>
    </div>`);
    fila.appendChild(tab);
    // O Tiny: o pedido só anda para a frente. Cores em rgb, e não var():
    // o GSAP não interpola cor que vem de variável CSS.
    const tiny = add(sec, `
      <div class="abs card" style="left:1060px;top:600px;width:560px;padding:26px 30px;box-shadow:0 24px 50px -28px rgba(11,41,5,.35)">
        <div style="display:flex;align-items:baseline;justify-content:space-between">
          <div class="ui" style="font-size:30px;font-weight:700">Tiny</div><span class="muted" style="font-size:20px">pedido nº 48213</span>
        </div>
        <div class="passos" style="display:flex;gap:10px;margin-top:18px">
          ${["Em aberto", "Preparando envio", "Pronto para envio"].map((s) => `<span class="badge" style="font-size:17px;padding:5px 12px;background-color:rgb(240, 244, 240);color:rgb(97, 112, 92)">${s}</span>`).join("")}
        </div>
      </div>`);
    const fio = add(sec, `<div class="abs" style="left:1335px;top:395px;width:4px;height:200px;background:repeating-linear-gradient(hsl(var(--border)) 0 10px, transparent 10px 18px)"></div>`);
    const bolinha = add(sec, `<div class="abs" style="left:1321px;top:390px;width:32px;height:32px;border-radius:50%;background-color:rgb(2, 54, 32);opacity:0"></div>`);

    v.entra(fila, t + 0.2, { y: 40 });
    v.entra(fio, t + 0.9, { y: 0 });
    v.entra(tiny, t + 1.0, { y: 30 });
    // Vai: a solicitação vira pedido no Tiny pela fila.
    tl.to(bolinha, { opacity: 1, duration: 0.1 }, t + 1.3);
    tl.fromTo(bolinha, { y: 0 }, { y: 200, duration: 0.5, ease: "power2.inOut" }, t + 1.3);
    tl.to(bolinha, { opacity: 0, duration: 0.1 }, t + 1.8);
    const passos = tiny.querySelectorAll(".passos .badge");
    passos.forEach((p, i) => tl.to(p, { backgroundColor: i === 2 ? "hsl(142 72% 29%)" : "hsl(155 93% 11%)", color: "#fff", duration: 0.2 }, t + 1.9 + i * 0.45));
    // Volta: o rastreio chega sozinho.
    tl.to(bolinha, { opacity: 1, backgroundColor: "#F2A93B", duration: 0.1 }, t + 3.3);
    tl.fromTo(bolinha, { y: 200 }, { y: 0, duration: 0.5, ease: "power2.inOut", immediateRender: false }, t + 3.3);
    tl.to(bolinha, { opacity: 0, duration: 0.1 }, t + 3.8);
    v.digita("AB123456789BR", t + 3.85, t + 4.3, tab.querySelector(".rastreio"));
    // Rastreio não muda status: "entregue" é decisão de quem acompanha.
    const marcar = tab.querySelector(".marcar");
    const pilha = tab.querySelector(".pilha");
    // O botão toma o lugar do selo enquanto espera o clique.
    tl.to(pilha.querySelector(".atual"), { opacity: 0, duration: 0.15 }, t + 4.4);
    tl.to(marcar, { opacity: 1, duration: 0.2 }, t + 4.45);
    const cl = t + 5.1;
    v.cursor(sec, [{ t: t + 4.3, x: 1750, y: 1000 }, { t: cl - 0.15, x: ALVO.marcarEntregue.x, y: ALVO.marcarEntregue.y }], [cl]);
    v.aperta(marcar, cl);
    tl.to(marcar, { opacity: 0, duration: 0.15 }, cl + 0.12);
    tl.fromTo(pilha.querySelector(".proximo"), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3, ease: v.SAI }, cl + 0.2);
    v.m.olha(t + 0.3, 6, -4, 0.4);
    v.m.olha(t + 1.3, 6, 2, 0.4);
    v.m.olha(t + 3.4, 6, -3, 0.4);
    v.m.pisca(t + 2.6);
  }

  // -------------------------------------------------------------------
  // Receber: o consultor confirma que o cliente recebeu.
  // -------------------------------------------------------------------
  function receber(v, sec, { verbo = "Confirme.", frase = "o consultor fecha o ciclo" } = {}) {
    const t = inicio(sec);
    const tl = v.tl;
    v.legenda(sec, t, verbo, frase);
    const historico = [
      ["Pendente", "10/11"], ["Aguardando compra", "10/11"], ["Comprado", "11/11"],
      ["Organizando envio", "12/11"], ["Entregue", "14/11 · rastreio AB123456789BR"],
    ];
    const card = add(sec, `
      <div class="abs card" style="left:800px;top:120px;width:880px;padding:32px 36px;box-shadow:none">
        <div style="display:flex;align-items:center;gap:22px">
          ${foto(VINHO, 92, 14)}
          <div><div class="display" style="font-size:40px;font-weight:700;line-height:1.05">${VINHO.nome}</div>
          <div class="muted" style="font-size:22px;margin-top:6px">para Ana Souza · Primeiro milhão</div></div>
        </div>
        <div class="hist" style="margin-top:24px;display:flex;flex-direction:column;gap:12px">
          ${historico.map(([s, d]) => `<div style="display:flex;align-items:center;gap:16px"><div style="width:18px;height:18px;border-radius:50%;background:hsl(var(--primary))"></div><span style="font-size:22px;font-weight:600;width:240px">${s}</span><span class="muted" style="font-size:20px">${d}</span></div>`).join("")}
        </div>
        <div style="margin-top:26px;position:relative;height:64px">
          <span class="b1 btn" style="font-size:18px;height:60px;padding:0 30px">Meu cliente recebeu</span>
          <span class="b2 btn" style="position:absolute;left:0;top:0;font-size:18px;height:60px;padding:0 30px;opacity:0">Confirmar recebimento?</span>
          <span class="s3" style="position:absolute;left:0;top:10px;opacity:0">${selo("Cliente confirmou recebimento", "success", 24)}</span>
        </div>
      </div>`);
    v.entra(card, t + 0.2, { y: 40 });
    card.querySelectorAll(".hist > div").forEach((d, i) => v.entra(d, t + 0.45 + i * 0.1, { x: -14, y: 0, dur: 0.5 }));
    const c1 = t + 2.0;
    const c2 = t + 2.7;
    v.cursor(sec, [{ t: t + 1.3, x: 1700, y: 1000 }, { t: c1 - 0.15, x: ALVO.recebeu.x, y: ALVO.recebeu.y }, { t: c2 - 0.1, x: ALVO.recebeu.x + 30, y: ALVO.recebeu.y }], [c1, c2]);
    // Pede um segundo clique, como no app, para não confirmar por engano.
    v.aperta(card.querySelector(".b1"), c1);
    tl.to(card.querySelector(".b1"), { opacity: 0, duration: 0.12 }, c1 + 0.1);
    tl.to(card.querySelector(".b2"), { opacity: 1, duration: 0.15 }, c1 + 0.12);
    v.aperta(card.querySelector(".b2"), c2);
    tl.to(card.querySelector(".b2"), { opacity: 0, duration: 0.12 }, c2 + 0.1);
    tl.fromTo(card.querySelector(".s3"), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35, ease: v.SAI }, c2 + 0.15);
    // A carta chega ao cliente: a Caixinha entrega e comemora.
    tl.to("#m-carta", { opacity: 0, y: -16, duration: 0.3, ease: "power1.in" }, c2 + 0.1);
    tl.to("#m-braco-dir", { rotation: 0, duration: 0.2 }, c2 + 0.1);
    v.m.comemora(c2 + 0.3, 0.9);
    v.m.abreTampa(c2 + 0.3, c2 + 0.8);
    v.m.olha(t + 0.3, 6, -3, 0.4);
  }

  // -------------------------------------------------------------------
  // Pedir à Logística (qualquer perfil) e acompanhar em "Meus pedidos".
  // -------------------------------------------------------------------
  function pedir(v, sec, { verbo = "Peça.", frase = "qualquer pessoa da AUVP pede à Logística", cap = "<b>2</b> · Logística" } = {}) {
    const t = inicio(sec);
    const tl = v.tl;
    if (cap) v.capitulo(sec, t, cap);
    v.legenda(sec, t, verbo, frase);
    const campo = (rotulo, classe) => `<div><div class="rotulo-campo">${rotulo}</div><div class="campo ${classe}" style="font-size:22px"><span class="v"></span></div></div>`;
    const dialogo = add(sec, `
      <div class="abs card" style="left:820px;top:120px;width:760px;padding:32px 36px;box-shadow:0 30px 70px -30px rgba(11,41,5,.45)">
        <div class="display" style="font-size:38px;font-weight:700;margin-bottom:20px">Pedir à Logística</div>
        <div style="display:flex;flex-direction:column;gap:16px">
          ${campo("O que você precisa", "c1")}
          ${campo("Itens", "c2")}
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">${campo("Empresa", "c3")}${campo("Departamento", "c4")}</div>
          ${campo("Para quando", "c5")}
        </div>
        <div style="margin-top:22px;display:flex;justify-content:flex-end"><span class="enviar btn" style="font-size:18px;height:54px;padding:0 28px">Enviar pedido</span></div>
      </div>`);
    const meus = add(sec, `<div class="abs" style="left:790px;top:200px;width:1010px;opacity:0">
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:18px"><div class="display" style="font-size:46px;font-weight:700">Meus pedidos</div></div>
    </div>`);
    const tab = tabela([
      { titulo: "Pedido", largura: "2.2fr" }, { titulo: "Departamento", largura: "1.4fr" },
      { titulo: "Para quando", largura: "1fr" }, { titulo: "Fase", largura: "1.1fr" },
    ], [
      [`<span style="font-weight:600">Kit boas-vindas da turma</span>`, "Capital Humano", "28/11", selo("Recebido", undefined, 20)],
      [`<span style="font-weight:600">Brindes para sorteio nas redes</span>`, "Conteúdo", "20/11", selo("Concluído", undefined, 20)],
    ], { tam: 23 });
    meus.appendChild(tab);

    v.entra(dialogo, t + 0.2, { y: 40 });
    const q = dialogo;
    v.digita("Kit boas-vindas da turma", t + 0.8, t + 1.6, q.querySelector(".c1 .v"));
    v.digita("Camiseta, Caneca, Caderno", t + 1.7, t + 2.4, q.querySelector(".c2 .v"));
    tl.set(q.querySelector(".c3 .v"), { textContent: "AUVP Consultoria" }, t + 2.6);
    tl.set(q.querySelector(".c4 .v"), { textContent: "Capital Humano" }, t + 2.9);
    tl.set(q.querySelector(".c5 .v"), { textContent: "28/11/2026" }, t + 3.2);
    [".c3", ".c4", ".c5"].forEach((c, i) => tl.fromTo(q.querySelector(`${c} .v`), { opacity: 0 }, { opacity: 1, duration: 0.2 }, t + 2.6 + i * 0.3));
    const cl = t + 3.9;
    v.cursor(sec, [{ t: t + 3.0, x: 1750, y: 1000 }, { t: cl - 0.15, x: ALVO.enviarPedido.x, y: ALVO.enviarPedido.y }], [cl]);
    v.aperta(q.querySelector(".enviar"), cl);
    tl.to(dialogo, { opacity: 0, y: -20, duration: 0.3, ease: "power1.in" }, cl + 0.25);
    v.entra(meus, cl + 0.5, { y: 30 });
    const nova = tab.querySelector('.linha[data-linha="0"]');
    tl.fromTo(nova, { backgroundColor: "rgba(15, 138, 82, 0.18)" }, { backgroundColor: "rgba(15, 138, 82, 0)", duration: 1.2 }, cl + 1.0);
    v.m.olha(t + 0.4, 6, -3, 0.4);
    v.m.comemora(cl + 0.7, 0.7);
  }

  // -------------------------------------------------------------------
  // Organizar: a trilha manual da Logística.
  // -------------------------------------------------------------------
  function organizar(v, sec, { verbo = "Organize.", frase = "a Logística toca a trilha" } = {}) {
    const t = inicio(sec);
    const tl = v.tl;
    v.legenda(sec, t, verbo, frase);
    const fase = (a, b, c) => `<span class="fases" style="position:relative;display:inline-flex">
      <span class="f0">${selo(a, undefined, 20)}</span>
      ${b ? `<span class="f1" style="position:absolute;left:0;top:0;opacity:0">${selo(b, undefined, 20)}</span>` : ""}
      ${c ? `<span class="f2" style="position:absolute;left:0;top:0;opacity:0">${selo(c, undefined, 20)}</span>` : ""}
    </span>`;
    const pessoa = (n) => `<span style="display:inline-flex;align-items:center;gap:8px"><span style="width:34px;height:34px;border-radius:50%;background:hsl(var(--secondary));color:#fff;display:grid;place-items:center;font-size:15px;font-weight:700">${n[0]}</span>${n}</span>`;
    const tab = tabela([
      { titulo: "Demanda", largura: "2.3fr" }, { titulo: "Departamento", largura: "1.3fr" }, { titulo: "Prioridade", largura: "1fr" },
      { titulo: "Responsável", largura: "1.1fr" }, { titulo: "Fase", largura: "1.3fr" },
    ], [
      [`<div><div style="font-weight:600">Kit boas-vindas da turma</div><div class="muted" style="font-size:15px">Pedido por Caio</div></div>`, "Capital Humano",
        `<span class="prio" style="opacity:0">${selo("Alta", "warning", 19)}</span>`, `<span class="resp" style="opacity:0">${pessoa("Dani")}</span>`, fase("Recebido", "Em análise", "Em execução")],
      [`<span style="font-weight:600">Livros para alunos da Imersão</span>`, "Conteúdo", selo("Normal", "muted", 19), pessoa("Léo"), fase("Em execução")],
      [`<span style="font-weight:600">Camisetas BR para o encontro</span>`, "Conteúdo", selo("Normal", "muted", 19), pessoa("Dani"), fase("Em análise")],
      [`<div><div style="font-weight:600">Presente · ${VINHO.nome}</div><div style="font-size:15px;color:hsl(var(--success));font-weight:600">entrou sozinho, na aprovação</div></div>`, "Relacionamento",
        selo("Normal", "muted", 19), `<span class="muted">—</span>`, fase("Recebido")],
    ], { tam: 23 });
    const card = add(sec, `<div class="abs" style="left:790px;top:150px;width:1010px">
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:18px"><div class="display" style="font-size:46px;font-weight:700">Trilha</div><span class="muted" style="font-size:22px">· demandas da Logística</span></div>
    </div>`);
    card.appendChild(tab);
    const linhas = tab.querySelectorAll(".linha");
    v.entra(card, t + 0.2, { y: 40 });
    tl.set(linhas[3], { opacity: 0 }, t);
    const c1 = t + 1.3;
    const c2 = t + 1.9;
    const c3 = t + 2.6;
    v.cursor(sec, [{ t: t + 0.8, x: 1750, y: 1000 }, { t: c1 - 0.15, x: ALVO.prio.x, y: ALVO.prio.y }, { t: c2 - 0.15, x: ALVO.resp.x, y: ALVO.resp.y }, { t: c3 - 0.15, x: ALVO.fase.x, y: ALVO.fase.y }], [c1, c2, c3, c3 + 0.5]);
    v.entra(linhas[0].querySelector(".prio"), c1 + 0.05, { y: 6, dur: 0.35 });
    v.entra(linhas[0].querySelector(".resp"), c2 + 0.05, { y: 6, dur: 0.35 });
    const f = linhas[0].querySelector(".fases");
    v.trocaSelo(f.querySelector(".f0"), f.querySelector(".f1"), c3 + 0.05);
    v.trocaSelo(f.querySelector(".f1"), f.querySelector(".f2"), c3 + 0.55);
    // O presente aprovado entra na trilha sozinho, na mesma transação.
    tl.fromTo(linhas[3], { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.5, ease: v.SAI }, t + 3.7);
    tl.fromTo(linhas[3], { backgroundColor: "rgba(15, 138, 82, 0.18)" }, { backgroundColor: "rgba(15, 138, 82, 0)", duration: 1.4 }, t + 3.9);
    v.m.olha(t + 0.4, 6, -3, 0.4);
    v.m.olha(t + 3.7, 6, 2, 0.3);
    v.m.pisca(t + 4.8);
  }

  // -------------------------------------------------------------------
  // Painel: o Dashboard Logístico (custo só em percentual).
  // -------------------------------------------------------------------
  function painel(v, sec, { verbo = "Acompanhe.", frase = "a semana inteira, num painel" } = {}) {
    const t = inicio(sec);
    const tl = v.tl;
    v.legenda(sec, t, verbo, frase);
    const kpi = (r, valor, suf = "") => `<div class="card kpi" style="padding:18px 22px;flex:1;box-shadow:none"><div class="muted" style="font-size:19px">${r}</div><div class="display primario" style="font-size:58px;font-weight:700;line-height:1.05"><span class="n" data-alvo="${valor}">0</span>${suf}</div></div>`;
    const custos = [["Relacionamento", 38], ["Conteúdo", 24], ["Capital Humano", 16], ["Outros", 22]];
    const card = add(sec, `
      <div class="abs card" style="left:790px;top:120px;width:1010px;padding:30px 34px;box-shadow:none">
        <div style="display:flex;align-items:center;justify-content:space-between">
          <div class="display" style="font-size:40px;font-weight:700">Dashboard Logístico</div>
          <span class="status" style="opacity:0">${selo("Operação normal", "success", 22)}</span>
        </div>
        <div style="display:flex;gap:16px;margin-top:20px">${kpi("Pedidos da semana", 24)}${kpi("Despachados", 18)}${kpi("No prazo", 92, "%")}</div>
        <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:36px;margin-top:26px">
          <div style="display:flex;align-items:flex-end;gap:14px;height:250px">
            ${[0.45, 0.7, 0.55, 0.9, 0.65, 1, 0.8].map((h, i) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%"><div class="barra" style="width:100%;height:${215 * h}px;background:hsl(var(--serie));border-radius:6px 6px 0 0;transform-origin:bottom"></div><div class="muted" style="font-size:16px;margin-top:6px">${["seg", "ter", "qua", "qui", "sex", "sáb", "dom"][i]}</div></div>`).join("")}
          </div>
          <div>
            <div class="rotulo-campo" style="font-size:19px">Custo de envio por departamento</div>
            <div style="display:flex;flex-direction:column;gap:14px;margin-top:10px">
              ${custos.map(([d, p]) => `<div><div style="display:flex;justify-content:space-between;font-size:19px"><span>${d}</span><span style="font-weight:700">${p}%</span></div><div class="trilho" style="height:12px;margin-top:5px"><div class="custo" style="width:${p * 2.2}%;background:hsl(var(--serie))"></div></div></div>`).join("")}
            </div>
          </div>
        </div>
      </div>`);
    v.entra(card, t + 0.2, { y: 40 });
    card.querySelectorAll(".kpi").forEach((k, i) => {
      v.entra(k, t + 0.45 + i * 0.07, { y: 16 });
      const n = k.querySelector(".n");
      v.conta(n, Number(n.dataset.alvo), t + 0.45 + i * 0.07);
    });
    card.querySelectorAll(".barra").forEach((b, i) => tl.fromTo(b, { scaleY: 0 }, { scaleY: 1, duration: 0.8, ease: v.SAI }, t + 0.7 + i * 0.05));
    card.querySelectorAll(".custo").forEach((b, i) => tl.fromTo(b, { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: v.SAI }, t + 0.9 + i * 0.08));
    v.entra(card.querySelector(".status"), t + 1.6, { y: -8 });
    v.m.olha(t + 0.6, 6, -5, 0.4);
    v.m.pisca(t + 2.8);
  }

  // -------------------------------------------------------------------
  // Perfis: cada pessoa vê o que é dela.
  // -------------------------------------------------------------------
  function perfis(v, sec, { cap = "<b>3</b> · Pessoas" } = {}) {
    const t = inicio(sec);
    if (cap) v.capitulo(sec, t, cap);
    const titulo = add(sec, `<div class="abs display primario" style="left:0;right:0;top:120px;text-align:center;font-size:72px;font-weight:700">Cada pessoa vê o que é dela.</div>`);
    const LISTA = [
      ["Colaborador AUVP", "pede à Logística", 380, 330],
      ["Consultor", "pede presentes", 1540, 330],
      ["Financeiro", "compra o que falta", 300, 540],
      ["Logística", "envia e organiza", 1620, 540],
      ["Admin de Relacionamento", "aprova os presentes", 420, 750],
      ["Admin de Logística", "gerencia a Logística", 1500, 750],
      ["Admin geral", "vê tudo e define quem é quem", 960, 860],
    ];
    const chips = LISTA.map(([n, s, x, y]) => add(sec, `
      <div class="abs" style="left:${x}px;top:${y}px"><div class="card" style="translate:-50% -50%;padding:16px 26px;text-align:center;white-space:nowrap;box-shadow:0 18px 40px -22px rgba(11,41,5,.4)">
        <div style="font-size:27px;font-weight:700">${n}</div><div class="muted" style="font-size:20px;margin-top:2px">${s}</div>
      </div></div>`));
    const nota = add(sec, `<div class="abs muted" style="left:0;right:0;top:960px;text-align:center;font-size:26px">Quem entra pela primeira vez é Colaborador. O admin da área traz a pessoa para o time.</div>`);
    v.entra(titulo, t + 0.3, { y: 30 });
    chips.forEach((c, i) => v.entra(c, t + 0.6 + i * 0.12, { y: 20 }));
    v.entra(nota, t + 1.8, { y: 10 });
    v.m.olha(t + 0.6, -6, -3, 0.4);
    v.m.olha(t + 1.2, 6, -3, 0.4);
    v.m.olha(t + 1.8, 0, 4, 0.4);
    v.m.acena(t + 2.6, 2);
  }

  // -------------------------------------------------------------------
  // Fecho: a marca.
  // -------------------------------------------------------------------
  function fecho(v, sec, { slogan = "Presente certo, na hora certa.", chamada = "Entre com o seu e-mail AUVP" } = {}) {
    const t = inicio(sec);
    const marca = add(sec, `
      <div class="abs" style="inset:0;display:flex;flex-direction:column;align-items:center;padding-top:150px">
        ${olho(170)}
        <div class="display primario" style="font-size:110px;font-weight:700;line-height:1;margin-top:18px">${slogan}</div>
        <div class="ui muted" style="font-size:32px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;margin-top:22px">Caixinha AUVP · Sistema integrado de logística</div>
        <div class="cta" style="margin-top:22px;font-size:28px;color:hsl(var(--primary));font-weight:600">${chamada}</div>
      </div>`);
    v.entra(marca, t + 0.25, { y: 30, dur: 0.8 });
    v.entra(marca.querySelector(".cta"), t + 0.8, { y: 10 });
    v.m.comemora(t + 0.4, 0.9);
    v.m.acena(t + 1.6, 2);
  }

  window.CENAS = { CANTO, ALVO, abertura, oQueE, escolher, escrever, aprovar, comprar, enviar, receber, pedir, organizar, painel, perfis, fecho };
})();