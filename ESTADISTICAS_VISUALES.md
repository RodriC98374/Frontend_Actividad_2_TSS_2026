# Panel de resultados por temas

El administrador elige la encuesta y el tema. Opcionalmente limita la población con un filtro. No configura ejes, colores, fórmulas ni denominadores.

- Tarjetas: participantes seleccionados y, cuando existen datos válidos, contratación anterior, alta probabilidad de contratación o estudios de posgrado. Cada porcentaje indica numerador y base; ausencia de datos no equivale a cero.
- Preguntas individuales: barras, columnas y torta de anillo. La torta solo se ofrece para selección única con hasta cinco opciones. Se conserva la tabla accesible y la descarga individual CSV/Excel.
- Temas: las preguntas de escala con las mismas opciones y etiquetas se muestran juntas en barras apiladas al 100 %. Cada pregunta conserva su denominador; no se suman participantes ni se calcula un índice combinado.
- Relaciones: seleccionar dos preguntas categóricas compatibles y pulsar «Mostrar comparación». El mapa de calor representa cantidades de participantes con ambas respuestas válidas. Se reutiliza el cruce del backend con los filtros del panel. Si cambia la versión de datos, se pide actualizar antes de mostrar el cruce.
- Hasta seis comparaciones pueden guardarse en este navegador por estudio y encuesta. Solo se guardan identificadores de preguntas; los resultados se consultan nuevamente con los filtros vigentes. No hay sincronización entre usuarios o equipos.

Los contactos y textos abiertos no generan gráficos. La dispersión numérica y los indicadores que combinan varias preguntas requieren una definición adicional; no se inventan puntuaciones a partir de respuestas categóricas.

Validación: compilación Vite, lint, pruebas de selección de gráficos, agrupaciones compatibles, denominadores y renderizado de estados vacíos. La revisión visual en navegador queda pendiente.

## Resumen visual

La pestaña Resumen selecciona hasta cuatro gráficos a partir de preguntas con respuestas válidas. Prioriza tamaño × intención de contratación, valoraciones de formación, tipo de organización y contratación anterior × intención futura. Solo solicita cruces compatibles con el API; las preguntas ausentes no se inventan. Los cruces usan pares del mismo participante y conservan los filtros activos. Las columnas agrupadas muestran cantidades; las apiladas de contratación usan porcentajes dentro de cada grupo, con su base visible.

Las pestañas temáticas conservan la exploración completa. Las escalas en el resumen muestran cinco preguntas y permiten desplegar las restantes. Títulos cortos y detalles plegados reducen el texto sin eliminar el cuestionario original.

## Panel (dashboard del estudio)

Primera pestaña del estudio, pensada para el comité y el jurado:

- Cifras de los indicadores con medida (I3.3, I3.4, I3.7, I3.8, I3.11, I3.13, I3.15, I3.16): porcentaje, base («156 de 184 personas») y una barra de 0 a 100 % con una marca en la meta del equipo. Sin meta se muestra «Sin meta»; nunca se inventa un umbral.
- Semáforo de los 16 indicadores (con datos, parcial, sin datos, revisión manual y si cumple la meta). Cada recuadro abre el indicador en la pestaña Indicadores (`?i=I3.x`).
- Una sola tarjeta «Cómo leer el panel» con los colores; los gráficos no repiten explicaciones.
- Embudo de trayectoria: respondieron → trabajan → en una organización → trabajo pertinente. Cada paso está contenido en el anterior por la lógica del cuestionario.
- Gráficos clave de titulados y empleadores, uno por pregunta con el tipo que mejor la lee, y la comparación titulados frente a empleadores.

Tipo de gráfico por defecto: sí/no y opción única con hasta 4 respuestas elegidas → torta; escalas de acuerdo → barra centrada (desacuerdo a la izquierda, acuerdo a la derecha, extremos afuera); otras escalas → barra al 100 %; rangos → columnas en su orden; categorías largas y selección múltiple → barras ordenadas. Los gráficos muestran porcentajes enteros y nombres cortos de las opciones muy largas; la tabla de «Opciones» conserva el texto y los decimales.

Colores: azul para lo positivo (sí, acuerdo, trabaja), rojo solo para lo negativo (no, desacuerdo, sin trabajo), gris para «No sabe». Las opciones sin carga positiva o negativa usan colores neutros (azul, ámbar, verde azulado, violeta), validados para daltonismo y contraste.

Indicadores: cada indicador tiene partes obligatorias y evidencia complementaria (se muestra en el detalle, no cambia el estado). Las preguntas que solo existen en el formulario web nunca son obligatorias, porque los Excel importados no las traen.

## Cambios del 17/12 (decisiones del comité)

- **I3.4 con dos cifras:** la principal mide a quienes buscaron trabajo después de titularse y lo consiguieron en menos de 4 meses; quienes ya trabajaban al titularse se muestran aparte y no entran en la base.
- **Tiempo sin empleo (T13):** se guarda en meses y se grafica por tramos (no estuvo sin empleo, 1–3, 4–6, 7–12 meses, 1–2 años, más de 2 años). Al importar, el administrador elige una vez si los números sueltos son meses o años; las respuestas que dicen la unidad se respetan y el 0 no la necesita. En el formulario se pide número y unidad. Lo importado antes de esta regla no se cuenta.
- **Respuestas escritas clasificadas:** nuevas áreas (E10), herramientas (E11) y competencias (E12) que piden los empleadores, y «otro rubro» (T37), se agrupan por palabras clave (`config/text-categories.php` del backend) y se grafican como selección múltiple. «Sin clasificar» queda al final y la lista de respuestas con su clasificación se ve en «Opciones».
- **Contactos:** de quien respondió que no quiere formar parte de la red (T31 = No) no se muestran ni exportan correo, teléfono ni LinkedIn.
- **Imprimir panel:** botón en el Panel; sale con logos, fecha y los gráficos, sin cortar tarjetas.
- **Eliminar estudio:** solo para estudios sin respuestas, escribiendo su nombre para confirmar (pestaña Resumen).
