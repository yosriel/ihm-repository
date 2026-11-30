# Entrega final de IHC

- [Informe editable en Word](Informe-final-IHC.docx)
- [Presentación editable con notas](Presentacion-final-IHC.pptx)
- [Matriz de principios de IHC y evidencia](MATRIZ-IHC.md)
- [Capturas y resultados de ambos recorridos](evidencias/recorridos)
- [Capturas y resultados de vista 3D, RA, voz y lectura QR](evidencias/tecnologias)
- [Prueba en Chrome para Android](evidencias/android.json)
- [QR de Philips para imprimir o mostrar en otra pantalla](../../front/public/images/qr-philips-essential.png)

## Arranque

Sigue el [README del proyecto](../../README.md) para levantar la API y MySQL de demostración con Docker Compose o con Java 21. Con Docker Compose, abre `http://localhost:5173`. Para desarrollo y para regenerar las evidencias, levanta la API en el puerto 8080 y usa Vite en el puerto 5173.

```bash
cd front
npm ci
npx playwright install chromium
npm run dev
```

La cámara y el micrófono requieren un navegador que los ofrezca y un origen seguro. En móvil, sirve la demo por HTTPS o usa Chrome en un Android autorizado por USB. Una dirección HTTP de red local no equivale a `localhost`.

```bash
# Con el backend activo y Vite escuchando en el equipo de desarrollo.
adb reverse tcp:5173 tcp:5173
# En Chrome del Android, abrir http://localhost:5173.
# Al terminar la demostración.
adb reverse --remove tcp:5173
```

## Guion de 11 minutos

| Tiempo | Mostrar y explicar |
| --- | --- |
| 0:00–1:15 | Presenta la tienda de demostración y los dos recorridos. |
| 1:15–4:00 | En un ancho móvil, busca «freidora», filtra hasta S/ 400 y abre la ficha Taurus. Agrega al carrito. Muestra entrega, revisión y confirmación con datos ficticios. Compara las capturas del mismo recorrido en tablet y escritorio. |
| 4:00–6:30 | Abre la ficha Philips y elige **Ver en mi cocina**. Muestra dimensiones y guía inicial. En Chrome Android con ARCore, apunta a pared y luego a una encimera, coloca, gira, recoloca y sal. |
| 6:30–8:30 | Dicta «Philips», revisa el texto y busca. Después escanea el QR desde otra pantalla o elige el PNG. Abre la ficha verificada. |
| 8:30–11:00 | Relaciona cada decisión con una evidencia, explica el alcance de las pruebas y deja tiempo para preguntas. |

Prepara una encimera despejada e iluminada, comprueba los permisos de cámara y micrófono, y ten el PNG abierto o descargado. Si el dispositivo no ofrece RA, muestra la vista 3D y las capturas de WebXR emulado. Si no hay reconocimiento de voz, demuestra que la búsqueda sigue disponible mediante el texto editable. Si la cámara no está disponible, importa el PNG para ejecutar el lector en directo.

## Regenerar evidencias

Con la API y MySQL de demostración activos en el puerto 8080, ejecuta desde `front`:

```bash
npm run build
npm run lint
IHM_LIVE_API=1 npx playwright test
npm run audit:rubrica
```

`audit:rubrica` ejecuta Vite o reutiliza el servidor local y escribe los resultados en `outputs/rubrica-final/`. El script crea confirmaciones académicas con direcciones ficticias. Puedes establecer `IHM_EVIDENCE_DIR` para dirigir la salida a otra carpeta. El historial de esta entrega conserva las capturas seleccionadas y sus JSON en `evidencias/`.

| Registro | Resultado |
| --- | --- |
| Navegador | 66 pruebas aprobadas, incluidas cuatro integraciones reales con API y MySQL |
| Backend | 56 pruebas aprobadas con JDK 21, incluidas tres integraciones con una base MySQL dedicada |
| Capturas | 37 pantallas, cuatro anchos de 320, 390, 768 y 1440 CSS px |
| Axe | Cero infracciones en los estados incluidos. Diecinueve observaciones para revisar manualmente |
| Dependencias del frontend | Cero hallazgos de `npm audit` en las versiones instaladas |
| Móvil físico | Samsung Galaxy A50 con Chrome 158, 411 CSS px. Ambos recorridos, vista 3D y lectura del PNG comprobados mediante automatización en el navegador del teléfono |

Las capturas de los recorridos consultaron Spring Boot y MySQL 8.4.13. La secuencia de WebXR y el resultado de voz se emularon. La lectura del PNG ejecutó el decodificador y la consulta de producto reales. Quedan por comprobar en directo la colocación física por cámara y el dictado en el dispositivo de exposición. La comprobación de Axe cubre únicamente las reglas y estados ejecutados.
