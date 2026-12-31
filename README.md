# Andes Ridge Painting Co. — sitio demo

Sitio de muestra para una empresa de pintura **ficticia**, diseñado por Pedro Salinas.
Personas, fotos, reseñas y proyectos son de ejemplo. Oculto para buscadores (noindex).
Fotos: Unsplash. Las marcas de pintura pertenecen a sus dueños.

## Panel del pintor (CRM, Fase 5)

`panel.html` + `crm.js` + `crm.css`. Funciona en el navegador: clientes, cotizaciones por partidas
(salen en inglés), agenda, trabajos, facturas y pagos, reseñas, informe y ajustes.
Los datos se guardan en este aparato (`localStorage`, clave `ar-demo-v1`); los envíos y la IA son simulados.
Lo que llega desde el sitio (chat, formulario, agenda, reseña) aparece solo en el panel.

## Versión Deluxe (Fase 6)

`deluxe.html` + `deluxe.css` + `deluxe.js`: portada de una sola página, más llamativa, para el plan de
US$3.000–7.000. Foto de portada que se "pinta" con una pincelada al cargar, estudio de colores sobre una casa
ilustrada, antes/después grande con selector de proyectos, pasos con línea de avance, calculadora de precio en
vivo (usa los mismos precios de `ai.js`) y agenda de visita. Respeta "reducir movimiento" del teléfono.
La franja de arriba ("Versión: Esencial | Deluxe") cambia entre las dos versiones del demo.

## Página de bienvenida (`welcome.html`)

Presenta los precios a los pintores. Usa solo `welcome.css`, `welcome.js` y `assets/img/welcome/`.
Los precios están en `welcome.html`, en `welcome.js` y en la imagen `compartir-2.jpg`: al cambiar uno, cambiar los tres.
Muestra el precio fundador para los primeros 3 clientes; después vuelve el precio normal.

## Datos del cliente (`datos.html`)

Formulario ES/EN para clientes reales: preguntas, fotos y videos. Usa `datos.css`, `datos.js` y `assets/img/datos/`.
Los envíos van a `pedrosalinas.cl/recibir-datos/recibir.php`, que vive solo en el hosting de Pedro y guarda todo
fuera de la web pública. Nunca subir datos ni fotos de clientes a este repositorio.
