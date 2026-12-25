# Plan: modo «Batalla» (combate separado, realista y de principio a fin)

Estado: **solo planteamiento**. Nada de esto está implementado todavía.

## 0. Decisiones del usuario
1. IA de mando: **Estado Mayor por reglas y puntuación** (sin conexión, comprobable).
2. Mando del jugador: **se elige al empezar** (realismo de mando con mensajeros activado o no).
3. Escala: **grande, batallas campales de 4 cuerpos** (exige perfiles de calidad y N1/N2/N3 muy ajustados).
4. Escenarios: **Waterloo, Borodinó, Solferino, Gettysburg, Königgrätz, Sedán, Primera Guerra Mundial y 1939-45**, además de **generación aleatoria y a elección** de escenarios.

## 1. Qué pides, traducido a requisitos

| Petición | Requisito técnico |
|---|---|
| Modo aparte dentro del juego | Pantalla «Batalla» en el menú principal; no necesita campaña ni guerra previa. |
| Todos los soldados con IA propia | Hoy solo tienen IA completa los de ~150 m alrededor de la cámara. En este modo toda la tropa activa del campo piensa (con niveles de coste, ver 4.2). |
| Directrices generadas con IA para ambos ejércitos | Un «Estado Mayor» por bando que genera un plan de batalla (fases, objetivos, reservas, condiciones de cambio de plan) y lo traduce en órdenes a cuerpos, divisiones, brigadas y regimientos. |
| Batalla que se decide de verdad | El enemigo no puede escapar del mapa. Se acaba por destrucción, rendición, ruptura del ejército o fin del día con objetivo cumplido. Habrá persecución dentro del campo. |
| Que el jugador no se despegue | Una sola experiencia continua: carga, despliegue, batalla, persecución, resultado. Sin saltos entre vistas sueltas; el jugador cambia de unidad sin salir de la batalla. |
| Más soldados, más animaciones, mejor IA | Campo mayor y regimientos de 200–600 figuras visibles (según equipo), animaciones propias para cada arma y tarea. |
| Mejor escenario y variedad | Terreno por trozos, pueblos con calles, hierba, árboles, rocas, cultivos, caminos, ríos y vados, fuertes; climas y horas del día. |
| Mejores casas | Los 7 tipos de edificio de Claude Design + variantes por región y época, con aspilleras y ventanas utilizables. |
| Controlar artillería y caballería | Modos de control propios: pieza de artillería (servicio real, elevación, tipos de munición) y caballería (galope por fases, carga, sable, lanza). |
| Manual propio del modo | `manual_batalla`: documento y sección del juego solo para este modo. |
| Todos los tipos de combate | Campo abierto, defensiva en alturas, asedio y asalto a fuertes, combate en pueblos, paso de río, emboscada y retaguardia, persecución, batalla de encuentro. |

## 2. Investigación (qué hacen otros juegos, y qué dice la historia)

Nota honesta: las búsquedas dieron poco sobre el diseño interno de estos juegos; lo no verificado lo marco como «general».

**Juegos**
- **Scourge of War: Waterloo / Gettysburg** (verificado): cadena de mando completa, de ejército a brigada. Cada comandante recibe órdenes de su superior, las interpreta, forma su propio plan y manda mensajeros a sus subordinados; con más rango, más pesa el sistema de mensajeros. Mejoró la IA de mando de brigada. *Copiar*: **órdenes con retraso y cadena de mando**; el jugador puede jugar como comandante o como oficial subalterno.
- **Total War: Napoleon** (parcial): la IA tiende a avanzar en línea recta contra el jugador y solo actúa «inteligente» en las batallas históricas con guion. *Evitar*: IA de «embestida única». *Copiar*: batallas históricas guionizadas como escenarios.
- **Ultimate General: Gettysburg / Civil War** (verificado en parte): la moral se ve afectada por flancos, bajas, descargas de fusilería y artillería, y fatiga; los generales dan bonificaciones de moral y recuperación dentro de un radio, y las unidades fuera de su mando se recuperan mucho más despacio; los suministros pueden acabar la batalla antes de tiempo; hay problemas conocidos con la ruptura de unidades. *Copiar*: **radio de mando del general**, moral por causas, suministro de munición.
- **Holdfast / Mount & Blade Napoleonic** (parcial): voces de mando con enfriamiento; líneas de bots controladas por un comandante. *Copiar*: voces de mando.
- **Men of War / Squad / Battlefield 1** (general): supresión, cobertura por geometría, balas reales. Ya implementado en la vista de soldado.

**Historia (para calibrar el comportamiento)**
- **Königgrätz (1866)**: los austriacos con táctica de choque en columnas de ~1000 hombres contra infantería prusiana con fusil de retrocarga y orden abierto; los prusianos buscaron la superioridad de fuego con tiradores; la retirada ordenada de Benedek, cubierta por su artillería, evitó la derrota total. Cifras: ~43 000 bajas austriacas (la mitad prisioneros) frente a ~9 000 prusianas. *Reglas*: columna cerrada contra fuego moderno = catástrofe; retaguardia protegida por artillería.
- **Waterloo (1815)**: Hougoumont y La Haye Sainte estrechan el frente de ~1,5 km a ~450 m; los edificios fortificados absorben fuerzas y condicionan el ataque. *Reglas*: pueblos y granjas como puntos fuertes con aspilleras y relevo de tiradores.
- **Mosquete liso**: eficaz contra un hombre a ~50–70 yardas; ~100 m en descarga; 1 de cada 6 disparos fallaba con chispa de pedernal. Ya aplicado.
- **Gettysburg (1863) y Solferino (1859)**: no pude verificar en esta búsqueda; los usaré como escenarios históricos y pediré revisar sus parámetros contigo.

