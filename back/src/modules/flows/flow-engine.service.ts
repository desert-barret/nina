import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import axios from 'axios';
import { Flow, FlowPriority } from './entities/flow.entity';
import { FlowNode, NodeType } from './entities/flow-node.entity';
import { FlowEdge } from './entities/flow-edge.entity';
import { Conversation } from '../conversations/entities/conversation.entity';
import { ConversationsService } from '../conversations/conversations.service';

export interface FlowButton {
  id: string;
  title: string;
}

export interface FlowReply {
  text: string | null;
  buttons?: FlowButton[];
}

@Injectable()
export class FlowEngineService {
  private readonly logger = new Logger(FlowEngineService.name);

  constructor(
    @InjectRepository(Flow) private flowsRepo: Repository<Flow>,
    @InjectRepository(FlowNode) private nodesRepo: Repository<FlowNode>,
    @InjectRepository(FlowEdge) private edgesRepo: Repository<FlowEdge>,
    private conversationsService: ConversationsService,
  ) {}

  /**
   * Get all active flows for a bot.
   */
  async getActiveFlows(botId: number): Promise<Flow[]> {
    return this.flowsRepo.find({ where: { botId, isActive: true } });
  }

  /**
   * Returns active flows with their nodes loaded, classified into:
   * - knowledgeFlows: simple flows (only MESSAGE/END nodes) → AI answers from their content
   * - interactiveFlows: flows with BUTTONS or QUESTION nodes → AI should trigger them
   */
  async getActiveFlowsForAI(botId: number): Promise<{
    knowledgeFlows: { name: string; keywords: string; content: string }[];
    interactiveFlows: Flow[];
  }> {
    const flows = await this.flowsRepo.find({
      where: { botId, isActive: true },
      relations: ['nodes'],
    });

    const knowledgeFlows: { name: string; keywords: string; content: string }[] = [];
    const interactiveFlows: Flow[] = [];

    for (const flow of flows) {
      const nodes = (flow as any).nodes ?? [];
      const hasInteractive = nodes.some((n: any) =>
        ['buttons', 'question'].includes(n.type),
      );

      if (hasInteractive) {
        interactiveFlows.push(flow);
      } else {
        // Extract all message text from simple nodes
        const content = nodes
          .filter((n: any) => ['message', 'end'].includes(n.type))
          .map((n: any) => n.config?.message || '')
          .filter(Boolean)
          .join('\n');
        if (content) {
          knowledgeFlows.push({
            name: flow.name,
            keywords: flow.triggerKeywords || flow.name,
            content,
          });
        }
      }
    }

    return { knowledgeFlows, interactiveFlows };
  }

  /**
   * Find a flow by keyword (used by AI-suggested flow triggers).
   * Matching strategy (in order of priority):
   *   1. Exact keyword match
   *   2. One of the flow's keywords contains the AI token, or vice-versa
   *   3. Flow name contains the AI token, or vice-versa (accent-insensitive)
   * This tolerates the AI generating a slightly different keyword than what is stored.
   */
  async matchTriggerByKeyword(botId: number, keyword: string): Promise<Flow | null> {
    const flows = await this.flowsRepo.find({ where: { botId, isActive: true } });
    const normalize = (s: string) =>
      s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    const normKeyword = normalize(keyword);

    for (const flow of flows) {
      // 1. Exact keyword match
      if (flow.triggerKeywords) {
        const keywords = flow.triggerKeywords.split(',').map((k) => normalize(k));
        if (keywords.includes(normKeyword)) return flow;
        // 2. Partial keyword match (AI token contained in a keyword or keyword in AI token)
        if (keywords.some((k) => k.includes(normKeyword) || normKeyword.includes(k))) return flow;
      }
      // 3. Flow name match (accent-insensitive, partial)
      const normName = normalize(flow.name);
      if (normName.includes(normKeyword) || normKeyword.includes(normName)) return flow;
    }
    return null;
  }

  /**
   * Check if message matches any flow trigger keyword for this bot.
   * Returns the matching Flow or null.
   */
  async matchTrigger(botId: number, text: string): Promise<Flow | null> {
    const flows = await this.flowsRepo.find({
      where: { botId, isActive: true },
    });

    const lowerText = text.toLowerCase().trim();

    for (const flow of flows) {
      if (!flow.triggerKeywords) continue;
      const keywords = flow.triggerKeywords.split(',').map((k) => k.trim().toLowerCase());
      if (keywords.some((kw) => lowerText === kw || lowerText.includes(kw))) {
        return flow;
      }
    }
    return null;
  }

