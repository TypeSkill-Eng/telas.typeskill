// =========================================================
// TypeSkill — certificados.js (tela "Meus Certificados")
// 1) DADOS: um certificado por módulo das Missões + o do curso completo,
//    montados com o progresso real da conta (curso.js) e o nome do Perfil
// 2) Desenho do certificado (HTML + pixel art) a partir dos dados
// 3) Galeria, busca e ordenação (liberados + os que faltam, com cadeado)
// 4) Janela do certificado: visualizar, baixar PDF e compartilhar
// 5) Movimentos: cards entrando, inclinação e faíscas
// O certificado libera quando TODAS as lições do módulo são concluídas.
// =========================================================
(function () {
  'use strict';

  var $ = function (seletor, raiz) { return (raiz || document).querySelector(seletor); };
  var reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.classList.contains('sem-animacoes');

  function escapar(texto) {
    return String(texto).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  var MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  // data (milissegundos) -> "28 de Maio de 2026"
  function formatarData(ms) {
    var d = new Date(ms);
    return String(d.getDate()).padStart(2, '0') + ' de ' + MESES[d.getMonth()] + ' de ' + d.getFullYear();
  }
  // data -> "28/05/2026"
  function dataCurta(ms) { return new Date(ms).toLocaleDateString('pt-BR'); }
  // tempo praticado -> "1h 20min" ou "35 min"
  function formatarTempo(ms) {
    var min = Math.max(1, Math.round(ms / 60000));
    var h = Math.floor(min / 60);
    return h ? h + 'h' + (min % 60 ? ' ' + (min % 60) + 'min' : '') : min + ' min';
  }
  // código fixo para a mesma conta + certificado
  function hash(texto) {
    var h = 2166136261;
    for (var i = 0; i < texto.length; i++) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
  }

  /* ------------------------------------------------------
     1) DADOS
     ------------------------------------------------------ */
  var perfil = Contas.perfil();
  var ALUNO = perfil.nome || perfil.usuario;
  var conta = perfil.email || perfil.usuario;
  var dadosCurso = Curso.dados();

  function montar(licoes, base) {
    var reg = licoes.map(function (l) { return dadosCurso[l.id] || {}; });
    var feitas = reg.filter(function (r) { return r.concluida; });
    var datas = feitas.map(function (r) { return r.concluidaEm || 0; }).filter(Boolean);
    var estrelas = licoes.reduce(function (s, l) { return s + (Curso.estrelas ? Curso.estrelas(l.id) : 0); }, 0);
    var c = Object.assign({}, base, {
      feitas: feitas.length,
      total: licoes.length,
      ok: feitas.length === licoes.length,
      progresso: Math.round(feitas.length / licoes.length * 100),
      fim: datas.length ? Math.max.apply(null, datas) : null,
      primeira: datas.length ? Math.min.apply(null, datas) : null,
      tempoMs: reg.reduce(function (s, r) { return s + (r.tempoMs || 0); }, 0),
      ppm: reg.reduce(function (m, r) { return Math.max(m, r.melhorPpm || 0); }, 0),
      precisao: reg.reduce(function (m, r) { return Math.max(m, r.melhorPrecisao || 0); }, 0),
      estrelas: estrelas,
      estrelasMax: licoes.length * 3
    });
    c.aproveitamento = c.estrelas >= c.estrelasMax * .8 ? 'Aprovado com Distinção' : 'Aprovado';
    return c;
  }

  var certificados = Curso.CURSO.map(function (m) {
    return montar(m.licoes, {
      id: 'm' + m.id, ordem: m.id,
      curso: 'Módulo ' + m.id + ' · ' + m.nome,
      trilha: m.nome, desc: m.descricao,
      texto: 'completou com êxito todas as ' + m.licoes.length + ' lições e desafios práticos do módulo ' + m.nome +
        ', atingindo os critérios de velocidade e precisão exigidos pela plataforma TypeSkill.'
    });
  });
  // início de cada módulo = quando o anterior terminou (o 1º: quando começou o curso)
  certificados.forEach(function (c, i) {
    var antes = i === 0 ? dadosCurso.inicio : certificados[i - 1].fim;
    c.inicio = antes && c.primeira ? Math.min(antes, c.primeira) : (c.primeira || antes || c.fim);
  });
  var final = montar(Curso.TODAS, {
    id: 'final', ordem: 99, final: true,
    curso: 'Curso Completo de Digitação',
    trilha: 'Letras, Palavras, Frases e Textos', desc: 'Todos os módulos do curso.',
    texto: 'completou com êxito todas as ' + Curso.TODAS.length + ' lições dos módulos Letras, Palavras, Frases e Textos, ' +
      'atingindo os critérios de velocidade e precisão exigidos pela plataforma TypeSkill.'
  });
  final.inicio = dadosCurso.inicio && final.primeira ? Math.min(dadosCurso.inicio, final.primeira) : final.primeira;
  certificados.push(final);
  certificados.forEach(function (c) {
    if (c.ok) c.numero = 'TSK-' + new Date(c.fim).toLocaleDateString('sv') + '-' + hash(conta + '|' + c.id);
  });

  var liberados = certificados.filter(function (c) { return c.ok; });
  $('#cert-total').textContent = liberados.length + ' de ' + certificados.length;
  $('#cert-nome').textContent = ALUNO;
  $('#cert-aviso-nome').hidden = !!perfil.nome;

  /* ------------------------------------------------------
     2) O DESENHO DO CERTIFICADO
     O mesmo desenho vale para a galeria (pequeno), a janela (médio),
     a tela cheia (grande) e a impressão (A4 deitada).
     Enfeites em pixel art (pixel.js), no mesmo estilo dos mundos.
     ------------------------------------------------------ */
  // Desenhos já com o contorno escuro (#). Cada letra é uma cor (paletas abaixo).
  var SPRITE_ARVORE = [
    '....................................',
    '....................................',
    '................#####...............',
    '..............##LLLLL##.............',
    '.............#LLLLLLLLL#............',
    '............#LLLLLLLTTTT#...........',
    '...........#LLLLLLTLTTTTT#..........',
    '...........#LLLLLTTTTTLTT#..........',
    '..........#LLLLTLTTTTTTTTL#.........',
    '.........#LLLTTTTTTLTTTTTtt#........',
    '........#LLTTLTTTTTTTTLtTttt#.......',
    '........#TTTTTTTLTTTTttttttT#.......',
    '.......#TTLTTTTTTTTLtttTttttu#......',
    '........#TTTTLTTTTtTttttttuu#.......',
    '........#TTTTTTTttttttTtuuuu#.......',
    '.........#LTTTttttTtttuuuuu#........',
    '..........#TttTttwwWuuuuuu#.........',
    '...........##ttttwwWuuuu##..........',
    '.............####wwW####............',
    '...##############wwW#############...',
    '..#LGGGGLGGGGLGGGwwWGGGLGGGGLGGGG#..',
    '.#GGGGgGGGGgGGGGwwwWWgGGGGgGGGGgGG#.',
    '.#gghggghggghggghggghggghggghggghg#.',
    '.#DDhDDhDDhDDhDDhDDhDDhDDhDDhDDhDD#.',
    '..#ddDDDDSdDDDDdDDDDDdDDDDdDDDDee#..',
    '...#dddDDDDDdDDDDdDDDDDdDDDDdDee#...',
    '....#dDDddsSDdddDDDdddDDdddDDDe#....',
    '.....#ddDDssDDDDdDDDDdDDDDSdee#.....',
    '......#ddDDDdDDDDSdDDDsSDDDee#......',
    '.......#dddDDDdddDDdddssDdee#.......',
    '........#dddDDDsSDDDDDdDDee#........',
    '.........##dDdDssDdDDDDDer#.........',
    '...........#ddeeedddeeee#r#.........',
    '............#dddeeeddee#.#..........',
    '............#r#dddeee##.............',
    '............#r##ddeer#..............',
    '.............#..#####...............',
    '....................................'
  ];
  var SPRITE_BAU = [
    '....................................',
    '....................................',
    '....................................',
    '....................................',
    '....................................',
    '....................................',
    '...............######...............',
    '............###yYoyYY###............',
    '...........#oYyYYyYYoYYy#...........',
    '..........#YYyYoyYYyYYyoY#..........',
    '.........#oYyYYyYYoYYyYYyY#.........',
    '.........#YyYoyYYyYYyoYyYY#.........',
    '.........#kkkkkkkkkkkkkkkk#.........',
    '.........#kjoMjojjojjoMjok#.........',
    '.........#kKKmKKyyyyKKmKKk#.........',
    '.........#kKKmKKyYYyKKmKKk#.........',
    '.........#kkkmkkykoykkmkkk#.........',
    '.........#kKKmKKykYyKKmKKk#.........',
    '.........#kKKmKKyyyyKKmKKk#.........',
    '...#######kKKmKKKKKKKKmKKk#######...',
    '..#LGGGGLGkKKmKKKKKKKKmKKkGGLGGGG#..',
    '.#GGGGgGGGkkkmkkkkkkkkmkkkgGGGGgGG#.',
    '.#gghggghggghggghggghggghggghggghg#.',
    '.#DDhDDhDDhDDhDDhDDhDDhDDhDDhDDhDD#.',
    '..#ddDDDDSdDDDDdDDDDDdDDDDdDDDDee#..',
    '...#dddDDDDDdDDDDdDDDDDdDDDDdDee#...',
    '....#dDDddsSDdddDDDdddDDdddDDDe#....',
    '.....#ddDDssDDDDdDDDDdDDDDSdee#.....',
    '......#ddDDDdDDDDSdDDDsSDDDee#......',
    '.......#dddDDDdddDDdddssDdee#.......',
    '........#dddDDDsSDDDDDdDDee#........',
    '.........##dDdDssDdDDDDDer#.........',
    '...........#ddeeedddeeee#r#.........',
    '............#dddeeeddee#.#..........',
    '............#r#dddeee##.............',
    '............#r##ddeer#..............',
    '.............#..#####...............',
    '....................................'
  ];
  var SPRITE_FITA = [
    '..##############..',
    '.#oooooooooooooo#.',
    '.#pppppppppppppp#.',
    '.#olOOOOOOOOOOpo#.',
    '.#olOOlOOOOOOOpo#.',
    '.#olOlOOOOOOOOpo#.',
    '.#olOOOOOOOOOOpo#.',
    '.#olOOOOOOOOOOpo#.',
    '.#olOOyyyyyyOOpo#.',
    '.#olOyZZZZZyyOpo#.',
    '.#olyZZZyZYYyypo#.',
    '.#olyZZyyyYYYypo#.',
    '.#oyyyyyyyyyYyyo#.',
    '.#oyyZyyyyyYYyyo#.',
    '.#oyyZYyyyYYYyyo#.',
    '.#olyYyyYyyYYypo#.',
    '.#olyyYYYYYYyypo#.',
    '.#olOyyYYYYyyOpo#.',
    '.#olOOyyyyyyOOpo#.',
    '.#olOlOOOOOOOOpo#.',
    '.#olOOOOOOOOOOpo#.',
    '.#olOOOOOOOOOOpo#.',
    '.#olOOOOOOOOOOpo#.',
    '.#olOOOOOOOOOOpo#.',
    '.#olOOOOOOOOOOpo#.',
    '.#olOOlOOOOOOOpo#.',
    '.#olOlOOOOOOOOpo#.',
    '.#olOOOOOOOOOOpo#.',
    '.#olOOOOOOOOOOpo#.',
    '.#olOOOO##OOOOpo#.',
    '.#olOOO#..#OOOpo#.',
    '.#olOO#....#OOpo#.',
    '.#olO#......#Opo#.',
    '.#ol#........#po#.',
    '..##..........##..',
    '..................'
  ];
  var SPRITE_MEDALHA = [
    '...#####......#####...',
    '..#bBbBb#....#RqRqR#..',
    '...#BbBb#....#RqRq#...',
    '...#BbBbB#..#qRqRq#...',
    '....#bBbBb##RqRqR#....',
    '....#bBbBb##RqRqR#....',
    '.....#BbBbBqRqRq#.....',
    '.....#BbBbBqRqRq#.....',
    '......#bBbRqRqR#......',
    '.......#BbRqRq#.......',
    '......##yyyyyy##......',
    '.....#yyyYYYYyyy#.....',
    '....#yyWYooooYYyy#....',
    '...#yyWooooooooYyy#...',
    '...#yYWoooyooooYYy#...',
    '..#yyYoooyyyooYYYyy#..',
    '..#yYoyyyyyyyyyYYYy#..',
    '..#yYooyyyyyyyYYYYy#..',
    '..#yYoooyyyyyYYYYYy#..',
    '..#yYooYyyYyyYYYYYy#..',
    '..#yyYYyyYYYyyYYYyy#..',
    '...#yYYYYYYYYYYYYy#...',
    '...#yyYYYYYYYYYYyy#...',
    '....#yyYYYYYYYYyy#....',
    '.....#yyyYYYYyyy#.....',
    '......##yyyyyy##......',
    '........######........',
    '......................'
  ];
  var SPRITE_ESTRELA = [
    '.....#.....',
    '....#Y#....',
    '...#YYY#...',
    '.###YZY###.',
    '#YYYYZYYYY#',
    '.#YYYZZYy#.',
    '..#YYZYy#..',
    '.#YYYyYYy#.',
    '.#YYy#yYy#.',
    '.#Yy#.#yy#.',
    '..##...##..'
  ];
  // grama, terra, pedras e raízes da ilha
  var COR_ILHA = { G: '#9be86a', g: '#5cc23e', h: '#3d9a2e', L: '#c8f59a', D: '#b9773f', d: '#93582f', e: '#6b3d22', S: '#d6d6e0', s: '#9c9cad', r: '#5a3a22' };
  // folhas (3 tons + brilho) e tronco
  var COR_ARVORE = Object.assign({}, COR_ILHA, { L: '#8fe46a', T: '#43b34d', t: '#2c8540', u: '#1d5e2f', w: '#8a5a33', W: '#63401f' });
  // baú (madeira, ferro) e ouro
  var COR_OURO = { Y: '#ffcf33', y: '#d99400', o: '#fff2a8', Z: '#fff6c8', W: '#ffffff' };
  var COR_BAU = Object.assign({}, COR_ILHA, COR_OURO, { K: '#c9802f', k: '#8a4d1a', j: '#e8a352', m: '#5d6273', M: '#b4b9c9' });
  // fita laranja e medalha (fitas azul e vermelha)
  var COR_FITA = Object.assign({}, COR_OURO, { O: '#ff6a1a', p: '#e65300', l: '#ffa35c' });
  var COR_MEDALHA = Object.assign({}, COR_OURO, { B: '#3b82f6', b: '#2a5fc0', R: '#e5484d', q: '#b8343a' });
  var arte = {
    ilhaArvore: Pixel.svg(SPRITE_ARVORE, COR_ARVORE),
    ilhaBau: Pixel.svg(SPRITE_BAU, COR_BAU),
    fita: Pixel.svg(SPRITE_FITA, COR_FITA),
    medalha: Pixel.svg(SPRITE_MEDALHA, COR_MEDALHA),
    estrela: Pixel.svg(SPRITE_ESTRELA, COR_OURO)
  };
  // selo redondo (roseta) ao lado da data
  var roseta = (function () {
    var pts = [];
    for (var i = 0; i < 32; i++) {
      var r = i % 2 ? 44 : 50, a = Math.PI * 2 * i / 32;
      pts.push((50 + r * Math.cos(a)).toFixed(1) + ',' + (50 + r * Math.sin(a)).toFixed(1));
    }
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="' + pts.join(' ') + '" fill="#ff5a00"/>' +
      '<circle cx="50" cy="50" r="36" fill="#fff"/><circle cx="50" cy="50" r="31" fill="none" stroke="#ffb27d" stroke-width="2"/>' +
      '<path d="M50 30l5.9 12 13.1 1.9-9.5 9.2 2.3 13L50 60l-11.8 6.1 2.3-13-9.5-9.2 13.1-1.9z" fill="#ffc928" stroke="#e08a00" stroke-width="1.5"/></svg>';
  })();

  var ICONES = {
    relogio: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    calendario: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    grafico: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/></svg>'
  };
  var MARCA = '<span class="cert__marca"><b>T</b>ypeSkill</span>';

  function desenharCertificado(c) {
    var periodo = c.inicio && c.fim ? formatarData(c.inicio) + '<br>a ' + formatarData(c.fim) : '—';
    return (
      '<div class="cert-wrap"><div class="cert">' +
        '<div class="cert__borda"></div>' +
        '<span class="cert__deco cert__fita">' + arte.fita + '</span>' +
        '<img class="cert__deco cert__trofeu" src="../public/img/trofeu.png" alt="">' +
        '<span class="cert__deco cert__selo">' + arte.medalha + '</span>' +
        '<span class="cert__deco cert__bau">' + arte.ilhaBau + '</span>' +
        '<span class="cert__deco cert__arvore">' + arte.ilhaArvore + '</span>' +
        '<div class="cert__miolo">' +
          '<div class="cert__logo">' + MARCA + '</div>' +
          '<div class="cert__titulo">CERTIFICADO</div>' +
          '<div class="cert__titulo-2">DE CONCLUSÃO</div>' +
          '<div class="cert__certificamos">Certificamos que</div>' +
          '<div class="cert__nome">' + escapar(ALUNO) + '</div>' +
          '<div class="cert__divisor"><span>★</span></div>' +
          '<div class="cert__concluiu">concluiu com sucesso o ' + (c.final ? 'curso' : 'módulo') + '</div>' +
          '<div class="cert__curso">' + escapar(c.curso) + '</div>' +
          '<p class="cert__texto">' + escapar(c.texto) + '</p>' +
          '<div class="cert__info">' +
            '<div>' + ICONES.relogio + '<small>Tempo de prática</small><b>' + (c.tempoMs ? formatarTempo(c.tempoMs) : '—') + '</b></div>' +
            '<div>' + ICONES.calendario + '<small>Período de realização</small><b>' + periodo + '</b></div>' +
            '<div>' + ICONES.grafico + '<small>Aproveitamento geral</small><b>' + escapar(c.aproveitamento).replace(' com ', ' com<br>') + '</b></div>' +
          '</div>' +
          '<div class="cert__rodape">' +
            '<div class="cert__assina"><div class="cert__logo cert__logo--p">' + MARCA + '</div><i>EQUIPE TYPESKILL</i><span>PLATAFORMA GAMIFICADA<br>DE APRENDIZADO</span></div>' +
            '<div class="cert__valida"><span class="cert__roseta">' + roseta + '</span><p><b>DATA DE CONCLUSÃO</b>' + (c.fim ? formatarData(c.fim) : '—') + '<br><b>CERTIFICAÇÃO Nº</b>' + escapar(c.numero || '—') + '</p></div>' +
            '<div class="cert__estrelas"><span class="cert__estrela">' + arte.estrela + '</span><b>' + c.estrelas + ' / ' + c.estrelasMax + '</b>ESTRELAS</div>' +
          '</div>' +
        '</div>' +
      '</div></div>'
    );
  }

  /* ------------------------------------------------------
     3) GALERIA, BUSCA E ORDENAÇÃO
     ------------------------------------------------------ */
  var galeria = $('#galeria');
  var vazio = $('#vazio');
  var campoBusca = $('#busca');
  var campoOrdem = $('#ordem');

  function criarCartao(c, indice) {
    var li = document.createElement('li');
    li.innerHTML =
      '<button type="button" class="cartao-t cert-card' + (c.final ? ' cert-card--final' : '') + '" style="--i:' + indice + '" data-id="' + c.id + '" aria-label="Abrir certificado: ' + escapar(c.curso) + '">' +
        '<div class="cert-card__previa">' + desenharCertificado(c) +
          '<span class="cert-card__ver">👁 Ver opções</span></div>' +
        '<h3>' + escapar(c.curso) + '</h3>' +
        '<div class="cert-card__meta">' +
          '<span>📅 ' + formatarData(c.fim) + '</span>' +
          '<span>⏱ ' + formatarTempo(c.tempoMs) + '</span>' +
          '<span>⭐ ' + c.estrelas + '/' + c.estrelasMax + '</span>' +
        '</div>' +
        '<span class="selo-nota">' + escapar(c.aproveitamento) + '</span>' +
      '</button>';
    return li;
  }

  function criarCartaoBloqueado(c, indice) {
    var li = document.createElement('li');
    li.innerHTML =
      '<div class="cartao-t cert-card cert-card--bloqueado" style="--i:' + indice + '">' +
        '<div class="cert-card__previa">' + desenharCertificado(Object.assign({}, c, { numero: '—' })) + '<span class="bloqueado__cadeado" aria-hidden="true">🔒</span></div>' +
        '<h3>' + escapar(c.curso) + '</h3>' +
        '<div class="bloqueado__barra">' +
          '<div class="bar-c" role="progressbar" aria-label="Progresso do certificado ' + escapar(c.curso) + '" aria-valuenow="' + c.progresso + '" aria-valuemin="0" aria-valuemax="100"><span style="width:' + c.progresso + '%"></span></div>' +
          '<span>' + c.feitas + '/' + c.total + ' lições</span>' +
        '</div>' +
        '<span class="cert-card__meta">' + (c.final ? 'Conclua todos os módulos para liberar.' : 'Conclua todas as lições do módulo para liberar.') + '</span>' +
        '<a class="cert-card__ir" href="missoes.html">Ir para as missões →</a>' +
      '</div>';
    return li;
  }

  function listaFiltrada() {
    var termo = campoBusca.value.trim().toLowerCase();
    var lista = certificados.filter(function (c) { return (c.curso + ' ' + c.trilha).toLowerCase().indexOf(termo) >= 0; });
    var ordem = campoOrdem.value;
    var data = function (c) { return c.ok ? c.fim : Infinity; };   // os bloqueados ficam no fim
    if (ordem === 'modulo') lista.sort(function (a, b) { return a.ordem - b.ordem; });
    if (ordem === 'recentes') lista.sort(function (a, b) { return (b.ok - a.ok) || (b.fim || 0) - (a.fim || 0) || a.ordem - b.ordem; });
    if (ordem === 'antigos') lista.sort(function (a, b) { return data(a) - data(b) || a.ordem - b.ordem; });
    if (ordem === 'nome') lista.sort(function (a, b) { return a.curso.localeCompare(b.curso, 'pt-BR'); });
    return lista;
  }

  function desenharGaleria() {
    var lista = listaFiltrada();
    galeria.innerHTML = '';
    lista.forEach(function (c, i) { galeria.appendChild(c.ok ? criarCartao(c, i) : criarCartaoBloqueado(c, i)); });
    vazio.hidden = lista.length > 0;
    ligarInclinacao();
  }
  campoBusca.addEventListener('input', desenharGaleria);
  campoOrdem.addEventListener('change', desenharGaleria);

  /* ------------------------------------------------------
     4) JANELA DO CERTIFICADO
     ------------------------------------------------------ */
  var modal = $('#modal');
  var visualizador = $('#visualizador');
  var painelCompartilhar = $('#painel-compartilhar');
  var botaoCompartilhar = $('#acao-compartilhar');
  var atual = null;     // certificado aberto
  var origem = null;    // botão que abriu a janela (para devolver o foco)

  galeria.addEventListener('click', function (e) {
    var botao = e.target.closest('button.cert-card');
    if (!botao) return;
    var c = certificados.find(function (x) { return x.id === botao.dataset.id; });
    if (c && c.ok) abrir(c, botao, e);
  });

  function abrir(c, botao, evento) {
    atual = c;
    origem = botao;
    $('#modal-titulo').textContent = c.curso;
    $('#modal-sub').textContent = 'Concluído em ' + formatarData(c.fim) + ' · Nº ' + c.numero;
    $('#modal-previa').innerHTML = desenharCertificado(c);
    $('#modal-dados').innerHTML =
      '<li>⏱ <b>Tempo de prática:</b> ' + formatarTempo(c.tempoMs) + '</li>' +
      '<li>📅 <b>Período:</b> ' + dataCurta(c.inicio) + ' a ' + dataCurta(c.fim) + '</li>' +
      '<li>⚡ <b>Melhor velocidade:</b> ' + c.ppm + ' PPM</li>' +
      '<li>🎯 <b>Melhor precisão:</b> ' + c.precisao + '%</li>' +
      '<li>⭐ <b>' + c.estrelas + ' / ' + c.estrelasMax + ' estrelas</b></li>' +
      '<li>🏅 <b>' + escapar(c.aproveitamento) + '</b></li>';
    painelCompartilhar.hidden = true;
    botaoCompartilhar.setAttribute('aria-expanded', 'false');
    modal.showModal();
    faiscas(evento);
  }

  // fechar: botão X, clique fora da janela e Esc (o Esc já é do navegador)
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-fechar]')) {
      var janela = e.target.closest('dialog');
      if (janela) janela.close();
    }
  });
  [modal, visualizador].forEach(function (d) {
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
  });
  modal.addEventListener('close', function () { if (origem) origem.focus(); });

  // --- Visualizar (tela cheia) ---
  $('#acao-ver').addEventListener('click', function () {
    $('#visualizador-previa').innerHTML = desenharCertificado(atual);
    visualizador.showModal();
  });

  // --- Baixar PDF: abre a impressão do navegador, onde basta escolher "Salvar como PDF" ---
  $('#acao-baixar').addEventListener('click', function () {
    $('#area-impressao').innerHTML = desenharCertificado(atual);
    var tituloAntigo = document.title;
    document.title = 'Certificado TypeSkill - ' + atual.curso;   // vira o nome sugerido do arquivo
    var volta = function () { document.title = tituloAntigo; window.removeEventListener('afterprint', volta); };
    window.addEventListener('afterprint', volta);
    var imgs = Array.prototype.slice.call(document.querySelectorAll('#area-impressao img'));
    Promise.all(imgs.map(function (i) { return i.complete ? 1 : new Promise(function (r) { i.onload = i.onerror = r; }); }))
      .then(function () { window.print(); aviso('Escolha “Salvar como PDF” para baixar.'); });
  });

  // --- Compartilhar ---
  function dadosCompartilhar() {
    var site = /^https?:/.test(location.protocol) ? location.origin : '';
    return {
      title: 'Certificado TypeSkill — ' + atual.curso,
      text: 'Concluí o ' + (atual.final ? '' : 'módulo ') + atual.curso + ' do curso de digitação TypeSkill! 🏆 Certificado nº ' + atual.numero,
      url: site
    };
  }
  botaoCompartilhar.addEventListener('click', function () {
    var d = dadosCompartilhar();
    // celular: abre o menu de compartilhar do próprio aparelho
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      navigator.share(d.url ? d : { title: d.title, text: d.text }).catch(function () {});
      return;
    }
    var abrirPainel = painelCompartilhar.hidden;
    painelCompartilhar.hidden = !abrirPainel;
    botaoCompartilhar.setAttribute('aria-expanded', String(abrirPainel));
  });
  painelCompartilhar.addEventListener('click', function (e) {
    var botao = e.target.closest('button[data-canal]');
    if (!botao) return;
    var d = dadosCompartilhar();
    var completo = d.text + (d.url ? ' ' + d.url : '');
    var texto = encodeURIComponent(completo);
    switch (botao.dataset.canal) {
      case 'copiar':
        (navigator.clipboard ? navigator.clipboard.writeText(completo) : Promise.reject())
          .then(function () { aviso('Texto copiado!'); })
          .catch(function () { window.prompt('Copie o texto:', completo); });
        break;
      case 'whatsapp':
        window.open('https://wa.me/?text=' + texto, '_blank', 'noopener');
        break;
      case 'linkedin':
        window.open('https://www.linkedin.com/feed/?shareActive=true&text=' + texto, '_blank', 'noopener');
        break;
      case 'email':
        window.location.href = 'mailto:?subject=' + encodeURIComponent(d.title) + '&body=' + texto;
        break;
    }
  });

  /* ------------------------------------------------------
     5) MOVIMENTOS
     ------------------------------------------------------ */
  var tempoAviso;
  function aviso(texto) {
    var el = $('#aviso');
    el.textContent = texto;
    el.classList.add('is-visivel');
    clearTimeout(tempoAviso);
    tempoAviso = setTimeout(function () { el.classList.remove('is-visivel'); }, 2600);
  }

  // faíscas saindo do ponto do clique
  function faiscas(evento) {
    if (reduzMovimento) return;
    var x = evento && evento.clientX ? evento.clientX : window.innerWidth / 2;
    var y = evento && evento.clientY ? evento.clientY : window.innerHeight / 2;
    var cores = ['#ff5a00', '#ffb347', '#ffd23f', '#2ccfc2', '#7c5cf0'];
    for (var i = 0; i < 16; i++) {
      var f = document.createElement('i');
      var angulo = (Math.PI * 2 * i) / 16 + Math.random() * 0.4;
      var dist = 70 + Math.random() * 90;
      f.className = 'faisca';
      f.style.left = x + 'px';
      f.style.top = y + 'px';
      f.style.setProperty('--dx', Math.cos(angulo) * dist + 'px');
      f.style.setProperty('--dy', Math.sin(angulo) * dist + 'px');
      f.style.setProperty('--rot', Math.round(Math.random() * 360) + 'deg');
      f.style.setProperty('--c', cores[i % cores.length]);
      document.body.appendChild(f);
      setTimeout(function (el) { el.remove(); }, 950, f);
    }
  }

  // os cards liberados se inclinam de leve seguindo o mouse
  function ligarInclinacao() {
    if (reduzMovimento || !window.matchMedia('(hover: hover)').matches) return;
    galeria.querySelectorAll('button.cert-card').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--ry', ((px - 0.5) * 7).toFixed(2) + 'deg');
        card.style.setProperty('--rx', ((0.5 - py) * 7).toFixed(2) + 'deg');
        card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      });
      card.addEventListener('mouseleave', function () {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  desenharGaleria();
})();