**Lo que sale de la investigación**
1. Batalla en **fases** (despliegue → fuego de artillería → avance de línea → combate decisivo → ruptura → persecución).
2. **Mando por niveles** con mensajeros y radio de mando.
3. IA del Estado Mayor con **plan, reservas y condiciones de cambio de plan** (no «embestida en línea»).
4. **Moral** como variable que decide: causas visibles y ruptura contagiosa.
5. **Persecución real**: el que rompe huye hacia el borde y es cazado; no desaparece.
6. **Escenarios históricos** guionizados para validar.

## 3. Diseño del modo

### 3.1 Flujo (una sola experiencia)
1. **Constructor**: bando(s), época, doctrina, tamaño de ejércitos (de brigada a 4 cuerpos), terreno/escenario, clima, hora, tipo de combate, nivel de dificultad y nivel de realismo (mando con retraso sí/no).
2. **Carga única** del campo y de todas las tropas (pantalla de carga con consejos); después no hay más cargas.
3. **Despliegue**: colocas cuerpos y reservas en tu zona; ves lo que ve tu observación (niebla).
4. **Batalla** continua con fases; cambias entre tres escalas sin cortes: **mando** (cámara alta, órdenes a cuerpos), **unidad** (seguir a un regimiento) y **soldado/pieza/jinete** (control directo).
5. **Persecución y resultado**: estadísticas, prisioneros, banderas, trofeos; opción de repetir con otro plan.

### 3.2 El «no huir»
- El campo está cerrado: bordes con obstáculos o tropas de flanqueo; las rutas de retirada son zonas concretas (puentes, caminos, pasos). Quien las pierde queda **cercado** y se rinde (como ya existe en el juego).
- Un ejército **roto** huye por esas rutas: el vencedor puede perseguirlo con caballería; lo que se salva es lo que cruza la ruta antes del final.
- Condiciones de fin: destrucción o captura de ≥ 70 % del enemigo, ruptura del ejército (moral global < umbral y sin reservas), objetivo mantenido al anochecer (escenarios) o rendición.

### 3.3 Estado Mayor de IA («directrices generadas»)
Capas para cada bando: **General en jefe** (plan: fijar, flanquear, defender en altura, ataque concéntrico, retirada escalonada, con reservas y puntos de decisión) → **cuerpos** (objetivo, eje de avance) → **divisiones/brigadas** (formación, orden, apoyos) → **regimientos** (maniobras) → **soldados** (IA individual dentro de la orden).
- El plan se genera a partir de: relación de fuerzas, terreno (alturas, pueblos, pasos), doctrina de cada ejército y época, información (niebla), estado de moral y suministro.
- Reevalúa cada 20–40 s con **disparadores** (flanco amenazado, reserva comprometida, pérdida del objetivo).
- Con «mando realista», las órdenes viajan con **mensajeros** y tardan; el jugador ve su propia cadena.

### 3.4 Escala y rendimiento
- Niveles: **N1** IA completa (≈ 400–800 en la zona del jugador), **N2** IA simplificada (≈ 2 000–4 000), **N3** bloque 2D agregado (el resto). Cada soldado conserva ficha.
- Terreno por trozos, hierba por celdas, árboles con 3 LOD e impostores, instancias de soldados con animación horneada.
- Perfiles de calidad automáticos y medición de fps en GPU real (pendiente que me pases un perfil de tu equipo).

### 3.5 Control de artillería y caballería
- **Artillería**: elegir pieza; servicio por pasos (ya existe en el modo asedio), elevación y tipo de munición (bala redonda, metralla, obús, cohete), corrección por observadores, contrabatería, humo que tapa la visión.
- **Caballería**: control de un jinete o de un escuadrón; fases de carga (paso, trote, galope, carga), sable/lanza, coraceros contra cuadro, persecución de tropas rotas, exploradores.
- **Infantería**: líneas, columnas, cuadros, escaramuzadores, descargas por filas, bayoneta.
- Cada arma tiene su propia **ficha de control** y animaciones.

### 3.6 Escenario y variedad
- Generador por bioma, estación y hora: colinas, vaguadas, ríos con vados, bosques, cultivos, setos, caminos, pueblos (aldea, villa, ciudad pequeña), granjas fortificadas, fuertes, puentes.
- Escenarios históricos con plano base (Waterloo, Königgrätz, Gettysburg, Solferino, Borodinó, Sedán, etc.) y condiciones de victoria.
- Meteorología (lluvia, niebla, nieve) y hora (amanecer, mediodía, ocaso) con efectos en la visibilidad y el fuego.

### 3.7 Manual del modo
Documento `MANUAL_BATALLA.md` y sección «Manual de batalla» dentro del juego: conceptos (mando, moral, fases, fuego, caballería, artillería), controles por arma, guía de escenarios, consejos tácticos y glosario. Con capturas.

