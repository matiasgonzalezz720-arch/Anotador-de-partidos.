# Anotador de partidos

Aplicación web de escritorio para registrar partidos de fútbol, llevar el marcador
en vivo y consultar el historial y las estadísticas.

## Funcionalidades

- Cronometro y marcador para partidos en vivo.
- Registro de goles por jugador, minuto, equipo y asistente.
- Formulario para partidos finalizados o programados.
- Registro de fecha, competicion, equipos y resultado.
- Goleadores y asistentes separados por equipo.
- Historial de partidos con búsqueda y eliminación.
- Estadísticas generales, ranking de goleadores y asistentes.
- Historial cara a cara entre equipos.
- Persistencia local mediante `localStorage`.
- Importación de archivos `.txt` en los cuatro apartados. El contenido se conserva
  en el navegador y se muestra respetando los saltos de línea.
- En **Registrar partido**, el archivo puede usar claves separadas por `:` o `=`,
  o un objeto JSON con campos del formulario.
- En **Partidos y resultados**, un JSON con un array de partidos puede incorporarse
  al historial. También se aceptan archivos de texto plano con marcadores
  `* fecha 01` y líneas `Equipo local goles-goles Equipo visitante`.

## Archivos

- `index.html`: estructura y vistas de la aplicacion.
- `styles.css`: diseño, colores y adaptación responsive.
- `script.js`: navegación, formulario, anotador, historial y estadísticas.
- `README.md`: documentación del proyecto.

## Uso

1. Abre `index.html` en un navegador moderno.
2. Usa **Anotador en vivo** para controlar el cronómetro y añadir goles.
3. Usa **Registrar partido** para guardar un partido manualmente.
4. Consulta los registros en **Partidos y resultados**.
5. Abre **Historial y estadísticas** para consultar rankings e enfrentamientos.

Los datos se guardan en el navegador actual. Si se borran los datos de sitios
o se usa otro navegador/perfil, el historial no estará disponible en ese
navegador/perfil.

## Importar archivos .txt

Cada apartado incluye un selector **Importar archivo de texto**. Al elegir un
archivo `.txt`, su contenido se muestra dentro de la página y se guarda por
apartado en `localStorage`. La importación puede eliminarse con **Eliminar
importación**.

Ejemplo de texto para **Registrar partido**:

```text
Fecha: 2026-12-17
Competición: Liga
Estado: Finalizado
Equipo local: Águilas
Goles local: 2
Equipo visitante: Leones
Goles visitante: 1
```

Para importar partidos al historial, el archivo debe contener un array JSON.
También se aceptan campos en inglés como `date`, `competition`, `homeTeam`,
`awayTeam`, `homeScore` y `awayScore`.

También puede importarse texto plano con este formato:

```text
* fecha 01
EQUIPO LOCAL 2-1 EQUIPO VISITANTE
OTRO LOCAL 0-0 OTRO VISITANTE
```

Cada bloque se guarda como una ronda/competición `Discord - fecha 01`, como
partido finalizado. Los partidos repetidos no se vuelven a añadir.

## Importar goleadores y asistentes

En **Historial y estadísticas** se puede importar el archivo Markdown/TXT
`goleadores.txt`. El importador reconoce tablas con columnas `Pos`, `Jugador`,
`Equipo` y `Goles`, y tablas con `Asistencias`. Los datos se muestran en sus
respectivos rankings y se guardan en `localStorage`. **Eliminar importación**
oculta/quita el archivo mostrado en el apartado, pero no elimina los rankings
guardados en la página.

## Importar goles y asistentes en el anotador en vivo

El apartado **Anotador en vivo** acepta el mismo formato `Clave: Valor`:

```text
Equipo local: Águilas
Equipo visitante: Leones
Goles local: 2
Goles visitante: 1
Goleadores local: Juan Pérez, Luis Díaz
Goleadores visitante: Carlos Ruiz
Asistentes local: Pedro Gómez, Mario Silva
Asistentes visitante: Ana Torres
Minutos local: 12, 67
Minutos visitante: 34
```

Los goles se crean dentro del marcador en vivo usando los nombres y minutos
indicados. Si no se incluyen goleadores/asistentes, los goles se registran
igualmente sin esos datos.

## Tecnologías

HTML, CSS y JavaScript sin dependencias externas ni proceso de compilación.
