# Verificación del proyecto final de IHC

## 1. Diseño responsivo y móvil

Se conservan dos recorridos de la tienda académica.

1. Buscar «freidora», abrir el panel de precio, limitar a S/ 400, elegir una ficha y agregar el producto.
2. Abrir el carrito, elegir la entrega, revisar la dirección y el total, aceptar las condiciones y confirmar la simulación.

| Patrón táctil | Decisión y principio de IHC | Verificación |
| --- | --- | --- |
| Panel de filtros bajo demanda | Revelación progresiva. Se muestran las categorías principales y el panel agrupa los campos. Aplicar y cancelar conservan el control del usuario. | Buscar, abrir Precio, aplicar el presupuesto y comprobar los resultados. |
| Teclado contextual | Prevención de errores. El precio solicita teclado decimal y el número de dirección solicita teclado numérico. | Comprobar `inputmode` y completar ambos campos. La apariencia del teclado depende del dispositivo. |
| Objetivos táctiles amplios | Ley de Fitts. Buscar, vaciar comparación y cerrar avisos tienen un área mínima de 44 × 44 CSS px. | Medir buscar y vaciar comparación desde el navegador. |
| Navegación inferior en móvil | Reconocimiento y alcance. El catálogo, favoritos y carrito permanecen a la vista, con texto e indicador de página activa. | Activar el carrito desde la ficha y comprobar que la barra de comparación queda encima de la navegación. |

La prueba `rubrica-responsive.spec.ts` recorre ambos procesos a 320, 390, 768 y 1440 CSS px, comprueba ausencia de desbordamiento y usa la API simulada de pruebas. La navegación inferior se activa hasta 540 px y reserva el área segura inferior del dispositivo.

## 2. Usabilidad en realidad aumentada

