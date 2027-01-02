import type { SelectOption, SelectProps } from './Select.types';

export const optionsOf = (options: SelectProps['options']): readonly SelectOption[] =>
  options.map((option) => (typeof option === 'string' ? { value: option, label: option } : option));
