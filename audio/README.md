# SmartBiz Audio Pack + Widget (no intrusivo)

Este paquete agrega sonidos y un **widget visual** (🔔 ON/OFF + volumen) sin modificar tu código existente.

## Archivos
```
audio/
  init.js        ← lógica de audio (ganchos + storage + eventos)
  widget.js      ← widget visual autónomo (inserción automática)
  sounds/
    ready.mp3
    registered.mp3
    warn.mp3
    due.mp3
```

## Uso
1. Copia la carpeta `audio/` en tu proyecto.
2. En tu HTML, agrega antes de `</body>`:
```html
<script>window.SmartBizAudio = { enabled: true, volume: 1.0, storageKeyEnabled:'smartbiz_audio_enabled', storageKeyVolume:'smartbiz_audio_volume' };</script>
<script src="audio/init.js" defer></script>
<script src="audio/widget.js" defer></script>
```
3. Si quieres decidir dónde va el widget, pon un contenedor:
```html
<div id="smartbiz-audio-widget"></div>
```
Si no lo pones, el widget se montará **automáticamente** dentro de `.topbar .nav` (si existe).

## Qué suena y cuándo
- Abrir “Agregar préstamo” → ready.mp3
- Guardar préstamo / Marcar pagado → registered.mp3
- Recordatorio 3 días (si tu app llama a `notify(...)`) → warn.mp3
- Día del pago (por `notify(...)`) → due.mp3

## Persistencia
El estado se guarda en `localStorage`:
- enabled → `smartbiz_audio_enabled` (1/0)
- volume  → `smartbiz_audio_volume` (0.0–1.0)