## 4. Fases de trabajo (propuesta)
| Fase | Qué | Cómo se valida |
|---|---|---|
| B0 | Medir línea base y definir escenarios de prueba con congelación del tiempo | informe |
| B1 | Pantalla «Batalla» + constructor + escena única sin recargas | batallas generadas sin errores, contacto en < 60 s |
| B2 | Estado Mayor IA por capas con planes y reevaluación | 30 simulaciones: ninguna batalla termina por «dos líneas quietas»; el plan cambia ante flanqueo |
| B3 | Fin de batalla sin huida + persecución | tests: nadie «sale» del mapa; resultados coherentes |
| B4 | N1/N2/N3 y más soldados | fps por perfil, bajas 3D ↔ unidad cuadran |
| B5 | Control de artillería y caballería | pruebas guionizadas |
| B6 | Escenario: terreno por trozos, pueblos, vegetación, escenarios históricos | capturas y pruebas de terreno |
| B7 | Manual del modo + tutorial | revisión contigo |

## 5. Pendiente de Claude Design (cuando lo apruebes)
- Animaciones: jinete (paso, trote, galope, carga, sable, lanza), servidores de artillería por tipo de pieza, oficial dando órdenes, mensajero a caballo, tambor y corneta, cirujano y camillero, prisioneros.
- Modelos: caballos y variantes, piezas de artillería de varias épocas y carros de munición, carros de ambulancia y suministro, banderas, puentes, vados, graneros y molinos.
- Variantes de casa por región y época, iglesias, granjas fortificadas, murallas y puertas.
- Efectos: humo de pólvora con persistencia, niebla de batalla, lluvia y barro.
- HUD: panel de mando por cuerpos, cadena de mando, mensajeros, estado de moral y munición.

## 6. Riesgos y límites
- Los fps con miles de soldados con IA solo se pueden validar con una GPU real.
- Las batallas históricas necesitan datos fiables (órdenes de batalla y mapas): conviene que me indiques las fuentes que prefieres.
- La IA «generada» será un sistema de planificación por reglas y puntuación (no un modelo de lenguaje), para que funcione sin conexión y sea determinista y comprobable.


## Actualización: el Modo Batalla es ahora un juego de un solo soldado

- El jugador **ya no da órdenes tácticas**: un único botón, «⚔️ Tomar el control y combatir», empieza la batalla y lo pone en primera persona en un soldado de primera línea. Al morir pasa al instante a otro soldado de su bando.
- La interfaz se ha limpiado: sin fichas de regimiento, sin cuadros de estrategia por bando, sin paneles de órdenes ni tablas; solo el campo, el minimapa y la ficha del soldado.
- **El jefe** (`src/jefe_ia.js`): cada bando evalúa a sus regimientos con un sistema de utilidades (relevo, asalto, cambio de posición, envolvimiento, apoyo y caballería en oleadas). El teniente de cada regimiento marca la orden con gestos y su pelotón la ejecuta con la IA individual de cada soldado.
- Ritmo humano (`src/modo_soldado.js`): velocidad visible limitada a marcha, carrera y galope reales, y animación elegida por la velocidad con la que se mueve la figura. La caballería recibe disparos (cae jinete y caballo).

## Realismo de combate (tanda 2)
- **Balística real**: la bala tiene tiempo de vuelo, caída por gravedad y rozamiento; impacta en cabeza, torso, brazo o pierna (efectos distintos en ti y en los enemigos).
- **Heridas por zona**: brazo (puntería peor), pierna (más lento), aturdimiento y sangrado; la venda cura un nivel. Silueta de heridas en pantalla.
- **Humo y cañón**: el humo de pólvora tapa la vista; el cañonazo cercano sacude el arma y ensordece (pitido).
- **Camilleros**: dos camilleros por bando recogen a los heridos del campo, los llevan en camilla a un puesto avanzado y los dejan allí (reincorporan algo de fuerza a su unidad).
- **Salvas**: la voz «¡Fuego!» de un pelotón produce la descarga con sonido (retraso por distancia y volumen según lejanía) y banco de humo en la línea.
- **Cuadro contra caballería**: un cuadro que aguanta la carga destroza a la caballería (bajas, retroceso, moral) y queda como blanco apretado para la artillería.
- **Control directo (tecla C sobre el regimiento; R cambia de regimiento)**: *caballería* (W/S aire, A/D giro con radio, clic sablazo, arrollar al trote/galope) y *artillería* (ratón apunta, 1 bala con rebotes / 2 granada / 3 metralla, ciclo de dotación, proyectil con vuelo real y daño de área, también amigo).

