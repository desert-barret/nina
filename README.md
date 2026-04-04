# Nina — WhatsApp Conversational AI Platform

> Plataforma de atención al cliente sobre WhatsApp con IA generativa, flujos conversacionales visuales y gestión de soporte en tiempo real.

---

## Table of Contents

- [Overview](#overview)
- [General Architecture](#general-architecture)
- [Repository Structure](#repository-structure)
- [Architecture Diagram](#architecture-diagram)
- [Quick Start](#quick-start)
- [Documentation](#documentation)
- [Tech Stack](#tech-stack)
- [Deployment Overview](#deployment-overview)
- [Data Flow](#data-flow)
- [Project Philosophy](#project-philosophy)

---

## Overview

**Nina** es una plataforma completa que permite a equipos de soporte automatizar y gestionar conversaciones de WhatsApp a escala. El sistema combina tres capacidades clave:

- **Automatización inteligente** — flujos conversacionales diseñados visualmente que guían al usuario sin intervención humana
- **IA generativa** — GPT-4o responde consultas complejas usando la base de conocimiento propia de cada organización
- **Soporte humano en tiempo real** — los agentes pueden tomar el control de cualquier conversación desde el dashboard

### Problema que resuelve

Los equipos de soporte en WhatsApp enfrentan alto volumen de consultas repetitivas, sin visibilidad centralizada y sin forma de escalar sin aumentar el equipo. Nina automatiza la primera línea, usa IA para consultas complejas y deriva a humanos solo cuando es necesario — todo desde un panel unificado.

---

## General Architecture

El sistema sigue una arquitectura **cliente-servidor desacoplada**:

- **`frontend`** es una SPA (Single Page Application) que el agente o administrador opera desde el navegador. No contiene lógica de negocio — delega todo al backend vía REST API.
- **`backend`** es la API central. Procesa mensajes de WhatsApp, ejecuta flujos, consulta la IA y persiste todo en MySQL. Es el único punto de contacto con servicios externos.

Ambos proyectos son **repositorios independientes**, se despliegan por separado y se comunican exclusivamente por HTTP. El frontend no tiene acceso directo a la base de datos ni a ninguna API de terceros.

```
[ Agente / Admin ]  →  frontend  →  backend  →  MySQL
[ Usuario WhatsApp ] →  Meta / YCloud  →  backend  →  OpenAI
```

---

## Repository Structure

```
nina/
├── backend/        # API REST — NestJS + TypeORM + MySQL
│   ├── src/
│   │   └── modules/     # 13 módulos de dominio independientes
│   ├── scripts/         # Utilidades de mantenimiento
│   ├── .env.example
│   └── README.md        # Documentación completa del backend
│
├── frontend/       # Dashboard SPA — Vue 3 + Vite
│   ├── src/
│   │   ├── views/       # Una vista por feature de negocio
│   │   ├── components/  # Componentes reutilizables
│   │   └── services/    # Capa de acceso a la API (axios)
│   ├── .env.example
│   └── README.md        # Documentación completa del frontend
│
└── README.md            # Este archivo — punto de entrada del proyecto
```

> Cada subproyecto tiene su propio `package.json`, `.gitignore`, `.env.example` y `README.md` detallado. Se gestionan y despliegan de forma completamente independiente.

---

## Architecture Diagram

```mermaid
graph TD
    subgraph Usuarios
        A[👤 Usuario WhatsApp]
        B[🖥️ Agente / Admin]
    end

    subgraph frontend
        C[Vue 3 SPA\nDashboard]
    end

    subgraph backend
        D[NestJS API\n:4000 /api]
        E[Flow Engine\nMotor de nodos]
        F[AI Service\nGPT-4o + Whisper]
        G[Webhook Handler\nMeta / YCloud]
    end

    subgraph Externos
        H[(MySQL\nBase de datos)]
        I[OpenAI API]
        J[Meta Cloud API\nYCloud]
    end

    B -->|REST + JWT| C
    C -->|REST /api/*| D
    A -->|Mensaje WhatsApp| J
    J -->|Webhook POST| G
    G --> D
    D --> E
    D --> F
    E --> H
    F --> I
    F --> H
```

---

## Quick Start

### Prerrequisitos

- Node.js 18+
- MySQL 8+
- npm 9+
- Cuenta OpenAI con API key
- Integración Meta Cloud API o YCloud configurada

### 1. Backend

```bash
cd backend

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Editar .env con credenciales reales (DB, OpenAI, JWT, Meta/YCloud)

# Iniciar en modo desarrollo
npm run start:dev
```

API disponible en → `http://localhost:4000/api`

### 2. Frontend

```bash
cd frontend

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env.development
# Verificar que VITE_BACKEND_URL=http://localhost:4000

# Iniciar servidor de desarrollo
npm run dev
```

Dashboard disponible en → `http://localhost:3000`

### 3. Configurar Webhooks

Registra las siguientes URLs en tu proveedor de WhatsApp:

| Proveedor | URL |
|---|---|
| Meta Cloud API | `https://tu-dominio.com/api/webhooks/meta/{botId}` |
| YCloud | `https://tu-dominio.com/api/webhooks/ycloud/{botId}` |

---

## Documentation

La documentación técnica detallada de cada proyecto está en su propio README:

| Proyecto | Documentación |
|---|---|
| **Backend** — API, endpoints, módulos, deployment | [`backend/README.md`](./backend/README.md) |
| **Frontend** — Vistas, servicios, variables de entorno, build | [`frontend/README.md`](./frontend/README.md) |

---

## Tech Stack

| Capa | Tecnología |
|---|---|
| Frontend | Vue 3, TypeScript, Vite, Vue Router, Axios |
| Editor visual | VueFlow (editor de flujos drag-and-drop) |
| Backend | NestJS, TypeScript, TypeORM |
| Base de datos | MySQL 8 |
| IA | OpenAI GPT-4o-mini + Whisper |
| WhatsApp | Meta Cloud API, YCloud |
| Auth | JWT (passport-jwt, bcryptjs) |
| Scheduler | @nestjs/schedule (cron batch) |

---

## Deployment Overview

Los dos proyectos se despliegan de forma completamente independiente:

```
Internet
   │
   ├──► app.tudominio.com  →  frontend (archivos estáticos)
   │                           nginx / Vercel / Netlify
   │
   └──► api.tudominio.com  →  backend (proceso Node.js)
                               PM2 + nginx reverse proxy
```

**Frontend** — se compila a HTML/CSS/JS estático con `npm run build`. Se sirve desde cualquier CDN, servidor nginx o plataforma como Vercel o Netlify. No requiere runtime.

**Backend** — proceso Node.js persistente gestionado con PM2. Requiere acceso a MySQL y salida a internet para contactar OpenAI y Meta/YCloud.

La URL del backend se configura en el frontend mediante la variable de entorno `VITE_API_BASE_URL`, sin necesidad de rebuild si se cambia de dominio.

---

## Data Flow

```mermaid
sequenceDiagram
    participant U as Usuario WhatsApp
    participant WA as Meta / YCloud
    participant API as backend
    participant DB as MySQL
    participant AI as OpenAI

    U->>WA: Envía mensaje de texto
    WA->>API: POST /api/webhooks/meta/:botId
    API->>DB: findOrCreate conversation
    API->>DB: Guarda mensaje entrante

    alt Flujo activo en progreso
        API->>DB: Lee nodo actual del flujo
        DB-->>API: FlowNode config
        API->>WA: Respuesta del nodo
    else Sin flujo activo
        API->>DB: Carga base de conocimiento FAQ
        API->>AI: chatWithFlowContext(mensaje + FAQ)
        AI-->>API: Respuesta generada
        API->>WA: Envía respuesta al usuario
    end

    API->>DB: Guarda mensaje saliente
    API->>DB: Actualiza lastMessageAt
```

---

## Project Philosophy

Nina está diseñada con tres principios que guían cada decisión técnica:

**Escalabilidad desde el inicio**
El backend es stateless — el estado conversacional vive en MySQL, no en memoria. Esto permite múltiples instancias detrás de un load balancer sin coordinación. El cierre de conversaciones por inactividad se resuelve con un único `UPDATE` batch por hora, sin polling ni loops.

**Separación de responsabilidades**
Frontend y backend son proyectos independientes con fronteras claras: el frontend solo renderiza y delega, el backend es el único punto de verdad. Dentro del backend, cada módulo encapsula su propio dominio sin acoplamiento entre repositorios.

**Mantenibilidad a largo plazo**
Arquitectura modular que permite agregar nuevos proveedores de WhatsApp, modelos de IA o canales sin tocar los módulos existentes. Cada cambio tiene un lugar obvio. La base de conocimiento, los flujos y la IA son capas intercambiables, no lógica entrelazada.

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