Abre la [ficha Philips de demostración](http://localhost:5173/producto/philips-essential) y elige **Ver en mi cocina**. La vista previa permite reconocer el volumen y girar el modelo. La RA inmersiva usa una sesión WebXR con cámara, detección de superficies y controles en pantalla. En Chrome para Android requiere un equipo compatible con ARCore y un origen seguro. En otros equipos queda disponible la vista 3D con las medidas. [Requisitos WebXR en Android](https://developers.google.com/ar/develop/webxr).

| Principio | Aplicación en el prototipo |
| --- | --- |
| Escala real | La geometría mide 31,5 cm de ancho, 30,7 cm de alto y 40,3 cm de fondo, en relación 1:1 con el modelo de referencia HD9270/91. La apariencia es aproximada. No se admite escalar en RA. |
| Guía inicial | El panel explica cómo empezar. Dentro de la cámara se pide apuntar a una mesa o encimera despejada y mover el teléfono despacio. |
| Retroalimentación | El círculo indica dónde se colocará el producto. El texto anuncia la detección y luego confirma la colocación. |
| Control del usuario | Colocar requiere confirmación. Girar conserva la escala. Recolocar vuelve a buscar una superficie y Salir devuelve a la vista previa. |

El primer reto es evitar colocar la freidora sobre una pared o un techo. El hit test comprueba que la normal de la superficie apunte hacia arriba, con tolerancia de 20°. Si se pierde la detección, se oculta el círculo y Colocar vuelve a quedar deshabilitado. El segundo reto es mover el producto sin saltos involuntarios. La posición permanece fija hasta que se elige Recolocar y se confirma una nueva ubicación. [Especificación del hit test WebXR](https://immersive-web.github.io/hit-test/) · [Dimensiones oficiales Philips](https://acc.philips.com.pe/c-p/HD9270_91/essential-airfryer-xl).

Para demostrarlo en un equipo compatible, apunta primero a una pared, luego a una encimera, coloca, gira, pulsa Recolocar y vuelve a confirmar en otro lugar. Cierra la sesión. La prueba `rubrica-kitchen.spec.ts` verifica las dimensiones del modelo, la alternativa 3D, la denegación de permiso y la secuencia de colocación con datos WebXR emulados.

## 3. Tecnologías emergentes integradas

Los dos accesos están en el buscador que acompaña al catálogo. Ambos llevan a un resultado utilizable dentro del primer recorrido y se pueden demostrar de forma independiente de la RA.

| Tecnología | Demostración | Aporte al proceso |
| --- | --- | --- |
| Reconocimiento de voz web | Abre el micrófono, elige Iniciar micrófono, di «Philips», revisa o corrige la transcripción y elige Buscar en catálogo. | Alternativa al teclado al buscar un producto. El texto sigue siendo editable y el usuario decide cuándo buscar. |
| Lectura visual de QR en el navegador | Abre el lector y escanea el [código de ejemplo](../front/public/images/qr-philips-essential.png) con la cámara o selecciona el PNG. Tras validar que el código pertenece a la demo y que el producto existe, elige Abrir ficha del producto. | Lleva de una ficha impresa o mostrada en otra pantalla al producto exacto. Ignora enlaces externos contenidos en códigos ajenos. |

La búsqueda usa reconocimiento en español de Perú cuando el navegador lo ofrece y conserva la escritura manual si el permiso se deniega o falla el servicio. El navegador puede usar su servicio remoto para el reconocimiento. La aplicación recibe texto y sus solicitudes al catálogo siguen el mismo contrato de búsqueda existente. El lector QR usa la cámara sin audio y la libera al terminar o cerrar el panel. Procesa imágenes PNG, JPG y WebP de hasta 5 MB en el navegador. Para la cámara se requiere HTTPS o `localhost`. [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API) · [Captura de medios](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) · [jsQR](https://github.com/cozmo/jsQR).

Las pruebas automatizadas confirman la edición de la transcripción, la denegación de micrófono, la lectura del PNG y de fotogramas de una cámara emulada, el rechazo de un QR externo y la liberación del flujo de video. El diálogo reconoce los códigos con formato `IHM:PRODUCTO:<id>` y consulta la ficha existente en la API.

## 4. Exposición y documentación

La [carpeta de entrega](entrega-final/README.md) reúne el Word, el PowerPoint editable con notas de exposición, 37 capturas y los resultados de la verificación. Hay siete capturas por cada uno de los cuatro anchos. Las nueve restantes documentan la vista 3D, estados WebXR y de voz emulados y la lectura del PNG del QR hasta la ficha real de la demo.

Se ejecutaron 66 pruebas Playwright, cuatro de ellas con la API y MySQL reales. El backend aprobó 56 pruebas con JDK 21, incluidas tres integraciones dedicadas con MySQL 8.4.13. La captura reproducible aprobó sus cinco escenarios, sin desbordamiento horizontal ni infracciones de Axe en los 37 estados. Se registraron 19 observaciones de Axe para revisión manual. Los JSON permiten consultar el detalle por pantalla.

En un Samsung Galaxy A50 con Android 11 y Chrome 158, se comprobó la disponibilidad de WebXR inmersivo, voz y cámara en `localhost`. La vista 3D, el QR desde imagen y ambos recorridos con API real se ejecutaron en el navegador del teléfono mediante Chrome DevTools. [Registro de Android](entrega-final/evidencias/android.json).

El guion presenta el segundo recorrido como carrito → entrega → revisión → confirmación simulada. La auditoría de accesibilidad de Falabella y sus barreras B01–B07 quedan como antecedente. Los archivos incluyen lo observado y los límites de la verificación.

## 5. Calidad y sustento

La [matriz de IHC](entrega-final/MATRIZ-IHC.md) vincula las decisiones táctiles, la colocación en RA, las búsquedas alternativas y el cierre de compra con un principio y un resultado observable. La matriz conserva la trazabilidad de B01–B07 y la distinción entre hallazgos de la auditoría previa y pruebas del prototipo. El informe y la presentación exponen las decisiones, las verificaciones y el alcance de los resultados.