## Pulido, cadena de mando y soldado (tanda 3)
- **Camilleros**: pueden morir bajo fuego (el herido queda en el suelo); el rescatado tarda ~45 s de campo en volver a su unidad.
- **Artillería**: munición limitada por tipo, observador que informa «corto/largo/derecha/izquierda», cráteres que frenan a la caballería.
- **Caballería**: lanza (rompe a veces y se sigue con sable), choque de jinetes, más bajas al perseguir fugitivos.
- **Mensajeros**: las órdenes del jefe viajan con un jinete desde el cuartel general; pueden interceptarse y la orden se pierde.
- **Niebla de la IA**: el jefe solo reacciona a los regimientos enemigos que ven sus unidades (o vistos hace <25 s de campo).
- **Estandartes**: caer el abanderado resta moral; otro lo recoge a los 10 s.
- **Arma**: ensucia con el uso, fallos de ignición (más con lluvia en eras A/B), encasquillamiento; **L** limpia (3,5 s).
- **Escuadra**: tres compañeros con nombre y carácter (te vendan, celebran, avisan, lamentan).
- **Tutorial** la primera vez (se puede saltar) y **controles táctiles** (palanca, arrastre para mirar y botones).

## Rendimiento e interfaz (tanda 4)
- **Arranque**: el Web Worker que genera el mundo fallaba al cargar el código (el DOM simulado no soportaba `length()`) y todo se hacía en el hilo principal, bloqueando la página varios segundos; ahora funciona y el bloqueo del hilo principal baja de ~8 s a ~2 s en las pruebas.
- **Densidad de soldados** (`👥 Densidad`: Auto/Baja/Alta): presupuesto de soldados dibujados repartido entre las figuras; con muchos regimientos cada figura representa menos soldados. Tu regimiento siempre completo. Se recuerda.
- **Avisos**: en el Modo Batalla no salen avisos de campaña, se agrupan los repetidos, duran menos y salen arriba y centrados (ya no tapan «Combatir»).

## Más batallas (tanda 5)
Ahora hay 37 escenarios históricos (1805–1944) con filtro por época: Austerlitz, Leipzig, Ayacucho, Maipú, Konya, El Álamo, San Jacinto, Isly, Chillianwala, El Alma, Inkerman, Sebastopol, Magenta, Fredericksburg, Gravelotte, Plevna, Isandlwana, Rorke's Drift, Adua, Mukden, Tannenberg, el Marne, el Somme, Caporetto, Passchendaele, El Alamein, Kursk y las Ardenas, además de los nueve anteriores. Cada tarjeta muestra tamaño y terreno.

## Terreno destructible (destruccion.js)
Los edificios de los pueblos 3D se dañan con la artillería (cañones del campo, granadas del control de artillería): 3 niveles (grietas → tejado hundido y fuego → ruina de muros bajos). La ruina baja su cobertura a ~1,2 u. Coste: los pueblos pasan a edificios separados (~+90 llamadas de dibujo, menos triángulos). Límite: setos, vallas y muros sueltos NO se rompen.

## Clima y hora del día (clima_hora.js)
Menú: Hora (alba/mañana/mediodía/tarde/ocaso/noche) y Clima (despejado/lluvia/niebla/nieve), con valores históricos en ~20 escenarios (Alamein de noche, Austerlitz con niebla, Stalingrado con nieve…). El reloj avanza 1 h cada 90 s simulados. De noche: luna azulada, vista ×0,55 y fogonazos de las descargas con luz puntual; niebla: visibilidad ~650 u y vista ×0,7. Límite: la nieve no tiene copos 3D (cielo, niebla y barro); fogonazos nocturnos probados solo en SwiftShader.

## Objetivos por escenario (objetivos.js)
El bando A recibe un objetivo según su papel (atacante: capturar punto / quebrantar; defensor: mantener punto / resistir 8 min sim.). Anillo y columna en el campo 3D, rastreador con barra bajo la brújula, línea «Objetivo» en el menú y en la pantalla de resultado; cumplirlo o fracasarlo termina la batalla. Probado forzando el tiempo (resistir); capturar/quebrantar sin jugar a mano. 1 s sim ≈ 1 s real, así que mantener/resistir dura ~8 min reales.

## Campañas de batalla (campana_bm.js)
5 campañas de 2–4 batallas encadenadas (Napoleón, Unificación alemana, Alemania en la Gran Guerra, Camino aliado, Frente oriental). Progreso en localStorage ('v3_cpb'). Se arrastra: veteranía (+0,07 de instrucción por victoria), cuerpo diezmado (<55 % de supervivientes → un tamaño menos y −0,1), derrota = repetir. Botón «Siguiente batalla» recarga la página y deja el menú listo con el siguiente escenario. No hay héroes persistentes (solo el recuento de bajas causadas con el control de artillería). También se corrigió el botón «Otra batalla», que fallaba si el mundo aún no había cargado.

## Auditoría visual y anti-atravesar (B3A / AAT)
- `src/auditoria_visual.js` (`B3A.check`): informa de soldados dentro de obstáculos, flotando, matrices no finitas, obstáculos flotando/solapados, edificios flotando.
- `src/anti_atravesar.js`: en el render, soldados, caballos y piezas se sacan de cualquier obstáculo sólido (búsqueda en anillos).
- Obstáculos de campo: se rechazan sitios con pendiente fuerte, se apoyan en la esquina más baja y no se solapan entre sí ni con pueblos/fuertes.
- Pueblos: el terreno se allana bajo cada edificio (plataformas `tf.pg`) y el suelo 3D se reajusta; muros de fuertes siguen la pendiente.
- Destrucción de setos, vallas, muros y coberturas (`destruccion.js`). Límites: los árboles no caen; muros/setos fundidos en la geometría del pueblo no se destruyen.

