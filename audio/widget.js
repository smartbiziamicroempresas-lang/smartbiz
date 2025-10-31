(function(window, document){
  'use strict';
  var SBA = window.SmartBizAudio = window.SmartBizAudio || { enabled: true, volume: 1.0 };
  function emitChange(){ try{ document.dispatchEvent(new CustomEvent('smartbiz-audio-change', {detail:{enabled:SBA.enabled, volume:SBA.volume}})); }catch(_){ } }
  function createEl(tag, cls){ var el=document.createElement(tag); if(cls) el.className=cls; return el; }

  function mount(target){
    var root = createEl('div', 'sba-widget');
    var style = createEl('style');
    style.textContent = '.sba-widget{display:inline-flex;align-items:center;gap:.5rem;padding:.35rem .6rem;border-radius:999px;background:#111827;border:1px solid #1f2937;box-shadow:0 1px 0 rgba(255,255,255,.03) inset;color:#e5e7eb;font:500 13px/1.2 system-ui, -apple-system, Segoe UI, Roboto}'+
                        '.sba-widget button{appearance:none;border:0;background:#10b981;color:#062; color:#052e1f; background:#10b981; border-radius:999px;padding:.35rem .6rem;cursor:pointer;font-weight:700}'+
                        '.sba-widget .label{opacity:.9;margin-right:.25rem}'+
                        '.sba-widget input[type=range]{width:110px}'+
                        '.sba-widget .state{min-width:2.2rem;display:inline-block;text-align:center}';
    var label = createEl('span','label'); label.textContent = 'Sonido';
    var state = createEl('span','state'); state.textContent = SBA.enabled? 'ON':'OFF';
    var toggle = createEl('button'); toggle.textContent = '🔔';
    var range = createEl('input'); range.type='range'; range.min='0'; range.max='1'; range.step='0.05'; range.value = String(SBA.volume || 1.0);

    toggle.addEventListener('click', function(){
      SBA.enabled = !SBA.enabled; state.textContent = SBA.enabled? 'ON':'OFF'; emitChange();
    }, false);
    range.addEventListener('input', function(){ var v=parseFloat(range.value); if(isNaN(v)) v=1; SBA.volume=v; emitChange(); }, false);

    root.appendChild(style);
    root.appendChild(label);
    root.appendChild(toggle);
    root.appendChild(state);
    root.appendChild(range);
    target.appendChild(root);
  }

  function init(){
    var host = document.getElementById('smartbiz-audio-widget');
    if(!host){
      // auto-mount: intenta anexar a la barra de navegación si existe
      var nav = document.querySelector('.topbar .nav') || document.querySelector('header nav');
      if(nav){
        host = document.createElement('div');
        host.id = 'smartbiz-audio-widget';
        nav.appendChild(host);
      }
    }
    if(host) mount(host);
  }

  if(document.readyState === 'loading'){ document.addEventListener('DOMContentLoaded', init); } else { init(); }
})(window, document);