# Matriz de decisiones, principios y evidencia

El caso de diseño es una tienda académica de freidoras de aire. Se evaluaron dos tareas. La primera termina al elegir y agregar un producto. La segunda termina con el comprobante de una compra simulada.

| Decisión | Principio de IHC | Resultado observado y evidencia |
| --- | --- | --- |
| Mostrar los filtros secundarios solo cuando se eligen | Revelación progresiva y control del usuario | Se abrió Precio, se aplicó S/ 400 y se volvió a los resultados. La suite cubre cancelar, borrar y restablecer filtros. [Panel móvil](evidencias/recorridos/390-filtros.jpg) · [Resultados en escritorio](evidencias/recorridos/1440-catalogo.jpg). |
| Pedir el teclado adecuado al dato | Prevención de errores | El navegador recibió `inputmode="decimal"` en el precio y `inputmode="numeric"` en el número de dirección. La prueba introdujo ambos valores. [Prueba responsiva](../../front/tests/rubrica-responsive.spec.ts) · [Entrega a 390 px](evidencias/recorridos/390-entrega.jpg). |
| Ampliar las áreas interactivas de búsqueda y comparación | Ley de Fitts | Buscar mide 44 × 44 CSS px frente a 39 × 39. Vaciar comparación en móvil mide 44 × 44 frente a 36 × 36. Playwright comprobó las dimensiones y la separación respecto a la navegación inferior. [Prueba de objetivos táctiles](../../front/tests/rubrica-responsive.spec.ts). |
| Mantener catálogo, favoritos y carrito al alcance | Reconocimiento y visibilidad | La barra móvil presenta un texto por destino, indica la sección actual y refleja la cantidad en el carrito. El recorrido abrió el carrito desde la ficha y usó el menú en el móvil físico. [Carrito a 390 px](evidencias/recorridos/390-carrito.jpg) · [Registro Android](evidencias/android.json). |
| Conservar el volumen a escala de referencia | Correspondencia con el mundo real | El modelo de referencia conserva 315 × 307 × 403 mm, comprobados en su caja envolvente. La geometría permanece a escala 1:1 al girar. [Vista previa](evidencias/tecnologias/ra-vista-previa.jpg) · [Prueba geométrica](../../front/tests/rubrica-kitchen.spec.ts) · [Ficha Philips](https://acc.philips.com.pe/c-p/HD9270_91/essential-airfryer-xl). |
| Explicar qué superficie buscar y cuándo se puede colocar | Visibilidad del estado y prevención de errores | En la prueba emulada, una pared y la pérdida de detección bloquearon Colocar. Una superficie horizontal habilitó la acción y cambió el mensaje. [Búsqueda emulada](evidencias/tecnologias/ra-busqueda-emulada.jpg) · [Detección emulada](evidencias/tecnologias/ra-superficie-emulada.jpg). |
| Colocar, girar, recolocar y salir con acciones explícitas | Control y libertad | Tras colocar, la prueba giró la freidora, inició otra detección y confirmó una segunda posición en WebXR emulado. [Confirmación de colocación](evidencias/tecnologias/ra-colocacion-emulada.jpg) · [Prueba de recolocación](../../front/tests/rubrica-kitchen.spec.ts). |
| Dejar editar el texto que produce la búsqueda por voz | Prevención de errores y recuperación | La prueba corrigió «filips» a «Philips» y obtuvo el único resultado esperado. Al denegar el micrófono quedó habilitada la alternativa escrita. [Revisión emulada](evidencias/tecnologias/voz-revision-emulada.jpg) · [Resultado del catálogo](evidencias/tecnologias/voz-resultado.jpg). |
| Verificar un QR antes de abrir una ficha | Prevención de errores y reconocimiento | Se rechazó un QR externo y se mostró el nombre del producto al leer el código válido. El usuario confirmó la apertura y la cámara emulada se liberó al encontrar el código. El PNG también se leyó en el teléfono. [QR reconocido](evidencias/tecnologias/qr-reconocido.jpg) · [Ficha verificada](evidencias/tecnologias/qr-ficha.jpg) · [Pruebas de QR](../../front/tests/rubrica-technology.spec.ts). |
| Mostrar revisión, total y resultado de la simulación | Visibilidad del estado y prevención de errores | La dirección se revisó antes del cierre. La confirmación exigió aceptar las condiciones y el servidor devolvió un comprobante SIM con el total. [Revisión a 768 px](evidencias/recorridos/768-revision.jpg) · [Confirmación a 1440 px](evidencias/recorridos/1440-confirmacion.jpg). |

Los 44 × 44 CSS px son una meta explícita de los controles revisados. WCAG 2.1 2.5.5 describe ese tamaño en nivel AAA. El tamaño de dos controles y las pruebas automatizadas por pantalla no acreditan conformidad completa. [Fitts, 1954](https://doi.org/10.1037/h0055392) · [Heurísticas de Nielsen](https://www.nngroup.com/articles/ten-usability-heuristics/) · [W3C, tamaño del objetivo](https://www.w3.org/WAI/WCAG21/Understanding/target-size).

## Antecedente de accesibilidad

Las barreras B01–B07 proceden de la auditoría previa. Esta tabla identifica su contraparte en el prototipo y señala la evidencia técnica disponible. La auditoría del sitio de referencia y el registro de participantes son fuentes distintas de las capturas de esta entrega. [Correspondencia técnica APF3](../APF3_APP.md).

| Barrera | Contraparte y criterio de diseño | Evidencia disponible |
| --- | --- | --- |
| B01 · Acciones sin nombre | Corazón con nombre y estado. Reconocimiento y retroalimentación. | [Catálogo](evidencias/recorridos/390-catalogo.jpg) · [Pruebas de favoritos](../../front/tests/frontend.spec.ts). |
| B02 · Asesoría | Acceso con nombre accesible, imagen alternativa y selección por presupuesto. Reconocimiento y ayuda. | [Prueba de asesoría](../../front/tests/apf3.spec.ts). |
| B03 · Controles de formulario | Etiquetas, tipos de entrada y errores asociados. Prevención y recuperación. | [Panel de filtros](evidencias/recorridos/390-filtros.jpg) · [Entrega](evidencias/recorridos/390-entrega.jpg). |
| B04 · Comandos sin nombre | Acciones «Ayuda» y «Venta telefónica» con texto y título contextual. Reconocimiento. | [Prueba APF3](../../front/tests/apf3.spec.ts). |
| B05 · Roles en ayuda | Navegación, botones y elementos desplegables nativos. Consistencia y operabilidad. | [Prueba de teclado y retorno de foco](../../front/tests/apf3.spec.ts). |
| B06 · Enlace al carrito | Destino reconocible, con cantidad anunciada. Visibilidad y reconocimiento. | [Carrito móvil](evidencias/recorridos/390-carrito.jpg) · [Prueba de extremo a extremo](../../front/tests/rubrica-responsive.spec.ts). |
| B07 · Contraste en pago | Aviso legible en tarjeta ficticia y confirmación simulada. Visibilidad del alcance de la acción. | [Prueba de tarjeta ficticia](../../front/tests/apf3.spec.ts) · [Confirmación](evidencias/recorridos/390-confirmacion.jpg). |

La evidencia actual permite defender las decisiones técnicas. Para medir impacto de uso se requieren sesiones con participantes y un registro de tiempo, errores y comprensión. La demostración física de WebXR y voz debe hacerse en el equipo de exposición.