## Ríos reales
- Fuera de los vados y puentes el agua no se pisa: los bloques ya no la cruzan y los soldados/caballos/piezas se sacan del cauce al dibujarlos. En un vado se va más despacio (×0,6) y la corriente arrastra río abajo.
- Los pueblos no ponen edificios, muros, carros ni adoquines sobre el cauce, un lago o un fuerte (se descartan esas parcelas).
- Los fuertes/reductos/baterías/trincheras no se levantan sobre agua: se desplazan al sitio seco más cercano.
- Corrección: el plano de fondo del suelo estaba a −0,9 u y tapaba el río con un polígono verde oscuro; ahora está a −45 u.
- La auditoría B3A ya no excluye muros de fuertes ni de pueblos de las comprobaciones (solo los colisores de pueblo en pendiente y las piedras, que son bloques semienterrados).

## Cráteres, árboles caídos y cercas rotas
- **Cráteres (`crateres.js`)**: cada impacto explosivo deja un cráter permanente (disco oscuro + anillo de tierra, orientado a la pendiente; máx. 140, se reciclan los viejos; un impacto encima de otro lo agranda). Los soldados lo buscan como refugio (entran, se tumban y se hunden ~0,5 u), los disparos de fuera aciertan ~35 % a quien está dentro, y no impide el paso. No se hacen en el río ni en lagos.
- **Árboles caídos (`arboles_caidos.js`)**: los obuses (radio ~4,5–7 u) y las balas redondas (~1,6 u) derriban árboles de bosques y huertos; caen alejándose del impacto en ~1,6 s y quedan tumbados.
- **Cercas de pueblo**: vallas, setos y muros de cercado de cada parcela se rompen con daño acumulado (o cuando el edificio llega a nivel 2): setos y vallas desaparecen, los muros quedan en escombro bajo y se pueden pasar. Corrige además que los muros bajos de pueblo se marcaban por error como puentes.
- Límites: los árboles caídos no dan cobertura ni bloquean; los cráteres no deforman la malla del terreno (el hundimiento es visual, por figura).

## Combate pulido y Fuerte v2 (nuevo)

**Combate individual (`npc_combate.js`, `combate_pulido.js`).** El radio de amenaza de cada soldado era fijo (190 u) mientras el bloque abre fuego a `190 × alcance del arma`: con fusil rayado los soldados se quedaban «parados» (idle) aunque su bloque disparaba. Ahora el radio escala con el arma. `combate_pulido.js` es la última capa sobre `b3Free`: si un soldado se mueve de verdad (>1 u/s) con un clip de locomoción hacia delante pero mira en otra dirección, usa el paso atrás/lateral (despacio) o gira hacia donde va (deprisa): nadie camina de espaldas ni corre de lado.

**Fuerte v2 (`fuerte_v2.js`).** Fortaleza de 150 × 110 u sobre una plataforma plana (sin árboles dentro):
- Muros de cortina de 4 u con **adarve** caminable (+5 u), parapeto con merlones, 4 torres y puerta con arco. **8 escaleras** de piedra (rampa suave con barandilla; es la única forma de subir). Si un tramo cae, el adarve se interrumpe.
- Patio: cuartel mayor de 4 habitaciones (puertas, ventanas, tabiques), 2 cuartuchos de guardia con ventanas sobre la entrada, 2 barracones, polvorín, cobertizos, pozo, cajas y barriles. Las paredes interiores paran las balas.
- **Explosivos:** el jugador coloca una carga (P) en cualquier muro, la puerta o un tabique a menos de 8 u (mecha de 6 s; empieza con 2). La IA atacante coloca una carga en la puerta tras ~22 s de asalto. `fvBlow` vuela todos los tramos en 7,5 u, deja escombros y daña a quien esté cerca.
- **Guarnición con puestos:** cada soldado recibe un puesto (puerta, adarve, ventana, ronda). Sube por la escalera (ruta A* en el patio), y en el adarve o la ventana usa el ciclo de cobertura (agachado → se asoma → apunta → dispara) tras el parapeto/alféizar. Si entra el enemigo en el patio, los de abajo contraatacan a la bayoneta y los del adarve siguen disparando. La guarnición del fuerte nuevo ahora se ve en 3D (antes estaba oculta).

## Zonas de daño y muerte del jugador (zonas_dano.js)
- Cada zona tiene efecto propio: cabeza (sacudida + aturdimiento), torso (pierdes aliento −25 % y sangras), brazo (el arma se tambalea), pierna (tropiezo, se agota la carrera). Salpicadura de sangre en jugador e IA (partícula `blood`).
- Muerte legible: clip distinto por zona y dirección del impacto, cámara que cae y rueda, destello rojo, viñeta, «HAS CAÍDO», causa (arma, distancia, zona) y cuenta atrás de 4,6 s (antes 0,9 s).

