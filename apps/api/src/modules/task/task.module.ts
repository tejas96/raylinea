import { Module } from '@nestjs/common';
import { TaskAdminRepository } from './task.admin.repository';
import { TaskController } from './task.controller';
import { TaskHome } from './task.home';
import { TaskLinks } from './task.links';
import { TaskService } from './task.service';
import { TaskWriter } from './task.writer';

@Module({
  controllers: [TaskController],
  providers: [TaskService, TaskWriter, TaskLinks, TaskHome, TaskAdminRepository],
})
export class TaskModule {}
