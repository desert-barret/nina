import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { Flow } from '../flows/entities/flow.entity';
import { FlowNode, NodeType } from '../flows/entities/flow-node.entity';
import { FlowEdge } from '../flows/entities/flow-edge.entity';

@Injectable()
export class KnowledgeBaseService {
  private readonly logger = new Logger(KnowledgeBaseService.name);

  constructor(
    @InjectRepository(Flow) private flowsRepo: Repository<Flow>,
    @InjectRepository(FlowNode) private nodesRepo: Repository<FlowNode>,
    @InjectRepository(FlowEdge) private edgesRepo: Repository<FlowEdge>,
  ) {}

  // ─── Import CSV → creates flows directly ─────────────────────────────────

  async importCsv(botId: number, csvText: string): Promise<{ created: number; flows: string[] }> {
    const lines = csvText.split('\n').map((l) => l.replace(/\r$/, '')).filter((l) => l.trim());
    const categories: { name: string; typeService: number; faqs: any[]; image: string }[] = [];

    for (const line of lines) {
      if (line.startsWith('name;') || line.startsWith('"name"')) continue;
      const parsed = this.parseCsvLine(line);
      if (parsed && parsed.faqs.length) categories.push(parsed);
    }

    if (!categories.length) return { created: 0, flows: [] };
    return this.createFlowsFromCategories(botId, categories);
  }

  private parseCsvLine(line: string): { name: string; typeService: number; faqs: any[]; image: string } | null {
    try {
      line = line.replace(/\r$/, '');
      const fieldStart = line.indexOf(';"[');
      if (fieldStart === -1) return null;

      const faqsStart = fieldStart + 1;
      const faqsEnd = line.lastIndexOf(']"');
      if (faqsEnd === -1 || faqsEnd <= faqsStart) return null;

      const before = line.substring(0, faqsStart).replace(/;$/, '');
      const parts = before.split(';');
      const name = (parts[0] || '').replace(/^"|"$/g, '').trim();
      const typeService = parseInt(parts[1]) || 0;

      const afterFaqs = line.substring(faqsEnd + 2);
      const image = afterFaqs.startsWith(';') ? afterFaqs.substring(1).trim() : afterFaqs.trim();

      // rawJson = from [ to ] inclusive
      const rawJson = line.substring(faqsStart + 1, faqsEnd + 1);
      let faqs: any[] = [];
      try {
        faqs = JSON.parse(rawJson);
      } catch {
        try { faqs = JSON.parse(rawJson.replace(/\n/g, '\\n').replace(/\r/g, '')); }
        catch (e2) {
          this.logger.warn(`JSON parse failed for "${name}": ${e2.message}`);
          return null;
        }
      }

      if (!name || !Array.isArray(faqs)) return null;
      return { name, typeService, faqs, image };
    } catch (err) {
      this.logger.warn(`CSV line parse error: ${err.message}`);
      return null;
    }
  }

  // ─── Flow generation ──────────────────────────────────────────────────────

  /**
   * Delete existing FAQ flows for this bot, then create one flow per category.
   */
  async createFlowsFromCategories(
    botId: number,
    categories: { name: string; faqs: any[] }[],
  ): Promise<{ created: number; flows: string[] }> {
    // Delete previous FAQ flows
    const existing = await this.flowsRepo.find({ where: { botId } });
    for (const f of existing.filter((f) => f.name.startsWith('FAQ - '))) {
      await this.flowsRepo.delete(f.id);
    }

    const createdNames: string[] = [];

    for (const { name, faqs } of categories) {
      const validFaqs = faqs.filter((f: any) => f.title && f.details);
      if (!validFaqs.length) continue;

      // Strip square brackets from category name for clean display
      const cleanName = name.replace(/\[.*?\]/g, '').replace(/\s+/g, ' ').trim();

      // Build trigger keywords
      const kws = new Set<string>([cleanName.toLowerCase().replace(/\s+/g, '_')]);
      validFaqs.forEach((f: any) => { if (f.keyword) kws.add(f.keyword.toLowerCase()); });

      const flow = await this.flowsRepo.save(
        this.flowsRepo.create({
          botId,
          name: `FAQ - ${cleanName}`,
          description: `Preguntas frecuentes: ${cleanName}`,
          triggerKeywords: Array.from(kws).join(','),
          isActive: true,
        }),
      );

      const menuNodeId = randomUUID();
      const condNodeId = randomUUID();
      const endNodeId = randomUUID();
      const answerNodeIds = validFaqs.map(() => randomUUID());

      const menuLines = validFaqs.map((f: any, i: number) => `${i + 1}. ${f.title.trim()}`).join('\n');
      const menuMsg = `*${cleanName}* — ¿En qué te ayudo?\n\n${menuLines}\n\nResponde con el número de tu opción.`;

      const conditions = [
        ...validFaqs.map((_: any, i: number) => ({ value: String(i + 1), operator: 'equals', nextNodeId: answerNodeIds[i] })),
        { value: '', operator: 'default', nextNodeId: endNodeId },
      ];

      await this.nodesRepo.save([
        this.nodesRepo.create({ flowId: flow.id, nodeId: menuNodeId, type: NodeType.QUESTION, label: `Menú ${cleanName}`, config: { message: menuMsg } }),
        this.nodesRepo.create({ flowId: flow.id, nodeId: condNodeId, type: NodeType.CONDITION, label: 'Enrutar opción', config: { conditions } }),
        ...validFaqs.map((f: any, i: number) => {
          let msg = f.details.trim();
          if (f.tutorial) msg += `\n\n🎬 *Tutorial:* ${f.tutorial}`;
          return this.nodesRepo.create({
            flowId: flow.id, nodeId: answerNodeIds[i], type: NodeType.MESSAGE,
            label: f.title.trim().substring(0, 100),
            config: { message: msg, faqQuestion: f.title.trim(), faqKeyword: f.keyword || null },
          });
        }),
        this.nodesRepo.create({ flowId: flow.id, nodeId: endNodeId, type: NodeType.END, label: 'Fin', config: { message: '¿Necesitas ayuda con algo más? Escribe tu pregunta directamente.' } }),
      ]);

      const edges = [
        this.edgesRepo.create({ flowId: flow.id, edgeId: randomUUID(), sourceNodeId: menuNodeId, targetNodeId: condNodeId }),
        ...validFaqs.map((_: any, i: number) =>
          this.edgesRepo.create({ flowId: flow.id, edgeId: randomUUID(), sourceNodeId: condNodeId, targetNodeId: answerNodeIds[i], conditionValue: String(i + 1), label: String(i + 1) }),
        ),
        this.edgesRepo.create({ flowId: flow.id, edgeId: randomUUID(), sourceNodeId: condNodeId, targetNodeId: endNodeId, label: 'default' }),
        ...answerNodeIds.map((ansId) =>
          this.edgesRepo.create({ flowId: flow.id, edgeId: randomUUID(), sourceNodeId: ansId, targetNodeId: endNodeId }),
        ),
      ];
      await this.edgesRepo.save(edges);
      await this.flowsRepo.update(flow.id, { entryNodeId: menuNodeId });

      createdNames.push(`FAQ - ${cleanName}`);
      this.logger.log(`Created "FAQ - ${cleanName}" with ${validFaqs.length} FAQs (flowId=${flow.id})`);
    }

    return { created: createdNames.length, flows: createdNames };
  }