## Doctrina táctica de la IA (doctrina_ia.js)
Cada bloque de infantería puntúa 7 técnicas (línea, escaramuza, saltos, flanqueo, supresión, defensa, retirada combatiente) según época/arma, distancia, relación de fuerzas local, moral/organización, densidad de coberturas, fortificación cercana, flanco expuesto del enemigo y vecinos que maniobran; elige con histéresis (mín. 25 s) y el teniente lo grita. La IA individual (`npc_combate.js`) lee `blk.tech`: línea = salvas de pie sin cubrirse; escaramuza = cobertura y fuego libre; saltos = media sección avanza mientras la otra cubre; flanqueo = un grupo se abre 14–24 u por un costado; supresión = fuego rápido e impreciso (−45 % de acierto sobre el jugador); defensa = tras parapetos; retirada = retroceden de cara al enemigo (paso atrás) mientras otros disparan.

## Auditoría (cambios)
El auditor visual acepta que una figura esté a ras de suelo o en el fondo del cráter, y ya no marca los cráteres como obstáculos flotantes (son huecos, no sólidos). Barrido de 8 escenarios/terrenos: 0 errores, 0 soldados dentro de obstáculos, 0 solapamientos.

## Puntero libre (puntero_libre.js)
En el control del soldado la mira sigue al ratón: sin captura del puntero, retícula dibujada bajo el cursor y disparos por el rayo de la cámara a través del cursor. Cerca de los bordes de la pantalla (≈62 % horizontal, 72 % vertical) la cámara gira hacia ese lado. Se puede volver al modo clásico (ratón capturado) en Ajustes (O → «Puntero libre»).

## Elección de arma y regimiento, bayoneta y caballería activa
- **Antes de combatir** puedes elegir arma (Infantería / Caballería / Artillería, con el nº de regimientos) y un regimiento concreto de la lista (o «primera línea, automático»). Si caes, reapareces en la misma arma.
- **Bayoneta:** empiezas con ella calada (B la descala); E o clic central golpea: estocada con bayoneta, culatazo sin ella. Con la bayoneta calada, el clic de disparo a quemarropa se convierte en estocada.
- **Caballería (`caballeria_ia.js`):** cada regimiento puntúa objetivos (artillería sin protección, infantería desorganizada o con el flanco abierto, contracarga contra caballería; nunca cuadros) y carga; ≥ 36 s entre cargas, máx. 3 a la vez por bando. Contra el jugador, los jinetes enemigos que cargan dan sablazos a < 4 u y los que están en «fuego» disparan la carabina.

## Corrección: salto a la vista del mapa durante ~1,6 s
Cuando una baja del bloque eliminaba de la lista la figura del hueco del jugador, `soldCamera` devolvía «falso» y se dibujaba la cámara libre (mapa entero) hasta que, 1,6 s después, elegía otro hueco. Ahora, con el control activo, cambia de hueco al instante (o usa la posición del jugador) y la cámara no se suelta.

## Pulido del puntero libre (tareas 2–3)
- Ajustes (O): «Giro en los bordes» 30–250 % (`PUL.cfg.edgeRate`). Si el mando mueve el stick derecho, el puntero libre cede 2,5 s (`PTL.padT`). Táctil: sin cambios (el toque actúa como clic de ratón).
- El aviso de inicio ya no dice «captura el ratón» cuando el puntero es libre. Bayoneta del modelo algo más gruesa/larga.

## Caballería/artillería jugables (tarea 4)
- Jinete: clic derecho = pistola (cono frontal, 45 u, recarga 3 s, probabilidad baja con la distancia y el aire). Los caballos heridos ya existían (55 % de los impactos).
- Artillero: aviso «Impacto: N bajas enemigas» tras cada explosión (además del observador de corto/largo).

## Sonido del daño (tarea 5) — `sonido_dano.js`
Quejido distinto por zona (cabeza/torso/brazo/pierna), pitido de aturdimiento (herida en la cabeza o explosión a < 14 u, con el mundo amortiguado ~2 s), sonido de muerte por causa (bala/bayoneta/sable/metralla/sangrado) y `SFX.shot` para la pistola. Sintetizado, sin ficheros. Probado que no lanza errores; no se ha escuchado.

## Puerta atrancable (tarea 6)
- IA: a los 4 s de asalto la guarnición atranca la puerta (`f._bar`): los zapadores esperan 34 s en lugar de 22 y la mecha dura 9 s en lugar de 6.
- Jugador defensor: **L** a < 10 u de la puerta la atranca/desatranca (se mantiene aunque no haya asalto). Sin modelo 3D propio de las vigas (solo aviso y efecto).
- Las escalas y el petardo de la IA ya existían (`asalto_fuertes.js`, `fuerte_v2.js`); no se añadió un asalto individual de soldados IA con escalas.

## Corrección de caballería y artillería jugables
- **Causa de «no puedo disparar/apuntar»:** el ratón solo funcionaba con el puntero capturado; ahora caballería y artillería usan el puntero libre. Un clic rápido (pulsar y soltar entre dos fotogramas) se recordaba 0 s y se perdía: ahora se guarda 220 ms (`SOLD.tap`).
- **Cañón:** el cursor a izquierda/derecha gira la pieza y arriba/abajo la eleva (zona muerta 6 %); clic dispara; A/D/W/S siguen afinando. La pieza no se desplaza (va montada en su dotación).
- **Jinete:** Mayús = esprint (galope); aires Paso 4 / Trote 9 / Galope 19 u/s, aceleración mayor; clic = sablazo si hay alguien al alcance y pistola si no; clic dcho. = pistola (2,2 s). Los jinetes enemigos ya no son inmunes: radio de embestida 4,2 u, 80 % de efecto a ≥ 5 u/s, no se repiten los ya caídos ni se golpea a aliados. Combate a ×0,22 con jinete (los rivales parecían demasiado rápidos).

