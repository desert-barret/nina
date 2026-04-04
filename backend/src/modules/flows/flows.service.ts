import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Flow } from './entities/flow.entity';
import { FlowNode } from './entities/flow-node.entity';
import { FlowEdge } from './entities/flow-edge.entity';
import { CreateFlowDto } from './dto/create-flow.dto';

@Injectable()
export class FlowsService {
  constructor(
    @InjectRepository(Flow) private flowsRepo: Repository<Flow>,
    @InjectRepository(FlowNode) private nodesRepo: Repository<FlowNode>,
    @InjectRepository(FlowEdge) private edgesRepo: Repository<FlowEdge>,
  ) {}

  findAll(botId: number) {
    return this.flowsRepo.find({
      where: { botId },
      relations: ['category', 'subcategory'],
      order: { createdAt: 'ASC' },
    });
  }

  async findOne(id: number) {
    const flow = await this.flowsRepo.findOne({
      where: { id },
      relations: ['nodes', 'edges', 'categoria', 'subcategoria'],
    });
    if (!flow) throw new NotFoundException('Flow not found');
    return flow;
  }

  async create(botId: number, dto: CreateFlowDto) {
    const flow = this.flowsRepo.create({ ...dto, botId });
    return this.flowsRepo.save(flow);
  }

  async update(id: number, dto: Partial<CreateFlowDto>) {
    await this.flowsRepo.update(id, dto);
    return this.findOne(id);
  }

  async saveFullFlow(
    flowId: number,
    nodes: Partial<FlowNode>[],
    edges: Partial<FlowEdge>[],
    entryNodeId?: string,
  ) {
    await this.findOne(flowId);

    await this.nodesRepo.delete({ flowId });
    await this.edgesRepo.delete({ flowId });

    if (entryNodeId) {
      await this.flowsRepo.update(flowId, { entryNodeId });
    }

    const newNodes = nodes.map((n) => this.nodesRepo.create({ ...n, flowId }));
    const newEdges = edges.map((e) => this.edgesRepo.create({ ...e, flowId }));

    await this.nodesRepo.save(newNodes);
    await this.edgesRepo.save(newEdges);

    return this.findOne(flowId);
  }

  async remove(id: number) {
    await this.flowsRepo.delete(id);
    return { deleted: true };
  }
}
