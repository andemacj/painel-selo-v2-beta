(function(){
  "use strict";
  const RUN_ID="rodada_1_ux_relatorio_2026-07-18_135547";
  const $=(s,r=document)=>r.querySelector(s); const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
  const natural=new Intl.Collator("pt-BR",{numeric:true,sensitivity:"base"});
  function textoSeguro(s){return String(s??"")
    .replace(/N�o enviada/g,"Não enviada").replace(/Ainda n�o enviada/g,"Ainda não enviada")
    .replace(/an�lise/g,"análise").replace(/alcan�ada/g,"alcançada").replace(/autoavalia��o/g,"autoavaliação")
    .replace(/Avan�o/g,"Avanço").replace(/Conclu�da/g,"Concluída").replace(/Pontua��o/g,"Pontuação")
    .replace(/Mapa Metodológico Operacional/gi,"Monitoramento do Selo").replace(/\bGestão\b/g,"Participação Cidadã & Gestão");}
  function corrigirMojibakeVisivel(root=document.body){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){if(n.nodeValue&&n.nodeValue.includes('�'))n.nodeValue=textoSeguro(n.nodeValue);}}
  function normalizarTextos(){
    $$('option').forEach(o=>{o.textContent=textoSeguro(o.textContent);});
    $$('button,[data-ux-text]').forEach(el=>{if(el.childElementCount===0)el.textContent=textoSeguro(el.textContent);});
    $$('table').forEach(t=>{if(t.dataset.autoCaption!=='off'&&!t.querySelector('caption')){const c=document.createElement('caption');c.className='sr-only';c.textContent='Dados do monitoramento do Selo UNICEF';t.prepend(c);} t.setAttribute('role','table');});
    $$('th').forEach(th=>{if(!th.hasAttribute('scope'))th.scope='col';});
    $$('select').forEach(s=>{if(!s.getAttribute('aria-label')&&!document.querySelector(`label[for="${CSS.escape(s.id)}"]`))s.setAttribute('aria-label',s.name||s.id||'Filtro');});
    $$('button').forEach(b=>{if(!b.textContent.trim()&&!b.getAttribute('aria-label'))b.setAttribute('aria-label','Ação');});
  }
  function ordenarSelects(){
    $$('select').forEach(s=>{if(/atividade|resultado|\brs\b|municipio/.test(s.id)){const opts=Array.from(s.options);const head=opts.filter(o=>!o.value||/todas|todos|selecione/i.test(o.textContent));const rest=opts.filter(o=>!head.includes(o)).sort((a,b)=>natural.compare(a.textContent,b.textContent));[...head,...rest].forEach(o=>s.append(o));}});
  }
  function marcarAtualizacao(){
    const main=$('main'); if(!main||$('.ux-update-strip'))return;
    const strip=document.createElement('div');strip.className='ux-update-strip report-no-print';strip.setAttribute('aria-label','Informações da versão');
    strip.innerHTML='<span class="ux-badge">Dados: versão estável publicada</span><span class="ux-badge" title="Identificador técnico desta prévia">Prévia UX em staging</span>';
    main.prepend(strip);
  }
  function melhorarMensagens(){
    $$('[id*="mensagem"],.filter-message').forEach(el=>{el.setAttribute('aria-live','polite');});
    window.addEventListener('unhandledrejection',()=>{const el=$('[id*="mensagem"]');if(el){el.textContent='Não foi possível carregar estes dados agora. Atualize a página e tente novamente.';el.classList.add('error-state');el.setAttribute('role','alert');}});
  }
  function marcarNavegacao(){
    const file=location.pathname.split('/').pop()||'index.html';$$('.top-nav-item').forEach(a=>{const active=(a.getAttribute('href')||'').endsWith(file);a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  }
  function acrescentarTerritorio(){
    const configs=[['perfil-uf','ux-perfil-territorio'],['matriz-filtro-uf','ux-matriz-filtro-territorio'],['relatorio-uf','ux-relatorio-territorio']];
    configs.forEach(([ufId,id])=>{const uf=document.getElementById(ufId);if(!uf||document.getElementById(id))return;const field=document.createElement('div');field.className='filter-field';field.innerHTML=`<label for="${id}">Território</label><select id="${id}"><option value="">Todos os territórios</option><option value="TAM">TAM — Território Amazônico</option><option value="SAB">SAB — Território Semiárido</option></select>`;uf.closest('.filter-field').before(field);});
  }
  async function configurarTerritoriosExtras(){
    const pares=[['ux-perfil-territorio','perfil-uf'],['ux-matriz-filtro-territorio','matriz-filtro-uf'],['ux-relatorio-territorio','relatorio-uf']].map(([t,u])=>[document.getElementById(t),document.getElementById(u)]).filter(([t,u])=>t&&u);
    if(!pares.length)return;
    try{
      const resposta=await fetch('data/dim_municipios.json');if(!resposta.ok)throw new Error(`HTTP ${resposta.status}`);const dados=await resposta.json();
      const ufs={TAM:new Set(),SAB:new Set()};dados.forEach(r=>{const t=String(r.territorio||'').toUpperCase();const uf=String(r.uf||'');if(t.startsWith('TAM'))ufs.TAM.add(uf);if(t.startsWith('SAB'))ufs.SAB.add(uf);});

      pares.forEach(([territorio,ufSelect])=>{
        const catalogo=new Map();
        let rotuloVazio='Todas as UFs';

        const registrarOpcoes=()=>{
          Array.from(ufSelect.options).forEach(opcao=>{
            const valor=String(opcao.value||'').trim();
            if(!valor){rotuloVazio=opcao.textContent.trim()||rotuloVazio;return;}
            catalogo.set(valor,{valor,texto:opcao.textContent.trim()||valor});
          });
        };

        const aplicar=(forcarEvento=false)=>{
          registrarOpcoes();
          const valorAnterior=ufSelect.value;
          const permitidas=territorio.value?ufs[territorio.value]:null;
          const opcoes=[new Option(rotuloVazio,'')];
          Array.from(catalogo.values())
            .filter(opcao=>!permitidas||permitidas.has(opcao.valor))
            .sort((a,b)=>natural.compare(a.texto,b.texto))
            .forEach(opcao=>opcoes.push(new Option(opcao.texto,opcao.valor)));

          const assinaturaAtual=Array.from(ufSelect.options).map(opcao=>`${opcao.value}\u0000${opcao.textContent}`).join('\u0001');
          const assinaturaNova=opcoes.map(opcao=>`${opcao.value}\u0000${opcao.textContent}`).join('\u0001');
          if(assinaturaAtual!==assinaturaNova)ufSelect.replaceChildren(...opcoes);

          const valorPermitido=valorAnterior&&Array.from(ufSelect.options).some(opcao=>opcao.value===valorAnterior)?valorAnterior:'';
          ufSelect.value=valorPermitido;
          if(forcarEvento||valorPermitido!==valorAnterior)ufSelect.dispatchEvent(new Event('change',{bubbles:true}));
          window.__pcjV2FilterController?.sync();
        };

        registrarOpcoes();
        new MutationObserver(()=>aplicar()).observe(ufSelect,{childList:true,subtree:true,characterData:true});
        territorio.addEventListener('change',()=>aplicar(true));
        aplicar();
      });
    }catch(e){pares.forEach(([territorio])=>{territorio.disabled=true;territorio.title='Filtro temporariamente indisponível';});}
  }
  function marcarRelatorio(){
    const out=$('#relatorio-conteudo,.report-output,.report-document');if(!out)return;out.setAttribute('aria-live','polite');
    const obs=new MutationObserver(()=>{$$('.report-section').forEach(s=>{if(/resultado sist[eê]mico/i.test(s.textContent))s.classList.add('rs-section');});});obs.observe(out,{childList:true,subtree:true});
  }
  function init(){document.documentElement.lang='pt-BR';marcarNavegacao();acrescentarTerritorio();configurarTerritoriosExtras();normalizarTextos();ordenarSelects();marcarAtualizacao();melhorarMensagens();marcarRelatorio();corrigirMojibakeVisivel();let pendente=false;new MutationObserver(ms=>{if(pendente)return;pendente=true;requestAnimationFrame(()=>{ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1)corrigirMojibakeVisivel(n);else if(n.nodeType===3&&n.nodeValue.includes('�'))n.nodeValue=textoSeguro(n.nodeValue);}));pendente=false;});}).observe(document.body,{childList:true,subtree:true});document.body.dataset.uxRunId=RUN_ID;}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