## Ataque y defensa de fuertes: revisión
- **Fallo encontrado:** en terreno «fuerte» el fuerte se colocaba en x=330/1590, unos 200–300 u detrás de la línea defensiva (que se despliega en x≈600–680). La batalla se libraba en el centro y el fuerte nunca entraba en juego (ni un atacante a < 135 u de la obra en 250 s de simulación). Ahora el fuerte está en x=520 (defensor A) / 1400 (defensor B), pegado a la línea.
- **IA atacante** (`asedio_ia.js`, SIA): pasados 45 s, el bando que no controla el jugador lanza oleadas de infantería (2 a la vez; 4 con brecha o < 70 % de solidez) con plan `target` sobre la guarnición.
- **Medido (observador, ×4, Waterloo):** campo abierto A 571 / B 324 y con fuerte A 551 / B 348 → el fuerte casi no altera el resultado; el sesgo (el atacante pierde ~4:1) viene del modelo general, no del fuerte. No se ha reequilibrado: faltan mediciones con el rol invertido y con jugador.

## Cañones movibles
Mayús + WASD empuja la pieza (≈1,1 u/s adelante/atrás, 0,7 de lado, hasta 150 u del puesto original; respeta obstáculos). Si la pieza aparece dentro de una obra u obstáculo, se aparta al empezar el control. El desplazamiento se guarda como diferencia respecto al hueco del bloque, así que sigue a la unidad si esta se mueve. La dotación (resto de figuras) no se desplaza con la pieza.

## Cañón: apuntar con el ratón y explosión del proyectil
- **Apuntado:** la boca de fuego sigue al cursor. Se traza el rayo de la cámara por el cursor hasta el terreno; el rumbo es el del punto y la elevación se calcula con la balística real del juego (`spElevFor`, incluye la resistencia del aire). La pieza gira con velocidad limitada (2,4 rad/s rumbo, 0,9 elevación). Los bordes de la pantalla giran la cámara (independiente de la pieza). Cursor sobre el horizonte: rumbo del rayo y elevación 0,45. El alcance mostrado ya es el real.
- **Proyectil:** la bala maciza ya no «rebota sin más»: primer impacto con destello, humo, polvo, cráter, sonido de explosión y daño en 7 u; cada rebote y el final dañan en 3,5 u. En la prueba (blanco a 140 u) cayó a 15–20 u y mató 2 soldados con 2 tiros.
- Límite: el alcance depende de la altura del terreno (la solución supone suelo plano al calcular la elevación).

## Animaciones de movimiento de caballos y cañones
- **Caballo del jugador:** usa los aires reales: `cab_paso/trote/galope`, `cab_galope_carga` (enemigo a < 38 u de frente), `cab_giro_izq/der` al girar al galope, `cab_retroceso` (parado y S: recula a 1,6 u/s) y los clips de lanza si el jinete la lleva. Ataque: `cab_sable_ataque` o `cab_lanza_ataque`.
- **Cañón empujado (Mayús+WASD):** se dibuja enganchado con las ruedas rodando (`art_rodar_paso`) y el tiro de caballos al paso, sin repetir la maniobra de enganche de 8 s. Las ruedas giran a velocidad fija del clip, no ligadas a los ~1 u/s reales.
- Corregido un fallo propio (`want` constante) que desactivaba el visor 3D al retroceder.

## Equilibrio, dificultad y clima
- `equilibrio_ia.js`: freno suave a las bajas del bando que va muy por delante (a partir de 1,25:1 en hombres, hasta un 50 % de bajas anuladas), para que el ganador no salga casi ileso. Medido en Königgrätz (semillas 5 y 9) y Solferino: la razón de bajas ganador/perdedor bajó de ~12:1 a ~2–6:1.
- Dificultad (constructor): Fácil = tus soldados caen un 25 % menos; Normal; Difícil = los enemigos aguantan un 25 % más.
- Lluvia/nieve: más encasquillamientos (sílex +25 %, pistón +8 %). Caballería: el doble de lenta entre árboles y barro.
- La rueda de órdenes del pelotón (tecla V, 1–8) ya existía.

## IA, salto/escalada, bando y gráficos
- IA: los soldados ya no andan de espaldas hacia la amenaza (giran), se desatascan si no avanzan en 2,5 s y, si estás a ≤5,5 m, usan la bayoneta (los valientes cargan hasta ~40 m).
- Tecla **J**: saltar; junto a un obstáculo, J lo trepa (muros bajos, paredes hasta ~9 u con animación de escalada) y puedes quedarte encima.
- Al empezar aparece un cartel «LUCHAS POR <país> · ATACAS/DEFIENDES» y queda la etiqueta «TU BANDO» bajo el minimapa.
- Gráficos: mapa de tonos ACES + viñeta (`GFX3.on=false` lo apaga); los fuertes ya no flotan sobre el terreno y las torres son redondas.