  /**
   * Start a flow from its entry node.
   * Returns a FlowReply (text + optional buttons).
   */
  async startFlow(conversation: Conversation, flow: Flow): Promise<FlowReply | null> {
    if (!flow.entryNodeId) {
      this.logger.warn(`Flow ${flow.id} has no entryNodeId configured`);
      return null;
    }

    // Reload flow with category/subcategory relations if not already loaded
    if (flow.categoryId && !(flow as any).category) {
      flow = await this.flowsRepo.findOne({
        where: { id: flow.id },
        relations: ['category', 'subcategory'],
      }) ?? flow;
    }

    const entryNode = await this.nodesRepo.findOne({
      where: { flowId: flow.id, nodeId: flow.entryNodeId },
    });

    if (!entryNode) {
      this.logger.warn(`Flow ${flow.id} entry node "${flow.entryNodeId}" not found`);
      return null;
    }

    // For MESSAGE nodes: send content and auto-advance to next node (the question/decision)
    // For QUESTION/CONDITION nodes: set state there and wait for user input
    const { node: waitNode, reply, flowEnded } = await this.runUntilWait(
      flow.id,
      entryNode,
      conversation,
      null,
    );

    // Strip "FAQ - " prefix and any [brackets] for clean label display
    const label    = flow.name.replace(/^FAQ - /, '').replace(/\[.*?\]/g, '').replace(/\s+/g, ' ').trim();
    const priority = flow.priority || FlowPriority.NORMAL;

    if (flowEnded) {
      // END node reached → clear flow state but keep conversation open
      // Conversation will close only on inactivity (1 h) or farewell message
      await this.conversationsService.clearFlowState(conversation.id);
      this.logger.log(`Flow "${flow.name}" reached END → flow state cleared, conversation ${conversation.id} kept open`);
    } else if (waitNode) {
      await this.conversationsService.setFlowState(
        conversation.id, flow.id, waitNode.nodeId, label, priority,
        flow.categoryId    ?? undefined,
        (flow as any).category?.name   ?? undefined,
        flow.subcategoryId ?? undefined,
        (flow as any).subcategory?.name ?? undefined,
      );
    } else {
      await this.conversationsService.clearFlowState(conversation.id);
    }

    // Always set conversation priority to match the flow's priority
    await this.conversationsService.updatePriority(conversation.id, priority);
    this.logger.log(`Flow "${flow.name}" started → priority set to ${priority} for conv ${conversation.id}`);

    return reply;
  }

  /**
   * Continue an in-progress flow based on user input.
   * Returns a FlowReply or null if flow ended.
   */
  async continueFlow(conversation: Conversation, userInput: string): Promise<FlowReply | null> {
    const currentNode = await this.nodesRepo.findOne({
      where: {
        flowId: conversation.currentFlowId,
        nodeId: conversation.currentFlowNodeId,
      },
    });

    if (!currentNode) {
      await this.conversationsService.clearFlowState(conversation.id);
      return null;
    }

    // Resolve next node based on user input
    const nextNodeId = await this.resolveNextNodeId(
      currentNode,
      userInput,
      conversation.currentFlowId,
    );

    if (!nextNodeId) {
      await this.conversationsService.clearFlowState(conversation.id);
      return null;
    }

    const nextNode = await this.nodesRepo.findOne({
      where: { flowId: conversation.currentFlowId, nodeId: nextNodeId },
    });

    if (!nextNode) {
      await this.conversationsService.clearFlowState(conversation.id);
      return null;
    }

    const { node: waitNode, reply, flowEnded } = await this.runUntilWait(
      conversation.currentFlowId,
      nextNode,
      conversation,
      userInput,
    );

    if (flowEnded) {
      // END node reached → clear flow state but keep conversation open
      await this.conversationsService.clearFlowState(conversation.id);
      this.logger.log(`Flow reached END → flow state cleared, conversation ${conversation.id} kept open`);
    } else if (waitNode) {
      await this.conversationsService.setFlowState(
        conversation.id,
        conversation.currentFlowId,
        waitNode.nodeId,
      );
    } else {
      await this.conversationsService.clearFlowState(conversation.id);
    }

    return reply;
  }

