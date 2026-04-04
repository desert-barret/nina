# Nina Back — WhatsApp Conversational AI Platform · API

> Motor de chatbot multiagente para WhatsApp con flujos visuales, IA generativa y gestión de soporte en tiempo real.

---

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [API Reference](#api-reference)
- [Environment Variables](#environment-variables)
- [Installation & Setup](#installation--setup)
- [Deployment](#deployment)
- [Diagrams](#diagrams)
- [Engineering Practices](#engineering-practices)
- [Scalability](#scalability)

---

## Overview

**Nina Back** es la API central de una plataforma de atención al cliente sobre WhatsApp. Permite a las organizaciones:

- Crear y gestionar **múltiples bots** con configuración independiente
- Diseñar **flujos conversacionales** (sin código) a través de un editor visual
- Integrar **IA generativa** (GPT-4o) con contexto de base de conocimiento propia
- Gestionar conversaciones en tiempo real con **toma de control humano**
- Operar sobre WhatsApp vía **Meta Cloud API** y **YCloud**
- Cerrar conversaciones automáticamente por inactividad o fin de flujo

### Problema que resuelve

Los equipos de soporte manejan alto volumen de consultas repetitivas en WhatsApp. Nina automatiza la primera línea de atención, escala a IA para consultas complejas y deriva a humanos cuando es necesario, todo desde un dashboard centralizado.

---

## Architecture

### Architectural Pattern

**Modular Monolith** — organización por dominios de negocio cohesivos con fronteras de módulo bien definidas. Cada módulo encapsula su propia entidad, servicio, controlador y DTOs. Los módulos se comunican únicamente a través de interfaces de servicio exportadas, no directamente entre repositorios.

```
HTTP Request
    │
    ▼
[ Guard (JWT) ]
    │
    ▼
[ Controller ]   ← Routing & input mapping
    │
    ▼
[ Service ]      ← Business logic & orchestration
    │
    ├── [ Repository (TypeORM) ]  ← DB access
    ├── [ External Service ]      ← OpenAI / Meta / YCloud
    └── [ Other Module Service ]  ← Cross-domain via DI
```

### Módulos de dominio

| Módulo | Responsabilidad |
|---|---|
| `auth` | JWT auth, registro, login, strategy |
| `bots` | CRUD de bots, configuración por tenant |
| `conversations` | Estado de conversaciones, modo humano/bot, cierre |
| `messages` | Motor de decisión: flujos → IA → FAQ → fallback |
| `flows` | CRUD de flujos, motor de ejecución de nodos |
| `knowledge-base` | Importación CSV, contexto FAQ para IA |
| `ai` | Integración OpenAI GPT-4o + Whisper |
| `webhooks` | Normalización de payloads Meta / YCloud |
| `integrations` | Gestión de canales WhatsApp por bot |
| `tickets` | Sistema de tickets vinculado a conversaciones |
| `analytics` | Métricas de conversaciones, mensajes y tiempos |
| `media` | Upload, storage y transcripción de audio |
| `categories` | Taxonomía de categorías y subcategorías |
| `companies` | Multi-tenant: empresas y sus usuarios |

### Decisiones técnicas clave

- **Engine de flujos por nodos** — cada mensaje entrante recorre un grafo de nodos (MESSAGE → QUESTION → CONDITION → ACTION → AI → END). Sin recursividad peligrosa: límite de 20 iteraciones por ejecución.
- **Cierre de conversación lazy** — al recibir un mensaje se verifica si la conversación lleva >1h inactiva. Cero polling, cero loops en memoria.
- **Batch cleanup horario** — un solo `UPDATE WHERE lastMessageAt < NOW()-1h` por cron. Sin carga por conversación.
- **AI-first con fallback en capas** — flujo activo → IA con contexto FAQ → match directo FAQ → keyword trigger.
- **Normalización de webhooks** — Meta y YCloud producen payloads distintos. `WebhooksService` normaliza a `NormalizedMessage` antes de procesar.

---

## Tech Stack

| Categoría | Tecnología | Versión |
|---|---|---|
| Runtime | Node.js | 18+ |
| Framework | NestJS | 10 |
| Lenguaje | TypeScript | 5 |
| ORM | TypeORM | 0.3 |
| Base de datos | MySQL | 8 |
| IA | OpenAI SDK (GPT-4o-mini + Whisper) | 4 |
| HTTP Client | Axios | 1.6 |
| Auth | JWT (passport-jwt) | — |
| Validación | class-validator / class-transformer | — |
| Scheduler | @nestjs/schedule | 4 |
| Seguridad | bcryptjs | — |

---

## Project Structure

```
backend/
├── src/
│   ├── app.module.ts              # Root module — imports globales
│   ├── main.ts                    # Bootstrap, CORS, validación, prefijo /api
│   └── modules/
│       ├── ai/                    # OpenAI: chat con contexto, transcripción Whisper
│       ├── analytics/             # Métricas de conversaciones y mensajes
│       ├── companies/          # Multi-tenant: apps y usuarios de apps
│       ├── auth/                  # Login, JWT strategy, guards
│       ├── bots/                  # Configuración de bots por tenant
│       ├── categories/            # Categorías y subcategorías para clasificación
│       ├── conversations/
│       │   ├── conversation-cleanup.service.ts  # Cron batch cierre por inactividad
│       │   ├── conversations.service.ts         # Lógica de estado y control
│       │   └── entities/conversation.entity.ts  # Status, modo, prioridad, flowState
│       ├── flows/
│       │   ├── flow-engine.service.ts   # Motor de ejecución de nodos
│       │   ├── flows.service.ts         # CRUD de flujos
│       │   └── entities/               # Flow, FlowNode, FlowEdge
│       ├── integrations/          # Canales WhatsApp (Meta / YCloud)
│       ├── knowledge-base/        # CSV import → FAQ flows, contexto IA
│       ├── media/                 # Upload multipart, descarga, transcripción
│       ├── messages/
│       │   └── messages.service.ts  # Motor de decisión principal
│       ├── tickets/               # Tickets vinculados a conversaciones
│       ├── users/                 # Gestión de usuarios internos
│       └── webhooks/              # Normalización Meta / YCloud → NormalizedMessage
├── scripts/
│   └── clean-flow-names.js        # Utilidad one-time: limpia nombres en DB
├── uploads/                       # Archivos de media (excluido de git)
├── .env.example                   # Plantilla de variables de entorno
├── .gitignore
└── package.json
```

---

## API Reference

### Authentication

Todos los endpoints (excepto webhooks y auth) requieren `Authorization: Bearer <token>`.

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@empresa.com",
  "password": "secret"
}
```

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { "id": 1, "email": "admin@empresa.com", "role": "admin" }
}
```

---

### Bots

| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/bots` | Lista todos los bots |
| `GET` | `/api/bots/:id` | Detalle de un bot |
| `POST` | `/api/bots` | Crear bot |
| `PUT` | `/api/bots/:id` | Actualizar bot |

---

### Conversations

| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/conversations/bot/:botId` | Lista conversaciones (filtro por `?status=active`) |
| `GET` | `/api/conversations/:id` | Detalle con mensajes |
| `POST` | `/api/conversations/:id/close` | Cierre manual |
| `POST` | `/api/conversations/:id/take` | Agente toma control |
| `POST` | `/api/conversations/:id/release` | Agente libera control |
| `POST` | `/api/conversations/:id/message` | Agente envía mensaje |
| `PATCH` | `/api/conversations/:id/priority` | Actualizar prioridad |

**Ejemplo — Tomar control:**
```http
POST /api/conversations/42/take
Authorization: Bearer <token>

{ "applicationId": 3 }
```

---

### Flows

| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/flows/bot/:botId` | Lista flujos del bot |
| `GET` | `/api/flows/:id` | Flujo con nodos y edges |
| `POST` | `/api/flows/bot/:botId` | Crear flujo |
| `PUT` | `/api/flows/:id` | Actualizar metadatos |
| `PUT` | `/api/flows/:id/canvas` | Guardar canvas completo (nodos + edges) |
| `DELETE` | `/api/flows/:id` | Eliminar flujo |

**Ejemplo — Guardar canvas:**
```http
PUT /api/flows/7/canvas
Authorization: Bearer <token>

{
  "entryNodeId": "node_abc123",
  "nodes": [
    {
      "nodeId": "node_abc123",
      "type": "message",
      "label": "Bienvenida",
      "config": { "message": "¡Hola! ¿En qué te puedo ayudar?" },
      "position": { "x": 100, "y": 100 }
    }
  ],
  "edges": []
}
```

---

### Webhooks (WhatsApp)

| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/webhooks/meta/:botId` | Verificación Meta webhook |
| `POST` | `/api/webhooks/meta/:botId` | Mensajes entrantes Meta |
| `POST` | `/api/webhooks/ycloud/:botId` | Mensajes entrantes YCloud |

---

### Knowledge Base

| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/knowledge-base/bot/:botId` | Lista flujos FAQ |
| `POST` | `/api/knowledge-base/bot/:botId/import` | Importar CSV y generar flujos |
| `DELETE` | `/api/knowledge-base/bot/:botId` | Eliminar todos los flujos FAQ |

**Formato CSV:**
```
name;typeService;"[array JSON de FAQs]";imageUrl
Pagos;1;"[{\"title\":\"¿Cómo recargo?\",\"details\":\"Ve a Billetera...\",\"keyword\":\"recarga\"}]";
```

---

### Tickets

| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/tickets/app/:appId` | Lista tickets de una aplicación |
| `POST` | `/api/tickets` | Crear ticket |
| `PATCH` | `/api/tickets/:id/status` | Cambiar estado |
| `POST` | `/api/tickets/:id/comments` | Agregar comentario |
| `PATCH` | `/api/tickets/:id/assign` | Asignar agente |

---

## Environment Variables

| Variable | Descripción | Ejemplo |
|---|---|---|
| `PORT_SERVER` | Puerto del servidor HTTP | `4000` |
| `DB_HOST` | Host de MySQL | `35.226.73.203` |
| `DB_PORT` | Puerto MySQL | `3306` |
| `DB_NAME` | Nombre de la base de datos | `nina` |
| `DB_USERNAME` | Usuario MySQL | `root` |
| `DB_PASSWORD` | Contraseña MySQL | `secret` |
| `SYNCHRONIZE` | Auto-sync schema TypeORM (`TRUE` solo en dev) | `FALSE` |
| `JWT_SECRET` | Clave secreta para firmar tokens | `change_me_in_prod` |
| `JWT_EXPIRES_IN` | TTL del token JWT | `7d` |
| `OPENAI_API_KEY` | API key de OpenAI | `sk-proj-...` |
| `OPENAI_DEFAULT_MODEL` | Modelo GPT a usar | `gpt-4o-mini` |
| `OPENAI_WHISPER_MODEL` | Modelo de transcripción | `whisper-1` |
| `META_APP_SECRET` | Secret de la app Meta | — |
| `META_VERIFY_TOKEN` | Token de verificación webhook Meta | `nina2026` |
| `META_API_VERSION` | Versión de la Graph API | `v19.0` |
| `YCLOUD_API_KEY` | API key de YCloud | — |
| `NODE_ENV` | Entorno de ejecución | `development` |

Copia `.env.example` como `.env` y completa los valores:

```bash
cp .env.example .env
```

---

## Installation & Setup

### Prerrequisitos

- Node.js 18+
- MySQL 8+
- npm 9+

### Desarrollo local

```bash
# 1. Clonar repositorio
git clone https://github.com/tu-org/backend.git
cd backend

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env
# Editar .env con tus credenciales

# 4. Iniciar en modo watch
npm run start:dev
```

La API queda disponible en `http://localhost:4000/api`.

### Producción

```bash
# Compilar TypeScript → JavaScript
npm run build

# Iniciar servidor compilado
npm start
```

---

## Deployment

### Servidor Linux (recomendado: PM2)

```bash
# Instalar PM2 globalmente
npm install -g pm2

# Iniciar aplicación
pm2 start dist/main.js --name nina-backend

# Guardar configuración para reinicios
pm2 save
pm2 startup
```

### Variables de entorno en producción

Nunca hardcodear credenciales. Usar:
- Variables de entorno del sistema operativo
- Secrets de tu plataforma de CI/CD (GitHub Secrets, GitLab CI Variables)
- Un gestor de secretos (AWS Secrets Manager, Vault)

### Consideraciones

- Configura un **reverse proxy** (nginx) delante del servidor Node.js
- Usa **HTTPS** en producción (Let's Encrypt / Cloudflare)
- La carpeta `uploads/` debe estar en un volumen persistente o servida desde S3/GCS
- Configura `SYNCHRONIZE=FALSE` en producción; usa migraciones TypeORM para cambios de esquema

---

## Diagrams

### Arquitectura de módulos

```mermaid
graph TD
    WH[Webhooks\nMeta / YCloud] --> MS[MessagesService\nMotor de decisión]
    MS --> FE[FlowEngineService\nMotor de nodos]
    MS --> AI[AiService\nGPT-4o + contexto]
    MS --> KB[KnowledgeBaseService\nFAQ + contexto IA]
    FE --> CS[ConversationsService\nEstado + cierre]
    AI --> CS
    CS --> DB[(MySQL)]
    FE --> DB
    KB --> DB
    CL[ConversationCleanupService\nCron horario] --> CS
```

### Flujo de un mensaje entrante

```mermaid
sequenceDiagram
    participant WA as WhatsApp
    participant WH as Webhook
    participant MS as MessagesService
    participant FE as FlowEngine
    participant AI as AiService
    participant DB as MySQL

    WA->>WH: POST /api/webhooks/meta/:botId
    WH->>WH: Normalizar payload → NormalizedMessage
    WH->>MS: processIncoming()
    MS->>DB: findOrCreate conversation (lazy inactivity check)
    MS->>DB: save inbound message

    alt Audio
        MS->>AI: transcribeAudio (Whisper)
    end

    alt Modo HUMAN
        MS-->>WA: (sin respuesta bot)
    else Flujo activo en progreso
        MS->>FE: continueFlow()
        FE-->>MS: reply text
    else Sin flujo activo
        MS->>AI: chatWithFlowContext(FAQ context)
        AI-->>MS: { reply, triggerFlow?, priority? }
        opt triggerFlow sugerido
            MS->>FE: startFlow()
        end
    end

    MS->>DB: save outbound message
    MS->>WA: send reply via integration
```

### Ciclo de vida de una conversación

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Primer mensaje del usuario
    ACTIVE --> ACTIVE : Mensajes dentro del flujo
    ACTIVE --> CLOSED : Nodo END alcanzado
    ACTIVE --> CLOSED : Inactividad > 1 hora
    ACTIVE --> WAITING : Agente asignado (modo HUMAN)
    WAITING --> ACTIVE : Agente libera control
    CLOSED --> ACTIVE : Usuario escribe de nuevo\n(nueva conversación)
```

---

## Engineering Practices

### Validación
- `ValidationPipe` global con `whitelist: true` — propiedades no declaradas en el DTO son ignoradas automáticamente
- DTOs con decoradores `class-validator` en todos los endpoints de escritura

### Manejo de errores
- `NotFoundException` para recursos inexistentes — NestJS traduce a HTTP 404 automáticamente
- Try/catch explícitos en llamadas a APIs externas (OpenAI, Meta, YCloud) con logging de error y fallback
- Sin propagación silenciosa de errores en flujos críticos

### Logging
- `Logger` de NestJS con contexto por servicio (`new Logger(ServiceName.name)`)
- Request logging selectivo para endpoints de media y conversaciones
- Niveles: `log` para eventos normales, `warn` para degradación, `error` para fallos

### Seguridad
- Contraseñas hasheadas con `bcryptjs`
- JWT firmados con `JWT_SECRET` de entorno — nunca expuestos en código
- CORS configurado explícitamente (ajustar `origin: '*'` a dominio específico en producción)
- No se almacenan tokens en base de datos — stateless

---

## Scalability

### Escalar el proceso
- El backend es **stateless** — puede correrse con múltiples instancias detrás de un load balancer (PM2 cluster mode, Kubernetes)
- El estado conversacional está completamente en MySQL, no en memoria

### Escalar la base de datos
- Agregar índices en `conversations(botId, status, lastMessageAt)` para el cron de limpieza y el inbox
- El `closeStaleBatch()` usa un solo `UPDATE` con `WHERE` sobre índices — eficiente a cualquier escala
- Para volúmenes altos: read replicas de MySQL para queries de analytics/listado

### Desacoplar workers
- `MessagesService` puede extraerse a un worker independiente consumiendo una cola (BullMQ / RabbitMQ) sin cambios en el contrato de la API
- El cron de cleanup puede moverse a un worker dedicado o un cron job de OS

### Multi-tenancy
- La arquitectura es multi-bot desde el inicio: cada bot tiene sus propios flujos, conversaciones e integraciones
- Agregar multi-tenant por organización es un cambio de FK, no de arquitectura

## 👤 Credits

<div align="center">

Architect & Lead Engineer — **Ing. Juan Pablo Guamán Rodríguez**

Built and maintained by [**CLIPP Ecuador S.A.S**](https://clipp.app/)

<p>
  <a href="https://play.google.com/store/apps/details?id=com.kradac.clipp_maas">
    <img src="https://img.shields.io/badge/Google%20Play-Available-34A853?style=flat-square&logo=google-play&logoColor=white" alt="Google Play" />
  </a>
  <a href="https://apps.apple.com/ec/app/clipp-movilidad-delivery/id1462115136">
    <img src="https://img.shields.io/badge/App%20Store-Available-0D96F6?style=flat-square&logo=apple&logoColor=white" alt="App Store" />
  </a>
  <img src="https://img.shields.io/badge/license-MIT-22C55E?style=flat-square" alt="MIT License" />
</p>

</div>
