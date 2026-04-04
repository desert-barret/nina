import {
  Controller, Post, Get, Put, Delete,
  Body, UseGuards, Query, Param, ParseIntPipe, Req,
} from '@nestjs/common';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { SuperAdminGuard } from '../../common/guards/super-admin.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  login(@Body() dto: LoginDto, @Req() req: Request) {
    return this.authService.login(dto, req);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: any) {
    return this.authService.profile(user.id);
  }

  // ─── Session endpoints ────────────────────────────────────────────────────

  @Get('sessions')
  @UseGuards(JwtAuthGuard)
  getSessions(@CurrentUser() user: any) {
    return this.authService.getSessions(user.id, user.sessionJti);
  }

  @Delete('sessions/current')
  @UseGuards(JwtAuthGuard)
  revokeCurrentSession(@CurrentUser() user: any) {
    return this.authService.revokeCurrentSession(user.id, user.sessionJti);
  }

  @Delete('sessions/others')
  @UseGuards(JwtAuthGuard)
  revokeAllOthers(@CurrentUser() user: any) {
    return this.authService.revokeAllOtherSessions(user.id, user.sessionJti);
  }

  @Delete('sessions/:id')
  @UseGuards(JwtAuthGuard)
  revokeSession(@Param('id') id: string, @CurrentUser() user: any) {
    return this.authService.revokeSession(user.id, id);
  }

  // ─── Admin endpoints ──────────────────────────────────────────────────────

  @Get('users')
  @UseGuards(JwtAuthGuard, SuperAdminGuard)
  listUsers() {
    return this.authService.listUsers();
  }

  @Get('users/by-email')
  @UseGuards(JwtAuthGuard)
  findByEmail(@Query('email') email: string) {
    return this.authService.findByEmail(email);
  }

  @Put('users/:id')
  @UseGuards(JwtAuthGuard, SuperAdminGuard)
  updateUser(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: any,
    @CurrentUser() user: any,
  ) {
    return this.authService.updateUser(user.id, id, dto);
  }

  @Delete('users/:id')
  @UseGuards(JwtAuthGuard, SuperAdminGuard)
  deleteUser(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: any,
  ) {
    return this.authService.deleteUser(user.id, id);
  }
}
