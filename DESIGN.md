# RAMI — dirección de la web

**Concepto: "Rebobinado al 98".** La web es la cinta VHS de un rave de los 90. Entra con "▶ PLAY" y contador de cinta; la portada es un televisor de tubo en 3D con el video del teléfono en pantalla (curvatura, líneas, desfase de color) y al hacer scroll la cámara se mete en la pantalla. La interfaz es el visor de una camcorder (REC, contador, fecha del 98, capítulo). Al cerrar, el booking es un casete VHS en 3D con la etiqueta de RAMI.

**Momento firma:** la cámara que entra al televisor 3D mientras el logo de polvo de luz estalla hacia el espectador.
**Tipografía extra:** VT323 solo para el texto de la camcorder y la entrada.

**Color:** fondo #0a0a0b, superficie #121212, texto #efebe3, secundario #8a867e, línea rgba(239,235,227,.12), acento único #c9a13b (el amarillo del teléfono).
**Tipografía:** Monument Extended / Archivo expandido para títulos, Inter para texto, Cormorant SC para kickers.
**Movimiento:** expo.out para entradas (1–1,2 s), expo.inOut para cortes, scroll suave con Lenis. Nada se mueve con "reducir movimiento"; sin JS o sin WebGL el sitio queda igual que antes.
**Capa inmersiva:** assets/css/inmersiva.css + assets/js/inmersiva.js (GSAP, ScrollTrigger, SplitText, Lenis, three.js).

**Portada (versión actual): estudio minimalista retro.** Un televisor de tubo real (foto de Wikimedia Commons de DrNegative, CC BY-SA 4.0: enderezada, recortada, pasada a gris carbón, sin las marcas y con el logo de RAMI) en un estudio gris carbón con piso en curva, luz cenital suave, sombra de contacto y un reflejo tenue en el piso. Archivo: assets/tv-rami.png. El crédito va en el pie de página (obligatorio por la licencia).
La pantalla tiene dos canales: CH 03 (el video) y CH 04 (las próximas fechas, leídas del panel .hero-dates, que queda oculto visualmente pero sigue para lectores de pantalla). Cambian solos cada 9 s o con un clic en el televisor. El scroll lleva la cámara hasta la pantalla.
