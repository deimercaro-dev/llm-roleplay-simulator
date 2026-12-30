<img src="docs/images/social.png" alt="LLM Roleplay Simulator. Una videollamada donde todos los demás son IA." width="100%">

# LLM Roleplay Simulator

Una videollamada donde todos los demás son personajes de IA. Dirige una reunión, practica una entrevista, escucha un debate o compara modelos en vivo.

[![Release](https://img.shields.io/github/v/release/deimercaro-dev/llm-roleplay-simulator?include_prereleases&label=release&color=111111)](https://github.com/deimercaro-dev/llm-roleplay-simulator/releases)

[Descargar](https://github.com/deimercaro-dev/llm-roleplay-simulator/releases) · [Guía de instalación](docs/INSTALL.md) · [Ejecutarlo desde el código](#ejecutarlo-desde-el-código) · [Cómo funciona](#cómo-funciona) · [Read in English](README.md)

![Llamada en vista de orador: Fernanda habla con subtítulos en vivo, el resto del equipo espera debajo y la conversación está a la derecha](docs/images/es-speaker.webp)

> **Estado.** Versión temprana. Arranca en modo demo, con respuestas de ejemplo, así que puedes probarla sin clave. Para conversaciones reales añades tu propia clave de un proveedor con plan gratuito. Las descargas de la v0.1.0 todavía muestran la interfaz anterior.

## Qué puedes hacer

- **Dirigir una reunión.** Trabaja con un equipo de proyecto que se presenta, se reparte las tareas y recuerda lo decidido.
- **Practicar.** Enfréntate a un panel de entrevista técnica o entra a una llamada de oficina para entrenar un idioma.
- **Observar.** Sigue un debate sobre Rust y C, o pon a tres modelos ante el mismo incidente de producción y compara su velocidad y sus errores.
- **Hablar o escribir.** Usa el micrófono o el teclado, cambia el tema a mitad de la llamada e interrumpe a quien habla.
- **Guardar el acta.** Al colgar, un modelo escribe un informe final. La llamada queda en tus grabaciones.

| Elige una sala                                                                                              | Galería                                                                                                                    |
| ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| ![Inicio con el equipo de proyecto, el tema de la reunión y el botón para entrar](docs/images/es-home.webp) | ![Vista de galería con siete personajes y tú](docs/images/es-gallery.webp)                                                 |
| **Mesa**                                                                                                    | **Comparativa de modelos**                                                                                                 |
| ![Vista de mesa con todos alrededor de la frase actual](docs/images/es-table.webp)                          | ![Llamada de comparativa con un marcador en vivo de turnos, errores y velocidad por modelo](docs/images/es-benchmark.webp) |

Las cifras del marcador son del modo demo, no de modelos reales.

## Cómo funciona

```mermaid
flowchart LR
    YOU["Tú<br/>voz o texto"] --> APP["Cliente<br/>Expo"]
    APP -- "tRPC" --> HUB["Servidor<br/>Hono"]
    HUB -- "eventos en vivo (SSE)" --> APP
    HUB --> DIR["Director<br/>elige quién habla"]
    DIR --> CAST["Personaje<br/>responde en su turno"]
    CAST --> LLM["Tu proveedor<br/>o la demo sin conexión"]
    HUB --> DB[("SQLite<br/>llamadas, memoria, ajustes")]
```

- **Nadie se pisa.** Un director elige quién habla con un modelo rápido. Si el modelo falla, lo sustituye un conjunto de reglas. Siempre hay límites fijos: un solo micrófono, turnos equitativos y un máximo de turnos seguidos de IA.
- **Un corte de conexión no pierde la llamada.** Cada respuesta llega palabra a palabra como eventos numerados, y el cliente sigue desde el último que recibió.
- **Tus datos se quedan en tu equipo.** Las llamadas, la memoria del equipo y tu clave se guardan en un archivo SQLite local. La clave está ahí en texto plano y solo se envía al proveedor que elijas.
- **Las capas se comprueban.** La lógica del dominio no conoce el servidor ni la interfaz, y una regla de dependencias lo verifica en cada comprobación.

## Ejecutarlo desde el código

Necesitas Node.js 24 y pnpm 12.

```bash
git clone https://github.com/deimercaro-dev/llm-roleplay-simulator.git
cd llm-roleplay-simulator
pnpm install
```

Arranca el servidor y la web en dos terminales:

```bash
pnpm --filter @sim/server dev
```

```bash
pnpm --filter @sim/client web
```

Abre http://localhost:8081. Para usar modelos reales, entra en **Configuración**, elige un proveedor y pega tu clave. Sirven OpenRouter, Groq, NVIDIA NIM, Mistral, Gemini y cualquier API compatible con OpenAI.

## Estructura del proyecto

```text
packages/
  contracts/   tipos y esquemas compartidos (Zod)
  core/        reglas de turno, director, prompts e informes
  llm/         conexión con proveedores y modelo demo sin conexión
  scenarios/   salas y personajes
apps/
  server/      Hono, tRPC, eventos en vivo y SQLite
  client/      app Expo: salas, llamada, grabaciones y memoria
  desktop/     ventana Tauri que arranca el servidor
```

`pnpm check` ejecuta tipos, estilo, pruebas y reglas de capas. El empaquetado, los modelos locales y el flujo de ramas están en la [guía de desarrollo](docs/DEVELOPMENT.md).
