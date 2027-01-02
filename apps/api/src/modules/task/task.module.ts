import { Module } from '@nestjs/common';
import { FileModule } from '../file/file.public';
import { TaskAdminRepository } from './task.admin.repository';
import { TaskController } from './task.controller';
import { TaskFiles } from './task.files';
import { TaskHome } from './task.home';
import { TaskKinds } from './task.kinds';
import { TaskLinks } from './task.links';
import { TaskLists } from './task.lists';
import { TaskService } from './task.service';
import { TaskWeek } from './task.week';
import { TaskWriter } from './task.writer';

@Module({
  imports: [FileModule],
  controllers: [TaskController],
  providers: [
    TaskService,
    TaskLists,
    TaskFiles,
    TaskWriter,
    TaskLinks,
    TaskHome,
    TaskWeek,
    TaskAdminRepository,
    TaskKinds,
  ],
  exports: [TaskKinds],
})
export class TaskModule {}
