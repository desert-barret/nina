import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import OpenAI from 'openai';
import { ConfigService } from '@nestjs/config';
import { AiSetting } from './entities/ai-setting.entity';
import { AiConsumption } from './entities/ai-consumption.entity';
import { Conversation } from '../conversations/entities/conversation.entity';
import { Message } from '../messages/entities/message.entity';
import { Flow } from '../flows/entities/flow.entity';

/** Approximate USD cost per 1M tokens by model */
const MODEL_PRICES: Record<string, { input: number; output: number }> = {
  'gpt-4o':       { input: 2.50,  output: 10.00 },
  'gpt-4o-mini':  { input: 0.15,  output: 0.60  },
  'gpt-3.5-turbo':{ input: 0.50,  output: 1.50  },
};

function calcCost(model: string, promptTokens: number, completionTokens: number): number {
  const p = MODEL_PRICES[model] ?? MODEL_PRICES['gpt-4o-mini'];
  return (promptTokens / 1_000_000) * p.input + (completionTokens / 1_000_000) * p.output;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private openai: OpenAI;

  constructor(
    @InjectRepository(AiSetting) private aiSettingsRepo: Repository<AiSetting>,
    @InjectRepository(Message) private messagesRepo: Repository<Message>,
    @InjectRepository(AiConsumption) private consumptionRepo: Repository<AiConsumption>,
    private config: ConfigService,
  ) {
    this.openai = new OpenAI({
      apiKey: this.config.get('OPENAI_API_KEY'),
    });
  }

  private async saveConsumption(
    botId: number,
    model: string,
    aiType: string,
    usage: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number } | null,
    overrideCostUsd?: number,
  ) {
    try {
      const promptTokens     = usage?.prompt_tokens     ?? 0;
      const completionTokens = usage?.completion_tokens ?? 0;
      const totalTokens      = usage?.total_tokens      ?? (promptTokens + completionTokens);
      const costUsd          = overrideCostUsd ?? calcCost(model, promptTokens, completionTokens);
      await this.consumptionRepo.save(
        this.consumptionRepo.create({ botId, model, aiType, promptTokens, completionTokens, totalTokens, costUsd }),
      );
    } catch (e) {
      this.logger.warn('Failed to save AI consumption record', e?.message);
    }
  }

  /**
   * Send a message to OpenAI using conversation history as context.
   * Uses the bot's AiSetting for model/prompt/temperature.
   */
  async chat(conversation: Conversation, userMessage: string): Promise<string | null> {
    try {
      const setting = await this.aiSettingsRepo.findOne({
        where: { botId: conversation.botId, isActive: true },
      });

      if (!setting) {
        this.logger.warn(`No AI setting for bot ${conversation.botId}`);
        return null;
      }

      // Build message history
      const history = await this.buildHistory(
        conversation.id,
        setting.contextWindow,
      );

      const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
        { role: 'system', content: setting.systemPrompt },
        ...history,
        { role: 'user', content: userMessage },
      ];

      const completion = await this.openai.chat.completions.create({
        model: setting.model,
        messages,
        temperature: setting.temperature,
        max_tokens: setting.maxTokens,
      });

      await this.saveConsumption(conversation.botId, setting.model, 'chat', completion.usage ?? null);

      const reply = completion.choices[0]?.message?.content?.trim();
      this.logger.debug(`AI reply: ${reply?.substring(0, 100)}`);
      return reply || null;
    } catch (err) {
      this.logger.error('OpenAI chat error', err?.message);
      return null;
    }
  }

  /**
   * Build ChatGPT message history from stored conversation messages.
   */
  private async buildHistory(
    conversationId: number,
    limit: number,
  ): Promise<OpenAI.Chat.ChatCompletionMessageParam[]> {
    const messages = await this.messagesRepo.find({
      where: { conversationId },
      order: { createdAt: 'DESC' },
      take: limit,
    });

    return messages
      .reverse()
      .filter((m) => m.content || m.transcription)
      .map((m) => ({
        role: m.direction === 'inbound' ? 'user' : 'assistant',
        content: m.transcription || m.content,
      }));
  }

  /**
   * Chat with flow context awareness and optional FAQ knowledge base.
   * The AI can suggest triggering a specific flow by embedding [TRIGGER_FLOW:keyword] tokens.
   * When faqContext is provided, the AI answers directly from knowledge before suggesting flows.
   */
  async chatWithFlowContext(
    conversation: Conversation,
    userMessage: string,
    flows: Flow[],
    faqContext?: string,
  ): Promise<{ reply: string; triggerFlow?: string; priority?: string; tokenUsage?: { promptTokens: number; completionTokens: number } } | null> {
    try {
      const setting = await this.aiSettingsRepo.findOne({
        where: { botId: conversation.botId, isActive: true },
      });

      if (!setting) {
        this.logger.warn(`No AI setting for bot ${conversation.botId}`);
        return null;
      }

      // Build navigation flows list (exclude FAQ flows — AI handles those via knowledge context)
      const navFlows = flows.filter((f) => !f.name.startsWith('FAQ - '));
      const flowContext = navFlows
        .map((f) => `- "${f.name}" → activa con: ${f.triggerKeywords || f.name.toLowerCase()}`)
        .join('\n');

      // Build topic→priority map for ALL flows (including FAQ) so AI knows each topic's priority
      const topicPriorityMap = flows
        .map((f) => {
          const topic = (f.name as string).replace(/^FAQ - /, '').replace(/\[.*?\]/g, '').replace(/\s+/g, ' ').trim();
          return `- ${topic}: [PRIORITY:${(f as any).priority || 'normal'}]`;
        })
        .join('\n');

      // Build knowledge base block
      const knowledgeBlock = faqContext
        ? `\n---\n## BASE DE CONOCIMIENTO\n${faqContext}\n---\n`
        : '';

      const enhancedSystemPrompt = `${setting.systemPrompt}
${knowledgeBlock}
## INSTRUCCIONES DE RESPUESTA

Eres un agente de soporte experto por WhatsApp. Responde de forma directa, completa y humana.

REGLAS ESTRICTAS:
1. BASE DE CONOCIMIENTO: si la pregunta del usuario se responde con información de la base de conocimiento (sección anterior), respóndela directamente y de forma completa. Usa formato WhatsApp (*negrita*, _cursiva_). No presentes listas numeradas a menos que el usuario lo pida.
2. RESPUESTA DIRECTA: siempre responde a la pregunta. NUNCA digas "voy a activar un flujo", "un momento", "permíteme iniciar" ni nada similar. Esas frases confunden al usuario.
3. Responde siempre en el idioma del usuario. Sé cálido y conciso.
4. Si no tienes la información, dilo con honestidad y ofrece alternativas.
${navFlows.length ? `\n5. FLUJOS INTERACTIVOS DISPONIBLES (menús con botones):\n${flowContext}\nSi el usuario quiere realizar una ACCIÓN que requiere un menú de botones (no solo una pregunta informativa), agrega ÚNICAMENTE [TRIGGER_FLOW:nombre-del-flujo] al FINAL de tu respuesta. El token es invisible para el usuario. Úsalo SOLO para flujos interactivos, no para responder preguntas informativas.` : ''}

PRIORIDAD (obligatorio — agrega siempre al final, invisible para el usuario):
${topicPriorityMap || '- General: [PRIORITY:normal]'}
Usa el [PRIORITY:xxx] del tema consultado. Si no está en la lista, usa [PRIORITY:normal].`;

      const history = await this.buildHistory(conversation.id, setting.contextWindow);

      const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
        { role: 'system', content: enhancedSystemPrompt },
        ...history,
        { role: 'user', content: userMessage },
      ];

      // When FAQ context is loaded, ensure enough tokens for a complete answer
      const maxTokens = faqContext
        ? Math.max(setting.maxTokens, 2000)
        : setting.maxTokens;

      const completion = await this.openai.chat.completions.create({
        model: setting.model,
        messages,
        temperature: setting.temperature,
        max_tokens: maxTokens,
      });

      const usage = completion.usage ?? null;
      await this.saveConsumption(conversation.botId, setting.model, 'chat', usage);

      let reply = completion.choices[0]?.message?.content?.trim();
      if (!reply) return null;

      // Parse [TRIGGER_FLOW:keyword] token
      const triggerMatch = reply.match(/\[TRIGGER_FLOW:([^\]]+)\]/);
      let triggerFlow: string | undefined;
      if (triggerMatch) {
        triggerFlow = triggerMatch[1].trim();
        reply = reply.replace(triggerMatch[0], '').trim();
      }

      // Parse [PRIORITY:level] token
      const priorityMatch = reply.match(/\[PRIORITY:(low|normal|high|urgent)\]/i);
      let priority: string | undefined;
      if (priorityMatch) {
        priority = priorityMatch[1].toLowerCase();
        reply = reply.replace(priorityMatch[0], '').trim();
      }

      const tokenUsage = usage
        ? { promptTokens: usage.prompt_tokens ?? 0, completionTokens: usage.completion_tokens ?? 0 }
        : undefined;

      this.logger.debug(`AI reply: ${reply?.substring(0, 100)}${triggerFlow ? ` | flow: ${triggerFlow}` : ''}${priority ? ` | priority: ${priority}` : ''}`);
      return { reply, triggerFlow, priority, tokenUsage };
    } catch (err) {
      this.logger.error('OpenAI chatWithFlowContext error', err?.message);
      return null;
    }
  }

  /**
   * Transcribe audio using OpenAI Whisper.
   * @param mimeType  The real MIME type of the audio (e.g. 'audio/ogg; codecs=opus').
   *                  Defaults to 'audio/ogg' for backward compatibility with WhatsApp voice messages.
   * @param botId     Optional bot ID for consumption tracking.
   */
  async transcribeAudio(audioBuffer: Buffer, filename: string, mimeType = 'audio/ogg', botId?: number): Promise<string> {
    const { toFile } = await import('openai');
    // Strip codec suffix so OpenAI receives a clean base MIME type (e.g. 'audio/ogg')
    const baseType = mimeType.split(';')[0].trim() || 'audio/ogg';
    const file = await toFile(audioBuffer, filename, { type: baseType });

    const model = this.config.get('OPENAI_WHISPER_MODEL', 'whisper-1');
    const transcription = await this.openai.audio.transcriptions.create({ file, model });

    if (botId) {
      // Whisper pricing: $0.006/minute (billed per second, minimum 0.1s).
      // Estimate duration from buffer size: WhatsApp Opus/OGG ≈ 12–16 kbps → ~1750 bytes/sec.
      const estimatedSeconds  = audioBuffer.length / 1750;
      const billableMinutes   = Math.max(estimatedSeconds / 60, 1 / 600); // min 0.1 sec
      const costUsd           = billableMinutes * 0.006;

      // Use transcribed word count as a "token" proxy for analytics display.
      const wordCount = transcription.text.trim().split(/\s+/).filter(Boolean).length;
      const usage = { prompt_tokens: 0, completion_tokens: wordCount, total_tokens: wordCount };

      await this.saveConsumption(botId, model, 'transcription', usage, costUsd);
      this.logger.log(
        `[Whisper] botId=${botId} ~${estimatedSeconds.toFixed(1)}s | ${wordCount} words | $${costUsd.toFixed(5)}`,
      );
    }

    return transcription.text;
  }

  // ─── CRUD for AI Settings ──────────────────────────────────────────────────

  async getSettings(botId: number): Promise<AiSetting> {
    return this.aiSettingsRepo.findOne({ where: { botId } });
  }

  async saveSettings(botId: number, dto: Partial<AiSetting>): Promise<AiSetting> {
    // ── Security constraints — enforced in backend regardless of frontend values ──
    const MAX_TOKENS     = 500;
    const MAX_CONTEXT    = 10;

    if (dto.maxTokens     !== undefined) dto.maxTokens     = Math.min(dto.maxTokens, MAX_TOKENS);
    if (dto.contextWindow !== undefined) dto.contextWindow = Math.min(dto.contextWindow, MAX_CONTEXT);

    const existing = await this.aiSettingsRepo.findOne({ where: { botId } });
    if (existing) {
      await this.aiSettingsRepo.update(existing.id, dto);
      return this.aiSettingsRepo.findOne({ where: { botId } });
    }
    const setting = this.aiSettingsRepo.create({ ...dto, botId });
    return this.aiSettingsRepo.save(setting);
  }
}
