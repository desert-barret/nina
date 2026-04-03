import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { FlowsService } from './flows.service';
import { CreateFlowDto, SaveFlowDto } from './dto/create-flow.dto';

@Controller('flows')
@UseGuards(JwtAuthGuard)
export class FlowsController {
  constructor(private readonly flowsService: FlowsService) {}

  @Get('bot/:botId')
  findAll(@Param('botId', ParseIntPipe) botId: number) {
    return this.flowsService.findAll(botId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.flowsService.findOne(id);
  }

  @Post('bot/:botId')
  create(
    @Param('botId', ParseIntPipe) botId: number,
    @Body() dto: CreateFlowDto,
  ) {
    return this.flowsService.create(botId, dto);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: Partial<CreateFlowDto>) {
    return this.flowsService.update(id, dto);
  }

  /** Save entire flow canvas (nodes + edges) from frontend editor */
  @Put(':id/canvas')
  saveCanvas(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SaveFlowDto,
  ) {
    return this.flowsService.saveFullFlow(id, dto.nodes, dto.edges, dto.entryNodeId);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.flowsService.remove(id);
  }
}
