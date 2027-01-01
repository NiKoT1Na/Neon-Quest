# Retro.Ph4ntom — Neon Quest

Prototipo RPG 2D, edición móvil horizontal. El motor deriva del HTML maestro original (revisión 57); se separaron interfaz, estilos, código y recursos sin duplicar el combate.

## Probar en navegador
Abrir el archivo `app/src/main/assets/game/index.html` o servir esa carpeta con `python3 -m http.server 8000`. En teclado: WASD o flechas, espacio para interactuar. En móvil: controles táctiles, orientación horizontal.

## Android
Proyecto Android nativo (Java/WebView), sin conexión requerida. JDK 17, Gradle 8.9 y Android SDK 35. Ejecutar `gradle :app:assembleDebug` o abrir en Android Studio. APK de prueba en `app/build/outputs/apk/debug/app-debug.apk`. El workflow Android APK compila el artefacto de depuración. No es una firma de distribución comercial.

## Estructura
- `app/src/main/assets/game/index.html`: pantallas.
- `game.css` y `mobile.css`: presentación y animaciones; `landscape.css` adapta el mapa y batalla a horizontal.
- `game.js`: lógica original de estadísticas, combate, iniciativa, party y editor del dummy.
- `assets/`: ilustraciones y sprites del proyecto optimizados para móvil.
- `app/src/main/java/`: contenedor Android, orientación landscape.

## Alcance actual
Primer mapa 2.5D explorable (Claro de Neón, nombre provisional), ruta jugable de Ph4ntom, reclutamiento de Jenna, combate de entrenamiento, historial y persistencia de PV en la sesión. La historia de Karen existe, su ruta jugable sigue pendiente. Poder, item y huir no están disponibles. No se han añadido hechizos, niveles, guardado entre sesiones ni canon narrativo nuevo.

## Validación
`node tests/combat-core.cjs` comprueba las curvas, los perfiles, el multiplicador, el bloqueo y la elegibilidad de iniciativa. `tests/mobile-smoke.cjs` contiene una prueba de integración con Playwright: instalar Playwright y su Chromium antes de ejecutarla. La compilación Android se ejecuta mediante Actions.

## Motor 2.5D
Escenario con mallas de terreno, ruinas, árboles y agua, iluminación, cámara ortográfica y sprites transparentes. WebGL cuando está disponible, proyección 3D por software como alternativa. Atlas aprobados de Nikotina (Ph4ntom), Karen y Jenna en assets/atlas; los datos de hitbox y habilidades aún son de referencia visual. Joystick analógico táctil. El Dummy recupera sus PV máximos al volver al overworld; la party mantiene sus PV. Audio de exploración y combate y botón de pantalla completa en navegadores compatibles.
