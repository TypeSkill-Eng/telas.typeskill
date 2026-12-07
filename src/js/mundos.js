// =========================================================
// TypeSkill — mundos.js (mapa de ilhas de cada módulo)
//
// Cada módulo das Missões é um MUNDO de jogo: uma ilha flutuante
// por lição, ligadas por uma trilha, e um baú de prêmio no final.
//   ✓ concluída  = ilha colorida + estrelas (1 a 3) + trilha dourada
//   atual        = seu personagem em cima da ilha + botão JOGAR
//   bloqueada    = ilha de pedra com cadeado
// Estrelas de cada lição (curso.js → Curso.estrelas):
//   ★ concluiu   ★★ +20% da meta de PPM   ★★★ e 98% de precisão
// Cenário animado de cada mundo:
//   1 Floresta (morros, pinheiros e passarinhos)
//   2 Deserto (dunas, sol forte e pirâmides)
//   3 Neve (montanhas e neve caindo)
//   4 Vulcão (vulcão soltando fumaça e brasas)
// Tudo em pixel art (pixel.js). As cores ficam no app.css / noturno.css.
// =========================================================
(function () {
  var TEMAS = [
    { id: 'floresta', nome: 'Floresta das Letras', G: '#7ed957', g: '#4caf3a', D: '#a0673a', d: '#7a4a26', T: '#3fa34d', t: '#2b7a38', w: '#7a4a26' },
    { id: 'deserto', nome: 'Deserto das Palavras', G: '#f6d27a', g: '#e0b04f', D: '#c98a4b', d: '#9c6534', C: '#4caf50', c: '#2f7d33' },
    { id: 'neve', nome: 'Montanhas das Frases', G: '#ffffff', g: '#cfe3f2', D: '#8a9bb0', d: '#66788f', T: '#2f8f5b', t: '#1f6b42', n: '#ffffff', w: '#6b4423' },
    { id: 'vulcao', nome: 'Vulcão dos Textos', G: '#6b5a6e', g: '#4a3d4e', D: '#40303f', d: '#2a1f2b', R: '#5b4b5e', r: '#3e3242', l: '#ff6a00' }
  ];
  var PEDRA = { G: '#c7c9d1', g: '#a3a6b1', D: '#8d909c', d: '#6f727e', R: '#b4b6c0', r: '#8d909c', l: '#a3a6b1', T: '#b4b6c0', t: '#8d909c', C: '#b4b6c0', c: '#8d909c', n: '#dcdde3', w: '#8d909c' };
  var BAU = { K: '#c47a2c', k: '#8a4f1d', y: '#ffc928', o: '#fff1a8' };

  // corpo da ilha (a parte de cima começa na linha 8)
  var ILHA = [
    '', '', '', '', '', '', '', '',
    '..GGGGGGGGGGGGGGGGGGGG..',
    '.GGGGGGGGGGGGGGGGGGGGGG.',
    '.gGgGGgGGGgGGGgGGgGGGgg.',
    '.ddDdDDdDDDdDDdDDdDDDdd.',
    '..DDDDDdDDDDDdDDDDDdDD..',
    '...dDDDDDDdDDDDDDDdDD...',
    '....DDdDDDDDDDdDDDDD....',
    '.....dDDDDDdDDDDDdD.....',
    '.......DDDDDDDDDD.......',
    '.........dDDDDd.........',
    '...........dd...........'
  ];
  var LAVA = ['', '', '', '', '', '', '', '', '', '', '', '....l........l.........', '.....l.......ll........', '.............l.....l...', '......l.............', ''];
  var ENFEITES = {
    floresta: [
      '..........TTT...........',
      '.........TTTTT..........',
      '........TTTtTTT.........',
      '........TTTTTTt.........',
      '.........TtTTt..........',
      '..........ww............',
      '..........ww............',
      '..........ww............'
    ],
    deserto: [
      '...........C............',
      '..........CC............',
      '.......C..CCc...........',
      '.......CC.CCc..C........',
      '........CCCCc.CC........',
      '..........CCcCC.........',
      '..........CCc...........',
      '..........CCc...........'
    ],
    neve: [
      '...........n............',
      '..........nTn...........',
      '.........TTTTt..........',
      '........nnTTTnn.........',
      '........TTTTTTt.........',
      '.......nnTTTTTnn........',
      '.......TTTTTTTTt........',
      '...........w............'
    ],
    vulcao: [
      '........................',
      '..........l.............',
      '.........RlR............',
      '........RRlRR...........',
      '........RRRRRr..........',
      '.......RRRRlRRr.........',
      '.......RRRRRRRr.........',
      '......RRRRRRRRRr........'
    ],
    pedra: [
      '', '', '', '', '',
      '..........RRR...........',
      '.........RRRRr..........',
      '........RRRRRRr.........'
    ],
    bau: [
      '', '',
      '.......KKKKKKKKK........',
      '......KKKKKKKKKKk.......',
      '......kkkkyykkkkk.......',
      '......KKKKyyKKKKk.......',
      '......KKKKKKKKKKk.......',
      '......kkkkkkkkkkk.......'
    ],
    // baú aberto, cheio de moedas (módulo concluído)
    bauAberto: [
      '.......KKKKKKKKK........',
      '......KkkkkkkkkKk.......',
      '......kyoyyoyyoyk.......',
      '......kyyyyyyyyyk.......',
      '......kkkkkkkkkkk.......',
      '......KKKKyyKKKKk.......',
      '......KKKKKKKKKKk.......',
      '......kkkkkkkkkkk.......'
    ]
  };
  var ESTRELA = ['...Y...', '..YYY..', 'YYYYYYY', '.YYYYY.', '..YYY..', '.YY.YY.', '.Y...Y.'];
  var NUVEM = ['...WWW.....', '.WWWWWWW...', 'WWWWWWWWWWW', '.WWWWWWWWW.'];
  var PASSARO = ['P...P', '.P.P.', '..P..'];

  var PASSO = 32, MARGEM = 14, ALT = 86;      // medidas do mapa (1 unidade = 1 pixel da arte)
  var contador = 0;                            // ids únicos (vários mapas na mesma página)

  // desloca um enfeite alguns pixels para o lado (cada ilha fica diferente)
  function deslocar(linhas, dx) {
    return linhas.map(function (l) { return !l ? l : (dx > 0 ? '.'.repeat(dx) + l.slice(0, l.length - dx) : l.slice(-dx) + '.'.repeat(-dx)); });
  }
  function tela(alt) { return new Array(alt).fill('.'.repeat(24)); }

  // desenho de uma ilha: tema, estado ('feita' | 'atual' | 'bloqueada' | 'bau' | 'bauAberto')
  function ilha(tema, estado, i) {
    var enfeite = estado === 'bau' ? ENFEITES.bau
      : estado === 'bauAberto' ? ENFEITES.bauAberto
      : estado === 'bloqueada' ? ENFEITES.pedra
      : estado === 'atual' ? []                                    // na ilha atual fica o personagem
      : deslocar(ENFEITES[tema.id], [0, -4, 3, -2, 4, -3, 2][i % 7]);
    var camadas = [tela(19), ILHA, enfeite];
    if (tema.id === 'vulcao' && estado !== 'bloqueada') camadas.push(LAVA);
    return Pixel.juntar.apply(null, camadas);
  }

  // ---------- cenário de fundo (passa das bordas do mapa para cobrir a tela toda) ----------
  // relevo em degraus de 2 pixels: altura(x) devolve a altura do chão naquele ponto
  function relevo(x0, x1, altura, classe) {
    var s = '';
    for (var x = x0; x < x1; x += 2) {
      var h = Math.max(0, Math.round(altura(x)));
      if (h) s += '<rect x="' + x + '" y="' + (ALT - h) + '" width="2" height="' + h + '"/>';
    }
    return '<g class="' + classe + '">' + s + '</g>';
  }
  function cenario(tema, L) {
    var x0 = -160, x1 = L + 160, s = '';
    // sol (vira lua no modo noturno)
    var sx = Math.round(L * .52);
    s += '<g class="mundo__sol"><rect x="' + sx + '" y="3" width="10" height="12"/><rect x="' + (sx - 2) + '" y="5" width="14" height="8"/>' +
      '<rect class="mundo__sol-brilho" x="' + (sx + 2) + '" y="5" width="4" height="3"/></g>';
    if (tema.id === 'floresta') {
      s += relevo(x0, x1, function (x) { return 30 + 7 * Math.sin(x / 23) + 4 * Math.sin(x / 9 + 1); }, 'mundo__longe');
      // pinheirinhos ao longe
      var pinhos = '';
      for (var px = x0 + 6; px < x1; px += 17) {
        var base = ALT - (30 + 7 * Math.sin(px / 23) + 4 * Math.sin(px / 9 + 1));
        pinhos += '<rect x="' + (px + 1) + '" y="' + Math.round(base - 7) + '" width="2" height="7"/><rect x="' + px + '" y="' + Math.round(base - 4) + '" width="4" height="4"/>';
      }
      s += '<g class="mundo__perto">' + pinhos + '</g>';
      s += relevo(x0, x1, function (x) { return 18 + 5 * Math.sin(x / 15 + 2); }, 'mundo__perto');
    } else if (tema.id === 'deserto') {
      // pirâmides ao longe
      [[L * .22, 22], [L * .3, 15], [L * .72, 19]].forEach(function (p) {
        s += relevo(Math.round(p[0] - p[1]) & ~1, Math.round(p[0] + p[1]), function (x) { return 26 + p[1] - Math.abs(x - p[0]); }, 'mundo__piramide');
      });
      s += relevo(x0, x1, function (x) { return 26 + 4 * Math.sin(x / 31); }, 'mundo__longe');
      s += relevo(x0, x1, function (x) { return 16 + 6 * Math.sin(x / 19 + 1.5); }, 'mundo__perto');
    } else if (tema.id === 'neve') {
      var pico = function (x) { var m = ((x % 60) + 60) % 60; return 22 + 24 - Math.abs(m - 30) * 1.1; };
      s += relevo(x0, x1, pico, 'mundo__longe');
      // só a pontinha de cada montanha fica branca
      var neve = '';
      for (var nx = x0; nx < x1; nx += 2) {
        var nh = Math.round(pico(nx));
        if (nh > 37) neve += '<rect x="' + nx + '" y="' + (ALT - nh) + '" width="2" height="' + (nh - 37 + ((nx / 2) % 2 ? 1 : 0)) + '"/>';
      }
      s += '<g class="mundo__neve-topo">' + neve + '</g>';
      s += relevo(x0, x1, function (x) { return 16 + 4 * Math.sin(x / 13); }, 'mundo__perto');
      // neve caindo
      var flocos = '';
      for (var f = 0; f < 26; f++) {
        var fx = Math.round(x0 + (f * 47 % (x1 - x0))), fy = (f * 13) % 60;
        flocos += '<rect class="mundo__floco" style="animation-delay:' + (-(f * .7) % 6).toFixed(1) + 's" x="' + fx + '" y="' + fy + '" width="1" height="1"/>';
      }
      s += '<g class="mundo__flocos">' + flocos + '</g>';
    } else {
      // vulcão gigante ao fundo, soltando fumaça
      var vx = L * .62;
      s += relevo(Math.round(vx - 46) & ~1, Math.round(vx + 46), function (x) { var d = Math.abs(x - vx); return d < 7 ? 52 : 59 - d * 1.15; }, 'mundo__longe');
      // cratera brilhando e dois rios de lava descendo pelas encostas
      var lava = '<rect x="' + Math.round(vx - 6) + '" y="' + (ALT - 53) + '" width="12" height="2"/>';
      for (var li = 0; li < 9; li++) {
        lava += '<rect x="' + Math.round(vx - 6 - li * 1.6) + '" y="' + Math.round(ALT - 52 + li * 1.85) + '" width="2" height="2"/>';
        if (li < 6) lava += '<rect x="' + Math.round(vx + 5 + li * 1.6) + '" y="' + Math.round(ALT - 52 + li * 1.85) + '" width="2" height="2"/>';
      }
      s += '<g class="mundo__lava-topo">' + lava + '</g>';
      for (var k = 0; k < 3; k++) {
        s += '<rect class="mundo__fumaca" style="animation-delay:' + (-k * 1.3) + 's" x="' + Math.round(vx - 4 + k * 2) + '" y="' + (ALT - 60) + '" width="6" height="5"/>';
      }
      s += relevo(x0, x1, function (x) { return 14 + 4 * Math.sin(x / 17); }, 'mundo__perto');
      var brasas = '';
      for (var b = 0; b < 16; b++) {
        brasas += '<rect class="mundo__brasa" style="animation-delay:' + (-(b * .9) % 5).toFixed(1) + 's" x="' + Math.round(x0 + (b * 61 % (x1 - x0))) + '" y="' + (ALT - 6) + '" width="1" height="1"/>';
      }
      s += '<g>' + brasas + '</g>';
    }
    // nuvens passando
    [[-20, 8, 0], [L * .4, 3, -20], [L * .75, 12, -40]].forEach(function (n, i) {
      s += '<g class="mundo__nuvem" style="animation-delay:' + n[2] + 's">' + Pixel.retangulos(NUVEM, { W: 'currentColor' }, { x: Math.round(n[0]), y: n[1] }).svg + '</g>';
    });
    // passarinhos (floresta e deserto)
    if (tema.id === 'floresta' || tema.id === 'deserto') {
      s += '<g class="mundo__passaros">' + Pixel.retangulos(PASSARO, { P: 'currentColor' }, { x: Math.round(L * .3), y: 10 }).svg +
        Pixel.retangulos(PASSARO, { P: 'currentColor' }, { x: Math.round(L * .3) + 7, y: 13 }).svg + '</g>';
    }
    // mar de nuvens embaixo das ilhas
    s += relevo(x0, x1, function (x) { return 6 + 4 * Math.abs(Math.sin(x / 7)) + 1.5 * Math.abs(Math.sin(x / 3.1 + 1)); }, 'mundo__mar');
    return '<g shape-rendering="crispEdges">' + s + '</g>';
  }

  // ---------- peças do mapa ----------
  function estrelas(n, cx, y) {
    var s = '';
    for (var i = 0; i < 3; i++) {
      var cor = i < n ? { Y: '#ffc928' } : { Y: '#d5d7de' };
      s += Pixel.retangulos(ESTRELA, cor, { contorno: true, x: cx - 13.5 + i * 9, y: y - (i === 1 ? 2.5 : 0) }).svg;
    }
    return '<g class="mundo__estrelas" shape-rendering="crispEdges">' + s + '</g>';
  }
  function plaquinha(texto, cx, y, classe, largura) {
    var w = largura || Math.max(12, texto.length * 2.3 + 6);
    return '<g class="mundo__etiqueta ' + (classe || '') + '"><rect x="' + (cx - w / 2) + '" y="' + y + '" width="' + w + '" height="6" rx="3"/>' +
      '<text x="' + cx + '" y="' + (y + 3.2) + '">' + texto + '</text></g>';
  }
  function cadeado(cx, cy) {
    return '<g class="mundo__placa mundo__placa--bloqueada"><circle cx="' + cx + '" cy="' + cy + '" r="4.2"/>' +
      '<path class="mundo__cadeado-arco" d="M' + (cx - 1.3) + ' ' + (cy - .2) + 'v-1.2a1.3 1.3 0 0 1 2.6 0v1.2"/>' +
      '<rect class="mundo__cadeado" x="' + (cx - 2) + '" y="' + (cy - .3) + '" width="4" height="3" rx=".5"/></g>';
  }
  // seu personagem (o mesmo do Perfil) em pé na ilha atual
  function heroi(x, y) {
    var av = window.Contas && Contas.perfil ? Contas.perfil().avatar : null;
    var tam = 13;
    if (av && av.foto) {
      var id = 'mundo-foto-' + (++contador);
      return '<g class="mundo__heroi"><clipPath id="' + id + '"><circle cx="' + (x + tam / 2) + '" cy="' + (y + tam / 2) + '" r="' + (tam / 2) + '"/></clipPath>' +
        '<circle cx="' + (x + tam / 2) + '" cy="' + (y + tam / 2) + '" r="' + (tam / 2 + .8) + '" fill="#1d1b26"/>' +
        '<image href="' + av.foto + '" x="' + x + '" y="' + y + '" width="' + tam + '" height="' + tam + '" clip-path="url(#' + id + ')"/></g>';
    }
    var desenho = window.Personagens ? Personagens.svg(av && av.pixel) : '';
    desenho = desenho.replace(/^<svg class="[^"]*"/, '<svg x="' + x + '" y="' + y + '" width="' + tam + '" height="' + tam + '"');
    return '<g class="mundo__heroi">' + desenho + '</g>';
  }

  // ---------- mapa completo de um módulo ----------
  //   modulo: item do Curso.CURSO   licoes: [{ id, nome, estado, link }]
  //   opcoes: { titulo: false (esconde o nome do mundo), linkPremio, premio, hud: false }
  function mapa(modulo, licoes, opcoes) {
    opcoes = opcoes || {};
    var tema = TEMAS[(modulo.id - 1) % TEMAS.length];
    var total = licoes.length + 1;
    var L = MARGEM * 2 + (total - 1) * PASSO + 24;
    var pos = function (i) { return { x: MARGEM + i * PASSO, y: i % 2 ? 42 : 30 }; };   // zigue-zague
    var nota = function (l) { return window.Curso && Curso.estrelas ? Curso.estrelas(l.id) : (l.estado === 'feita' ? 1 : 0); };
    var feitoModulo = licoes.every(function (l) { return l.estado === 'feita'; });
    var itens = licoes.concat([{ bau: true, estado: feitoModulo ? 'bauAberto' : 'bau', nome: opcoes.premio || 'Prêmio do mundo', link: opcoes.linkPremio }]);

    var svg = cenario(tema, L);

    // trilha entre as ilhas: dourada até onde você já chegou, tracejada depois
    for (var k = 1; k < total; k++) {
      var a = pos(k - 1), p = pos(k);
      var d = 'M' + (a.x + 20) + ' ' + (a.y + 12) + ' Q' + (a.x + 12 + PASSO / 2) + ' ' + (Math.max(a.y, p.y) + 14) + ' ' + (p.x + 4) + ' ' + (p.y + 12);
      var andou = licoes[k - 1].estado === 'feita';
      svg += '<path d="' + d + '" class="mundo__trilha-fundo"/><path d="' + d + '" class="mundo__caminho' + (andou ? ' mundo__caminho--feito' : '') + '"/>';
    }

    var estrelasFeitas = 0;
    itens.forEach(function (l, i) {
      var p = pos(i), cx = p.x + 12;
      var estadoIlha = l.bau ? l.estado : l.estado;
      var cores = Object.assign({}, l.estado === 'bloqueada' ? Object.assign({}, tema, PEDRA) : tema, BAU);
      var corpo = '<g shape-rendering="crispEdges">' + Pixel.retangulos(ilha(tema, estadoIlha, i), cores, { contorno: true, x: p.x, y: p.y }).svg + '</g>';
      var extra = '', classe = 'mundo__ilha mundo__ilha--' + (l.bau ? 'bau' : l.estado);
      var nomeCurto = l.bau ? (feitoModulo ? 'Prêmio aberto!' : 'Prêmio') : l.nome;

      if (l.bau) {
        if (feitoModulo) {
          extra += '<g class="mundo__brilhos"><rect x="' + (cx - 9) + '" y="' + (p.y - 1) + '" width="1" height="3"/><rect x="' + (cx - 10) + '" y="' + p.y + '" width="3" height="1"/>' +
            '<rect x="' + (cx + 8) + '" y="' + (p.y + 1) + '" width="1" height="3"/><rect x="' + (cx + 7) + '" y="' + (p.y + 2) + '" width="3" height="1"/></g>';
        } else {
          extra += cadeado(cx, p.y - 2);
        }
      } else if (l.estado === 'feita') {
        var n = nota(l);
        estrelasFeitas += n;
        extra += estrelas(n, cx, p.y - 8);
      } else if (l.estado === 'atual') {
        extra += '<ellipse class="mundo__aura" cx="' + cx + '" cy="' + (p.y + 9) + '" rx="12" ry="3"/>';
        extra += heroi(cx - 6.5, p.y - 5);
        extra += '<g class="mundo__jogar">' + plaquinha('▶ JOGAR', cx, p.y - 13, 'mundo__etiqueta--jogar', 21) + '</g>';
      } else {
        extra += cadeado(cx, p.y + 2);
      }
      // etiqueta com o número e o nome embaixo da ilha
      var rotulo = '<text class="mundo__num" x="' + cx + '" y="' + (p.y + 23.5) + '">' + (l.bau ? '🏆' : (l.estado === 'feita' ? '✓ ' : '') + l.id) + '</text>' +
        '<text class="mundo__nome-licao" x="' + cx + '" y="' + (p.y + 27.6) + '">' + nomeCurto + '</text>';
      var titulo = '<title>' + (l.bau ? '🏆 ' + l.nome + (feitoModulo ? ' (conquistado!)' : ' (termine todas as lições)') : l.id + ' ' + l.nome + (l.estado === 'bloqueada' ? ' (bloqueada)' : l.estado === 'feita' ? ' (concluída)' : ' (clique para jogar)')) + '</title>';
      var grupo = '<g class="' + classe + '">' + titulo + '<g class="mundo__flutua" style="animation-delay:' + (-i * .45) + 's">' + corpo + extra + '</g>' + rotulo + '</g>';
      svg += l.link && l.estado !== 'bloqueada' && !(l.bau && !feitoModulo)
        ? '<a href="' + l.link + '" aria-label="' + (l.bau ? l.nome : 'Lição ' + l.id + ' ' + l.nome) + '">' + grupo + '</a>' : grupo;
    });

    // placar do mundo (estrelas e ilhas)
    var feitas = licoes.filter(function (l) { return l.estado === 'feita'; }).length;
    var hud = opcoes.hud === false ? '' :
      '<div class="mundo__hud">' +
        (opcoes.titulo === false ? '' : '<span class="mundo__chip mundo__chip--nome">Mundo ' + modulo.id + ' · ' + tema.nome + '</span>') +
        '<span class="mundo__chip" title="Estrelas ganhas neste mundo">⭐ ' + estrelasFeitas + ' / ' + licoes.length * 3 + '</span>' +
        '<span class="mundo__chip" title="Ilhas concluídas">🏝️ ' + feitas + ' / ' + licoes.length + '</span>' +
        (feitoModulo ? '<span class="mundo__chip mundo__chip--ok">🏆 Mundo completo!</span>' : '') +
      '</div>';

    return '<div class="mundo mundo--' + tema.id + (feitoModulo ? ' mundo--completo' : '') + '">' + hud +
      '<div class="mundo__rolagem"><svg class="mundo__svg" viewBox="0 0 ' + L + ' ' + ALT + '" style="width:min(100%, ' + total * 150 + 'px);min-width:' + total * 104 + 'px" role="img" aria-label="Mapa do mundo ' + modulo.id + '">' + svg + '</svg></div></div>';
  }

  window.Mundos = { mapa: mapa, TEMAS: TEMAS };
})();
