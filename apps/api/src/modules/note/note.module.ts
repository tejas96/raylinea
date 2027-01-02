import { Module } from '@nestjs/common';
import { NoteController } from './note.controller';
import { NoteLinks } from './note.links';
import { NoteService } from './note.service';

@Module({ controllers: [NoteController], providers: [NoteService, NoteLinks] })
export class NoteModule {}
