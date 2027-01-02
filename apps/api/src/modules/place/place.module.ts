import { Module, type Provider } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { ENV } from '../../config/env';
import { MarketModule } from '../market/market.public';
import { GEOCODER, type Geocoder } from './geocoder';
import { PhotonGeocoder } from './geocoder.photon';
import { PlaceController } from './place.controller';
import { PlaceService } from './place.service';

const NONE: Geocoder = {
  isSet: false,
  credit: null,
  search: async () => null,
  at: async () => null,
};

const geocoder: Provider = {
  provide: GEOCODER,
  useFactory: (logger: PinoLogger): Geocoder =>
    ENV.GEOCODER_URL === 'off' ? NONE : new PhotonGeocoder(ENV.GEOCODER_URL, logger),
  inject: [PinoLogger],
};

@Module({
  imports: [MarketModule],
  controllers: [PlaceController],
  providers: [geocoder, PlaceService],
  exports: [PlaceService],
})
export class PlaceModule {}
