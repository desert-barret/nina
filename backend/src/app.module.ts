import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiModule } from './modules/ai/ai.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AuthModule } from './modules/auth/auth.module';
import { BotsModule } from './modules/bots/bots.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { ClientsModule } from './modules/clients/clients.module';
import { CompaniesModule } from './modules/companies/companies.module';
import { ConversationsModule } from './modules/conversations/conversations.module';
import { FirebaseModule } from './modules/firebase/firebase.module';
import { FlowsModule } from './modules/flows/flows.module';
import { IntegrationsModule } from './modules/integrations/integrations.module';
import { KnowledgeBaseModule } from './modules/knowledge-base/knowledge-base.module';
import { MediaModule } from './modules/media/media.module';
import { MessagesModule } from './modules/messages/messages.module';
import { UsersModule } from './modules/users/users.module';
import { WebhooksModule } from './modules/webhooks/webhooks.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('DB_HOST'),
        port: parseInt(config.get('DB_PORT'), 10),
        username: config.get('DB_USERNAME'),
        password: config.get('DB_PASSWORD'),
        database: config.get('DB_NAME'),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        synchronize: config.get('SYNCHRONIZE') === 'TRUE',
        // logging: config.get('NODE_ENV') === 'development',
        ssl: config.get('DB_SSL') === 'FALSE' ? false : { rejectUnauthorized: false },
      }),
      inject: [ConfigService],
    }),
    FirebaseModule,
    AuthModule,
    UsersModule,
    BotsModule,
    ConversationsModule,
    MessagesModule,
    FlowsModule,
    IntegrationsModule,
    AiModule,
    KnowledgeBaseModule,
    WebhooksModule,
    MediaModule,
    CompaniesModule,
    AnalyticsModule,
    CategoriesModule,
    ClientsModule,
  ],
})
export class AppModule { }