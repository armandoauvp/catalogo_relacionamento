/*
 * Cenas dos vídeos de perfil, que não cabem no vídeo completo: entrar,
 * usuários e limites, gasto do mês, catálogo e cartas, troca do link de
 * compra e envio em lote ao Tiny. Mesmas regras de cenas.js: tempo lido do
 * data-start da seção, interface calma, personalidade só na Caixinha.
 *
 * Cor animada sempre em rgb: o GSAP não interpola cor vinda de var().
 */
(function () {
  const { el, olho, selo, foto, tabela, PRESENTES } = CX;
  const P = Object.fromEntries(PRESENTES.map((p) => [p.slug, p]));
  const VINHO = P["vinho-el-enemigo"];
  const inicio = (sec) => Number(sec.dataset.start);
  const add = (pai, html) => { const e = el(html); pai.appendChild(e); return e; };

  const VERDE = "rgb(2, 54, 32)"; // --primary
  const SUCESSO = "rgb(21, 128, 61)"; // --success
  const ALERTA = "rgb(225, 20, 20)"; // --destructive

  // Onde o cursor clica nas cenas novas, medido no navegador.
  const ALVO = {
    google: { x: 1200, y: 505 },
    perfilEva: { x: 1232, y: 518 }, definirLimite: { x: 1520, y: 518 },
    exportar: { x: 1646, y: 186 },
    valorCaneca: { x: 1636, y: 480 }, abaModelos: { x: 1057, y: 143 }, abaClientes: { x: 1243, y: 143 },
    trocarLink: { x: 1668, y: 378 }, salvarLink: { x: 1668, y: 378 }, aprovarItem: { x: 1685, y: 500 },
    enviarLote: { x: 1690, y: 670 },
  };

  /** Barra de gasto: verde até o limite, vermelha acima dele. */
  const barra = (gasto, limite, largura = 260) => {
    const p = Math.min(1, gasto / limite);
    const cor = gasto > limite ? ALERTA : SUCESSO;
    const reais = (n) => "R$ " + n.toLocaleString("pt-BR");
    return `<div style="width:${largura}px">
      <div class="trilho" style="height:12px"><div class="enche" style="width:100%;background-color:${cor};transform:scaleX(${p})"></div></div>
      <div style="font-size:18px;margin-top:6px;color:${gasto > limite ? ALERTA : "inherit"}">${reais(gasto)} de ${reais(limite)}${gasto > limite ? " · acima" : ""}</div>
    </div>`;
  };

  /** Cabeçalho de cartão: título grande e um complemento discreto. */
  const cabeca = (titulo, extra = "") =>
    `<div style="display:flex;align-items:center;gap:14px;margin-bottom:18px"><div class="display" style="font-size:46px;font-weight:700">${titulo}</div>${extra}</div>`;

  // -------------------------------------------------------------------
  // Entrar: o login pelo Google e o menu do perfil.
  // -------------------------------------------------------------------
  function entrar(v, sec, { perfil = "Colaborador AUVP", nome = "Eva", itens = ["Logística", "Meus pedidos"], descricao = "" } = {}) {
    const t = inicio(sec);
    const tl = v.tl;
    v.legenda(sec, t, "Entre.", "com o seu e-mail AUVP, pelo Google");
    const login = add(sec, `
      <div class="abs card" style="left:900px;top:220px;width:600px;padding:48px 52px;display:flex;flex-direction:column;align-items:center;box-shadow:0 30px 70px -30px rgba(11,41,5,.45)">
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
      <div class="abs" style="left:800px;top:150px;width:1000px;opacity:0">
        <div class="card" style="height:84px;padding:0 26px;display:flex;align-items:center;gap:24px;box-shadow:none">
          ${olho(48)}<span class="display primario" style="font-size:28px;font-weight:700">Caixinha AUVP</span>
          <div style="display:flex;gap:22px;margin-left:18px">${itens.map((i, k) => `<span style="font-size:22px;font-weight:600;${k === 0 ? "color:hsl(var(--primary));text-decoration:underline;text-underline-offset:8px" : "color:hsl(var(--muted-foreground))"}">${i}</span>`).join("")}</div>
          <div style="margin-left:auto;display:flex;align-items:center;gap:12px"><span style="width:40px;height:40px;border-radius:50%;background:hsl(var(--secondary));color:#fff;display:grid;place-items:center;font-weight:700">${nome[0]}</span><span class="selo-perfil">${selo(perfil, "", 18)}</span></div>
        </div>
        <div class="card ola" style="margin-top:26px;padding:36px 40px;box-shadow:none">
          <div class="display" style="font-size:46px;font-weight:700">Olá, ${nome}!</div>
          <div style="font-size:28px;margin-top:10px">Seu perfil é <b>${perfil}</b>.</div>
          ${descricao ? `<div class="muted" style="font-size:24px;margin-top:10px;line-height:1.35">${descricao}</div>` : ""}
        </div>
      </div>`);
    v.entra(login, t + 0.2, { y: 40 });
    const cl = t + 1.7;
    v.cursor(sec, [{ t: t + 1.0, x: 1700, y: 1000 }, { t: cl - 0.15, x: ALVO.google.x, y: ALVO.google.y }], [cl]);
    v.aperta(login.querySelector(".google"), cl);
    tl.to(login, { opacity: 0, y: -20, duration: 0.3, ease: "power1.in" }, cl + 0.3);
    tl.set(app, { opacity: 1 }, cl + 0.55);
    v.entra(app.firstElementChild, cl + 0.55, { y: 20 });
    v.entra(app.querySelector(".ola"), cl + 0.75, { y: 30 });
    v.m.olha(t + 0.3, 6, -2, 0.4);
    v.m.comemora(cl + 0.8, 0.8);
    v.m.pisca(t + 4.6);
  }

  // -------------------------------------------------------------------
  // Usuários: gasto de cada consultor e troca de perfil de quem entrou.
  // `opcoes` são os perfis ao alcance de quem edita (perfisAoAlcance).
  // -------------------------------------------------------------------
  function usuarios(v, sec, {
    verbo = "Traga.", frase = "quem entrou para o time certo",
    opcoes = ["Colaborador AUVP", "Consultor"], escolha = "Consultor", limite = true, gastos = true,
  } = {}) {
    const t = inicio(sec);
    const tl = v.tl;
    v.legenda(sec, t, verbo, frase);
    const sel = (texto) => `<span class="sel" style="display:inline-flex;align-items:center;gap:10px;border:2px solid hsl(var(--border));border-radius:10px;padding:6px 14px;font-size:20px;background:#fff;position:relative">
      <span class="pilha" style="display:inline-grid"><span class="atual" style="grid-area:1/1;white-space:nowrap">${texto}</span><span class="proximo" style="grid-area:1/1;opacity:0;white-space:nowrap">${escolha}</span></span><span class="muted">▾</span></span>`;
    // Os dois textos na mesma célula: a caixa já nasce com a largura do mais longo.
    const linhas = [
      // Sem gasto a mostrar (admin de Logística), a coluna diz quando a pessoa entrou.
      ["<b>Bia Rocha</b>", selo("Consultor", "", 18), gastos ? barra(1160, 1500) : `<span style="font-size:21px">12/03/2026</span>`],
      ["<b>Caio Lima</b>", selo("Consultor", "", 18), gastos ? barra(1720, 1500) : `<span style="font-size:21px">05/06/2026</span>`],
      [`<div><b>Eva Martins</b><div class="muted" style="font-size:16px">entrou hoje</div></div>`, sel("Colaborador AUVP"),
        `<span class="lim" style="position:relative;display:inline-flex;align-items:center;min-height:52px">
           <span class="sem muted">${gastos ? "—" : "hoje"}</span>
           <span class="def btn" style="position:absolute;left:0;font-size:15px;height:42px;padding:0 16px;opacity:0">Definir limite</span>
           <span class="com" style="position:absolute;left:0;opacity:0">${barra(0, 1000)}</span>
         </span>`],
    ];
    const tab = tabela([{ titulo: "Nome", largura: "1.4fr" }, { titulo: "Perfil", largura: "1.5fr" }, { titulo: gastos ? "Gasto em novembro" : "Entrou em", largura: "1.6fr" }], linhas, { tam: 23 });
    const card = add(sec, `<div class="abs" style="left:790px;top:170px;width:1010px">${cabeca("Usuários", gastos ? selo("1 acima do limite", "error", 20) : "")}</div>`);
    card.appendChild(tab);
    // O menu de perfis aberto, logo abaixo do seletor da Eva.
    const menu = add(sec, `
      <div class="abs card" style="left:${ALVO.perfilEva.x - 130}px;top:${ALVO.perfilEva.y + 34}px;width:300px;padding:8px;opacity:0;z-index:5;box-shadow:0 24px 50px -20px rgba(11,41,5,.45)">
        ${opcoes.map((o) => `<div class="op" style="padding:10px 14px;border-radius:8px;font-size:20px;${o === escolha ? "background:hsl(var(--muted));font-weight:700" : ""}">${o}</div>`).join("")}
      </div>`);

    v.entra(card, t + 0.2, { y: 40 });
    card.querySelectorAll(".enche").forEach((b, i) => tl.fromTo(b, { scaleX: 0 }, { scaleX: [1160 / 1500, 1, 0][i], duration: 0.8, ease: v.SAI, immediateRender: false }, t + 0.6 + i * 0.1));
    const abre = t + 1.5;
    const escolhe = t + 2.3;
    const linhaEva = tab.querySelector('.linha[data-linha="2"]');
    const pontos = [{ t: t + 0.9, x: 1700, y: 1000 }, { t: abre - 0.15, x: ALVO.perfilEva.x, y: ALVO.perfilEva.y }];
    const cliques = [abre, escolhe];
    const iOp = opcoes.indexOf(escolha);
    pontos.push({ t: escolhe - 0.15, x: ALVO.perfilEva.x, y: ALVO.perfilEva.y + 34 + 8 + 22 + iOp * 45 });
    if (limite) { pontos.push({ t: t + 3.55, x: ALVO.definirLimite.x, y: ALVO.definirLimite.y }); cliques.push(t + 3.7); }
    v.cursor(sec, pontos, cliques);
    v.entra(menu, abre + 0.05, { y: -8, dur: 0.3 });
    tl.to(menu, { opacity: 0, duration: 0.15 }, escolhe + 0.1);
    const pilha = linhaEva.querySelector(".pilha");
    v.trocaSelo(pilha.querySelector(".atual"), pilha.querySelector(".proximo"), escolhe + 0.12);
    tl.fromTo(linhaEva, { backgroundColor: "rgba(15, 138, 82, 0.18)" }, { backgroundColor: "rgba(15, 138, 82, 0)", duration: 1.2, immediateRender: false }, escolhe + 0.2);
    v.m.comemora(escolhe + 0.25, 0.7);
    if (limite) {
      const lim = linhaEva.querySelector(".lim");
      tl.to(lim.querySelector(".sem"), { opacity: 0, duration: 0.15 }, escolhe + 0.6);
      tl.to(lim.querySelector(".def"), { opacity: 1, duration: 0.2 }, escolhe + 0.65);
      v.aperta(lim.querySelector(".def"), t + 3.7);
      tl.to(lim.querySelector(".def"), { opacity: 0, duration: 0.15 }, t + 3.8);
      tl.fromTo(lim.querySelector(".com"), { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.3, ease: v.SAI }, t + 3.85);
    }
    v.m.olha(t + 0.4, 6, -2, 0.4);
    v.m.pisca(t + 5.4);
  }

  // -------------------------------------------------------------------
  // Gasto do mês por consultor, e a exportação.
  // -------------------------------------------------------------------
  function gastos(v, sec, { verbo = "Confira.", frase = "o gasto do mês e exporte a planilha" } = {}) {
    const t = inicio(sec);
    const tl = v.tl;
    v.legenda(sec, t, verbo, frase);
    const lista = [["Bia Rocha", 1160, 1500], ["Caio Lima", 1720, 1500], ["Gabi Nunes", 640, 1500], ["Hugo Prado", 980, 1200]];
    const card = add(sec, `
      <div class="abs card" style="left:790px;top:130px;width:1010px;padding:30px 36px;box-shadow:none">
        <div style="display:flex;align-items:center;justify-content:space-between">
          <div class="display" style="font-size:44px;font-weight:700">Gasto em novembro</div>
          <span class="exportar btn" style="font-size:17px;height:50px;padding:0 22px">Exportar planilha</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:20px;margin-top:26px">
          ${lista.map(([n, g, l]) => `<div class="pessoa" style="display:grid;grid-template-columns:240px 1fr;align-items:center;gap:24px"><span style="font-size:24px;font-weight:600">${n}</span>${barra(g, l, 640)}</div>`).join("")}
        </div>
        <div style="margin-top:24px;padding-top:18px;border-top:1px solid hsl(var(--border));display:flex;justify-content:space-between;font-size:24px"><span class="muted">Total do time</span><b>R$ 4.500</b></div>
      </div>`);
    const arquivo = add(sec, `<div class="abs card" style="left:1310px;top:640px;padding:18px 24px;display:flex;align-items:center;gap:16px;opacity:0;box-shadow:0 20px 40px -20px rgba(11,41,5,.4)">
      <span style="width:44px;height:52px;border-radius:6px;background:${SUCESSO};color:#fff;display:grid;place-items:center;font-weight:700;font-size:15px">CSV</span>
      <div><div style="font-size:22px;font-weight:600">solicitacoes-novembro.csv</div><div class="muted" style="font-size:18px">data, presente, valor, site, CPF e endereço</div></div>
    </div>`);
    v.entra(card, t + 0.2, { y: 40 });
    const lista_ = [1160 / 1500, 1, 640 / 1500, 980 / 1200];
    card.querySelectorAll(".enche").forEach((b, i) => tl.fromTo(b, { scaleX: 0 }, { scaleX: lista_[i], duration: 0.9, ease: v.SAI, immediateRender: false }, t + 0.55 + i * 0.08));
    const cl = t + 2.6;
    v.cursor(sec, [{ t: t + 1.8, x: 1700, y: 1000 }, { t: cl - 0.15, x: ALVO.exportar.x, y: ALVO.exportar.y }], [cl]);
    v.aperta(card.querySelector(".exportar"), cl);
    v.entra(arquivo, cl + 0.35, { y: 20 });
    v.m.olha(t + 0.4, 6, -3, 0.4);
    v.m.olha(t + 1.4, 6, -1, 0.3);
    v.m.comemora(cl + 0.5, 0.7);
  }

  // -------------------------------------------------------------------
  // Cuidar: catálogo (preço do que veio sem valor), modelos de carta e
  // clientes, cada um na sua aba.
  // -------------------------------------------------------------------
  function cuidar(v, sec, { verbo = "Cuide.", frase = "do catálogo, das cartas e dos clientes" } = {}) {
    const t = inicio(sec);
    const tl = v.tl;
    v.legenda(sec, t, verbo, frase);
    const abas = add(sec, `<div class="abs" style="left:800px;top:120px;display:flex;gap:14px">
      ${["Catálogo", "Modelos de carta", "Clientes"].map((a, i) => `<span class="chip aba${i === 0 ? " ligado" : ""}" style="font-size:22px;padding:8px 22px">${a}</span>`).join("")}
    </div>`);
    const prod = (p) => `${foto(p, 52, 10)}<span style="font-weight:600">${p.nome}</span>`;
    const catalogo = tabela([{ titulo: "Produto", largura: "2.2fr" }, { titulo: "SKU", largura: "1.1fr" }, { titulo: "Rota", largura: "1.1fr" }, { titulo: "Valor", largura: "1.3fr" }], [
      [prod(VINHO), "VIN-ENE-750", CX.rota(VINHO, 19), "R$ 300,00"],
      [prod(P["kit-mochila-auvp"]), "KIT-MOC-01", CX.rota(P["kit-mochila-auvp"], 19), "R$ 135,00"],
      [prod(P["caneca-auvp"]), "CAN-AUVP", CX.rota(P["caneca-auvp"], 19),
        `<span class="valor" style="position:relative;display:inline-flex;align-items:center;min-height:50px">
           <span class="semvalor muted" style="font-style:italic">valor a definir</span>
           <span class="campo novo" style="position:absolute;left:0;font-size:21px;padding:6px 14px;min-height:0;opacity:0;border-color:hsl(var(--primary))"><span class="v"></span></span>
         </span>`],
    ], { tam: 23 });
    const painelA = add(sec, `<div class="abs" style="left:790px;top:200px;width:1010px"></div>`);
    painelA.appendChild(catalogo);
    const modelo = (motivo, texto) => `<div class="card" style="padding:20px 26px;box-shadow:none"><div class="rotulo-campo">${motivo}</div><div style="font-size:23px;line-height:1.35">${texto.replace("{nome}", `<span style="background:rgba(15,138,82,.15);color:${SUCESSO};font-weight:700;border-radius:6px;padding:0 6px">{nome}</span>`)}</div></div>`;
    const painelB = add(sec, `<div class="abs" style="left:790px;top:200px;width:1010px;display:flex;flex-direction:column;gap:16px;opacity:0">
      ${modelo("Aniversário", "Feliz aniversário, {nome}! Que o novo ciclo venha cheio de conquistas.")}
      ${modelo("Primeiro milhão", "Parabéns pelo primeiro milhão, {nome}! Esse brinde é seu.")}
      ${modelo("Casamento", "{nome}, felicidades ao casal! Um presente para celebrar a nova fase.")}
    </div>`);
    const clientes = tabela([{ titulo: "Cliente", largura: "1.6fr" }, { titulo: "CPF", largura: "1.4fr" }, { titulo: "Etiquetas", largura: "1.6fr" }], [
      ["<b>Ana Souza</b>", "***.456.789-25", selo("Primeiro milhão", "info", 18)],
      ["<b>Roberto Lima</b>", "***.111.444-35", selo("Imersão", "secondary", 18)],
    ], { tam: 23 });
    const painelC = add(sec, `<div class="abs" style="left:790px;top:200px;width:1010px;opacity:0">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:18px"><span style="font-size:26px"><b>1.284</b> clientes</span><span class="btn" style="font-size:16px;height:48px;padding:0 20px">Importar CSV</span></div>
    </div>`);
    painelC.appendChild(clientes);

    v.entra(abas, t + 0.2, { y: -10 });
    v.entra(painelA, t + 0.3, { y: 40 });
    const c1 = t + 1.4;
    const c2 = t + 3.3;
    const c3 = t + 4.9;
    v.cursor(sec, [
      { t: t + 0.9, x: 1700, y: 1000 },
      { t: c1 - 0.15, x: ALVO.valorCaneca.x, y: ALVO.valorCaneca.y },
      { t: c2 - 0.15, x: ALVO.abaModelos.x, y: ALVO.abaModelos.y },
      { t: c3 - 0.15, x: ALVO.abaClientes.x, y: ALVO.abaClientes.y },
    ], [c1, c2, c3]);
    // O produto que veio sem preço ganha valor: "a definir" não é zero.
    const val = catalogo.querySelector(".valor");
    tl.to(val.querySelector(".semvalor"), { opacity: 0, duration: 0.15 }, c1 + 0.05);
    tl.to(val.querySelector(".novo"), { opacity: 1, duration: 0.2 }, c1 + 0.1);
    v.digita("R$ 49,00", c1 + 0.3, c1 + 0.9, val.querySelector(".novo .v"));
    const [a1, a2, a3] = abas.children;
    const liga = (a, q) => tl.to(a, { backgroundColor: VERDE, borderColor: VERDE, color: "rgb(255, 255, 255)", duration: 0.2 }, q);
    const desliga = (a, q) => tl.to(a, { backgroundColor: "rgb(255, 255, 255)", borderColor: "rgb(220, 227, 219)", color: "rgb(11, 41, 5)", duration: 0.2 }, q);
    desliga(a1, c2); liga(a2, c2);
    tl.to(painelA, { opacity: 0, duration: 0.2 }, c2 + 0.05);
    tl.fromTo(painelB, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.45, ease: v.SAI }, c2 + 0.2);
    desliga(a2, c3); liga(a3, c3);
    tl.to(painelB, { opacity: 0, duration: 0.2 }, c3 + 0.05);
    tl.fromTo(painelC, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.45, ease: v.SAI }, c3 + 0.2);
    v.m.olha(t + 0.4, 6, -3, 0.4);
    v.m.pisca(t + 2.4);
    v.m.olha(c2, 6, -5, 0.3);
  }

  // -------------------------------------------------------------------
  // Trocar o link de compra antes de aprovar.
  // -------------------------------------------------------------------
  function trocarLink(v, sec, { verbo = "Troque.", frase = "o link de compra, antes de aprovar" } = {}) {
    const t = inicio(sec);
    const tl = v.tl;
    v.legenda(sec, t, verbo, frase);
    const card = add(sec, `
      <div class="abs card" style="left:790px;top:170px;width:1010px;padding:32px 36px;box-shadow:none">
        <div style="display:flex;align-items:center;gap:22px">
          ${foto(VINHO, 92, 14)}
          <div style="flex:1"><div class="display" style="font-size:40px;font-weight:700;line-height:1.05">${VINHO.nome}</div>
          <div class="muted" style="font-size:22px;margin-top:6px">para Ana Souza · pedido da Bia</div></div>
          <span class="pilha" style="position:relative;display:inline-flex"><span class="atual">${selo("Pendente", undefined, 21)}</span><span class="proximo" style="position:absolute;right:0;top:0;opacity:0;white-space:nowrap">${selo("Aguardando compra", undefined, 21)}</span></span>
        </div>
        <div class="rotulo-campo" style="margin-top:30px;font-size:20px">Link de compra</div>
        <div style="display:flex;align-items:center;gap:16px">
          <div class="campo link" style="flex:1;font-size:22px;position:relative;overflow:hidden;white-space:nowrap">
            <span class="antigo" style="color:hsl(var(--info))">casadabebida.com.br/vinho/el-enemigo</span>
            <span class="novo" style="position:absolute;left:18px;top:50%;translate:0 -50%;color:hsl(var(--info))"></span>
          </div>
          <span class="botoes" style="position:relative;display:inline-flex;width:190px;height:54px">
            <span class="trocar btn" style="position:absolute;inset:0;font-size:16px">Trocar link</span>
            <span class="salvar btn" style="position:absolute;inset:0;font-size:16px;opacity:0">Salvar</span>
            <span class="trocado" style="position:absolute;left:0;top:10px;opacity:0">${selo("trocado", "muted", 19)}</span>
          </span>
        </div>
        <div class="voltar" style="margin-top:10px;font-size:19px;color:hsl(var(--info));text-decoration:underline;opacity:0">Voltar ao original</div>
        <div style="margin-top:26px;display:flex;justify-content:flex-end"><span class="aprovar btn" style="font-size:18px;height:56px;padding:0 30px">Aprovar</span></div>
      </div>`);
    v.entra(card, t + 0.2, { y: 40 });
    const c1 = t + 1.3, c2 = t + 3.0, c3 = t + 4.0;
    v.cursor(sec, [
      { t: t + 0.8, x: 1700, y: 1000 },
      { t: c1 - 0.15, x: ALVO.trocarLink.x, y: ALVO.trocarLink.y },
      { t: c2 - 0.15, x: ALVO.salvarLink.x, y: ALVO.salvarLink.y },
      { t: c3 - 0.15, x: ALVO.aprovarItem.x, y: ALVO.aprovarItem.y },
    ], [c1, c2, c3]);
    const campo = card.querySelector(".link");
    v.aperta(card.querySelector(".trocar"), c1);
    tl.to(card.querySelector(".trocar"), { opacity: 0, duration: 0.12 }, c1 + 0.1);
    tl.to(card.querySelector(".salvar"), { opacity: 1, duration: 0.15 }, c1 + 0.12);
    tl.to(campo, { borderColor: VERDE, duration: 0.15 }, c1 + 0.1);
    tl.to(campo.querySelector(".antigo"), { opacity: 0, duration: 0.15 }, c1 + 0.15);
    v.digita("evino.com.br/el-enemigo-cabernet-franc", c1 + 0.35, c2 - 0.3, campo.querySelector(".novo"));
    v.aperta(card.querySelector(".salvar"), c2);
    tl.to(card.querySelector(".salvar"), { opacity: 0, duration: 0.12 }, c2 + 0.1);
    tl.to(card.querySelector(".trocado"), { opacity: 1, duration: 0.2 }, c2 + 0.15);
    tl.to(campo, { borderColor: "rgb(220, 227, 219)", duration: 0.2 }, c2 + 0.1);
    tl.to(card.querySelector(".voltar"), { opacity: 1, duration: 0.25 }, c2 + 0.2);
    v.aperta(card.querySelector(".aprovar"), c3);
    const pilha = card.querySelector(".pilha");
    v.trocaSelo(pilha.querySelector(".atual"), pilha.querySelector(".proximo"), c3 + 0.15);
    v.m.olha(t + 0.4, 6, -2, 0.4);
    v.m.comemora(c3 + 0.3, 0.7);
  }

  // -------------------------------------------------------------------
  // Envio em lote ao Tiny pela planilha (/tiny/importar).
  // -------------------------------------------------------------------
  function lote(v, sec, { verbo = "Importe.", frase = "a planilha da turma, direto no Tiny" } = {}) {
    const t = inicio(sec);
    const tl = v.tl;
    v.legenda(sec, t, verbo, frase);
    const card = add(sec, `<div class="abs" style="left:790px;top:120px;width:1010px">${cabeca("Envio em lote", `<span class="muted" style="font-size:22px">· Tiny</span>`)}</div>`);
    const solta = add(card, `<div class="solta" style="height:96px;border:3px dashed hsl(var(--border));border-radius:14px;display:flex;align-items:center;justify-content:center;gap:16px;font-size:24px;position:relative">
      <span class="vazio muted">Solte aqui a planilha</span>
      <span class="arq" style="position:absolute;display:flex;align-items:center;gap:14px;opacity:0"><span style="width:40px;height:48px;border-radius:6px;background:${SUCESSO};color:#fff;display:grid;place-items:center;font-weight:700;font-size:14px">XLSX</span><b>turma-imersao.xlsx</b></span>
    </div>`);
    const prev = tabela([{ titulo: "Nome", largura: "1.6fr" }, { titulo: "CPF", largura: "1.4fr" }, { titulo: "SKU", largura: "1fr" }, { titulo: "", largura: "1.2fr" }], [
      ["<b>Rafael Torres</b>", "***.456.789-01", "LIV-PSI", selo("Novo", "info", 18)],
      ["<b>Marina Alves</b>", "***.982.247-25", "LIV-PSI", selo("Novo", "info", 18)],
      ["<b>Roberto Lima</b>", "***.111.444-35", "LIV-PSI", selo("Já recebeu, pula", "muted", 18)],
    ], { tam: 22 });
    prev.style.marginTop = "18px";
    card.appendChild(prev);
    const rodape = add(card, `<div style="margin-top:18px;display:flex;align-items:center;justify-content:space-between">
      <span style="font-size:22px"><b>42</b> linhas · <b>3</b> já receberam</span>
      <span class="enviar btn" style="font-size:17px;height:52px;padding:0 24px">Enviar 39 ao Tiny</span>
    </div>`);
    const prog = add(card, `<div style="margin-top:16px;opacity:0" class="prog"><div class="trilho" style="height:14px"><div class="enche" style="width:100%;background-color:${SUCESSO};transform:scaleX(0)"></div></div><div class="fim" style="font-size:22px;margin-top:8px;font-weight:600;color:${SUCESSO};opacity:0">✓ 39 pedidos criados no Tiny</div></div>`);
    v.entra(card, t + 0.2, { y: 30 });
    // A planilha cai na área e a prévia aparece.
    tl.to(solta.querySelector(".vazio"), { opacity: 0, duration: 0.15 }, t + 0.9);
    tl.fromTo(solta.querySelector(".arq"), { opacity: 0, y: -30 }, { opacity: 1, y: 0, duration: 0.45, ease: v.SAI }, t + 0.9);
    tl.to(solta, { borderColor: VERDE, duration: 0.2 }, t + 0.9);
    tl.set([prev, rodape], { opacity: 0 }, t);
    v.entra(prev, t + 1.3, { y: 20 });
    v.entra(rodape, t + 1.6, { y: 10 });
    const cl = t + 3.0;
    v.cursor(sec, [{ t: t + 2.2, x: 1700, y: 1000 }, { t: cl - 0.15, x: ALVO.enviarLote.x, y: ALVO.enviarLote.y }], [cl]);
    v.aperta(rodape.querySelector(".enviar"), cl);
    tl.to(prog, { opacity: 1, duration: 0.2 }, cl + 0.15);
    tl.to(prog.querySelector(".enche"), { scaleX: 1, duration: 1.3, ease: "power1.inOut" }, cl + 0.2);
    tl.to(prog.querySelector(".fim"), { opacity: 1, duration: 0.3 }, cl + 1.5);
    v.m.olha(t + 0.4, 6, -3, 0.4);
    v.m.comemora(cl + 1.55, 0.8);
  }

  Object.assign(window.CENAS, { entrar, usuarios, gastos, cuidar, trocarLink, lote, ALVO_PERFIS: ALVO });
})();
