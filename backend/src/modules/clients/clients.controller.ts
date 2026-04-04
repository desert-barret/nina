import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  ParseIntPipe,
  Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ClientsService } from './clients.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  // ─── CLIENTS ──────────────────────────────────────────────────────────────

  /**
   * GET /clients?companyId=&botId=&tagId=&search=&page=&limit=
   */
  @Get('clients')
  findAll(
    @Query('companyId', ParseIntPipe) companyId: number,
    @Query('botId') botId?: string,
    @Query('tagId') tagId?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.clientsService.findAll(
      companyId,
      {
        botId: botId ? +botId : undefined,
        tagId: tagId ? +tagId : undefined,
        search,
        page: page ? +page : 1,
        limit: limit ? +limit : 20,
      },
    );
  }

  /**
   * GET /clients/:id
   */
  @Get('clients/:id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.clientsService.findOne(id);
  }

  /**
   * GET /clients/:id/conversations?page=&limit=
   */
  @Get('clients/:id/conversations')
  getConversations(
    @Param('id', ParseIntPipe) id: number,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.clientsService.getClientConversations(id, page ? +page : 1, limit ? +limit : 20);
  }

  /**
   * POST /clients/:id/tags/:tagId  — assign a tag to a client
   */
  @Post('clients/:id/tags/:tagId')
  assignTag(
    @Param('id', ParseIntPipe) clientId: number,
    @Param('tagId', ParseIntPipe) tagId: number,
  ) {
    return this.clientsService.assignTag(clientId, tagId);
  }

  /**
   * DELETE /clients/:id/tags/:tagId  — remove a tag from a client
   */
  @Delete('clients/:id/tags/:tagId')
  removeTag(
    @Param('id', ParseIntPipe) clientId: number,
    @Param('tagId', ParseIntPipe) tagId: number,
  ) {
    return this.clientsService.removeTag(clientId, tagId);
  }

  // ─── CLIENT TAGS ──────────────────────────────────────────────────────────

  /**
   * GET /client-tags?companyId=
   */
  @Get('client-tags')
  getTags(@Query('companyId', ParseIntPipe) companyId: number) {
    return this.clientsService.getTags(companyId);
  }

  /**
   * POST /client-tags  { companyId, name, color? }
   */
  @Post('client-tags')
  createTag(
    @Body() body: { companyId: number; name: string; color?: string },
  ) {
    return this.clientsService.createTag(body.companyId, body.name, body.color);
  }

  /**
   * PATCH /client-tags/:id  { name?, color? }
   */
  @Patch('client-tags/:id')
  updateTag(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { companyId: number; name?: string; color?: string },
  ) {
    return this.clientsService.updateTag(id, body.companyId, body.name, body.color);
  }

  /**
   * DELETE /client-tags/:id?companyId=
   */
  @Delete('client-tags/:id')
  deleteTag(
    @Param('id', ParseIntPipe) id: number,
    @Query('companyId', ParseIntPipe) companyId: number,
  ) {
    return this.clientsService.deleteTag(id, companyId);
  }
}
