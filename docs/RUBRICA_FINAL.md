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
