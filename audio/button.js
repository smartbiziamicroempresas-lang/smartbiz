(function(window, document){
  'use strict';
  function on(el, ev, fn){ if(el && el.addEventListener){ el.addEventListener(ev, fn, false);} }
  function qs(sel){ return document.querySelector(sel); }
  function ensureReadySound(){
    var el = document.querySelector('audio[src*="audio/sounds/ready.mp3"]') || document.getElementById('audio-ready');
    if(!el){ el = new Audio('audio/sounds/ready.mp3'); el.preload = 'auto'; }
    try{ el.currentTime = 0; var p = el.play(); if(p&&p.catch){ p.catch(function(){}); } }catch(_){}
  }
  function mount(container){
    if(!container) return;
    // Avoid duplicates
    if(document.getElementById('sba-topbtn')) return;
    // Stylescope
    var style = document.createElement('style');
    style.textContent = '#sba-topbtn{appearance:none;border:0;border-radius:999px;padding:.4rem .7rem;background:#10b981;color:#062;cursor:pointer;font:700 13px/1 system-ui,-apple-system,Segoe UI,Roboto;box-shadow:0 1px 0 rgba(255,255,255,.04) inset}'+
                        '#sba-topbtn.off{background:#374151;color:#e5e7eb}'+
                        '#sba-topbtn:focus{outline:2px solid #34d399;outline-offset:2px}';
    document.head.appendChild(style);
    // Button
    var btn = document.createElement('button');
    btn.id = 'sba-topbtn';
    btn.type = 'button';
    var SBA = window.SmartBizAudio = window.SmartBizAudio || { enabled:true, volume:1.0, storageKeyEnabled:'smartbiz_audio_enabled', storageKeyVolume:'smartbiz_audio_volume' };
    var state = (SBA.enabled!==false);
    btn.className = state ? '' : 'off';
    btn.textContent = state ? '🔔 Audio: ON' : '🔕 Audio: OFF';
    on(btn,'click', function(){
      SBA.enabled = !SBA.enabled;
      try{ localStorage.setItem(SBA.storageKeyEnabled||'smartbiz_audio_enabled', SBA.enabled?'1':'0'); }catch(_){}
      btn.className = SBA.enabled ? '' : 'off';
      btn.textContent = SBA.enabled ? '🔔 Audio: ON' : '🔕 Audio: OFF';
      try{ document.dispatchEvent(new CustomEvent('smartbiz-audio-change',{detail:{enabled:SBA.enabled}})); }catch(_){}
      if(SBA.enabled){ ensureReadySound(); }
    });
    // Insert as first element in container
    if(container.firstChild){ container.insertBefore(btn, container.firstChild); } else { container.appendChild(btn); }
  }
  function init(){
    var slot = document.getElementById('smartbiz-audio-btn-slot');
    if(!slot){
      var nav = qs('.topbar .nav') || qs('header .nav') || qs('nav');
      if(nav){
        slot = document.createElement('div'); slot.id = 'smartbiz-audio-btn-slot'; 
        nav.insertBefore(slot, nav.firstChild || null);
      }
    }
    mount(slot);
  }
  if(document.readyState==='loading'){ on(document,'DOMContentLoaded', init); } else { init(); }
})(window, document);