## Rendimiento y heridos
- Resolución dinámica de la batalla 3D (`B3Q`): si los fotogramas pasan de ~30 ms baja la escala hasta 0,5 y la recupera sola; `B3Q.auto=false` la fija. Las balas usan una esfera de 44 triángulos.
- Los heridos que esperan camillero se arrastran de espaldas hasta 9 m hacia el puesto de socorro y piden «¡Médico!».

## Auditoría de IA y mapas (anti-parados)
- `anti_parados.js`: descarta retiradas ya completadas, hace salir a buscar al enemigo a las líneas defensivas/unidades quietas (también las ancladas a un pueblo/fuerte), descarta planes de defensa lejanos en los que la unidad está encallada y rompe atascos entre bloques con un desplazamiento lateral.
- Giro más rápido para la caballería y para quien avanza de espaldas; en `victoria` el rumbo sigue a la velocidad.
- Vista en primera persona: `tumbado_vm`/`rodilla_vm` eran transiciones y se repetían como estado base (temblor de arma y cámara); ahora solo se reproducen una vez. Temblor por cansancio menor agachado/tumbado.
- Obras defensivas: la planta se muestrea cada ≤5 u y el cauce del río (aunque tenga puente) cuenta como agua.

## Bayoneta, visión y animación
- `melee_realista.js`: la bayoneta del jugador mata mucho menos (cansancio, bajas recientes, rival en guardia; a veces solo hiere o lo paran), golpe de 0,9 s y gasta aliento; el jugador no atraviesa a los soldados enemigos (separación 1 u).
- `npcSeesPlayer` (npc_combate.js): los enemigos solo reaccionan si te ven: radio 105 de pie, 70 de rodillas, 38 tumbado (×1,2 andando, ×1,55 corriendo; disparar te delata hasta 150) y sin cobertura entre medias; recuerdan 5 s. Más soldados cargan a la bayoneta si te ven cerca.
- Animación: los bloques cuentan como «en marcha» desde velocidad 3 (antes 8) y los soldados vuelven a su hueco andando, no deslizándose.
- Calidad: render hasta 2560 px de ancho con suavizado alto al copiar al visor y anisotropía 8 en el suelo.

## Humo y botín (`humo_botin.js`)
- El humo de pólvora corta la vista de los soldados enemigos; si te pierden dentro de un banco de humo, solo te recuerdan ~2 s.
- Cartuchera más corta (A 16, B 22, C 40, D 45, E 40 + el cargador; ajustado midiendo batallas de 78–137 s). **Y** registra al caído más cercano (2,2 s, sin correr) y da el 25–55 % del máximo. Aviso al quedar el 25 %.
- Las heridas persistentes (brazo, pierna, sangrado, vendaje con H) ya existían en `zonas_dano.js`/`soldado_real.js`.

## Bayoneta: los soldados ya no «siguen disparando» (npc_combate.js)
Si te ven a ≤ 6 u acuchillan aunque estén apuntando o recargando; a ≤ 28 u cargan a la bayoneta (si llevas la tuya calada, estás a < 14 u o acabas de golpear), salvo los tímidos (15 %) y los clavados por el fuego. Antes solo cambiaban a bayoneta al terminar de apuntar.

## Fuertes: suelo, puerta y artillería de asedio
- Las plantas de las habitaciones y el puente del portón son suelo caminable (entran en `b3H` vía `v.walks`; el margen de búsqueda del fuerte pasó de 4 a 10 u para cubrir el puente).
- **K** junto a la puerta (< 10 u, bando defensor) la abre/cierra. Abierta: no bloquea, las hojas se pliegan hacia dentro, cuenta como brecha (la IA atacante asalta con más oleadas y no necesita volarla) y la guarnición no la atranca sola. L atranca (cierra y bloquea) como antes.
- Artillería atacante (IA): las baterías pares se adelantan a ~230 u de la puerta del fuerte y la baten; las impares siguen en el frente.

## Río con física, puentes y zapadores
- El río mide 42-58 u de ancho y tiene cauce hundido con agua animada (shader de corriente). Solo se cruza por puentes (1-2 por mapa, 26 u de ancho) o por los vados históricos de los escenarios con vado.
- Jugador, soldados y bloques no pisan el cauce (`covPush`, `bvTerrAt`); los bloques rodean hasta el paso. Los puentes tienen modelo 3D (tablero, barandillas, pilotes).
- Pontones: los tienden 8 zapadores (modelo `zapador`, animación de marcha y de cavar) que llegan de retaguardia, trabajan en la cabeza del puente y se retiran. La IA atacante los construye si hay pocos pasos (`fmAi`). Tardan ×1.7 más que antes.
- Código: `src/rio_zapadores.js`; generación en `terreno2.js` y `pueblos.js`.

## Rigor histórico
- Cada escenario histórico se libra en la provincia del mundo más cercana al lugar real (tabla `HIST` en `src/rigor_historico.js`, con lon/lat). Ejemplos: Waterloo → Bélgica, Borodinó → Moscú, Stalingrado → Don y Kuban, Ayacucho → Perú, El Alamein → Egipto.
- El título usa el nombre real del lugar y los pueblos del mapa llevan primero los nombres reales de la batalla (Hougoumont, La Haye Sainte, Plancenoit, Floing, Bazeilles…); los que sobran conservan nombres de la región.
- Batallas libres/aleatorias: siguen eligiendo provincia por bioma.
