/**
 * @raylinea/ui — the V2 design system. ONE package, both platforms: Metro resolves the
 * .native.tsx halves ahead of .tsx, web bundlers only ever see .tsx.
 * Every export below is a primitive; components compose them and land in
 * src/components/<Name>/, one folder each.
 */

// BEGIN COMPONENT EXPORTS — kept in alphabetical order by hand, like the primitives above. An
// earlier plan regenerated this block from the folder list; no such step exists, so a new
// component is exported HERE, by you, or it is not exported at all.
export * from './components/AccessRemoved';
export * from './components/Accordion';
export * from './components/AccountMenu';
export * from './components/AccountTile';
export * from './components/ActionReason';
export * from './components/ActivityStream';
export * from './components/ActorClass';
export * from './components/AllocationMeter';
export * from './components/AmbientSky';
export * from './components/AppearanceSwitch';
export * from './components/AppRail';
export * from './components/AppShell';
export * from './components/AssignPicker';
export * from './components/AssignRoles';
export * from './components/Avatar';
// Named as well as starred: the component tests read only the names an entry lists by name
// (`tests/e2e/support/hues.ts`).
export { CATEGORY_HUES } from './components/Avatar';
export * from './components/BandedFigure';
export * from './components/Banner';
export * from './components/BillingDenial';
export * from './components/BillingHome';
export * from './components/BillingStrip';
export * from './components/Block';
export * from './components/BootSplash';
export * from './components/BrandBloom';
export * from './components/BrandColorField';
export * from './components/BrandingSettings';
export * from './components/Button';
export * from './components/Card';
export * from './components/CardRows';
export * from './components/CatalogImport';
export * from './components/CatalogItemForm';
export * from './components/CatalogItems';
export * from './components/CatalogPriceEditor';
export * from './components/CatalogRates';
export * from './components/CatalogRelease';
export * from './components/Charts';
export * from './components/Checkbox';
export * from './components/Checklist';
export * from './components/Chip';
export * from './components/ChipGroup';
export * from './components/CoachMark';
export * from './components/CollectionsSettings';
export * from './components/CompanyProfile';
export * from './components/CompareGrid';
export * from './components/ComplianceFloor';
export * from './components/CustomerSurface';
export * from './components/DataTable';
export * from './components/DatePicker';
export * from './components/DateSet';
export * from './components/DedupeSheet';
export * from './components/Derivation';
export * from './components/DetailPanel';
export * from './components/Disclosure';
export * from './components/DocumentPreview';
export * from './components/DoorCodeStep';
export * from './components/DoorFrame';
export * from './components/DoorLanguage';
export * from './components/DoorLinkStep';
export * from './components/DoorNumberStep';
export * from './components/DoorSwitch';
export * from './components/Dropzone';
export * from './components/EditorSurface';
export * from './components/EmptyScene';
export * from './components/EmptyState';
export * from './components/Explainer';
export * from './components/FactRow';
export * from './components/FieldOverride';
export * from './components/FileChip';
export * from './components/FileChooser';
export * from './components/FilterBar';
export * from './components/FilterPanel';
export * from './components/FindingList';
export * from './components/FirstRunProfile';
export * from './components/FormActionBar';
export * from './components/GlanceStrip';
export * from './components/HandoverPanel';
export * from './components/HeroPanel';
export * from './components/HomeBlocks';
export * from './components/HomeHead';
export * from './components/HueTile';
export * from './components/IconButton';
export * from './components/Image';
export * from './components/Import';
export * from './components/InboxTeaching';
export * from './components/Input';
export * from './components/InstallerJob';
export * from './components/InviteForm';
export * from './components/InviteLanding';
export * from './components/JobTray';
export * from './components/Kanban';
export * from './components/LargeTitle';
export * from './components/LeadActionDock';
export * from './components/LeadActSheet';
export * from './components/LeadAge';
export * from './components/LeadAssignPicker';
export * from './components/LeadContactsCard';
export * from './components/LeadDeckCard';
export * from './components/LeadDetailCards';
export * from './components/LeadDetailSheet';
export * from './components/LeadDetailStates';
export * from './components/LeadHero';
export * from './components/LeadImport';
export * from './components/LeadInbox';
export * from './components/LeadListRow';
export * from './components/LeadSections';
export * from './components/LeadSourceMark';
export * from './components/LeadStateBadge';
export * from './components/LeadsList';
export * from './components/LeadsListFilterBar';
export * from './components/LeadTile';
export * from './components/LeadTimeline';
export * from './components/LeadWorkCards';
export * from './components/LeaveConfirm';
export * from './components/ListRow';
export * from './components/ListTop';
export * from './components/LoadingBars';
export * from './components/LottieMoment';
export * from './components/MapSurface';
export * from './components/MarketProvider';
export { useFormat } from './components/MarketProvider';
export * from './components/MarkWonSheet';
export * from './components/MemberCard';
export * from './components/Menu';
export * from './components/MergeCompare';
export * from './components/Modal';
export * from './components/MoneyDue';
export * from './components/MoneySummary';
export * from './components/MyDay';
export * from './components/NameAndPhotoEditor';
export * from './components/NamedGap';
export * from './components/NextAction';
export * from './components/NoConnection';
export * from './components/NotificationCard';
export * from './components/NumberField';
export * from './components/OnItsWay';
export * from './components/OperationProgress';
export * from './components/OptionCardGroup';
export * from './components/OtpInput';
export * from './components/OwnerDashboard';
export * from './components/PaymentTermsSettings';
export * from './components/PendingAction';
export * from './components/PhoneField';
export * from './components/PhotoField';
export * from './components/PlanCard';
export * from './components/PlanSelection';
export * from './components/PreviewFrame';
export * from './components/ProfilePreferences';
export * from './components/ProgressBar';
export * from './components/ProgressRing';
export * from './components/ProjectActSheet';
export * from './components/ProjectBoard';
export * from './components/ProjectDetail';
export * from './components/ProjectMoney';
export * from './components/ProjectRows';
export * from './components/ProposalBlocks';
export * from './components/ProposalPages';
export * from './components/ProposalPicture';
export * from './components/ProposalReadiness';
export * from './components/ProposalTemplateSettings';
export * from './components/Provenance';
export * from './components/QRCode';
export * from './components/QualifyCard';
export * from './components/QuickAddForm';
export * from './components/Radio';
export * from './components/RangeField';
export * from './components/ReorderList';
export * from './components/RichText';
export * from './components/RoleCard';
export * from './components/RoleExplainer';
export * from './components/RolesReference';
export * from './components/RollingNumber';
export * from './components/ScopeNote';
export * from './components/SearchField';
export * from './components/SearchResults';
export * from './components/SegmentBar';
export * from './components/SegmentedControl';
export * from './components/Select';
export * from './components/SettingsList';
export * from './components/SettingsSection';
export * from './components/SetupInviteTeam';
export * from './components/SetupLanguage';
export * from './components/SetupReady';
export * from './components/SetupWhatYouSell';
export * from './components/ShareFilter';
export * from './components/Sheet';
export * from './components/SignupCompanyStep';
export * from './components/SignupKnownNumber';
export * from './components/SignupRequestSent';
export * from './components/SignupSteps';
export * from './components/SiteDetails';
export * from './components/Slider';
export * from './components/SolarSky';
export * from './components/StageMeter';
export * from './components/StageTrack';
export * from './components/StatCard';
export * from './components/StateBody';
export * from './components/StatusChip';
export type { StatusMarkProps, StatusTone } from './components/StatusMark';
export { STATUS_GLYPH, StatusMark } from './components/StatusMark';
export * from './components/Stepper';
export * from './components/SuccessDwell';
export * from './components/Switch';
export * from './components/TeamDock';
export * from './components/TenantHeader';
export * from './components/Textarea';
export * from './components/TextDivider';
export * from './components/TileActions';
export * from './components/TimeField';
export * from './components/Timeline';
export * from './components/TintedBlock';
export * from './components/Toast';
export * from './components/ToastHost';
export * from './components/Transcript';
export * from './components/UnavailableNote';
export * from './components/UsageMeter';
export * from './components/UsagePage';
export * from './components/ValueSource';
export * from './components/Wordmark';
export type {
  BoxProps,
  Space,
  StackAlign,
  StackDirection,
  StackJustify,
  StackProps,
} from './primitives/Box';
export { Box, Stack } from './primitives/Box';
export { colors, type ThemeColor, usePalette } from './primitives/Color';
export type { FieldProps } from './primitives/Field';
export { Field } from './primitives/Field';
export type { FieldCommits } from './primitives/FieldCommits';
export { FieldCommitsProvider, useFieldCommits } from './primitives/FieldCommits';
export type { FocusAfter, FocusHandle, LeavingPress } from './primitives/FocusAfter';
export { landFocusOn, useFocusAfter } from './primitives/FocusAfter';
export { tapHaptic } from './primitives/haptic';
export type { KeyboardFrameProps, KeyboardHostProps } from './primitives/Keyboard';
export {
  closeKeyboard,
  KeyboardFrame,
  KeyboardHost,
  useKeyboardHeight,
  useKeyboardUp,
} from './primitives/Keyboard';
export type { PortalHostProps, PortalProps } from './primitives/Portal';
export { Portal, PortalHost } from './primitives/Portal';
export type { PressableHaptic, PressableProps, PressableRipple } from './primitives/Pressable';
export { MIN_TOUCH_TARGET, Pressable } from './primitives/Pressable';
export type {
  Density,
  Elevation,
  SurfaceBackground,
  SurfaceProps,
  SurfaceRadius,
} from './primitives/Surface';

export { Surface } from './primitives/Surface';
export type { TextAlign, TextColor, TextProps, TextVariant } from './primitives/Text';
export { Text } from './primitives/Text';
export { useOwnWidth } from './primitives/use-own-width';
export { useReducedMotion } from './primitives/use-reduced-motion';
// END COMPONENT EXPORTS
export * from './proposal-after';
export * from './proposal-builder';
export * from './utils/color-contrast';
/* MarketFormat / IN_FORMAT / useFormat were declared TWICE — once here and once in the
   calendar's own `DatePicker/market-format.ts` — which made a bare `export *` ambiguous (TS2308)
   and had to be resolved by hand. The second declaration is GONE: `utils/format` is the one
   contract and `MarketProvider` the one provider, so the collision it settled no longer exists.
   Named re-exports are kept because they say who owns the contract. */
export type { MarketFormat } from './utils/format';
export * from './utils/format';
export { IN_FORMAT } from './utils/format';
export * from './utils/qr-encode';
export * from './utils/qr-encode-blocks';