  /**
   * Run nodes automatically until we hit a node that requires user input
   * (QUESTION or BUTTONS) or the flow ends.
   * Returns a FlowReply (text + optional buttons), the wait node, and flowEnded flag.
   */
  private async runUntilWait(
    flowId: number,
    node: FlowNode,
    conversation: Conversation,
    userInput: string,
  ): Promise<{ node: FlowNode | null; reply: FlowReply | null; flowEnded: boolean }> {
    const messages: string[] = [];
    let current = node;

    const buildReply = (buttons?: FlowButton[]): FlowReply | null => {
      const text = messages.join('\n\n') || null;
      if (!text && !buttons?.length) return null;
      return { text, buttons };
    };

    for (let i = 0; i < 20; i++) {
      // safety limit
      switch (current.type) {
        case NodeType.MESSAGE: {
          if (current.config.message) messages.push(current.config.message);
          const nextId = await this.getEdgeTarget(flowId, current.nodeId);
          if (!nextId) return { node: null, reply: buildReply(), flowEnded: false };
          const next = await this.nodesRepo.findOne({ where: { flowId, nodeId: nextId } });
          if (!next) return { node: null, reply: buildReply(), flowEnded: false };
          current = next;
          break;
        }

        case NodeType.QUESTION:
          if (current.config.message) messages.push(current.config.message);
          return { node: current, reply: buildReply(), flowEnded: false };

        case NodeType.BUTTONS: {
          // Interactive button node: send text + buttons and wait for selection
          if (current.config.message) messages.push(current.config.message);
          return {
            node: current,
            reply: buildReply(current.config.buttons ?? []),
            flowEnded: false,
          };
        }

        case NodeType.CONDITION: {
          const nextId = this.resolveConditionNextNode(current, userInput);
          if (!nextId) return { node: null, reply: buildReply(), flowEnded: false };
          const next = await this.nodesRepo.findOne({ where: { flowId, nodeId: nextId } });
          if (!next) return { node: null, reply: buildReply(), flowEnded: false };
          current = next;
          break;
        }

        case NodeType.ACTION: {
          const actionMsg = await this.executeAction(current, conversation, userInput);
          if (actionMsg) messages.push(actionMsg);
          const nextId = await this.getEdgeTarget(flowId, current.nodeId);
          if (!nextId) return { node: null, reply: buildReply(), flowEnded: false };
          const next = await this.nodesRepo.findOne({ where: { flowId, nodeId: nextId } });
          if (!next) return { node: null, reply: buildReply(), flowEnded: false };
          current = next;
          break;
        }

        case NodeType.AI:
          if (current.config.message) messages.push(current.config.message);
          // Hand off to AI — don't close, just clear flow state
          return { node: null, reply: buildReply(), flowEnded: false };

        case NodeType.END:
          if (current.config.message) messages.push(current.config.message);
          // Explicit end node → signal conversation should be closed
          return { node: null, reply: buildReply(), flowEnded: true };

        default:
          return { node: null, reply: buildReply(), flowEnded: false };
      }
    }

    return { node: null, reply: buildReply(), flowEnded: false };
  }

  /**
   * Get the target node ID from the single outgoing edge of a node.
   */
  private async getEdgeTarget(flowId: number, sourceNodeId: string): Promise<string | null> {
    const edge = await this.edgesRepo.findOne({ where: { flowId, sourceNodeId } });
    return edge?.targetNodeId || null;
  }

  /**
   * Resolve next node for QUESTION and CONDITION nodes using conditions config.
   */
  private async resolveNextNodeId(
    node: FlowNode,
    userInput: string,
    flowId: number,
  ): Promise<string | null> {
    // First try conditions in node config
    const fromConditions = this.resolveConditionNextNode(node, userInput);
    if (fromConditions) return fromConditions;
    // Fall back to single outgoing edge
    return this.getEdgeTarget(flowId, node.nodeId);
  }

  /**
   * Determine next node ID based on conditions config in current node.
   */
  private resolveConditionNextNode(node: FlowNode, userInput: string): string | null {
    const conditions = node.config?.conditions;
    if (!conditions?.length) return null;

    const input = (userInput || '').toLowerCase().trim();

    for (const cond of conditions) {
      const val = (cond.value || '').toLowerCase().trim();
      const op = cond.operator || 'equals';

      let match = false;
      if (op === 'equals') match = input === val;
      else if (op === 'contains') match = input.includes(val);
      else if (op === 'starts_with') match = input.startsWith(val);
      else if (op === 'default') match = true; // fallback condition

      if (match) return cond.nextNodeId;
    }
    return null;
  }

  /**
   * Execute an ACTION node: call external API and return response.
   */
  private async executeAction(
    node: FlowNode,
    conversation: Conversation,
    userInput: string,
  ): Promise<string> {
    const action = node.config?.action;
    if (!action?.url) return null;

    try {
      // Replace placeholders like {{phone}} {{input}} in URL/body
      const replacePlaceholders = (str: string) =>
        str
          .replace(/\{\{phone\}\}/g, conversation.contactPhone)
          .replace(/\{\{input\}\}/g, userInput || '')
          .replace(/\{\{name\}\}/g, conversation.contactName || '');

      const url = replacePlaceholders(action.url);
      const body = action.body
        ? JSON.parse(replacePlaceholders(JSON.stringify(action.body)))
        : undefined;

      const response = await axios({
        method: action.method || 'GET',
        url,
        headers: action.headers || {},
        data: body,
        timeout: 10000,
      });

      // If node config has responseVar, extract specific field from response
      if (action.responseVar) {
        const keys = action.responseVar.split('.');
        let val = response.data;
        for (const key of keys) val = val?.[key];
        return String(val || '');
      }

      return node.config.message || 'Done';
    } catch (err) {
      this.logger.error(`Action node failed: ${err.message}`);
      return 'Hubo un problema al procesar tu solicitud. Por favor intenta de nuevo.';
    }
  }
}
