import { Global, Module, type Provider } from '@nestjs/common';
import { OBJECT_STORE } from '@raylinea/contracts';
import { PinoLogger } from 'nestjs-pino';
import { ENV } from '../../config/env';
import { objectStoreFor } from './object-store.binding';

/** The store every file's bytes live in, chosen from settings alone (`objectStoreFor`). */
const objectStoreProvider: Provider = {
  provide: OBJECT_STORE,
  useFactory: (logger: PinoLogger) => objectStoreFor(ENV, (message) => logger.warn(message)),
  inject: [PinoLogger],
};

@Global()
@Module({
  providers: [objectStoreProvider],
  exports: [objectStoreProvider],
})
export class ObjectStoreModule {}
