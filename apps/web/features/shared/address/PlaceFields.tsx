'use client';
import type { FoundPlace, Pin } from '@raylinea/contracts';
import {
  type MarketRules,
  PLACE_LETTERS_MIN,
  readAs,
  type Spot,
  spotOf,
  usePlaceAt,
  usePlaces,
  useWorkSpot,
} from '@raylinea/data/react';
import { Combobox, PinMap, Text, TextAct, useFormat, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { useMapTiles } from '../map-tiles';
import { useSayFailure } from '../use-say-failure';
import { AddressFields } from './AddressFields';
import { useT } from './words';

type Address = Readonly<Record<string, string>>;

export interface Place {
  readonly address: Address;
  readonly pin: Pin | null;
}

interface PlaceFieldsProps {
  readonly value: Place;
  readonly onChange: (place: Place) => void;
  readonly rules: MarketRules;
  /** The person stopped typing, so what is wrong may be said. */
  readonly isResting: boolean;
}

/** The search of maps answers with many digits; a hand's width on the roof is six of them. */
const DIGITS = 1e6;
const near = (degrees: number) => Math.round(degrees * DIGITS) / DIGITS;
const exactly = ({ latitude, longitude }: Spot): Pin => ({
  latitude: near(latitude),
  longitude: near(longitude),
  kind: 'exact',
});
const filledOf = (address: Address) =>
  Object.fromEntries(Object.entries(address).filter(([, part]) => part.trim() !== ''));

/**
 * **Where a house stands**: found by its address, a point that somebody pasted, a press on the map or the
 * place one stands at. What was typed by hand is never written over by what the map knows.
 */
export function PlaceFields({ value, onChange, rules, isResting }: PlaceFieldsProps) {
  const t = useT();
  const tiles = useMapTiles();
  const { address, pin } = value;
  const spot = pin === null ? null : { latitude: pin.latitude, longitude: pin.longitude };
  const around = useWorkSpot();
  return (
    <div className="flex flex-col gap-(--sp-4)">
      <PlaceSearch near={spot ?? around} value={value} onChange={onChange} />
      <AddressFields
        value={address}
        onChange={(typed) => onChange({ ...value, address: typed })}
        rules={rules}
        isResting={isResting}
      />
      {tiles === null ? null : (
        <div className="flex flex-col gap-(--sp-2)">
          <PinMap
            label={t('address.map')}
            tiles={tiles}
            at={spot}
            near={around}
            onPut={(point) => onChange({ ...value, pin: exactly(point) })}
            instead={<Text color="secondary">{t('address.mapAway')}</Text>}
          />
          <PinWords value={value} onChange={onChange} />
        </div>
      )}
    </div>
  );
}

type PartProps = Pick<PlaceFieldsProps, 'value' | 'onChange'>;

function PlaceSearch({ value, onChange, near: from }: PartProps & { readonly near: Spot | null }) {
  const t = useT();
  const format = useFormat();
  const [query, setQuery] = useState('');
  const found = usePlaces(query, from);
  const point = spotOf(query);
  const isOff = found.kind === 'ready' && found.value.state !== 'there';
  const take = (key: string) => {
    if (point !== null) return onChange({ ...value, pin: exactly(point) });
    const place = found.kind === 'ready' ? found.value.items[Number(key)] : undefined;
    if (place === undefined) return;
    onChange({
      address: { ...place.address, ...filledOf(value.address) },
      pin: { ...exactly(place), kind: place.isHouse ? 'exact' : 'town' },
    });
  };
  const none = () => {
    if (query.length < PLACE_LETTERS_MIN) return t('address.searchStart');
    return isOff ? t('address.searchOff') : undefined;
  };
  const options =
    point === null
      ? readAs(found, ({ items }) =>
          items.map((place: FoundPlace, at) => ({ value: String(at), label: place.label })),
        )
      : ({
          kind: 'ready',
          value: [
            {
              value: 'point',
              label: t('address.point', {
                at: `${format.number(near(point.latitude), DIGITS_SHOWN)}, ${format.number(near(point.longitude), DIGITS_SHOWN)}`,
              }),
            },
          ],
        } as const);
  return (
    <Combobox
      label={t('address.search')}
      placeholder={t('address.searchPlaceholder')}
      value={null}
      onChange={(picked) => {
        if (picked !== null) take(picked.value);
      }}
      options={{ onQuery: setQuery, found: options, none: none() }}
    />
  );
}

const DIGITS_SHOWN = { maximumFractionDigits: 6 };

/** What the pin stands for, and the two presses about it. */
function PinWords({ value, onChange }: PartProps) {
  const t = useT();
  const toast = useToast();
  const sayFailure = useSayFailure();
  const at = usePlaceAt();
  const { pin } = value;
  const format = useFormat();
  const [told, setTold] = useState<{ readonly at: Pin; readonly metres: number } | null>(null);
  const here = () => {
    // A page without a safe line has no such question to ask.
    if (navigator.geolocation === undefined) {
      toast.say({ tone: 'danger', title: t('address.hereFailed') });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const spot = exactly(coords);
        setTold({ at: spot, metres: coords.accuracy });
        onChange({ ...value, pin: spot });
      },
      ({ code, PERMISSION_DENIED }) =>
        toast.say({
          tone: 'danger',
          title: code === PERMISSION_DENIED ? t('address.hereRefused') : t('address.hereFailed'),
        }),
      { enableHighAccuracy: true },
    );
  };
  const isTold =
    told !== null && told.at.latitude === pin?.latitude && told.at.longitude === pin.longitude;
  const write = async () => {
    if (pin === null) return;
    const answer = await at.run({ latitude: pin.latitude, longitude: pin.longitude });
    if (!sayFailure(answer) || answer.kind !== 'done') return;
    const place = answer.output.items[0];
    if (place === undefined) toast.say({ tone: 'danger', title: t('address.nothingThere') });
    else onChange({ ...value, address: { ...value.address, ...place.address } });
  };
  const known = pin?.kind === 'exact' ? t('address.pinExact') : t('address.pinAbout');
  const said = pin === null ? t('address.noPin') : known;
  return (
    <div className="flex flex-col gap-(--sp-1) text-sm">
      <Text color="secondary">
        {isTold
          ? t('address.hereAbout', {
              distance: format.length(Math.ceil(told.metres), undefined, 0),
            })
          : said}
      </Text>
      <div className="flex flex-wrap gap-x-(--sp-4) gap-y-(--sp-1)">
        <TextAct onPress={here}>{t('address.here')}</TextAct>
        {pin === null ? null : (
          <>
            <TextAct onPress={() => void write()}>{t('address.takeIt')}</TextAct>
            <TextAct onPress={() => onChange({ ...value, pin: null })}>
              {t('address.noPinNow')}
            </TextAct>
          </>
        )}
      </div>
    </div>
  );
}
