/*
 * Base dos vídeos da Caixinha AUVP: dados, construtores de interface,
 * vocabulário de movimento e o mascote.
 *
 * Regra de movimento da série: a interface é calma (esmaece e desliza na
 * curva de saída do app, sem mola). Quem tem personalidade é a Caixinha.
 *
 * Uso numa composição:
 *   const v = Video(gsap.timeline({ paused: true }));
 *   ... cenas ...
 *   v.fechar("id-da-composicao", duracao);
 */
(function () {
  // ---------------------------------------------------------------------
  // Dados reais do catálogo da área (prisma/catalogo-auvp.ts).
  // ---------------------------------------------------------------------
  const PRESENTES = [
    { slug: "kit-cafe-orfeu-com-prensa-francesa", nome: "Kit Café Orfeu", categoria: "Bebida", cor: 1, valor: "R$ 210,00", estoque: false },
    { slug: "kit-churrasco-auvp-com-faca", nome: "Kit Churrasco AUVP", categoria: "Personalizado AUVP", cor: 2, valor: "R$ 330,00", estoque: false },
    { slug: "kit-presente-granado", nome: "Kit Presente Granado", categoria: "Beleza e Bem estar", cor: 5, valor: "R$ 150,00", estoque: false },
    { slug: "vinho-el-enemigo", nome: "Vinho El Enemigo", categoria: "Bebida", cor: 1, valor: "R$ 300,00", estoque: false },
    { slug: "kit-mochila-auvp", nome: "Kit Mochila AUVP", categoria: "Personalizado AUVP", cor: 2, valor: "R$ 135,00", estoque: true },
    { slug: "livro-a-psicologia-financeira", nome: "A Psicologia Financeira", categoria: "Livro", cor: 4, valor: "R$ 35,00", estoque: false },
    // Produto sem preço na planilha: o app mostra "valor a definir", e não zero.
    { slug: "caneca-auvp", nome: "Caneca AUVP", categoria: "Personalizado AUVP", cor: 2, valor: "valor a definir", estoque: true },
    { slug: "kit-aperol", nome: "Kit Aperol", categoria: "Bebida", cor: 1, valor: "R$ 315,00", estoque: false },
  ];

  // Cores dos status (as mesmas variantes de selo da gestão).
  const COR_STATUS = {
    "Pendente": "warning",
    "Aguardando compra": "info",
    "Comprado": "secondary",
    "Organizando envio": "secondary",
    "Entregue": "",
    "Cliente confirmou": "success",
    "Recebido": "warning",
    "Em análise": "info",
    "Em execução": "secondary",
    "Concluído": "success",
  };

  const OLHO = "M348.11,105.03C264.73-2.56,129.56-2.56,46.19,105.03l-15.96,20.6,15.96,20.6c83.37,107.59,218.55,107.59,301.92,0l15.97-20.6-15.97-20.6ZM260.01,123.92c.59,16.55-5.3,32.34-16.59,44.46-11.28,12.12-26.61,19.12-43.16,19.71-.75.03-1.51.04-2.27.04-15.69,0-30.68-5.9-42.19-16.62-9.19-8.55-15.49-19.52-18.24-31.73-.33-1.48.6-2.95,2.08-3.28.73-.16,1.46-.04,2.07.36.62.39,1.06,1.01,1.21,1.72,2.5,11.12,8.24,21.11,16.61,28.9,11.04,10.29,25.44,15.64,40.51,15.12,15.08-.53,29.06-6.91,39.34-17.96,10.28-11.04,15.65-25.43,15.12-40.52-.54-15.08-6.92-29.06-17.96-39.34-11.05-10.28-25.37-15.64-40.52-15.11-15.08.54-29.05,6.91-39.34,17.96-2.49,2.68-4.73,5.6-6.65,8.69-.81,1.29-2.52,1.67-3.79.88-.62-.39-1.06-1-1.22-1.71s-.04-1.46.34-2.08c2.1-3.37,4.56-6.58,7.3-9.52,11.29-12.12,26.62-19.12,43.17-19.71,16.61-.59,32.34,5.3,44.46,16.59,12.12,11.29,19.12,26.62,19.71,43.17ZM212.77,120.69c3.35,0,6.27-1.86,7.78-4.61,1.41,3.06,2.21,6.46,2.21,10.05,0,13.25-10.74,23.99-23.99,23.99s-23.99-10.74-23.99-23.99,10.74-23.99,23.99-23.99c3.42,0,6.66.72,9.6,2.01-2.66,1.53-4.46,4.4-4.46,7.68,0,4.89,3.97,8.86,8.86,8.86ZM214.98,105.48c.53.12.98.26,1.36.43l.24,2.38c-.41-.19-.88-.34-1.38-.46-.51-.12-1.04-.18-1.6-.18-.37,0-.65.02-.86.07-.2.05-.35.12-.42.22-.08.1-.12.21-.12.35v.02c0,.14.05.27.14.38.1.11.27.22.52.34.25.11.62.25,1.09.4.67.21,1.24.43,1.7.67.46.23.8.53,1.04.9.23.37.35.86.35,1.48v.11c0,1.03-.33,1.8-1,2.32-.43.33-1.02.54-1.73.66v1.44h-2.31v-1.39c-.1-.01-.22,0-.32-.02-.4-.06-.77-.13-1.11-.22-.34-.09-.63-.18-.89-.28l-.24-2.55c.41.18.9.34,1.47.5s1.16.24,1.78.24c.55,0,.94-.06,1.16-.17.22-.11.33-.3.33-.55v-.03c0-.17-.05-.31-.16-.42-.11-.11-.28-.22-.53-.32s-.58-.22-1-.35c-.68-.22-1.25-.45-1.72-.71-.47-.26-.82-.58-1.06-.96-.24-.39-.36-.88-.36-1.48v-.12c0-.93.32-1.63.96-2.12.43-.33,1-.53,1.69-.64v-1.39h2.31v1.37c.23.03.47.06.67.1ZM204.59,88.09c-10.24-1.21-20.24,1.63-28.29,7.98-8.05,6.35-13.15,15.46-14.36,25.65-1.2,10.17,1.64,20.21,8,28.27,6.36,8.06,15.46,13.17,25.63,14.37,7.85.94,15.71-.55,22.67-4.3,6.8-3.66,12.28-9.19,15.86-16.01.69-1.34,2.35-1.86,3.7-1.16.66.35,1.14.92,1.35,1.62.22.7.15,1.45-.19,2.1-4.08,7.78-10.35,14.12-18.12,18.3-6.36,3.41-13.52,5.22-20.7,5.22-1.74,0-3.5-.1-5.22-.31-11.63-1.37-22.03-7.21-29.3-16.43-7.27-9.22-10.52-20.69-9.14-32.32,1.38-11.65,7.21-22.05,16.41-29.32,9.2-7.26,20.69-10.52,32.33-9.13,16.36,1.94,30.13,12.72,35.95,28.15.26.68.24,1.43-.06,2.1-.3.67-.85,1.18-1.54,1.44-1.41.55-3.01-.19-3.54-1.6-5.09-13.5-17.14-22.93-31.45-24.63ZM260.81,188.17c-16.57,16.57-38.6,25.7-62.04,25.7s-45.47-9.12-62.04-25.7c-16.57-16.57-25.7-38.61-25.7-62.04s9.13-45.47,25.7-62.04c16.57-16.57,38.6-25.7,62.04-25.7,3.34,0,6.7.19,9.99.56.73.08,1.38.45,1.84,1.02.46.58.66,1.3.58,2.02-.08.72-.44,1.38-1.01,1.84-.58.46-1.3.68-2.03.58-3.1-.35-6.25-.53-9.37-.53-21.96,0-42.61,8.56-58.15,24.09-15.53,15.53-24.09,36.19-24.09,58.16s8.56,42.62,24.09,58.15c15.54,15.53,36.19,24.09,58.15,24.09s42.62-8.56,58.16-24.09c15.53-15.53,24.09-36.18,24.09-58.15,0-17.88-5.63-34.87-16.29-49.14-.44-.59-.63-1.32-.52-2.05.11-.73.49-1.37,1.08-1.81.58-.44,1.3-.62,2.03-.52.73.11,1.37.49,1.81,1.07,11.37,15.24,17.38,33.37,17.38,52.44,0,23.43-9.13,45.47-25.7,62.04Z";

  // ---------------------------------------------------------------------
  // Construtores de interface (os componentes do app em HTML puro).
  // ---------------------------------------------------------------------
  const el = (html) => {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };

  const olho = (largura, classe = "primario") =>
    `<svg class="${classe}" viewBox="0 0 400 250" style="width:${largura}px;display:block"><path fill="currentColor" d="${OLHO}"/></svg>`;

  const selo = (texto, variante = COR_STATUS[texto] ?? "", tam = 18) =>
    `<span class="badge ${variante}" style="font-size:${tam}px;padding:${tam * 0.25}px ${tam * 0.7}px;white-space:nowrap">${texto}</span>`;

  const categoria = (p, tam) => {
    const c = `var(--chart-${p.cor})`;
    return `<span class="categoria" style="font-size:${tam}px;padding:${tam * 0.2}px ${tam * 0.65}px;color:hsl(${c});background:hsl(${c} / .15)">${p.categoria}</span>`;
  };

  /** O selo de rota: do estoque vai direto; sob pedido passa pelo Financeiro. */
  const rota = (p, tam = 15) =>
    p.estoque
      ? `<span class="rota estoque" style="font-size:${tam}px">● Em estoque</span>`
      : `<span class="rota pedido" style="font-size:${tam}px">● Sob pedido</span>`;

  function cartao(p, w, extra = "") {
    return el(`
      <div class="card produto" style="width:${w}px">
        <img src="../assets/produtos/${p.slug}.webp" style="width:${w}px;height:${(w * 4) / 3}px" alt="" />
        <div class="corpo">
          ${categoria(p, w * 0.065)}
          <div class="nome" style="font-size:${w * 0.1}px;margin-top:${w * 0.03}px">${p.nome}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:${w * 0.03}px">
            <span class="muted" style="font-size:${w * 0.072}px">${p.valor}</span>${rota(p, w * 0.066)}
          </div>
          ${extra}
        </div>
      </div>`);
  }

  const foto = (p, tam, raio = 12) =>
    `<img src="../assets/produtos/${p.slug}.webp" style="width:${tam}px;height:${tam}px;object-fit:cover;border-radius:${raio}px;display:block" alt="" />`;

  /** Tabela no estilo da gestão. `colunas` = [{ titulo, largura }]. */
  function tabela(colunas, linhas, { tam = 23 } = {}) {
    const grade = colunas.map((c) => c.largura).join(" ");
    const cab = colunas.map((c) => `<div>${c.titulo}</div>`).join("");
    const corpo = linhas
      .map((l, i) => `<div class="linha" data-linha="${i}" style="grid-template-columns:${grade}">${l.map((c) => `<div class="celula">${c}</div>`).join("")}</div>`)
      .join("");
    return el(`
      <div class="card tabela" style="font-size:${tam}px">
        <div class="cabeca" style="grid-template-columns:${grade}">${cab}</div>
        ${corpo}
      </div>`);
  }

  const SETA = `<svg width="64" height="64" viewBox="0 0 24 24" style="filter:drop-shadow(0 6px 10px rgba(11,41,5,.3))"><path d="M4 2 L4 19 L8.5 14.8 L11.6 21.5 L14.4 20.2 L11.4 13.7 L17.6 13.7 Z" fill="hsl(110 78% 9%)" stroke="white" stroke-width="1.4" stroke-linejoin="round"/></svg>`;

  // ---------------------------------------------------------------------
  // A Caixinha. Cada parte é um grupo próprio; os pivôs de giro são
  // definidos uma vez só (repetidos a cada animação, o GSAP recalcula a
  // compensação com a peça girada e ela termina deslocada).
  // ---------------------------------------------------------------------
  const TINTA = "#0B2905";
  const MASCOTE = `
    <svg viewBox="0 0 240 250" width="200" height="208" style="overflow:visible;display:block">
      <g id="m-pe-esq"><rect x="84" y="212" width="26" height="24" rx="11" fill="#5A3E22"/></g>
      <g id="m-pe-dir"><rect x="130" y="212" width="26" height="24" rx="11" fill="#5A3E22"/></g>
      <g id="m-braco-esq"><path d="M42 152 q-18 10 -20 30" stroke="#C99A64" stroke-width="13" stroke-linecap="round" fill="none"/></g>
      <g id="m-braco-dir"><path d="M198 152 q18 10 20 30" stroke="#C99A64" stroke-width="13" stroke-linecap="round" fill="none"/></g>
      <rect x="36" y="104" width="168" height="116" rx="18" fill="#DDB384"/>
      <rect x="36" y="104" width="168" height="12" fill="#C99A64"/>
      <rect x="110" y="104" width="20" height="116" fill="#1B8A4E"/>
      <g id="m-olhos-abertos">
        <ellipse cx="84" cy="150" rx="15" ry="17" fill="#fff"/>
        <ellipse cx="156" cy="150" rx="15" ry="17" fill="#fff"/>
        <g id="m-pupilas">
          <circle cx="86" cy="153" r="8.5" fill="${TINTA}"/><circle cx="158" cy="153" r="8.5" fill="${TINTA}"/>
          <circle cx="89.5" cy="148.5" r="3" fill="#fff"/><circle cx="161.5" cy="148.5" r="3" fill="#fff"/>
        </g>
      </g>
      <g id="m-olhos-felizes" opacity="0">
        <path d="M70 154 q14 -14 28 0" stroke="${TINTA}" stroke-width="5" stroke-linecap="round" fill="none"/>
        <path d="M142 154 q14 -14 28 0" stroke="${TINTA}" stroke-width="5" stroke-linecap="round" fill="none"/>
      </g>
      <g fill="#F07D97" opacity=".7"><ellipse cx="64" cy="178" rx="11" ry="6.5"/><ellipse cx="176" cy="178" rx="11" ry="6.5"/></g>
      <g id="m-boca">
        <path d="M104 178 Q120 198 136 178 Z" fill="${TINTA}" stroke="${TINTA}" stroke-width="3" stroke-linejoin="round"/>
        <ellipse cx="120" cy="189" rx="7" ry="4" fill="#F07D97"/>
      </g>
      <g id="m-boca-grande" opacity="0">
        <path d="M100 176 Q120 206 140 176 Z" fill="${TINTA}" stroke="${TINTA}" stroke-width="3" stroke-linejoin="round"/>
        <ellipse cx="120" cy="192" rx="9" ry="5" fill="#F07D97"/>
      </g>
      <g id="m-tampa">
        <rect x="26" y="80" width="188" height="34" rx="11" fill="#C99A64"/>
        <rect x="108" y="80" width="24" height="34" fill="#0B5D3A"/>
        <ellipse cx="96" cy="66" rx="27" ry="14" transform="rotate(-22 96 66)" fill="#0E6B43"/>
        <ellipse cx="144" cy="66" rx="27" ry="14" transform="rotate(22 144 66)" fill="#0E6B43"/>
        <ellipse cx="96" cy="66" rx="12" ry="5.5" transform="rotate(-22 96 66)" fill="#08482C"/>
        <ellipse cx="144" cy="66" rx="12" ry="5.5" transform="rotate(22 144 66)" fill="#08482C"/>
        <circle cx="120" cy="73" r="10.5" fill="#08482C"/>
      </g>
      <g id="m-carta" opacity="0" transform="translate(212 104) rotate(8)">
        <rect width="46" height="34" rx="4" fill="#FBF6EC" stroke="#E4DCCB" stroke-width="2.5"/>
        <path d="M2 3 L23 19 L44 3" stroke="#0E6B43" stroke-width="3" fill="none" stroke-linejoin="round"/>
      </g>
    </svg>`;

  /** Largura do mascote a escala 1, e a razão do SVG (240 → 200 px). */
  const LARGURA = 200;
  const K = LARGURA / 240;

  // ---------------------------------------------------------------------
  // O vídeo: a linha do tempo e o vocabulário de movimento.
  // ---------------------------------------------------------------------
  function Video(tl) {
    const Q = (n) => n / 30;
    const SAI = "expo.out"; // a --ease-apple da interface

    /** Entrada da interface: esmaece e desliza um pouco. Nada de mola. */
    function entra(alvo, t, { y = 30, x = 0, dur = 0.7 } = {}) {
      tl.fromTo(alvo, { opacity: 0, x, y }, { opacity: 1, x: 0, y: 0, duration: dur, ease: SAI }, t);
    }
    function some(alvo, t, { y = -10, dur = 0.25 } = {}) {
      tl.to(alvo, { opacity: 0, y, duration: dur, ease: "power1.in" }, t);
    }
    /** O botão afunda 4% no clique e volta. */
    function aperta(alvo, t) {
      tl.to(alvo, { scale: 0.96, duration: Q(3), ease: "power1.out" }, t);
      tl.to(alvo, { scale: 1, duration: Q(8), ease: SAI }, t + Q(3));
    }
    /** Cria um cursor dentro de `pai` e o leva pelos pontos [{ t, x, y }]. */
    function cursor(pai, pontos, cliques = []) {
      const c = el(`<div class="abs" style="left:0;top:0;z-index:50;opacity:0"><div class="anel" style="position:absolute;width:110px;height:110px;left:-55px;top:-55px;border:3px solid hsl(var(--primary));border-radius:50%;opacity:0"></div><div class="seta" style="transform-origin:4px 2px">${SETA}</div></div>`);
      pai.appendChild(c);
      tl.set(c, { x: pontos[0].x, y: pontos[0].y }, pontos[0].t - Q(7));
      tl.to(c, { opacity: 1, duration: Q(6) }, pontos[0].t - Q(6));
      for (let i = 1; i < pontos.length; i++) {
        tl.to(c, { x: pontos[i].x, y: pontos[i].y, duration: pontos[i].t - pontos[i - 1].t, ease: "power3.inOut" }, pontos[i - 1].t);
      }
      for (const t of cliques) {
        const seta = c.querySelector(".seta");
        tl.to(seta, { scale: 0.85, duration: Q(3), ease: "power1.out" }, t);
        tl.to(seta, { scale: 1, duration: Q(6), ease: "power1.out" }, t + Q(3));
        tl.fromTo(c.querySelector(".anel"), { scale: 0.3, opacity: 0.8 }, { scale: 1, opacity: 0, duration: Q(15), ease: "power2.out" }, t);
      }
      return c;
    }
    /** A palavra da cena, à esquerda: um verbo e uma frase curta. */
    function legenda(sec, t, verbo, frase) {
      // Verbo longo ("Acompanhe.") encolhe para não entrar na área da interface.
      const tam = verbo.length > 9 ? 118 : 150;
      const l = el(`<div class="legenda"><div class="verbo" style="font-size:${tam}px">${verbo}</div><div class="frase">${frase}</div></div>`);
      sec.appendChild(l);
      entra(l.querySelector(".verbo"), t + 0.2, { y: 40, dur: 0.8 });
      entra(l.querySelector(".frase"), t + 0.35, { y: 20 });
      return l;
    }
    /** O marcador de capítulo, no canto superior esquerdo. */
    function capitulo(sec, t, texto) {
      const c = el(`<div class="capitulo">${texto}</div>`);
      sec.appendChild(c);
      entra(c, t + 0.1, { x: -20, y: 0 });
      return c;
    }
    /** Digita `texto` nos elementos, de `inicio` a `fim`. `lazy: false` porque,
     *  numa busca direta, o onUpdate rodaria antes de o valor ser aplicado. */
    function digita(texto, inicio, fim, ...elementos) {
      const p = { n: 0 };
      tl.to(p, {
        n: texto.length, duration: fim - inicio, ease: "none", lazy: false,
        onUpdate: () => elementos.forEach((e) => (e.textContent = texto.slice(0, Math.round(p.n)))),
      }, inicio);
    }
    /** Conta de 0 até `alvo` dentro do elemento, com prefixo e sufixo. */
    function conta(e, alvo, t, { dur = 0.9, antes = "", depois = "" } = {}) {
      const p = { v: 0 };
      tl.to(p, { v: alvo, duration: dur, ease: SAI, lazy: false, onUpdate: () => (e.textContent = antes + Math.round(p.v).toLocaleString("pt-BR") + depois) }, t);
    }
    /** Troca de selo: o antigo sai para cima e o novo entra de baixo. */
    function trocaSelo(antigo, novo, t) {
      some(antigo, t, { y: -8, dur: 0.18 });
      tl.fromTo(novo, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3, ease: SAI }, t + 0.12);
    }
    /** Troca de cena: a que sai some antes de a nova entrar. */
    function troca(sai, entra_, t) {
      if (sai) tl.to(sai, { x: -80, opacity: 0, duration: 0.22, ease: "power1.in" }, t);
      tl.fromTo(entra_, { x: 80, opacity: 0 }, { x: 0, opacity: 1, duration: 0.35, ease: "power2.out" }, t + 0.14);
    }

    // --- A Caixinha ------------------------------------------------------
    const M = "#m";
    function montarMascote(camada) {
      camada.insertAdjacentHTML("beforeend", `
        <div id="carta-voando" class="abs" style="left:0;top:0;opacity:0">
          <svg width="92" height="68" viewBox="0 0 46 34"><rect x="1" y="1" width="44" height="32" rx="4" fill="#FBF6EC" stroke="#E4DCCB" stroke-width="2"/><path d="M3 4 L23 19 L43 4" stroke="#0E6B43" stroke-width="2.6" fill="none" stroke-linejoin="round"/></svg>
        </div>
        <div id="m" class="abs" style="left:0;top:0;width:${LARGURA}px;height:208px;transform-origin:0 0">
          <svg class="abs" style="inset:0" viewBox="0 0 240 250"><ellipse cx="120" cy="238" rx="72" ry="8" fill="rgba(11,41,5,.14)"/></svg>
          <div id="m-bob" class="abs" style="inset:0"><div id="m-respira" class="abs" style="inset:0;transform-origin:50% 94%">${MASCOTE}</div></div>
        </div>`);
      gsap.set("#m-tampa", { svgOrigin: "120 114" });
      gsap.set("#m-braco-esq", { svgOrigin: "42 152" });
      gsap.set("#m-braco-dir", { svgOrigin: "198 152" });
      gsap.set("#m-olhos-abertos", { svgOrigin: "120 150" });
    }
    /** Posiciona sem animar, fora da linha do tempo (vale para o quadro 0). */
    function posicionaJa(x, y, escala = 1) {
      gsap.set(M, { x, y, scale: escala });
    }
    function respira(duracao) {
      const vezes = Math.max(1, Math.floor(duracao / 0.9) - 1);
      tl.to("#m-respira", { scaleY: 1.018, scaleX: 0.99, duration: 0.9, ease: "sine.inOut", yoyo: true, repeat: vezes }, 0);
    }
    /** Anda até (x, y) com passinhos: o corpo sobe e desce e os pés alternam. */
    function anda(t0, t1, x, y, escala = 1) {
      const dur = t1 - t0;
      tl.to(M, { x, y, scale: escala, duration: dur, ease: "power1.inOut" }, t0);
      const passos = Math.max(2, Math.round(dur / 0.15));
      const p = dur / passos;
      for (let k = 0; k < passos; k++) {
        const t = t0 + k * p;
        tl.to("#m-bob", { y: -7, rotation: k % 2 ? 2.5 : -2.5, duration: p / 2, ease: "sine.out" }, t);
        tl.to("#m-bob", { y: 0, rotation: 0, duration: p / 2, ease: "sine.in" }, t + p / 2);
        const pe = k % 2 ? "#m-pe-dir" : "#m-pe-esq";
        tl.to(pe, { y: -9, duration: p / 2, ease: "sine.out" }, t);
        tl.to(pe, { y: 0, duration: p / 2, ease: "sine.in" }, t + p / 2);
      }
    }
    /** Some e reaparece em outro lugar, no tempo do corte da cena. */
    function corte(t, x, y, escala = 1) {
      tl.to(M, { opacity: 0, duration: 0.14, ease: "power1.in" }, t);
      tl.set(M, { x, y, scale: escala }, t + 0.14);
      tl.to(M, { opacity: 1, duration: 0.3, ease: "power1.out" }, t + 0.2);
    }
    function pisca(t) {
      tl.to("#m-olhos-abertos", { scaleY: 0.1, duration: 0.06, ease: "power1.in" }, t);
      tl.to("#m-olhos-abertos", { scaleY: 1, duration: 0.09, ease: "power1.out" }, t + 0.06);
    }
    function olha(t, x, y, dur = 0.3) {
      tl.to("#m-pupilas", { x, y, duration: dur, ease: "power2.out" }, t);
    }
    function acena(t, vezes = 2) {
      const b = "#m-braco-dir";
      tl.to(b, { rotation: -85, duration: 0.22, ease: "power2.out" }, t);
      for (let k = 0; k < vezes; k++) {
        tl.to(b, { rotation: -65, duration: 0.13, ease: "sine.inOut" }, t + 0.22 + k * 0.26);
        tl.to(b, { rotation: -95, duration: 0.13, ease: "sine.inOut" }, t + 0.35 + k * 0.26);
      }
      tl.to(b, { rotation: 0, duration: 0.25, ease: "power2.inOut" }, t + 0.22 + vezes * 0.26);
    }
    function feliz(t, ate) {
      tl.set("#m-olhos-abertos", { opacity: 0 }, t);
      tl.set("#m-olhos-felizes", { opacity: 1 }, t);
      tl.set("#m-boca", { opacity: 0 }, t);
      tl.set("#m-boca-grande", { opacity: 1 }, t);
      tl.set("#m-olhos-abertos", { opacity: 1 }, ate);
      tl.set("#m-olhos-felizes", { opacity: 0 }, ate);
      tl.set("#m-boca", { opacity: 1 }, ate);
      tl.set("#m-boca-grande", { opacity: 0 }, ate);
    }
    function bracosPraCima(t, ate) {
      tl.to("#m-braco-esq", { rotation: 105, duration: 0.25, ease: "power2.out" }, t);
      tl.to("#m-braco-dir", { rotation: -105, duration: 0.25, ease: "power2.out" }, t);
      tl.to("#m-braco-esq", { rotation: 0, duration: 0.3, ease: "power2.inOut" }, ate);
      tl.to("#m-braco-dir", { rotation: 0, duration: 0.3, ease: "power2.inOut" }, ate);
    }
    /** Comemora: rosto feliz e braços para cima, por `dur` segundos. */
    function comemora(t, dur = 0.7) {
      feliz(t, t + dur);
      bracosPraCima(t, t + dur - 0.2);
    }
    /** Aponta para a direita com o braço direito, entre t e ate. */
    function aponta(t, ate) {
      tl.to("#m-braco-dir", { rotation: -55, duration: 0.25, ease: "power2.out" }, t);
      tl.to("#m-braco-dir", { rotation: 0, duration: 0.3, ease: "power2.inOut" }, ate);
    }
    function abreTampa(t, ate, { altura = 30, giro = -9 } = {}) {
      tl.to("#m-tampa", { y: -altura, rotation: giro, duration: 0.28, ease: "power3.out" }, t);
      tl.to("#m-tampa", { y: 0, rotation: 0, duration: 0.4, ease: "power2.inOut" }, ate);
    }
    /** Ponto do quadro onde fica um ponto (sx, sy) do SVG do mascote. */
    function pontoDoMascote(px, py, escala, sx, sy) {
      return { x: px + sx * K * escala, y: py + sy * K * escala };
    }

    /** Fecha a composição: duração exata e registro no runtime. */
    function fechar(id, duracao) {
      tl.set({}, {}, duracao);
      window.__timelines = window.__timelines || {};
      window.__timelines[id] = tl;
      tl.seek(0);
    }

    return {
      tl, Q, SAI, entra, some, aperta, cursor, legenda, capitulo, digita, conta, trocaSelo, troca, fechar,
      m: { montar: montarMascote, posicionaJa, respira, anda, corte, pisca, olha, acena, feliz, bracosPraCima, comemora, aponta, abreTampa, ponto: pontoDoMascote, K, LARGURA },
    };
  }

  window.CX = { PRESENTES, COR_STATUS, el, olho, selo, categoria, rota, cartao, foto, tabela, Video };
})();