  // ─── AI context (reads from flow nodes) ─────────────────────────────────

  /**
   * Build a knowledge context string from FAQ flow nodes (MESSAGE nodes with faqQuestion set).
   */
  async buildKnowledgeContext(botId: number): Promise<string> {
    const faqFlows = await this.flowsRepo.find({ where: { botId, isActive: true } });
    const filtered = faqFlows.filter((f) => f.name.startsWith('FAQ - '));
    if (!filtered.length) return '';

    const lines: string[] = [];
    for (const flow of filtered) {
      const category = flow.name.replace('FAQ - ', '').replace(/\[.*?\]/g, '').trim();
      lines.push(`[${category}]`);
      const nodes = await this.nodesRepo.find({ where: { flowId: flow.id } });
      for (const node of nodes) {
        if (node.config?.faqQuestion && node.config?.message) {
          lines.push(`P: ${node.config.faqQuestion}`);
          lines.push(`R: ${node.config.message}`);
          lines.push('');
        }
      }
    }
    return lines.join('\n');
  }

  // ─── Direct FAQ match (no AI call needed) ────────────────────────────────

  /**
   * Try to match user input directly against a FAQ question.
   * Returns the answer text or null if no strong match.
   */
  async findDirectMatch(botId: number, userInput: string): Promise<string | null> {
    const faqFlows = await this.flowsRepo.find({ where: { botId, isActive: true } });
    const filtered = faqFlows.filter((f) => f.name.startsWith('FAQ - '));
    if (!filtered.length) return null;

    // Collect all answer nodes that have faqQuestion
    const allNodes: FlowNode[] = [];
    for (const flow of filtered) {
      const nodes = await this.nodesRepo.find({ where: { flowId: flow.id } });
      allNodes.push(...nodes.filter((n) => n.config?.faqQuestion));
    }
    if (!allNodes.length) return null;

    const input = userInput.toLowerCase().trim();

    // 1. Keyword exact match
    for (const node of allNodes) {
      const kw = (node.config.faqKeyword || '').toLowerCase().replace(/_/g, ' ').trim();
      if (kw && (input === kw || input.includes(kw))) return node.config.message;
    }

    // 2. Word overlap scoring (>60%)
    const stopWords = new Set(['como', 'cómo', 'qué', 'que', 'para', 'con', 'los', 'las', 'una', 'uno', 'mis', 'mi', 'en', 'de', 'la', 'el', 'un', 'se', 'es', 'al', 'del', 'por', 'su', 'puedo', 'puede', 'una', 'hacer']);
    const inputWords = input.split(/\s+/).filter((w) => w.length > 3 && !stopWords.has(w));
    if (inputWords.length < 2) return null;

    let bestScore = 0;
    let bestAnswer: string | null = null;

    for (const node of allNodes) {
      const questionWords = (node.config.faqQuestion || '').toLowerCase().split(/\s+/).filter((w) => w.length > 3 && !stopWords.has(w));
      const matches = inputWords.filter((w) => questionWords.some((q) => q.includes(w) || w.includes(q)));
      const score = matches.length / Math.max(inputWords.length, questionWords.length);
      if (score > 0.6 && score > bestScore) {
        bestScore = score;
        bestAnswer = node.config.message;
      }
    }

    return bestAnswer;
  }

  // ─── List FAQ flows ───────────────────────────────────────────────────────

  async getFaqFlows(botId: number) {
    const flows = await this.flowsRepo.find({ where: { botId } });
    return flows.filter((f) => f.name.startsWith('FAQ - '));
  }

  async deleteFaqFlows(botId: number): Promise<void> {
    const flows = await this.flowsRepo.find({ where: { botId } });
    for (const f of flows.filter((flo) => flo.name.startsWith('FAQ - '))) {
      await this.flowsRepo.delete(f.id);
    }
  }
}
