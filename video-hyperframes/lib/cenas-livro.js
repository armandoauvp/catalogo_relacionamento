/*
 * Tutorial da Iniciativa do Livro (perfil Produto), sem a Caixinha.
 *
 * Cada cena tem, à esquerda, um roteiro: o verbo, uma frase e os passos
 * numerados, que acendem na hora em que acontecem na tela à direita. Textos e
 * componentes são os da aplicação (src/app/livro); os números são fictícios.
 *
 * O cursor e os destaques miram o elemento medido na própria cena, antes de
 * ele entrar (a entrada desloca o elemento e mudaria a conta).
 */
(function () {
  const { el, olho, selo } = CX;
  const inicio = (sec) => Number(sec.dataset.start);
  const add = (pai, html) => { const e = el(html); pai.appendChild(e); return e; };

  const VERDE = "rgb(2, 54, 32)"; // --primary
  const SUCESSO = "rgb(21, 128, 61)"; // --success
  const ALERTA = "rgb(225, 20, 20)"; // --destructive
  const BORDA = "rgb(220, 227, 219)"; // --border
  const TINTA = "rgb(11, 41, 5)"; // --foreground
  const APAGADO = "rgb(98, 112, 96)"; // --muted-foreground

  const LIVRO = "O Homem Mais Rico da Babilônia (HQ)";
  const n = (x) => x.toLocaleString("pt-BR");

  /** Caixa do elemento no quadro de 1920 x 1080, qualquer que seja a escala. */
  function caixa(e, sec) {
    const base = sec.getBoundingClientRect();
    const k = base.width / 1920;
    const r = e.getBoundingClientRect();
    return { x: (r.left - base.left) / k, y: (r.top - base.top) / k, w: r.width / k, h: r.height / k };
  }
  function centro(e, sec) {
    const c = caixa(e, sec);
    return { x: c.x + c.w / 2, y: c.y + c.h / 2 };
  }

  const ICONE = {
    doar: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16"/><path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 15 6 6"/><path d="M19.5 8.5c.7-.7 1.5-1.6 1.5-2.7A2.73 2.73 0 0 0 16 4a2.78 2.78 0 0 0-5 1.8c0 1.2.8 2 1.5 2.8L16 12Z"/></svg>`,
    config: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    sinc: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>`,
    alerta: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`,
  };

  // -------------------------------------------------------------------
  // Peças da interface.
  // -------------------------------------------------------------------

  /** O Stat da aplicação: rótulo, número e a linha de apoio. */
  const stat = (rotulo, valor, apoio, { destaque = false, classe = "" } = {}) => `
    <div class="card stat ${classe}" style="padding:22px 24px;box-shadow:none;flex:1;min-width:0">
      <div class="muted" style="font-size:19px">${rotulo}</div>
      <div class="num" style="font-size:${destaque ? 62 : 50}px;font-weight:600;letter-spacing:-.02em;line-height:1.1;margin-top:6px">${valor}</div>
      <div class="apoio muted" style="font-size:16px;margin-top:6px;line-height:1.3;min-height:42px">${apoio}</div>
    </div>`;

  const botao = (texto, { icone = "", contorno = false, fantasma = false, perigo = false, classe = "", tam = 16 } = {}) =>
    `<span class="btn ${classe}" style="font-size:${tam}px;height:52px;padding:0 22px;${contorno ? "background:#fff;color:hsl(var(--foreground));border-color:hsl(var(--border));" : ""}${fantasma ? "background:transparent;color:hsl(var(--foreground));border-color:transparent;" : ""}${perigo ? `background:${ALERTA};border-color:${ALERTA};` : ""}">${icone}${texto}</span>`;

  const campo = (rotulo, conteudo, { ajuda = "", classe = "" } = {}) => `
    <div class="${classe}">
      <div class="rotulo-campo" style="color:hsl(var(--foreground))">${rotulo}</div>
      <div class="campo" style="font-size:22px;display:flex;align-items:center;position:relative">${conteudo}</div>
      ${ajuda ? `<div class="muted" style="font-size:15px;margin-top:6px">${ajuda}</div>` : ""}
    </div>`;

  /** Cabeçalho da página do livro: sobrancelha, título, descrição e ações. */
  const cabecalho = (acoes = "") => `
    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:20px">
      <div>
        <div class="ui muted" style="font-size:16px;font-weight:600;letter-spacing:.14em;text-transform:uppercase">${LIVRO}</div>
        <div class="display" style="font-size:52px;font-weight:700;line-height:1.05;margin-top:6px">Iniciativa do Livro</div>
        <div class="muted" style="font-size:21px;margin-top:6px">Para cada livro vendido na loja, a AUVP doa um.</div>
      </div>
      <div style="display:flex;gap:12px;flex-shrink:0;margin-top:30px">${acoes}</div>
    </div>`;

  const ACOES_DO_LIVRO = botao("Doações", { icone: ICONE.doar, classe: "b-doacoes" }) + botao("Configuração", { icone: ICONE.config, contorno: true, classe: "b-config" });

  /** Barra do app, com as quatro abas do Produto e a ativa sublinhada. */
  const barraDoApp = (ativa = 3) => `
    <div class="card barra-app" style="height:84px;padding:0 26px;display:flex;align-items:center;gap:24px;box-shadow:none">
      ${olho(48)}<span class="display primario" style="font-size:28px;font-weight:700">Caixinha AUVP</span>
      <div style="display:flex;gap:24px;margin-left:18px">${["Catálogo", "Logística", "Meus pedidos", "Livro"].map((i, k) => `<span class="aba aba-${k}" style="font-size:22px;font-weight:600;padding:6px 4px;${k === ativa ? "color:hsl(var(--primary));text-decoration:underline;text-underline-offset:8px" : "color:hsl(var(--muted-foreground))"}">${i}</span>`).join("")}</div>
      <div style="margin-left:auto;display:flex;align-items:center;gap:12px"><span style="width:40px;height:40px;border-radius:50%;background:hsl(var(--secondary));color:#fff;display:grid;place-items:center;font-weight:700">P</span>${selo("Produto", "", 18)}</div>
    </div>`;

  // -------------------------------------------------------------------
  // Vocabulário do tutorial.
  // -------------------------------------------------------------------

  /**
   * O roteiro à esquerda. `passos` = [{ em, texto }], `em` em segundos desde o
   * início da cena. O passo da vez acende; os anteriores ficam marcados.
   */
  function roteiro(v, sec, verbo, frase, passos = []) {
    const t = inicio(sec);
    const tl = v.tl;
    const r = add(sec, `
      <div class="abs" style="left:120px;top:150px;width:620px">
        <div class="verbo" style="font-size:${verbo.length > 9 ? 92 : 110}px">${verbo}</div>
        <div class="frase" style="font-size:34px;margin-top:16px">${frase}</div>
        <div class="passos" style="margin-top:38px;display:flex;flex-direction:column;gap:20px">
          ${passos.map((p, i) => `
            <div class="passo" style="display:flex;gap:16px;align-items:flex-start;font-size:25px;line-height:1.32;color:${TINTA};opacity:0">
              <span class="bolinha ui" style="flex-shrink:0;width:40px;height:40px;border-radius:50%;border:2px solid ${BORDA};background:#fff;color:${TINTA};display:grid;place-items:center;font-weight:700;font-size:19px;margin-top:-3px">${i + 1}</span>
              <span>${p.texto}</span>
            </div>`).join("")}
        </div>
      </div>`);
    v.entra(r.querySelector(".verbo"), t + 0.2, { y: 30, dur: 0.8 });
    v.entra(r.querySelector(".frase"), t + 0.35, { y: 16 });
    const itens = r.querySelectorAll(".passo");
    itens.forEach((item, i) => {
      const q = t + passos[i].em;
      v.entra(item, q, { x: -16, y: 0, dur: 0.5 });
      tl.to(item.querySelector(".bolinha"), { backgroundColor: VERDE, borderColor: VERDE, color: "rgb(255, 255, 255)", duration: 0.25 }, q);
      if (i > 0) tl.to(itens[i - 1], { color: APAGADO, duration: 0.3 }, q);
    });
  }

  /** Um contorno verde em volta do elemento, de `t` até `ate`. */
  function destaque(v, sec, alvo, t, ate, { folga = 10, raio = 16 } = {}) {
    const c = caixa(alvo, sec);
    const d = add(sec, `<div class="abs" style="left:${c.x - folga}px;top:${c.y - folga}px;width:${c.w + folga * 2}px;height:${c.h + folga * 2}px;border:4px solid hsl(var(--success));border-radius:${raio}px;box-shadow:0 0 0 8px hsl(var(--success) / .14);opacity:0;z-index:30;pointer-events:none"></div>`);
    v.tl.fromTo(d, { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: 0.3, ease: v.SAI, immediateRender: false }, t);
    v.tl.to(d, { opacity: 0, duration: 0.25 }, ate);
    return d;
  }

  /** Conta de `de` até `para` no elemento. */
  function contaDe(v, e, de, para, q, dur = 0.8) {
    const p = { v: de };
    v.tl.to(p, { v: para, duration: dur, ease: v.SAI, lazy: false, onUpdate: () => (e.textContent = n(Math.round(p.v))) }, q);
  }

  // -------------------------------------------------------------------
  // Abertura: o título e o que o tutorial cobre.
  // -------------------------------------------------------------------
  function abertura(v, sec) {
    const t = inicio(sec);
    const temas = ["Entrar", "As abas", "Os números", "O aviso de estoque", "Período e sincronização", "Lançar doação", "Baixa na loja", "Corrigir", "Configurar", "Publicar"];
    const c = add(sec, `
      <div class="abs" style="inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">
        <div class="marca" style="display:flex;flex-direction:column;align-items:center">
          ${olho(130)}
          <div class="ui primario" style="font-size:28px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;margin-top:26px">Tutorial · perfil Produto</div>
          <div class="display primario" style="font-size:132px;font-weight:700;line-height:1;margin-top:14px">Iniciativa do Livro</div>
          <div class="muted" style="font-size:36px;margin-top:18px">Um livro vendido na loja, um livro doado.</div>
        </div>
        <div class="temas" style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:52px;width:1400px">
          ${temas.map((x, i) => `<span class="chip tema" style="font-size:22px;padding:8px 20px"><b class="primario" style="margin-right:8px">${i + 1}</b>${x}</span>`).join("")}
        </div>
      </div>`);
    v.entra(c.querySelector(".marca"), t + 0.2, { y: 30, dur: 0.9 });
    c.querySelectorAll(".tema").forEach((e, i) => v.entra(e, t + 1.6 + i * 0.12, { y: 14, dur: 0.5 }));
  }

  // -------------------------------------------------------------------
  // Entrar: login pelo Google e a tela inicial no Livro.
  // -------------------------------------------------------------------
  function entrar(v, sec) {
    const t = inicio(sec);
    const tl = v.tl;
    roteiro(v, sec, "Entre.", "com o seu e-mail da AUVP", [
      { em: 0.9, texto: "Abra a Caixinha AUVP e clique em <b>Entrar com Google</b>." },
      { em: 2.8, texto: "Use o seu e-mail da AUVP: quem é de fora não entra." },
      { em: 4.6, texto: "Você cai direto na aba <b>Livro</b>, a sua tela inicial." },
    ]);
    const login = add(sec, `
      <div class="abs card" style="left:960px;top:230px;width:600px;padding:48px 52px;display:flex;flex-direction:column;align-items:center;box-shadow:0 30px 70px -30px rgba(11,41,5,.45)">
        ${olho(96)}
        <div class="display primario" style="font-size:52px;font-weight:700;margin-top:14px">Caixinha AUVP</div>
        <div class="muted" style="font-size:24px;margin-top:6px">Sistema integrado de logística</div>
        <div class="google" style="margin-top:36px;width:100%;height:68px;border:2px solid hsl(var(--border));border-radius:10px;display:flex;align-items:center;justify-content:center;gap:14px;font-size:24px;font-weight:600">
          <span style="width:30px;height:30px;border-radius:50%;background:conic-gradient(#EA4335 0 25%, #FBBC05 0 50%, #34A853 0 75%, #4285F4 0);display:inline-block"></span>
          Entrar com Google
        </div>
        <div class="muted" style="font-size:18px;margin-top:16px">Só entra quem tem e-mail da AUVP</div>
      </div>`);
    const app = add(sec, `
      <div class="abs" style="left:800px;top:150px;width:1010px;opacity:0">
        ${barraDoApp(3)}
        <div class="card" style="margin-top:24px;padding:30px 34px;box-shadow:none">
          ${cabecalho(ACOES_DO_LIVRO)}
        </div>
      </div>`);
    const alvoGoogle = centro(login.querySelector(".google"), sec);
    v.entra(login, t + 0.2, { y: 40 });
    const cl = t + 2.0;
    v.cursor(sec, [{ t: t + 1.2, x: 1760, y: 1000 }, { t: cl - 0.15, ...alvoGoogle }, { t: cl + 1.6, x: 1760, y: 1000 }], [cl]);
    v.aperta(login.querySelector(".google"), cl);
    tl.to(login, { opacity: 0, y: -20, duration: 0.3, ease: "power1.in" }, cl + 0.6);
    tl.set(app, { opacity: 1 }, cl + 0.9);
    v.entra(app.firstElementChild, cl + 0.9, { y: 20 });
    v.entra(app.lastElementChild, cl + 1.1, { y: 30 });
    tl.set(app, { opacity: 1 }, t + 4.5);
    destaque(v, sec, app.querySelector(".aba-3"), t + 4.6, t + 6.6, { folga: 8, raio: 10 });
  }

  // -------------------------------------------------------------------
  // As quatro abas do perfil.
  // -------------------------------------------------------------------
  function abas(v, sec) {
    const t = inicio(sec);
    const ABAS = [
      ["Catálogo", "Os presentes da área, para consulta."],
      ["Logística", "O painel da operação: a semana, o volume e as demandas."],
      ["Meus pedidos", "Peça um envio à Logística, como levar os livros até a escola."],
      ["Livro", "Vendidos, doados, a doar e o estoque da HQ. É a sua aba principal."],
    ];
    roteiro(v, sec, "Conheça.", "as quatro abas do seu perfil", ABAS.map(([a], i) => ({ em: 1.2 + i * 1.9, texto: `<b>${a}</b>` })));
    const tela = add(sec, `
      <div class="abs" style="left:800px;top:150px;width:1010px">
        ${barraDoApp(-1)}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:26px">
          ${ABAS.map(([a, d]) => `<div class="card cartao-aba" style="padding:26px 28px;box-shadow:none;opacity:0"><div class="display primario" style="font-size:34px;font-weight:700">${a}</div><div style="font-size:22px;margin-top:8px;line-height:1.35">${d}</div></div>`).join("")}
        </div>
        <div class="muted" style="font-size:19px;margin-top:22px">A aba Livro é do perfil Produto e do Admin geral. Os outros perfis não a veem.</div>
      </div>`);
    v.entra(tela.querySelector(".barra-app"), t + 0.2, { y: 20 });
    v.entra(tela.lastElementChild, t + 8.8, { y: 10 });
    tela.querySelectorAll(".cartao-aba").forEach((c, i) => {
      const q = t + 1.2 + i * 1.9;
      v.entra(c, q, { y: 20, dur: 0.5 });
      destaque(v, sec, tela.querySelector(`.aba-${i}`), q, q + 1.8, { folga: 6, raio: 10 });
    });
  }

  // -------------------------------------------------------------------
  // Os quatro números do painel.
  // -------------------------------------------------------------------
  function telaDoPainel(sec, { estoque = 446, apoio = "Atende mais 185 vendas, já com a doação." } = {}) {
    return add(sec, `
      <div class="abs" style="left:800px;top:110px;width:1010px">
        ${cabecalho(ACOES_DO_LIVRO)}
        <div class="numeros" style="display:flex;gap:14px;margin-top:26px">
          ${stat("Livros vendidos", `<span class="n" data-alvo="256">0</span>`, "38 no período", { destaque: true })}
          ${stat("Doados", `<span class="n" data-alvo="180">0</span>`, "0 no período")}
          ${stat("A doar", `<span class="n" data-alvo="76">0</span>`, "O que a venda já prometeu.")}
          ${stat("Estoque na loja", `<span class="n" data-alvo="${estoque}">0</span>`, apoio)}
        </div>
      </div>`);
  }

  function numeros(v, sec) {
    const t = inicio(sec);
    const P = [
      { em: 1.6, texto: "<b>Livros vendidos</b>: pedidos pagos na Nuvemshop, sem os cancelados." },
      { em: 4.0, texto: "<b>Doados</b>: a soma das doações lançadas aqui." },
      { em: 6.4, texto: "<b>A doar</b>: vendidos menos doados, o compromisso em aberto." },
      { em: 8.8, texto: "<b>Estoque na loja</b>: lido da Nuvemshop, com quantas vendas ainda atende." },
    ];
    roteiro(v, sec, "Leia.", "os quatro números do painel", P);
    const tela = telaDoPainel(sec);
    const formula = add(sec, `<div class="abs card" style="left:800px;top:500px;width:1010px;padding:22px 28px;box-shadow:none;font-size:26px;display:flex;align-items:center;gap:18px;opacity:0">
      <span class="muted" style="font-size:20px">A doar</span><b>256</b><span class="muted">vendidos</span><span>−</span><b>180</b><span class="muted">doados</span><span>=</span><b class="primario" style="font-size:34px">76</b>
    </div>`);
    const stats = tela.querySelectorAll(".stat");
    const alvos = [...stats].map((s) => s);
    v.entra(tela, t + 0.2, { y: 30 });
    stats.forEach((s) => {
      const e = s.querySelector(".n");
      v.conta(e, Number(e.dataset.alvo), t + 0.5);
    });
    P.forEach((p, i) => destaque(v, sec, alvos[i], t + p.em, t + (P[i + 1]?.em ?? 11.6) - 0.1));
    v.entra(formula, t + 6.6, { y: 16 });
    v.some(formula, t + 8.7);
  }

  // -------------------------------------------------------------------
  // O aviso de estoque: amarelo e vermelho.
  // -------------------------------------------------------------------
  function avisoDeEstoque(v, sec) {
    const t = inicio(sec);
    const tl = v.tl;
    roteiro(v, sec, "Atenção.", "ao aviso de estoque", [
      { em: 1.0, texto: "Cada venda nova gasta <b>dois livros</b>: o vendido e o doado." },
      { em: 4.0, texto: "<b>Faixa amarela</b>: depois de reservar a doação, sobram poucos livros." },
      { em: 6.8, texto: "<b>Faixa vermelha</b>: o estoque não cobre nem a doação já prometida." },
    ]);
    const conta = add(sec, `
      <div class="abs card" style="left:800px;top:150px;width:1010px;padding:30px 34px;box-shadow:none">
        <div class="muted" style="font-size:20px">Estoque na loja</div>
        <div style="display:flex;align-items:baseline;gap:18px;margin-top:10px;font-size:30px">
          <b style="font-size:56px">446</b><span class="muted">em estoque</span><span>−</span><b style="font-size:40px">76</b><span class="muted">reservados para doar</span><span>=</span><b class="primario" style="font-size:56px">370</b><span class="muted">livres</span>
        </div>
        <div style="font-size:26px;margin-top:16px">370 livres ÷ 2 livros por venda = <b>atende mais 185 vendas</b>.</div>
      </div>`);
    const faixa = (cor, corTexto, html) => `<div class="abs faixa" style="left:800px;width:1010px;border-radius:12px;padding:20px 24px;display:flex;gap:14px;align-items:flex-start;font-size:24px;line-height:1.35;background:${cor};color:${corTexto};opacity:0">${ICONE.alerta}<span>${html}</span></div>`;
    const amarela = add(sec, faixa("hsl(var(--warning))", "hsl(var(--warning-foreground))", "<b>Estoque baixo.</b> Reservada a doação, sobram 94 livros na loja."));
    amarela.style.top = "470px";
    const vermelha = add(sec, faixa(ALERTA, "#fff", "<b>O estoque não cobre a doação prometida.</b> Faltam 26 livros para doar o que já foi vendido."));
    vermelha.style.top = "600px";
    const nota = add(sec, `<div class="abs muted" style="left:800px;top:760px;width:1010px;font-size:21px;opacity:0">O limite do amarelo é o "Avisar abaixo de", que você ajusta na Configuração.</div>`);
    v.entra(conta, t + 0.3, { y: 30 });
    v.entra(amarela, t + 4.0, { y: 16 });
    v.entra(nota, t + 4.6, { y: 10 });
    v.entra(vermelha, t + 6.8, { y: 16 });
    tl.to(amarela, { opacity: 0.45, duration: 0.3 }, t + 6.8);
  }

  // -------------------------------------------------------------------
  // Período, evolução e sincronização.
  // -------------------------------------------------------------------
  function periodo(v, sec) {
    const t = inicio(sec);
    const tl = v.tl;
    roteiro(v, sec, "Filtre.", "o período e veja a evolução", [
      { em: 1.0, texto: "Escolha <b>semanal, mensal, anual</b> ou um intervalo." },
      { em: 3.8, texto: "O gráfico compara vendidos e doados no período." },
      { em: 6.2, texto: "As vendas chegam sozinhas a cada 30 minutos. Com pressa, use <b>Sincronizar agora</b>." },
    ]);
    const tela = add(sec, `
      <div class="abs" style="left:800px;top:120px;width:1010px">
        <div class="card" style="padding:18px 22px;box-shadow:none;display:flex;align-items:center;gap:10px">
          ${["Semanal", "Mensal", "Anual", "Personalizado"].map((p, i) => `<span class="chip p-${i}${i === 1 ? " ligado" : ""}" style="font-size:18px">${p}</span>`).join("")}
          <span style="margin-left:auto;font-size:21px;font-weight:600;position:relative;display:inline-grid"><span class="rot-mes" style="grid-area:1/1">Dezembro de 2026</span><span class="rot-ano" style="grid-area:1/1;opacity:0;text-align:right">2026</span></span>
        </div>
        <div class="card grafico" style="margin-top:18px;padding:22px 26px;box-shadow:none">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div class="display" style="font-size:28px;font-weight:600">Vendidos e doados</div>
            <div style="display:flex;gap:18px;font-size:16px" class="muted">
              <span><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:hsl(var(--serie));margin-right:6px"></span>Vendidos</span>
              <span><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:hsl(var(--serie) / .35);margin-right:6px"></span>Doados</span>
            </div>
          </div>
          <div style="display:flex;align-items:flex-end;gap:26px;height:220px;margin-top:14px;padding:0 6px">
            ${[[0.2, 0], [0.25, 0], [0.3, 0.1], [0.35, 0.1], [0.4, 0.2], [0.45, 0.2], [0.5, 0.3], [0.55, 0.3], [0.6, 0.5], [1, 0.6], [0.85, 0.7], [0.25, 0.3]].map(([a, b], i) => `
              <div style="flex:1;display:flex;flex-direction:column;align-items:center;height:100%;justify-content:flex-end">
                <div style="display:flex;gap:4px;align-items:flex-end;height:100%;width:100%">
                  <div class="barra" style="flex:1;height:${190 * a}px;background:hsl(var(--serie));border-radius:4px 4px 0 0;transform-origin:bottom"></div>
                  <div class="barra" style="flex:1;height:${Math.max(2, 190 * b)}px;background:hsl(var(--serie) / .35);border-radius:4px 4px 0 0;transform-origin:bottom"></div>
                </div>
                <div class="muted" style="font-size:14px;margin-top:6px">${["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"][i]}</div>
              </div>`).join("")}
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:20px;margin-top:20px">
          <div class="muted" style="font-size:18px;line-height:1.4;max-width:560px"><span class="lida">Loja lida em 11/12/2026 às 11:00.</span> As vendas vêm da Nuvemshop e são atualizadas a cada 30 minutos.</div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
            <div style="display:flex;gap:8px">${botao("Sincronizar agora", { icone: ICONE.sinc, contorno: true, classe: "b-sinc" })}${botao("Resincronizar tudo", { fantasma: true })}</div>
            <span class="feito muted" style="font-size:16px;opacity:0">Vendas e estoque lidos agora.</span>
          </div>
        </div>
      </div>`);
    const alvoAnual = centro(tela.querySelector(".p-2"), sec);
    const alvoSinc = centro(tela.querySelector(".b-sinc"), sec);
    const grafico = tela.querySelector(".grafico");
    v.entra(tela, t + 0.2, { y: 30 });
    const c1 = t + 1.8, c2 = t + 7.2;
    v.cursor(sec, [{ t: t + 1.0, x: 1760, y: 1000 }, { t: c1 - 0.15, ...alvoAnual }, { t: c2 - 0.15, ...alvoSinc }], [c1, c2]);
    const [p0, p1, p2] = [0, 1, 2].map((i) => tela.querySelector(`.p-${i}`));
    tl.to(p1, { backgroundColor: "rgb(255, 255, 255)", borderColor: BORDA, color: TINTA, duration: 0.2 }, c1);
    tl.to(p2, { backgroundColor: VERDE, borderColor: VERDE, color: "rgb(255, 255, 255)", duration: 0.2 }, c1);
    v.trocaSelo(tela.querySelector(".rot-mes"), tela.querySelector(".rot-ano"), c1 + 0.05);
    tela.querySelectorAll(".barra").forEach((b, i) => tl.fromTo(b, { scaleY: 0 }, { scaleY: 1, duration: 0.7, ease: v.SAI, immediateRender: false }, c1 + 0.3 + i * 0.03));
    destaque(v, sec, grafico, t + 3.8, t + 6.0);
    v.aperta(tela.querySelector(".b-sinc"), c2);
    v.digita("Loja lida em 11/12/2026 às 11:42.", c2 + 0.5, c2 + 0.9, tela.querySelector(".lida"));
    tl.to(tela.querySelector(".feito"), { opacity: 1, duration: 0.3 }, c2 + 0.6);
    void p0;
  }

  // -------------------------------------------------------------------
  // Lançar uma doação.
  // -------------------------------------------------------------------
  function lancarDoacao(v, sec) {
    const t = inicio(sec);
    const tl = v.tl;
    roteiro(v, sec, "Lance.", "cada doação entregue", [
      { em: 1.0, texto: "No painel, clique em <b>Doações</b> e depois em <b>Lançar doação</b>." },
      { em: 3.2, texto: "Informe <b>quantos livros</b> e a <b>data</b> da entrega." },
      { em: 4.6, texto: "Diga <b>para quem</b> foi e a cidade." },
      { em: 6.8, texto: "Anexe o <b>comprovante</b>: a foto do recibo ou da entrega." },
      { em: 8.4, texto: "Clique em <b>Lançar</b>: doados sobe e a doar desce." },
    ]);
    const tela = add(sec, `
      <div class="abs" style="left:800px;top:120px;width:1010px">
        <div style="display:flex;align-items:center;justify-content:space-between">
          <div class="display" style="font-size:50px;font-weight:700">Doações</div>
          ${botao("Lançar doação", { icone: ICONE.doar, classe: "lancar" })}
        </div>
        <div style="display:flex;gap:14px;margin-top:20px">
          ${stat("Doados", `<span class="doados">180</span>`, "desde o início")}
          ${stat("A doar", `<span class="adoar">76</span>`, "O que a venda já prometeu.")}
        </div>
      </div>`);
    const dialogo = add(sec, `
      <div class="abs card" style="left:880px;top:150px;width:870px;padding:34px 38px;opacity:0;z-index:5;box-shadow:0 40px 80px -30px rgba(11,41,5,.5)">
        <div class="display" style="font-size:38px;font-weight:700">Lançar doação</div>
        <div class="muted" style="font-size:18px;margin-top:6px;line-height:1.35">Um lote entregue. Lançamento não se apaga: se errar, cancele com o motivo e lance de novo.</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:24px">
          ${campo("Livros", `<span class="qtd"></span>`, { classe: "c-qtd" })}
          ${campo("Data da doação", `<span>11/12/2026</span>`, { classe: "c-data" })}
        </div>
        <div style="margin-top:18px">${campo("Para quem", `<span class="destino"></span>`, { classe: "c-destino" })}</div>
        <div style="margin-top:18px">${campo("Cidade/UF (opcional)", `<span class="cidade"></span>`)}</div>
        <div style="margin-top:18px">${campo("Comprovante (opcional)", `<span class="arq" style="display:flex;align-items:center;gap:12px;opacity:0"><span style="width:34px;height:40px;border-radius:5px;background:${SUCESSO};color:#fff;display:grid;place-items:center;font-weight:700;font-size:12px">JPG</span>recibo-escola.jpg</span>`, { classe: "c-arq" })}</div>
        <div style="display:flex;justify-content:flex-end;gap:12px;margin-top:26px">
          ${botao("Cancelar", { contorno: true })}${botao("Lançar", { classe: "confirmar" })}
        </div>
      </div>`);
    const alvoLancar = centro(tela.querySelector(".lancar"), sec);
    const alvoQtd = centro(dialogo.querySelector(".c-qtd .campo"), sec);
    const alvoDestino = centro(dialogo.querySelector(".c-destino .campo"), sec);
    const alvoArq = centro(dialogo.querySelector(".c-arq .campo"), sec);
    const alvoConfirmar = centro(dialogo.querySelector(".confirmar"), sec);

    v.entra(tela, t + 0.2, { y: 40 });
    const c1 = t + 2.0, c2 = t + 3.2, c3 = t + 4.6, c4 = t + 6.8, c5 = t + 8.4;
    v.cursor(sec, [
      { t: t + 1.2, x: 1760, y: 1000 },
      { t: c1 - 0.15, ...alvoLancar },
      { t: c2 - 0.15, ...alvoQtd },
      { t: c3 - 0.15, ...alvoDestino },
      { t: c4 - 0.15, ...alvoArq },
      { t: c5 - 0.15, ...alvoConfirmar },
    ], [c1, c2, c3, c4, c5]);
    v.aperta(tela.querySelector(".lancar"), c1);
    v.entra(dialogo, c1 + 0.15, { y: 20, dur: 0.45 });
    v.digita("40", c2 + 0.1, c2 + 0.4, dialogo.querySelector(".qtd"));
    v.digita("Escola Estadual Monteiro Lobato", c3 + 0.1, c3 + 1.2, dialogo.querySelector(".destino"));
    v.digita("Campinas/SP", c3 + 1.3, c3 + 1.8, dialogo.querySelector(".cidade"));
    tl.fromTo(dialogo.querySelector(".arq"), { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.35, ease: v.SAI, immediateRender: false }, c4 + 0.1);
    v.aperta(dialogo.querySelector(".confirmar"), c5);
    tl.to(dialogo, { opacity: 0, y: 10, duration: 0.25, ease: "power1.in" }, c5 + 0.2);
    contaDe(v, tela.querySelector(".doados"), 180, 220, c5 + 0.5);
    contaDe(v, tela.querySelector(".adoar"), 76, 36, c5 + 0.5);
    tela.querySelectorAll(".stat").forEach((s) => destaque(v, sec, s, c5 + 0.5, c5 + 2.8));
  }

  // -------------------------------------------------------------------
  // A baixa no estoque da loja.
  // -------------------------------------------------------------------
  function baixaNaLoja(v, sec) {
    const t = inicio(sec);
    const tl = v.tl;
    roteiro(v, sec, "Baixe.", "os mesmos livros na Nuvemshop", [
      { em: 1.0, texto: "No painel da loja, abra o produto da HQ." },
      { em: 2.6, texto: "Diminua o estoque pela quantidade doada: <b>446 − 40 = 406</b>." },
      { em: 5.2, texto: "Na próxima leitura, o <b>Estoque na loja</b> daqui acompanha." },
      { em: 7.2, texto: "Sem a baixa, o aviso de estoque fica errado." },
    ]);
    const loja = add(sec, `
      <div class="abs card" style="left:800px;top:160px;width:600px;padding:28px 30px;box-shadow:none">
        <div class="ui muted" style="font-size:15px;font-weight:600;letter-spacing:.14em;text-transform:uppercase">Painel da loja · Nuvemshop</div>
        <div class="display" style="font-size:30px;font-weight:600;margin-top:8px;line-height:1.15">${LIVRO}</div>
        <div style="margin-top:20px">${campo("Estoque", `<span class="velho">446</span><span class="novo" style="position:absolute;left:18px"></span>`, { classe: "c-estoque" })}</div>
        <div style="display:flex;justify-content:flex-end;margin-top:20px">${botao("Salvar", { classe: "salvar" })}</div>
      </div>`);
    const seta = add(sec, `<div class="abs primario" style="left:1420px;top:330px;font-size:64px;opacity:0">→</div>`);
    const daqui = add(sec, `<div class="abs" style="left:1500px;top:220px;width:310px;opacity:0">${stat("Estoque na loja", `<span class="e">446</span>`, "Lido agora da Nuvemshop.")}</div>`);
    const aviso = add(sec, `<div class="abs card" style="left:800px;top:620px;width:1010px;padding:20px 26px;display:flex;gap:16px;align-items:center;box-shadow:none;opacity:0">
      <span style="width:44px;height:44px;border-radius:12px;background:hsl(var(--info) / .12);color:hsl(var(--info));display:grid;place-items:center;font-weight:700;font-size:24px">!</span>
      <div style="font-size:22px;line-height:1.35">O sistema só lê a loja. A baixa é sempre feita lá, por quem entregou o lote.</div>
    </div>`);
    const alvoCampo = centro(loja.querySelector(".c-estoque .campo"), sec);
    const alvoSalvar = centro(loja.querySelector(".salvar"), sec);
    v.entra(loja, t + 0.3, { y: 30 });
    const c1 = t + 2.6, c2 = t + 4.4;
    v.cursor(sec, [{ t: t + 1.6, x: 1760, y: 1000 }, { t: c1 - 0.15, ...alvoCampo }, { t: c2 - 0.15, ...alvoSalvar }], [c1, c2]);
    const cx = loja.querySelector(".c-estoque .campo");
    tl.to(cx, { borderColor: VERDE, duration: 0.15 }, c1 + 0.05);
    tl.to(loja.querySelector(".velho"), { opacity: 0, duration: 0.12 }, c1 + 0.2);
    v.digita("406", c1 + 0.4, c1 + 0.9, loja.querySelector(".novo"));
    tl.to(cx, { borderColor: BORDA, duration: 0.2 }, c2 - 0.2);
    v.aperta(loja.querySelector(".salvar"), c2);
    v.entra(seta, t + 5.2, { x: -12, y: 0 });
    v.entra(daqui, t + 5.3, { y: 16 });
    contaDe(v, daqui.querySelector(".e"), 446, 406, t + 5.9);
    v.entra(aviso, t + 7.2, { y: 14 });
  }

  // -------------------------------------------------------------------
  // Corrigir: cancelar com motivo, sem apagar.
  // -------------------------------------------------------------------
  function corrigirDoacao(v, sec) {
    const t = inicio(sec);
    const tl = v.tl;
    roteiro(v, sec, "Corrija.", "um lançamento errado", [
      { em: 0.9, texto: "Lançou errado? <b>Não existe apagar.</b>" },
      { em: 2.2, texto: "Na linha, clique em <b>Cancelar</b>." },
      { em: 3.2, texto: "Escreva o <b>motivo</b> e confirme." },
      { em: 5.6, texto: "A linha fica riscada, com quem cancelou e por quê, e sai da soma." },
      { em: 7.6, texto: "Se for o caso, lance de novo com os dados certos." },
    ]);
    const linhas = [
      ["11/12/2026", "Escola Estadual Monteiro Lobato", "Campinas/SP", "40"],
      ["11/12/2026", "Escola Estadual Monteiro Lobato", "Campinas/SP", "40"],
      ["02/12/2026", "Biblioteca Comunitária do Jardim Ângela", "São Paulo/SP", "60"],
    ];
    const tabela = add(sec, `
      <div class="abs card tabela" style="left:800px;top:170px;width:1010px;font-size:21px">
        <div class="cabeca" style="grid-template-columns:150px 1fr 70px 160px"><div>Data</div><div>Para quem</div><div>Livros</div><div></div></div>
        ${linhas.map(([d, p, c, q], i) => `
          <div class="linha" data-linha="${i}" style="grid-template-columns:150px 1fr 70px 160px">
            <div class="celula">${d}</div>
            <div class="celula" style="flex-direction:column;align-items:flex-start;gap:2px">
              <span class="destino" style="font-weight:600">${p}</span>
              <span class="muted" style="font-size:16px">${c}</span>
              ${i === 1 ? `<span class="motivo muted" style="font-size:16px;opacity:0">Cancelada em 11/12/2026 por Paula Produto: lançada em dobro.</span>` : ""}
            </div>
            <div class="celula" style="font-weight:600">${q}</div>
            <div class="celula" style="justify-content:flex-end">
              ${i === 1 ? `<span style="position:relative;display:inline-flex"><span class="cancelar ui" style="font-size:16px;font-weight:600;text-transform:uppercase;padding:8px 12px">Cancelar</span><span class="selo-cancelada" style="position:absolute;right:0;top:4px;opacity:0">${selo("Cancelada", "secondary", 16)}</span></span>` : `<span class="muted ui" style="font-size:16px;font-weight:600;text-transform:uppercase;padding:8px 12px">Cancelar</span>`}
            </div>
          </div>`).join("")}
      </div>`);
    const dialogo = add(sec, `
      <div class="abs card" style="left:980px;top:520px;width:760px;padding:30px 34px;opacity:0;z-index:5;box-shadow:0 40px 80px -30px rgba(11,41,5,.5)">
        <div class="display" style="font-size:34px;font-weight:700">Cancelar doação</div>
        <div class="muted" style="font-size:18px;margin-top:6px">Ela continua na lista, riscada e fora da soma.</div>
        <div style="margin-top:20px">${campo("Por quê", `<span class="porque"></span>`)}</div>
        <div style="display:flex;justify-content:flex-end;gap:12px;margin-top:22px">
          ${botao("Voltar", { contorno: true })}${botao("Cancelar doação", { perigo: true, classe: "confirmar" })}
        </div>
      </div>`);
    const linha = tabela.querySelector('.linha[data-linha="1"]');
    const alvoCancelar = centro(linha.querySelector(".cancelar"), sec);
    const alvoConfirmar = centro(dialogo.querySelector(".confirmar"), sec);
    v.entra(tabela, t + 0.2, { y: 40 });
    tabela.querySelectorAll('.linha[data-linha="0"], .linha[data-linha="1"]').forEach((l) =>
      tl.fromTo(l, { backgroundColor: "rgba(214, 135, 8, 0)" }, { backgroundColor: "rgba(214, 135, 8, 0.16)", duration: 0.4, yoyo: true, repeat: 1, immediateRender: false }, t + 1.0));
    const c1 = t + 2.4, c2 = t + 5.2;
    v.cursor(sec, [{ t: t + 1.6, x: 1760, y: 1000 }, { t: c1 - 0.15, ...alvoCancelar }, { t: c2 - 0.15, ...alvoConfirmar }], [c1, c2]);
    v.entra(dialogo, c1 + 0.15, { y: 20, dur: 0.45 });
    v.digita("lançada em dobro.", c1 + 1.0, c2 - 0.5, dialogo.querySelector(".porque"));
    v.aperta(dialogo.querySelector(".confirmar"), c2);
    tl.to(dialogo, { opacity: 0, y: 10, duration: 0.25, ease: "power1.in" }, c2 + 0.2);
    const q = c2 + 0.45;
    tl.to(linha.querySelector(".destino"), { color: APAGADO, textDecoration: "line-through", duration: 0.2 }, q);
    v.trocaSelo(linha.querySelector(".cancelar"), linha.querySelector(".selo-cancelada"), q);
    tl.to(linha.querySelector(".motivo"), { opacity: 1, duration: 0.35 }, q + 0.2);
    destaque(v, sec, linha, q + 0.3, q + 3.0, { folga: 4, raio: 8 });
  }

  // -------------------------------------------------------------------
  // Configuração, campo a campo.
  // -------------------------------------------------------------------
  function configurar(v, sec) {
    const t = inicio(sec);
    const tl = v.tl;
    const P = [
      { em: 1.0, texto: "<b>Produtos que contam</b>: o id da HQ na loja. Não mexa sem combinar." },
      { em: 3.0, texto: "<b>Contar vendas a partir de</b>: o dia em que a iniciativa começou. Em branco, conta tudo." },
      { em: 6.4, texto: "<b>Livros doados por venda</b>: 1." },
      { em: 7.8, texto: "<b>Avisar abaixo de</b>: quantos livros livres já merecem o aviso." },
      { em: 9.4, texto: "Deixe <b>marcado</b>: a doação sai do estoque da loja." },
      { em: 11.0, texto: "Clique em <b>Salvar</b>." },
    ];
    roteiro(v, sec, "Ajuste.", "a configuração, campo a campo", P);
    const tela = add(sec, `
      <div class="abs" style="left:800px;top:90px;width:1010px">
        <div class="display" style="font-size:48px;font-weight:700">Configuração</div>
        <div class="card" style="margin-top:16px;padding:24px 30px;box-shadow:none">
          <div class="display" style="font-size:26px;font-weight:600">O livro</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:12px">
            ${campo("Produtos da Nuvemshop que contam", `<span>377069238</span>`, { ajuda: "O id do produto na loja, não o SKU.", classe: "f-0" })}
            ${campo("Contar vendas a partir de", `<span class="desde muted">dd/mm/aaaa</span><span class="desde-novo" style="position:absolute;left:18px"></span>`, { ajuda: "Em branco, conta a loja inteira.", classe: "f-1" })}
          </div>
        </div>
        <div class="card" style="margin-top:16px;padding:24px 30px;box-shadow:none">
          <div class="display" style="font-size:26px;font-weight:600">Doação e estoque</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:12px">
            ${campo("Livros doados por livro vendido", `<span>1</span>`, { classe: "f-2" })}
            ${campo("Avisar abaixo de", `<span>100</span>`, { ajuda: "Livros que sobram na loja depois de reservar a doação.", classe: "f-3" })}
          </div>
          <div class="f-4" style="display:flex;gap:14px;align-items:flex-start;margin-top:18px;font-size:20px">
            <span class="caixa marcada">✓</span>
            <span><b style="font-weight:600">O estoque da loja também atende as doações</b><span class="muted" style="display:block;font-size:16px;margin-top:2px">Cada venda reserva o livro vendido e o doado.</span></span>
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;align-items:center;gap:18px;margin-top:18px">
          <span class="salvo" style="font-size:19px;font-weight:600;color:${SUCESSO};opacity:0">Configuração salva.</span>
          ${botao("Salvar", { classe: "salvar f-5" })}
        </div>
      </div>`);
    const campos = [0, 1, 2, 3, 4, 5].map((i) => tela.querySelector(`.f-${i}`));
    const alvoDesde = centro(tela.querySelector(".f-1 .campo"), sec);
    const alvoSalvar = centro(tela.querySelector(".salvar"), sec);
    const marcas = campos.map((c, i) => (i < 5 ? caixa(c, sec) : null));
    v.entra(tela, t + 0.2, { y: 30 });
    P.slice(0, 5).forEach((p, i) => {
      const m = marcas[i];
      const d = add(sec, `<div class="abs" style="left:${m.x - 10}px;top:${m.y - 10}px;width:${m.w + 20}px;height:${m.h + 20}px;border:4px solid hsl(var(--success));border-radius:14px;box-shadow:0 0 0 8px hsl(var(--success) / .14);opacity:0;z-index:30"></div>`);
      tl.fromTo(d, { opacity: 0 }, { opacity: 1, duration: 0.3, immediateRender: false }, t + p.em);
      tl.to(d, { opacity: 0, duration: 0.25 }, t + P[i + 1].em - 0.1);
    });
    const c1 = t + 3.8, c2 = t + 11.4;
    v.cursor(sec, [{ t: t + 3.0, x: 1760, y: 1000 }, { t: c1 - 0.15, ...alvoDesde }, { t: c1 + 1.6, x: 1760, y: 1000 }, { t: c2 - 0.15, ...alvoSalvar }], [c1, c2]);
    const c = tela.querySelector(".f-1 .campo");
    tl.to(tela.querySelector(".desde"), { opacity: 0, duration: 0.12 }, c1 + 0.1);
    v.digita("01/10/2026", c1 + 0.3, c1 + 1.1, tela.querySelector(".desde-novo"));
    void c;
    v.aperta(tela.querySelector(".salvar"), c2);
    tl.fromTo(tela.querySelector(".salvo"), { opacity: 0, x: 10 }, { opacity: 1, x: 0, duration: 0.35, ease: v.SAI, immediateRender: false }, c2 + 0.2);
  }

  // -------------------------------------------------------------------
  // Página pública e o trecho para o site.
  // -------------------------------------------------------------------
  function publicar(v, sec) {
    const t = inicio(sec);
    const tl = v.tl;
    roteiro(v, sec, "Publique.", "a prestação de contas", [
      { em: 1.0, texto: "Na Configuração, marque <b>Publicar a prestação de contas</b> e salve." },
      { em: 3.0, texto: "A página mostra só vendidos, doados e a doar, sem login." },
      { em: 6.8, texto: "Para o site da AUVP, passe este trecho a quem cuida do site." },
      { em: 9.6, texto: "Para tirar do ar, desmarque e salve." },
    ]);
    const chave = add(sec, `
      <div class="abs card" style="left:800px;top:120px;width:1010px;padding:24px 30px;box-shadow:none">
        <div class="display" style="font-size:26px;font-weight:600">Página pública</div>
        <div class="linha-chave" style="display:flex;gap:14px;align-items:flex-start;margin-top:12px;font-size:20px">
          <span class="caixa liga"><span class="v" style="opacity:0">✓</span></span>
          <span><b style="font-weight:600">Publicar a prestação de contas</b><span class="muted" style="display:block;font-size:16px;margin-top:2px">Só contagem: vendidos, doados e a doar. Nada de pedido nem de cliente.</span></span>
        </div>
      </div>`);
    const janela = add(sec, `
      <div class="abs card" style="left:800px;top:300px;width:1010px;overflow:hidden;opacity:0;box-shadow:0 40px 80px -30px rgba(11,41,5,.45)">
        <div style="height:52px;background:hsl(var(--muted));display:flex;align-items:center;gap:10px;padding:0 18px;border-bottom:1px solid hsl(var(--border))">
          <span style="width:13px;height:13px;border-radius:50%;background:#e5e7e5"></span><span style="width:13px;height:13px;border-radius:50%;background:#e5e7e5"></span><span style="width:13px;height:13px;border-radius:50%;background:#e5e7e5"></span>
          <span style="margin-left:14px;flex:1;height:32px;border-radius:8px;background:#fff;display:flex;align-items:center;padding:0 14px;font-size:16px" class="muted">catalogo-logistica.vercel.app/publico/livro</span>
        </div>
        <div style="padding:30px 40px 26px">
          <div class="ui muted" style="font-size:15px;font-weight:600;letter-spacing:.14em;text-transform:uppercase">Iniciativa do Livro</div>
          <div class="display" style="font-size:42px;font-weight:600;margin-top:6px">${LIVRO}</div>
          <div class="muted" style="font-size:20px;margin-top:8px">Para cada livro vendido, a AUVP doa um livro.</div>
          <div style="display:flex;gap:16px;margin-top:20px">
            ${[["Livros vendidos", 256], ["Livros doados", 220], ["A doar", 36]].map(([r, x]) => `<div class="card pub" style="flex:1;padding:18px 22px;box-shadow:none"><div class="muted" style="font-size:17px">${r}</div><div style="font-size:48px;font-weight:600;letter-spacing:-.02em;margin-top:4px"><span class="n" data-alvo="${x}">0</span></div></div>`).join("")}
          </div>
          <div class="muted" style="font-size:15px;margin-top:14px">Números apurados em 11/12/2026.</div>
        </div>
      </div>`);
    const trecho = add(sec, `
      <div class="abs card" style="left:860px;top:720px;width:950px;padding:22px 26px;background:rgb(11,41,5);border-color:rgb(11,41,5);opacity:0;box-shadow:0 30px 60px -30px rgba(11,41,5,.6)">
        <div style="font-family:ui-monospace,Consolas,monospace;font-size:19px;line-height:1.5;color:#d8f3e3">&lt;iframe src="https://catalogo-logistica.vercel.app/publico/livro"<br/>&nbsp;&nbsp;width="100%" height="520" style="border:0" title="Iniciativa do Livro"&gt;&lt;/iframe&gt;</div>
      </div>`);
    const alvoChave = centro(chave.querySelector(".liga"), sec);
    v.entra(chave, t + 0.2, { y: 30 });
    const c1 = t + 1.6;
    v.cursor(sec, [{ t: t + 0.9, x: 1760, y: 1000 }, { t: c1 - 0.15, ...alvoChave }, { t: c1 + 1.0, x: 1760, y: 1000 }], [c1]);
    const cx = chave.querySelector(".liga");
    tl.to(cx, { backgroundColor: VERDE, borderColor: VERDE, duration: 0.15 }, c1 + 0.05);
    tl.to(cx.querySelector(".v"), { opacity: 1, duration: 0.15 }, c1 + 0.05);
    v.entra(janela, t + 3.0, { y: 40, dur: 0.8 });
    janela.querySelectorAll(".pub").forEach((p, i) => {
      const e = p.querySelector(".n");
      v.conta(e, Number(e.dataset.alvo), t + 3.3 + i * 0.1);
    });
    v.entra(trecho, t + 6.8, { y: 20 });
    destaque(v, sec, chave.querySelector(".linha-chave"), t + 9.6, t + 11.6, { folga: 8, raio: 12 });
  }

  // -------------------------------------------------------------------
  // Resumo: a rotina de cada doação.
  // -------------------------------------------------------------------
  function resumo(v, sec) {
    const t = inicio(sec);
    const tl = v.tl;
    roteiro(v, sec, "Resumo.", "a rotina de cada doação");
    const ITENS = [
      ["Entregue o lote", "e guarde o comprovante."],
      ["Baixe na Nuvemshop", "a mesma quantidade, no estoque da HQ."],
      ["Lance na aba Livro", "em Doações → Lançar doação."],
    ];
    const lista = add(sec, `
      <div class="abs card" style="left:800px;top:170px;width:1010px;padding:34px 40px;box-shadow:none">
        ${ITENS.map(([a, b], i) => `
          <div class="item" style="display:flex;gap:24px;align-items:center;padding:22px 0;${i ? "border-top:1px solid hsl(var(--border));" : ""}">
            <span class="caixa c" style="width:48px;height:48px;border-radius:12px;font-size:30px"><span class="v" style="opacity:0">✓</span></span>
            <div><div class="display" style="font-size:40px;font-weight:700">${i + 1}. ${a}</div><div class="muted" style="font-size:24px;margin-top:4px">${b}</div></div>
          </div>`).join("")}
      </div>`);
    const nota = add(sec, `<div class="abs" style="left:800px;top:700px;width:1010px;font-size:26px;line-height:1.4;opacity:0">Errou? <b>Cancele com o motivo</b> e lance de novo. A linha errada continua à vista, riscada e fora da soma.</div>`);
    v.entra(lista, t + 0.3, { y: 30 });
    lista.querySelectorAll(".item").forEach((it, i) => {
      const q = t + 1.4 + i * 1.6;
      const c = it.querySelector(".c");
      tl.to(c, { backgroundColor: VERDE, borderColor: VERDE, duration: 0.2 }, q);
      tl.fromTo(c.querySelector(".v"), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.3, ease: v.SAI, immediateRender: false }, q);
    });
    v.entra(nota, t + 6.4, { y: 14 });
  }

  // -------------------------------------------------------------------
  // Fecho.
  // -------------------------------------------------------------------
  function fecho(v, sec) {
    const t = inicio(sec);
    const c = add(sec, `
      <div class="abs" style="inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">
        ${olho(150)}
        <div class="display primario" style="font-size:120px;font-weight:700;line-height:1;margin-top:22px">Um vendido, um doado.</div>
        <div class="ui muted" style="font-size:30px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;margin-top:24px">Caixinha AUVP · Iniciativa do Livro</div>
      </div>`);
    v.entra(c, t + 0.25, { y: 30, dur: 0.9 });
  }

  Object.assign(window.CENAS, { livro: { abertura, entrar, abas, numeros, avisoDeEstoque, periodo, lancarDoacao, baixaNaLoja, corrigirDoacao, configurar, publicar, resumo, fecho } });
})();
