-- 0001 · the studio's own database, as the tables stood in the product's database after its migration
-- 0094, without the five `lead_id` columns: the same tables, checks, indexes, policies and grants, and
-- no table of the product around it. `src/schema/studio.ts` names them. No row was ever moved: the
-- studio's database starts empty.
--
-- From here on a change to one of these tables is a migration in each folder.

CREATE TYPE acceptance_challenge AS ENUM (
    'off',
    'satisfied'
);

CREATE TYPE audit_actor_kind AS ENUM (
    'tenant_user',
    'platform_staff',
    'customer_link'
);

CREATE TYPE audit_event_type AS ENUM (
    'auth.signed_in',
    'auth.signed_out',
    'auth.signed_out_everywhere',
    'team.roles_changed',
    'team.member_deactivated',
    'team.invite_sent',
    'team.invite_revoked',
    'team.invite_accepted',
    'settings.business_profile_changed',
    'settings.tax_registrations_changed',
    'settings.branding_changed',
    'settings.proposal_template_changed',
    'settings.timeline_template_changed',
    'settings.tranche_template_created',
    'settings.tranche_template_changed',
    'settings.tranche_template_archived',
    'settings.tranche_template_restored',
    'settings.tranche_template_default_changed',
    'settings.holidays_changed',
    'catalog.item_created',
    'catalog.item_changed',
    'catalog.item_archived',
    'catalog.item_unarchived',
    'catalog.override_changed',
    'catalog.override_cleared',
    'catalog.rate_recorded',
    'catalog.release_published',
    'saved_parts.part_added',
    'saved_parts.part_changed',
    'saved_parts.part_archived',
    'saved_parts.part_restored',
    'bom.rate_saved',
    'bom.item_saved',
    'bom.item_removed',
    'energy.start_saved',
    'price_book.version_published',
    'billing.goodwill_credit_issued',
    'billing.trial_extended',
    'billing.subscription_cancelled',
    'billing.refund_issued',
    'billing.reactivated',
    'billing.plan_changed',
    'billing.plan_change_scheduled',
    'billing.plan_change_withdrawn',
    'crm.duplicate_kept',
    'crm.customers_merged',
    'crm.lead_lost',
    'projects.project_won',
    'projects.project_cancelled',
    'payments.payment_recorded',
    'payments.payment_reversed',
    'payments.tranche_waived',
    'payments.request_shared',
    'settings.collections_changed',
    'settings.monthly_target_changed',
    'proposals.proposal_generated',
    'proposals.discount_applied',
    'proposals.version_created',
    'proposals.proposal_shared',
    'proposals.proposal_withdrawn',
    'proposals.version_put_in_force',
    'customer_link.minted',
    'customer_link.reminted',
    'customer_link.revoked',
    'customer_link.opened',
    'customer_link.accepted',
    'customer_link.negotiation_requested',
    'customer_link.declined'
);

CREATE TYPE catalog_availability AS ENUM (
    'available',
    'out_of_stock',
    'discontinued'
);

CREATE TYPE catalog_import_conflict_answer AS ENUM (
    'keep_catalog_spec',
    'import_as_own_item'
);

CREATE TYPE catalog_import_entry_point AS ENUM (
    'onboarding',
    'settings',
    'in_flow'
);

CREATE TYPE catalog_import_row_failure AS ENUM (
    'changed_since_preview',
    'not_applied'
);

CREATE TYPE catalog_import_row_outcome AS ENUM (
    'price_override',
    'own_item_price',
    'new_item',
    'needs_attention',
    'left_out'
);

CREATE TYPE catalog_import_row_result AS ENUM (
    'price_applied',
    'product_created',
    'left_out',
    'failed'
);

CREATE TYPE catalog_import_status AS ENUM (
    'reading',
    'unreadable',
    'mapped',
    'matching',
    'previewed',
    'running',
    'completed'
);

CREATE TYPE catalog_import_unreadable_reason AS ENUM (
    'cannot_open',
    'too_large_unpacked',
    'no_rows',
    'not_read'
);

CREATE TYPE catalog_provenance_label AS ENUM (
    'verified_datasheet',
    'tenant_provided',
    'representative'
);

CREATE TYPE component_kind AS ENUM (
    'panel',
    'inverter',
    'battery',
    'micro_inverter',
    'optimiser'
);

CREATE TYPE design_mount AS ENUM (
    'roof',
    'ground'
);

CREATE TYPE design_picture_file_role AS ENUM (
    'piece',
    'lines'
);

CREATE TYPE design_picture_kind AS ENUM (
    'photo',
    'drone',
    'plan'
);

CREATE TYPE design_picture_refusal AS ENUM (
    'broken',
    'no_lines'
);

CREATE TYPE design_picture_state AS ENUM (
    'reading',
    'ready',
    'refused'
);

CREATE TYPE design_sign_decision AS ENUM (
    'approved',
    'returned',
    'taken_back'
);

CREATE TYPE design_sign_kind AS ENUM (
    'steel',
    'electric'
);

CREATE TYPE design_status AS ENUM (
    'draft'
);

CREATE TYPE device_class AS ENUM (
    'phone',
    'tablet',
    'desktop',
    'other'
);

CREATE TYPE drawing_stage AS ENUM (
    'approval',
    'construction',
    'as_built'
);

CREATE TYPE energy_database AS ENUM (
    'SARAH3',
    'ERA5'
);

CREATE TYPE house_picture AS ENUM (
    'cover',
    'whole',
    'top',
    'close',
    'sun_year',
    'sun_longest_morning',
    'sun_longest_noon',
    'sun_longest_afternoon',
    'sun_shortest_morning',
    'sun_shortest_noon',
    'sun_shortest_afternoon',
    'model',
    'ground'
);

CREATE TYPE link_event_type AS ENUM (
    'opened',
    'section_viewed',
    'accepted',
    'negotiate_requested',
    'declined'
);

CREATE TYPE link_phase AS ENUM (
    'proposal',
    'progress',
    'handover'
);

CREATE TYPE link_scope AS ENUM (
    'view_proposal',
    'respond',
    'view_progress',
    'view_handover_pack'
);

CREATE TYPE link_section AS ENUM (
    'price',
    'savings',
    'generation',
    'parts',
    'payment',
    'timeline',
    'terms'
);

CREATE TYPE link_status AS ENUM (
    'active',
    'revoked',
    'expired'
);

CREATE TYPE measurement_system AS ENUM (
    'metric',
    'imperial'
);

CREATE TYPE membership_status AS ENUM (
    'invited',
    'active',
    'deactivated'
);

CREATE TYPE number_entry AS ENUM (
    'slider',
    'box'
);

CREATE TYPE price_book_rate_basis AS ENUM (
    'per_job',
    'per_kw',
    'per_visit',
    'per_metre',
    'per_kg_steel'
);

CREATE TYPE proposal_answer AS ENUM (
    'accept',
    'negotiate',
    'decline'
);

CREATE TYPE proposal_status AS ENUM (
    'draft',
    'shared',
    'accepted',
    'declined',
    'superseded',
    'withdrawn'
);

CREATE TYPE release_change_kind AS ENUM (
    'added',
    'changed',
    'archived'
);

CREATE TYPE role_preset AS ENUM (
    'epc_owner',
    'sales_manager',
    'sales_executive',
    'survey_engineer',
    'design_engineer',
    'project_manager',
    'field_technician',
    'installation_team_member',
    'hr_admin',
    'finance',
    'operations',
    'marketing'
);

CREATE TYPE saved_part_kind AS ENUM (
    'cable',
    'electrical',
    'structure'
);

CREATE TYPE share_channel AS ENUM (
    'whatsapp',
    'copy_link'
);

CREATE TYPE storage_provider AS ENUM (
    'local'
);

CREATE TYPE studio_helper AS ENUM (
    'square',
    'line_up',
    'buildings'
);

CREATE TYPE subject_kind AS ENUM (
    'user_account',
    'tenant_membership',
    'invitation',
    'business_profile',
    'branding_settings',
    'proposal_template_settings',
    'timeline_template',
    'tranche_template',
    'tenant',
    'tenant_catalog_item',
    'catalog_item',
    'catalog_release',
    'price_book_version',
    'catalog',
    'entitlement_override',
    'dunning_event',
    'subscription_invoice',
    'subscription',
    'credit_note',
    'customer',
    'lead',
    'lead_import',
    'project',
    'project_tranche',
    'project_payment',
    'collections_settings',
    'proposal',
    'proposal_version',
    'customer_link',
    'saved_part',
    'design',
    'design_picture',
    'bom_rate',
    'bom_item',
    'energy_start',
    'design_paper',
    'design_paper_excel'
);

CREATE TYPE tenant_counter_kind AS ENUM (
    'project',
    'receipt',
    'proposal',
    'design'
);

CREATE TYPE tenant_segment AS ENUM (
    'residential',
    'ci',
    'both'
);

CREATE TYPE ui_language AS ENUM (
    'en',
    'hi',
    'mr'
);

CREATE TYPE usage_meter AS ENUM (
    'voice_minutes',
    'ai_roof_detections',
    'marketing_sends',
    'tracked_field_seats',
    'otp_delivery',
    'field_location_ingestion',
    'solar_imagery',
    'ai_extraction',
    'speech'
);

CREATE TYPE version_trigger AS ENUM (
    'first_generate',
    'regenerate'
);

CREATE TABLE acceptance_record (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    link_id uuid NOT NULL,
    token_id uuid NOT NULL,
    contact_id uuid,
    proposal_id uuid NOT NULL,
    proposal_version_id uuid NOT NULL,
    challenge acceptance_challenge NOT NULL,
    network_address text NOT NULL,
    user_agent text NOT NULL,
    accepted_at timestamp with time zone NOT NULL
);

ALTER TABLE acceptance_record FORCE ROW LEVEL SECURITY;

CREATE TABLE audit_log_entry (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    event_type audit_event_type NOT NULL,
    actor_kind audit_actor_kind NOT NULL,
    actor_ref uuid NOT NULL,
    occurred_at timestamp with time zone NOT NULL,
    blocked boolean NOT NULL,
    subject_kind subject_kind NOT NULL,
    subject_ref uuid NOT NULL,
    change_payload jsonb
);

ALTER TABLE audit_log_entry FORCE ROW LEVEL SECURITY;

CREATE TABLE bom_item (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    thing text NOT NULL,
    item jsonb NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    updated_by uuid NOT NULL,
    CONSTRAINT bom_item_item_is_object CHECK ((jsonb_typeof(item) = 'object'::text))
);

ALTER TABLE bom_item FORCE ROW LEVEL SECURITY;

CREATE TABLE bom_rate (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    thing text NOT NULL,
    amount numeric(14,3),
    tax_pct numeric(5,2),
    supplier text,
    updated_at timestamp with time zone NOT NULL,
    updated_by uuid NOT NULL,
    CONSTRAINT bom_rate_amount_not_negative CHECK ((amount >= (0)::numeric)),
    CONSTRAINT bom_rate_tax_is_a_share CHECK (((tax_pct >= (0)::numeric) AND (tax_pct <= (100)::numeric)))
);

ALTER TABLE bom_rate FORCE ROW LEVEL SECURITY;

CREATE TABLE branding_settings (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    brand_colour text,
    letterhead jsonb,
    updated_at timestamp with time zone NOT NULL,
    updated_by uuid
);

ALTER TABLE branding_settings FORCE ROW LEVEL SECURITY;

CREATE TABLE business_profile (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    address text,
    bank_details jsonb,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    postal_code text,
    bank_details_typed jsonb,
    logo_file_id uuid,
    phone_e164 text,
    email text,
    website text
);

ALTER TABLE business_profile FORCE ROW LEVEL SECURITY;

CREATE TABLE callback_request (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    link_id uuid NOT NULL,
    phase link_phase NOT NULL,
    requested_at timestamp with time zone NOT NULL,
    named_at timestamp with time zone,
    due_at timestamp with time zone NOT NULL,
    task_id uuid,
    deal_id uuid NOT NULL
);

ALTER TABLE callback_request FORCE ROW LEVEL SECURITY;

CREATE TABLE catalog_import_job (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    file_id uuid NOT NULL,
    entry_point catalog_import_entry_point NOT NULL,
    status catalog_import_status NOT NULL,
    unreadable_reason catalog_import_unreadable_reason,
    file_name text NOT NULL,
    saved_at timestamp with time zone,
    sheets jsonb,
    started_by uuid NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    creation_key uuid,
    creation_fingerprint text,
    mapping jsonb,
    mapping_revision integer DEFAULT 0 NOT NULL,
    run_at timestamp with time zone,
    run_by uuid,
    CONSTRAINT catalog_import_job_file_name_length CHECK (((char_length(file_name) >= 1) AND (char_length(file_name) <= 255))),
    CONSTRAINT catalog_import_job_matched_has_mapping CHECK (((status <> ALL (ARRAY['matching'::catalog_import_status, 'previewed'::catalog_import_status, 'running'::catalog_import_status, 'completed'::catalog_import_status])) OR (mapping IS NOT NULL))),
    CONSTRAINT catalog_import_job_run_has_runner CHECK ((((status = ANY (ARRAY['running'::catalog_import_status, 'completed'::catalog_import_status])) = (run_at IS NOT NULL)) AND ((run_at IS NULL) = (run_by IS NULL)))),
    CONSTRAINT catalog_import_job_unreadable_has_reason CHECK (((status = 'unreadable'::catalog_import_status) = (unreadable_reason IS NOT NULL)))
);

ALTER TABLE catalog_import_job FORCE ROW LEVEL SECURITY;

CREATE TABLE catalog_import_row (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    job_id uuid NOT NULL,
    row_number integer NOT NULL,
    cells jsonb NOT NULL,
    fix jsonb NOT NULL,
    left_out boolean NOT NULL,
    answer catalog_import_conflict_answer,
    outcome catalog_import_row_outcome NOT NULL,
    attention jsonb NOT NULL,
    catalog_item_id uuid,
    tenant_catalog_item_id uuid,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    result catalog_import_row_result,
    failure catalog_import_row_failure,
    rate_entry_id uuid,
    created_item_id uuid,
    named_items jsonb DEFAULT '[]'::jsonb NOT NULL,
    repeats_row integer,
    CONSTRAINT catalog_import_row_match_names_its_item CHECK ((((outcome = 'price_override'::catalog_import_row_outcome) = (catalog_item_id IS NOT NULL)) AND ((outcome = 'own_item_price'::catalog_import_row_outcome) = (tenant_catalog_item_id IS NOT NULL)))),
    CONSTRAINT catalog_import_row_number_positive CHECK ((row_number >= 1)),
    CONSTRAINT catalog_import_row_repeats_row_positive CHECK ((repeats_row >= 1)),
    CONSTRAINT catalog_import_row_result_names_its_write CHECK ((((NOT (result IS DISTINCT FROM 'failed'::catalog_import_row_result)) = (failure IS NOT NULL)) AND (COALESCE((result = ANY (ARRAY['price_applied'::catalog_import_row_result, 'product_created'::catalog_import_row_result])), false) = (rate_entry_id IS NOT NULL)) AND ((NOT (result IS DISTINCT FROM 'product_created'::catalog_import_row_result)) = (created_item_id IS NOT NULL))))
);

ALTER TABLE catalog_import_row FORCE ROW LEVEL SECURITY;

CREATE TABLE catalog_item (
    id uuid NOT NULL,
    component_kind component_kind NOT NULL,
    brand text NOT NULL,
    model text NOT NULL,
    spec jsonb NOT NULL,
    provenance_label catalog_provenance_label NOT NULL,
    availability catalog_availability NOT NULL,
    archived boolean NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    CONSTRAINT catalog_item_provenance_is_platform CHECK ((provenance_label <> 'tenant_provided'::catalog_provenance_label)),
    CONSTRAINT catalog_item_spec_kind_matches CHECK (((spec ->> 'kind'::text) = (component_kind)::text))
);

CREATE TABLE catalog_item_certification (
    catalog_item_id uuid NOT NULL,
    scheme_key text NOT NULL,
    reference text
);

CREATE TABLE catalog_item_market_availability (
    catalog_item_id uuid NOT NULL,
    market_code text NOT NULL
);

CREATE TABLE catalog_rate_entry (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    tenant_catalog_item_id uuid,
    tenant_catalog_override_id uuid,
    rate_amount numeric(14,3),
    currency_code text NOT NULL,
    entry_date date NOT NULL,
    sequence bigint NOT NULL,
    entered_by uuid NOT NULL,
    recorded_at timestamp with time zone NOT NULL,
    creation_key uuid,
    creation_fingerprint text,
    CONSTRAINT catalog_rate_entry_one_parent CHECK (((tenant_catalog_item_id IS NULL) <> (tenant_catalog_override_id IS NULL)))
);

ALTER TABLE catalog_rate_entry FORCE ROW LEVEL SECURITY;

ALTER TABLE catalog_rate_entry ALTER COLUMN sequence ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME catalog_rate_entry_sequence_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);

CREATE TABLE catalog_release (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    label text NOT NULL,
    published_at timestamp with time zone NOT NULL,
    published_by uuid NOT NULL,
    creation_key uuid,
    creation_fingerprint text
);

ALTER TABLE catalog_release FORCE ROW LEVEL SECURITY;

CREATE TABLE catalog_release_line (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    catalog_release_id uuid NOT NULL,
    catalog_item_id uuid,
    tenant_catalog_item_id uuid,
    change_kind release_change_kind NOT NULL,
    before jsonb,
    after jsonb NOT NULL,
    CONSTRAINT catalog_release_line_one_item CHECK (((catalog_item_id IS NULL) <> (tenant_catalog_item_id IS NULL)))
);

ALTER TABLE catalog_release_line FORCE ROW LEVEL SECURITY;

CREATE TABLE coastline (
    level text NOT NULL,
    cell integer NOT NULL,
    lines jsonb NOT NULL,
    CONSTRAINT coastline_level_known CHECK ((level = ANY (ARRAY['fine'::text, 'coarse'::text])))
);

CREATE TABLE customer_link (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    contact_id uuid,
    label text NOT NULL,
    status link_status NOT NULL,
    scopes link_scope[] NOT NULL,
    minted_at timestamp with time zone NOT NULL,
    minted_by uuid NOT NULL,
    revoked_at timestamp with time zone,
    revoked_by uuid,
    creation_key uuid,
    creation_fingerprint text,
    for_customer boolean DEFAULT false NOT NULL,
    deal_id uuid NOT NULL,
    CONSTRAINT customer_link_label_given CHECK ((char_length(btrim(label)) >= 1)),
    CONSTRAINT customer_link_revoke_is_whole CHECK ((((status = 'revoked'::link_status) = (revoked_at IS NOT NULL)) AND ((revoked_at IS NULL) = (revoked_by IS NULL)))),
    CONSTRAINT customer_link_scopes_given CHECK ((cardinality(scopes) >= 1))
);

ALTER TABLE customer_link FORCE ROW LEVEL SECURITY;

CREATE TABLE customer_question (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    link_id uuid NOT NULL,
    phase link_phase NOT NULL,
    question_text text NOT NULL,
    asked_at timestamp with time zone NOT NULL,
    task_id uuid,
    deal_id uuid NOT NULL,
    CONSTRAINT customer_question_words_given CHECK ((char_length(btrim(question_text)) >= 1))
);

ALTER TABLE customer_question FORCE ROW LEVEL SECURITY;

CREATE TABLE deal (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    created_at timestamp with time zone NOT NULL
);

ALTER TABLE deal FORCE ROW LEVEL SECURITY;

CREATE TABLE design (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    ordinal integer NOT NULL,
    mount design_mount NOT NULL,
    status design_status NOT NULL,
    recommended boolean NOT NULL,
    duplicated_from uuid,
    created_at timestamp with time zone NOT NULL,
    created_by uuid NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    updated_by uuid NOT NULL,
    creation_key uuid,
    creation_fingerprint text,
    job_number integer,
    deal_id uuid NOT NULL,
    CONSTRAINT design_job_number_counts CHECK (((job_number IS NULL) OR (job_number >= 1))),
    CONSTRAINT design_ordinal_counts CHECK ((ordinal >= 1))
);

ALTER TABLE design FORCE ROW LEVEL SECURITY;

CREATE TABLE design_bom_rate (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    design_id uuid NOT NULL,
    thing text NOT NULL,
    amount numeric(14,3),
    tax_pct numeric(5,2),
    supplier text,
    updated_at timestamp with time zone NOT NULL,
    updated_by uuid NOT NULL,
    CONSTRAINT design_bom_rate_amount_not_negative CHECK ((amount >= (0)::numeric)),
    CONSTRAINT design_bom_rate_tax_is_a_share CHECK (((tax_pct >= (0)::numeric) AND (tax_pct <= (100)::numeric)))
);

ALTER TABLE design_bom_rate FORCE ROW LEVEL SECURITY;

CREATE TABLE design_document (
    design_id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    schema_version integer NOT NULL,
    body jsonb NOT NULL,
    version integer NOT NULL,
    saved_at timestamp with time zone,
    saved_by uuid,
    saved_opening uuid,
    editor_id uuid,
    editor_until timestamp with time zone,
    CONSTRAINT design_document_body_is_object CHECK ((jsonb_typeof(body) = 'object'::text)),
    CONSTRAINT design_document_saved_whole CHECK (((saved_at IS NULL) = (saved_by IS NULL))),
    CONSTRAINT design_document_turn_whole CHECK (((editor_id IS NULL) = (editor_until IS NULL))),
    CONSTRAINT design_document_version_counts CHECK ((version >= 0))
);

ALTER TABLE design_document FORCE ROW LEVEL SECURITY;

CREATE TABLE design_paper (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    design_id uuid NOT NULL,
    version integer NOT NULL,
    with_rates boolean NOT NULL,
    content jsonb NOT NULL,
    content_hash text NOT NULL,
    created_at timestamp with time zone NOT NULL,
    created_by uuid NOT NULL,
    design_version_id uuid,
    CONSTRAINT design_paper_content_is_object CHECK ((jsonb_typeof(content) = 'object'::text)),
    CONSTRAINT design_paper_version_counts CHECK ((version >= 0))
);

ALTER TABLE design_paper FORCE ROW LEVEL SECURITY;

CREATE TABLE design_picture (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    design_id uuid NOT NULL,
    kind design_picture_kind NOT NULL,
    name text NOT NULL,
    state design_picture_state NOT NULL,
    refusal design_picture_refusal,
    facts jsonb,
    source_file_id uuid,
    added_at timestamp with time zone NOT NULL,
    added_by uuid NOT NULL,
    creation_key uuid,
    creation_fingerprint text,
    CONSTRAINT design_picture_facts_is_object CHECK (((facts IS NULL) OR (jsonb_typeof(facts) = 'object'::text))),
    CONSTRAINT design_picture_name_given CHECK (((length(name) >= 1) AND (length(name) <= 200))),
    CONSTRAINT design_picture_read_on_server_is_a_plan CHECK (((source_file_id IS NULL) OR (kind = 'plan'::design_picture_kind))),
    CONSTRAINT design_picture_state_whole CHECK ((((state = 'ready'::design_picture_state) = (facts IS NOT NULL)) AND ((state = 'refused'::design_picture_state) = (refusal IS NOT NULL))))
);

ALTER TABLE design_picture FORCE ROW LEVEL SECURITY;

CREATE TABLE design_picture_file (
    picture_id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    file_id uuid NOT NULL,
    page integer NOT NULL,
    role design_picture_file_role NOT NULL,
    box_west double precision,
    box_south double precision,
    box_east double precision,
    box_north double precision,
    CONSTRAINT design_picture_file_box_whole CHECK ((((role = 'piece'::design_picture_file_role) = (box_west IS NOT NULL)) AND ((box_west IS NULL) = (box_south IS NULL)) AND ((box_west IS NULL) = (box_east IS NULL)) AND ((box_west IS NULL) = (box_north IS NULL)))),
    CONSTRAINT design_picture_file_page_counts CHECK ((page >= 1))
);

ALTER TABLE design_picture_file FORCE ROW LEVEL SECURITY;

CREATE TABLE design_sign (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    design_id uuid NOT NULL,
    design_version_id uuid NOT NULL,
    kind design_sign_kind NOT NULL,
    decision design_sign_decision NOT NULL,
    said jsonb NOT NULL,
    sent_to uuid,
    paper_file_id uuid,
    decided_at timestamp with time zone NOT NULL,
    decided_by uuid NOT NULL,
    CONSTRAINT design_sign_paper_goes_with_approved CHECK (((paper_file_id IS NULL) OR (decision = 'approved'::design_sign_decision))),
    CONSTRAINT design_sign_said_is_object CHECK ((jsonb_typeof(said) = 'object'::text)),
    CONSTRAINT design_sign_sent_to_goes_with_returned CHECK (((decision = 'returned'::design_sign_decision) = (sent_to IS NOT NULL)))
);

ALTER TABLE design_sign FORCE ROW LEVEL SECURITY;

CREATE TABLE design_sign_ask (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    design_id uuid NOT NULL,
    asked_user_id uuid NOT NULL,
    note text,
    asked_at timestamp with time zone NOT NULL,
    asked_by uuid NOT NULL
);

ALTER TABLE design_sign_ask FORCE ROW LEVEL SECURITY;

CREATE TABLE design_stage (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    design_id uuid NOT NULL,
    stage drawing_stage NOT NULL,
    construction_version_id uuid,
    construction_at timestamp with time zone,
    changes jsonb NOT NULL,
    decided_at timestamp with time zone NOT NULL,
    decided_by uuid NOT NULL,
    CONSTRAINT design_stage_changes_is_array CHECK ((jsonb_typeof(changes) = 'array'::text)),
    CONSTRAINT design_stage_construction_has_its_day CHECK (((construction_version_id IS NULL) = (construction_at IS NULL))),
    CONSTRAINT design_stage_construction_has_its_version CHECK (((stage <> 'construction'::drawing_stage) OR (construction_version_id IS NOT NULL)))
);

ALTER TABLE design_stage FORCE ROW LEVEL SECURITY;

CREATE TABLE design_version (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    design_id uuid NOT NULL,
    number integer NOT NULL,
    saved_version integer NOT NULL,
    body jsonb NOT NULL,
    facts jsonb NOT NULL,
    content_hash text NOT NULL,
    created_at timestamp with time zone NOT NULL,
    created_by uuid NOT NULL,
    CONSTRAINT design_version_body_is_object CHECK ((jsonb_typeof(body) = 'object'::text)),
    CONSTRAINT design_version_facts_is_object CHECK ((jsonb_typeof(facts) = 'object'::text)),
    CONSTRAINT design_version_number_counts CHECK ((number >= 1)),
    CONSTRAINT design_version_saved_counts CHECK ((saved_version >= 1))
);

ALTER TABLE design_version FORCE ROW LEVEL SECURITY;

CREATE TABLE design_version_drawings (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    design_version_id uuid NOT NULL,
    sheets jsonb NOT NULL,
    content_hash text NOT NULL,
    created_at timestamp with time zone NOT NULL,
    created_by uuid NOT NULL,
    CONSTRAINT design_version_drawings_sheets_is_array CHECK ((jsonb_typeof(sheets) = 'array'::text))
);

ALTER TABLE design_version_drawings FORCE ROW LEVEL SECURITY;

CREATE TABLE design_version_house (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    design_version_id uuid NOT NULL,
    picture house_picture NOT NULL,
    file_id uuid NOT NULL,
    google_map boolean NOT NULL,
    created_at timestamp with time zone NOT NULL,
    created_by uuid NOT NULL
);

ALTER TABLE design_version_house FORCE ROW LEVEL SECURITY;

CREATE TABLE design_version_sun (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    design_version_id uuid NOT NULL,
    facts jsonb NOT NULL,
    created_at timestamp with time zone NOT NULL,
    created_by uuid NOT NULL,
    CONSTRAINT design_version_sun_facts_is_object CHECK ((jsonb_typeof(facts) = 'object'::text))
);

ALTER TABLE design_version_sun FORCE ROW LEVEL SECURITY;

CREATE TABLE design_version_view (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    design_version_id uuid NOT NULL,
    view text NOT NULL,
    file_id uuid NOT NULL,
    created_at timestamp with time zone NOT NULL,
    created_by uuid NOT NULL
);

ALTER TABLE design_version_view FORCE ROW LEVEL SECURITY;

CREATE TABLE energy_estimate (
    latitude numeric(5,2) NOT NULL,
    longitude numeric(6,2) NOT NULL,
    database energy_database NOT NULL,
    yield_per_kwp jsonb NOT NULL,
    asked_at timestamp with time zone NOT NULL,
    CONSTRAINT energy_estimate_point_on_earth CHECK (((latitude >= ('-90'::integer)::numeric) AND (latitude <= (90)::numeric) AND ((longitude >= ('-180'::integer)::numeric) AND (longitude <= (180)::numeric)))),
    CONSTRAINT energy_estimate_twelve_months CHECK ((jsonb_array_length(yield_per_kwp) = 12))
);

CREATE TABLE energy_plane_yield (
    latitude numeric(5,2) NOT NULL,
    longitude numeric(6,2) NOT NULL,
    database energy_database NOT NULL,
    best boolean NOT NULL,
    tilt_deg smallint NOT NULL,
    facing_deg smallint NOT NULL,
    kwh_per_kwp numeric(7,2) NOT NULL,
    asked_at timestamp with time zone NOT NULL,
    months_per_kwp jsonb,
    sun_kwh_m2 numeric(7,2),
    angle_percent numeric(5,2),
    spread_kwh numeric(7,2),
    year_from smallint,
    year_to smallint,
    CONSTRAINT energy_plane_yield_not_negative CHECK ((kwh_per_kwp >= (0)::numeric)),
    CONSTRAINT energy_plane_yield_plane_in_range CHECK (((tilt_deg >= 0) AND (tilt_deg <= 90) AND ((facing_deg >= 0) AND (facing_deg <= 359)))),
    CONSTRAINT energy_plane_yield_point_on_earth CHECK (((latitude >= ('-90'::integer)::numeric) AND (latitude <= (90)::numeric) AND ((longitude >= ('-180'::integer)::numeric) AND (longitude <= (180)::numeric)))),
    CONSTRAINT energy_plane_yield_twelve_months CHECK ((jsonb_array_length(months_per_kwp) = 12))
);

CREATE TABLE energy_start (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    losses jsonb NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    updated_by uuid NOT NULL,
    CONSTRAINT energy_start_losses_is_object CHECK ((jsonb_typeof(losses) = 'object'::text))
);

ALTER TABLE energy_start FORCE ROW LEVEL SECURITY;

CREATE TABLE file (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    subject_kind subject_kind NOT NULL,
    subject_ref uuid NOT NULL,
    provider storage_provider NOT NULL,
    external_id text NOT NULL,
    content_type text NOT NULL,
    byte_size bigint NOT NULL,
    checksum_sha256 text NOT NULL,
    uploaded_by uuid,
    declared_at timestamp with time zone NOT NULL,
    uploaded_at timestamp with time zone,
    creation_key uuid,
    creation_fingerprint text,
    CONSTRAINT file_byte_size_positive CHECK ((byte_size >= 1)),
    CONSTRAINT file_content_type_known CHECK ((content_type = ANY (ARRAY['image/png'::text, 'image/jpeg'::text, 'image/webp'::text, 'text/csv'::text, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'::text, 'application/pdf'::text, 'application/json'::text, 'image/vnd.dwg'::text, 'image/vnd.dxf'::text, 'application/gzip'::text, 'model/gltf-binary'::text, 'model/vnd.collada+xml'::text, 'application/x-staad'::text, 'application/zip'::text])))
);

ALTER TABLE file FORCE ROW LEVEL SECURITY;

CREATE TABLE link_event (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    link_id uuid NOT NULL,
    event_type link_event_type NOT NULL,
    occurred_at timestamp with time zone NOT NULL,
    proposal_version integer,
    device_class device_class,
    section link_section,
    duration_seconds integer,
    words text,
    CONSTRAINT link_event_answer_names_its_version CHECK (((event_type <> ALL (ARRAY['accepted'::link_event_type, 'negotiate_requested'::link_event_type, 'declined'::link_event_type])) OR (proposal_version IS NOT NULL))),
    CONSTRAINT link_event_open_names_its_device CHECK (((event_type = 'opened'::link_event_type) = (device_class IS NOT NULL))),
    CONSTRAINT link_event_view_is_whole CHECK ((((event_type = 'section_viewed'::link_event_type) = (section IS NOT NULL)) AND ((section IS NULL) = (duration_seconds IS NULL)) AND (duration_seconds > 0))),
    CONSTRAINT link_event_words_only_on_an_answer CHECK (((words IS NULL) OR (event_type = ANY (ARRAY['negotiate_requested'::link_event_type, 'declined'::link_event_type]))))
);

ALTER TABLE link_event FORCE ROW LEVEL SECURITY;

CREATE TABLE link_token (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    link_id uuid NOT NULL,
    token_hash text NOT NULL,
    minted_at timestamp with time zone NOT NULL,
    minted_by uuid NOT NULL,
    revoked_at timestamp with time zone,
    revoked_by uuid,
    CONSTRAINT link_token_revoke_is_whole CHECK (((revoked_at IS NULL) = (revoked_by IS NULL)))
);

ALTER TABLE link_token FORCE ROW LEVEL SECURITY;

CREATE TABLE market_pack (
    market_code text NOT NULL,
    CONSTRAINT market_pack_market_code_alpha2 CHECK ((market_code ~ '^[A-Z]{2}$'::text))
);

CREATE TABLE market_pack_version (
    market_code text NOT NULL,
    revision integer NOT NULL,
    published_at timestamp with time zone NOT NULL,
    pack jsonb NOT NULL,
    CONSTRAINT market_pack_version_revision_positive CHECK ((revision >= 1))
);

CREATE TABLE membership_role (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    membership_id uuid NOT NULL,
    role_preset role_preset NOT NULL
);

ALTER TABLE membership_role FORCE ROW LEVEL SECURITY;

CREATE TABLE orchestration_outbox (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    workflow text NOT NULL,
    payload jsonb NOT NULL,
    created_at timestamp with time zone NOT NULL,
    dispatched_at timestamp with time zone
);

ALTER TABLE orchestration_outbox FORCE ROW LEVEL SECURITY;

CREATE TABLE price_book_rate (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    price_book_version_id uuid NOT NULL,
    "position" integer NOT NULL,
    name text NOT NULL,
    basis price_book_rate_basis NOT NULL,
    amount numeric(14,3) NOT NULL
);

ALTER TABLE price_book_rate FORCE ROW LEVEL SECURITY;

CREATE TABLE price_book_version (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    version_number integer NOT NULL,
    default_margin_pct numeric(5,2) NOT NULL,
    currency_code text NOT NULL,
    note text NOT NULL,
    published_at timestamp with time zone NOT NULL,
    published_by uuid NOT NULL,
    creation_key uuid,
    creation_fingerprint text
);

ALTER TABLE price_book_version FORCE ROW LEVEL SECURITY;

CREATE TABLE proposal (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    number integer,
    status proposal_status NOT NULL,
    quick_mode boolean NOT NULL,
    revision integer NOT NULL,
    field_set jsonb NOT NULL,
    payable_minor bigint,
    latest_version integer,
    shared_version integer,
    shared_at timestamp with time zone,
    opened_at timestamp with time zone,
    answer proposal_answer,
    answered_at timestamp with time zone,
    duplicated_from uuid,
    counted_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL,
    created_by uuid NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    updated_by uuid NOT NULL,
    creation_key uuid,
    creation_fingerprint text,
    design_version_id uuid,
    design jsonb,
    house_cover boolean DEFAULT true NOT NULL,
    house_3d boolean DEFAULT true NOT NULL,
    deal_id uuid NOT NULL,
    CONSTRAINT proposal_answer_is_whole CHECK ((((answer IS NULL) = (answered_at IS NULL)) AND ((answer IS NULL) OR (shared_version IS NOT NULL)))),
    CONSTRAINT proposal_design_is_whole CHECK ((((design_version_id IS NULL) = (design IS NULL)) AND ((design IS NULL) OR (jsonb_typeof(design) = 'object'::text)))),
    CONSTRAINT proposal_draft_is_unshared CHECK (((status <> 'draft'::proposal_status) OR (shared_version IS NULL))),
    CONSTRAINT proposal_number_counts CHECK ((number >= 1)),
    CONSTRAINT proposal_numbered_when_generated CHECK (((number IS NULL) = (latest_version IS NULL))),
    CONSTRAINT proposal_revision_counts CHECK ((revision >= 0)),
    CONSTRAINT proposal_share_is_whole CHECK (((shared_version IS NULL) = (shared_at IS NULL))),
    CONSTRAINT proposal_versions_in_order CHECK (((latest_version >= 1) AND (shared_version >= 1) AND (shared_version <= latest_version)))
);

ALTER TABLE proposal FORCE ROW LEVEL SECURITY;

CREATE TABLE proposal_share (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    proposal_id uuid NOT NULL,
    version integer NOT NULL,
    channel share_channel NOT NULL,
    shared_at timestamp with time zone NOT NULL,
    shared_by uuid NOT NULL,
    CONSTRAINT proposal_share_version_counts CHECK ((version >= 1))
);

ALTER TABLE proposal_share FORCE ROW LEVEL SECURITY;

CREATE TABLE proposal_template_settings (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    cover jsonb,
    sections_included text[] NOT NULL,
    default_terms jsonb,
    updated_at timestamp with time zone NOT NULL,
    updated_by uuid,
    cover_picture jsonb
);

ALTER TABLE proposal_template_settings FORCE ROW LEVEL SECURITY;

CREATE TABLE proposal_version (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    proposal_id uuid NOT NULL,
    version integer NOT NULL,
    snapshot jsonb NOT NULL,
    pins jsonb NOT NULL,
    currency_code text NOT NULL,
    payable_minor bigint NOT NULL,
    trigger version_trigger NOT NULL,
    change_note text,
    generated_at timestamp with time zone NOT NULL,
    generated_by uuid NOT NULL,
    creation_key uuid,
    creation_fingerprint text,
    CONSTRAINT proposal_version_change_is_noted CHECK (((version = 1) OR (char_length(btrim(change_note)) >= 1))),
    CONSTRAINT proposal_version_counts CHECK ((version >= 1)),
    CONSTRAINT proposal_version_currency_is_iso CHECK ((currency_code ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT proposal_version_first_is_first CHECK (((version = 1) = (trigger = 'first_generate'::version_trigger))),
    CONSTRAINT proposal_version_payable_above_zero CHECK ((payable_minor > 0))
);

ALTER TABLE proposal_version FORCE ROW LEVEL SECURITY;

CREATE TABLE saved_part (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    kind saved_part_kind NOT NULL,
    brand text NOT NULL,
    specification text NOT NULL,
    warranty text,
    description text,
    match_key text NOT NULL,
    archived_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL,
    created_by uuid NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    updated_by uuid NOT NULL,
    creation_key uuid,
    creation_fingerprint text,
    CONSTRAINT saved_part_words_given CHECK (((char_length(btrim(brand)) >= 1) AND (char_length(btrim(specification)) >= 1) AND (char_length(match_key) >= 1)))
);

ALTER TABLE saved_part FORCE ROW LEVEL SECURITY;

CREATE TABLE site_weather (
    latitude numeric(4,1) NOT NULL,
    longitude numeric(4,1) NOT NULL,
    source text NOT NULL,
    fact text NOT NULL,
    value jsonb,
    asked_at timestamp with time zone NOT NULL,
    CONSTRAINT site_weather_place_on_earth CHECK (((latitude >= ('-90'::integer)::numeric) AND (latitude <= (90)::numeric) AND ((longitude >= ('-180'::integer)::numeric) AND (longitude <= (180)::numeric))))
);

CREATE TABLE steel_frame (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    version integer NOT NULL,
    name text NOT NULL,
    frame jsonb NOT NULL,
    signed_by text,
    signed_number text,
    signed_on date,
    signed_by_user uuid,
    archived_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL,
    created_by uuid NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    updated_by uuid NOT NULL,
    creation_key uuid,
    creation_fingerprint text,
    CONSTRAINT steel_frame_frame_is_object CHECK ((jsonb_typeof(frame) = 'object'::text)),
    CONSTRAINT steel_frame_name_given CHECK (((char_length(name) >= 1) AND (char_length(name) <= 60))),
    CONSTRAINT steel_frame_signed_not_blank CHECK (((signed_by ~ '[^[:space:]]'::text) AND (signed_number ~ '[^[:space:]]'::text))),
    CONSTRAINT steel_frame_signed_whole CHECK ((((signed_by IS NULL) = (signed_number IS NULL)) AND ((signed_by IS NULL) = (signed_on IS NULL)) AND ((signed_by IS NULL) = (signed_by_user IS NULL)))),
    CONSTRAINT steel_frame_version_counts CHECK ((version >= 1))
);

ALTER TABLE steel_frame FORCE ROW LEVEL SECURITY;

CREATE TABLE storm_point (
    storm_id text NOT NULL,
    name text,
    at timestamp with time zone NOT NULL,
    latitude real NOT NULL,
    longitude real NOT NULL,
    wind_kt smallint,
    agency text,
    basin text NOT NULL,
    cell integer NOT NULL,
    CONSTRAINT storm_point_on_earth CHECK (((latitude >= ('-90'::integer)::double precision) AND (latitude <= (90)::double precision) AND ((longitude >= ('-180'::integer)::double precision) AND (longitude <= (180)::double precision))))
);

CREATE TABLE tax_registration (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    registration_type text NOT NULL,
    value text NOT NULL,
    created_at timestamp with time zone NOT NULL
);

ALTER TABLE tax_registration FORCE ROW LEVEL SECURITY;

CREATE TABLE tenant (
    id uuid NOT NULL,
    company_name text NOT NULL,
    city text NOT NULL,
    market_code text NOT NULL,
    currency_code text NOT NULL,
    default_language ui_language NOT NULL,
    timezone text NOT NULL,
    segment tenant_segment,
    typical_system_kwp numeric(8,2),
    created_at timestamp with time zone NOT NULL,
    creation_key uuid,
    creation_fingerprint text
);

ALTER TABLE tenant FORCE ROW LEVEL SECURITY;

CREATE TABLE tenant_catalog_item (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    component_kind component_kind NOT NULL,
    brand text NOT NULL,
    model text NOT NULL,
    spec jsonb NOT NULL,
    certifications jsonb NOT NULL,
    preferred boolean NOT NULL,
    archived boolean NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    creation_key uuid,
    creation_fingerprint text,
    CONSTRAINT tenant_catalog_item_spec_kind_matches CHECK (((spec ->> 'kind'::text) = (component_kind)::text))
);

ALTER TABLE tenant_catalog_item FORCE ROW LEVEL SECURITY;

CREATE TABLE tenant_catalog_override (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    catalog_item_id uuid NOT NULL,
    tax_pct numeric(5,2),
    hidden boolean NOT NULL,
    preferred boolean NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);

ALTER TABLE tenant_catalog_override FORCE ROW LEVEL SECURITY;

CREATE TABLE tenant_counter (
    tenant_id uuid NOT NULL,
    kind tenant_counter_kind NOT NULL,
    last_number integer NOT NULL,
    CONSTRAINT tenant_counter_last_number_counted CHECK ((last_number >= 0))
);

ALTER TABLE tenant_counter FORCE ROW LEVEL SECURITY;

CREATE TABLE tenant_membership (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    user_account_id uuid NOT NULL,
    status membership_status NOT NULL,
    last_active_at timestamp with time zone,
    coach_marks_dismissed smallint NOT NULL,
    authorization_version integer NOT NULL,
    created_at timestamp with time zone NOT NULL,
    roles_set_by_user_id uuid,
    CONSTRAINT tenant_membership_coach_marks_range CHECK (((coach_marks_dismissed >= 0) AND (coach_marks_dismissed <= 3)))
);

ALTER TABLE tenant_membership FORCE ROW LEVEL SECURITY;

CREATE TABLE timeline_template (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    phases jsonb,
    updated_at timestamp with time zone NOT NULL,
    updated_by uuid
);

ALTER TABLE timeline_template FORCE ROW LEVEL SECURITY;

CREATE TABLE tranche_template (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    name text NOT NULL,
    is_default boolean NOT NULL,
    archived boolean NOT NULL,
    created_at timestamp with time zone NOT NULL,
    changed_at timestamp with time zone,
    archived_at timestamp with time zone,
    creation_key uuid,
    creation_fingerprint text,
    changed_by uuid
);

ALTER TABLE tranche_template FORCE ROW LEVEL SECURITY;

CREATE TABLE tranche_template_line (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    tranche_template_id uuid NOT NULL,
    "position" integer NOT NULL,
    label text NOT NULL,
    share_basis_points integer NOT NULL,
    due_on_stage text NOT NULL
);

ALTER TABLE tranche_template_line FORCE ROW LEVEL SECURITY;

CREATE TABLE usage_event (
    id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    meter usage_meter NOT NULL,
    quantity bigint NOT NULL,
    billable boolean NOT NULL,
    subject_kind subject_kind NOT NULL,
    subject_ref uuid NOT NULL,
    idempotency_key text NOT NULL,
    period_key text NOT NULL,
    occurred_at timestamp with time zone NOT NULL,
    recorded_at timestamp with time zone NOT NULL,
    CONSTRAINT usage_event_bills_a_billed_meter CHECK (((NOT billable) OR (meter = ANY (ARRAY['voice_minutes'::usage_meter, 'marketing_sends'::usage_meter, 'tracked_field_seats'::usage_meter])))),
    CONSTRAINT usage_event_period_key_month CHECK ((period_key ~ '^[0-9]{4}-[0-9]{2}$'::text)),
    CONSTRAINT usage_event_quantity_positive CHECK ((quantity >= 1))
);

ALTER TABLE usage_event FORCE ROW LEVEL SECURITY;

CREATE TABLE user_account (
    id uuid NOT NULL,
    phone_e164 text,
    contact_phone_e164 text,
    name text,
    interface_language ui_language NOT NULL,
    unit_preference measurement_system NOT NULL,
    created_at timestamp with time zone NOT NULL,
    studio_helpers_off studio_helper[] DEFAULT '{}'::studio_helper[] NOT NULL,
    number_entry number_entry DEFAULT 'slider'::number_entry NOT NULL
);

ALTER TABLE user_account FORCE ROW LEVEL SECURITY;

CREATE TABLE weather_table_load (
    table_name text NOT NULL,
    loaded_at timestamp with time zone NOT NULL,
    CONSTRAINT weather_table_load_known CHECK ((table_name = ANY (ARRAY['storm_point'::text, 'coastline'::text])))
);

ALTER TABLE ONLY acceptance_record
    ADD CONSTRAINT acceptance_record_pkey PRIMARY KEY (id);

ALTER TABLE ONLY audit_log_entry
    ADD CONSTRAINT audit_log_entry_pkey PRIMARY KEY (id);

ALTER TABLE ONLY bom_item
    ADD CONSTRAINT bom_item_pkey PRIMARY KEY (id);

ALTER TABLE ONLY bom_rate
    ADD CONSTRAINT bom_rate_pkey PRIMARY KEY (id);

ALTER TABLE ONLY branding_settings
    ADD CONSTRAINT branding_settings_pkey PRIMARY KEY (id);

ALTER TABLE ONLY business_profile
    ADD CONSTRAINT business_profile_pkey PRIMARY KEY (id);

ALTER TABLE ONLY callback_request
    ADD CONSTRAINT callback_request_pkey PRIMARY KEY (id);

ALTER TABLE ONLY catalog_import_job
    ADD CONSTRAINT catalog_import_job_pkey PRIMARY KEY (id);

ALTER TABLE ONLY catalog_import_row
    ADD CONSTRAINT catalog_import_row_pkey PRIMARY KEY (id);

ALTER TABLE ONLY catalog_item_certification
    ADD CONSTRAINT catalog_item_certification_pk PRIMARY KEY (catalog_item_id, scheme_key);

ALTER TABLE ONLY catalog_item_market_availability
    ADD CONSTRAINT catalog_item_market_availability_pk PRIMARY KEY (catalog_item_id, market_code);

ALTER TABLE ONLY catalog_item
    ADD CONSTRAINT catalog_item_pkey PRIMARY KEY (id);

ALTER TABLE ONLY catalog_rate_entry
    ADD CONSTRAINT catalog_rate_entry_pkey PRIMARY KEY (id);

ALTER TABLE ONLY catalog_release_line
    ADD CONSTRAINT catalog_release_line_pkey PRIMARY KEY (id);

ALTER TABLE ONLY catalog_release
    ADD CONSTRAINT catalog_release_pkey PRIMARY KEY (id);

ALTER TABLE ONLY coastline
    ADD CONSTRAINT coastline_pkey PRIMARY KEY (level, cell);

ALTER TABLE ONLY customer_link
    ADD CONSTRAINT customer_link_pkey PRIMARY KEY (id);

ALTER TABLE ONLY customer_question
    ADD CONSTRAINT customer_question_pkey PRIMARY KEY (id);

ALTER TABLE ONLY deal
    ADD CONSTRAINT deal_pkey PRIMARY KEY (id);

ALTER TABLE ONLY design_bom_rate
    ADD CONSTRAINT design_bom_rate_pkey PRIMARY KEY (id);

ALTER TABLE ONLY design_document
    ADD CONSTRAINT design_document_pkey PRIMARY KEY (design_id);

ALTER TABLE ONLY design_paper
    ADD CONSTRAINT design_paper_pkey PRIMARY KEY (id);

ALTER TABLE ONLY design_picture_file
    ADD CONSTRAINT design_picture_file_picture_id_file_id_pk PRIMARY KEY (picture_id, file_id);

ALTER TABLE ONLY design_picture
    ADD CONSTRAINT design_picture_pkey PRIMARY KEY (id);

ALTER TABLE ONLY design
    ADD CONSTRAINT design_pkey PRIMARY KEY (id);

ALTER TABLE ONLY design_sign_ask
    ADD CONSTRAINT design_sign_ask_pkey PRIMARY KEY (id);

ALTER TABLE ONLY design_sign
    ADD CONSTRAINT design_sign_pkey PRIMARY KEY (id);

ALTER TABLE ONLY design_stage
    ADD CONSTRAINT design_stage_pkey PRIMARY KEY (id);

ALTER TABLE ONLY design_version_drawings
    ADD CONSTRAINT design_version_drawings_pkey PRIMARY KEY (id);

ALTER TABLE ONLY design_version_house
    ADD CONSTRAINT design_version_house_pkey PRIMARY KEY (id);

ALTER TABLE ONLY design_version
    ADD CONSTRAINT design_version_pkey PRIMARY KEY (id);

ALTER TABLE ONLY design_version_sun
    ADD CONSTRAINT design_version_sun_pkey PRIMARY KEY (id);

ALTER TABLE ONLY design_version_view
    ADD CONSTRAINT design_version_view_pkey PRIMARY KEY (id);

ALTER TABLE ONLY energy_estimate
    ADD CONSTRAINT energy_estimate_pkey PRIMARY KEY (latitude, longitude, database);

ALTER TABLE ONLY energy_plane_yield
    ADD CONSTRAINT energy_plane_yield_pkey PRIMARY KEY (latitude, longitude, database, best, tilt_deg, facing_deg);

ALTER TABLE ONLY energy_start
    ADD CONSTRAINT energy_start_pkey PRIMARY KEY (id);

ALTER TABLE ONLY file
    ADD CONSTRAINT file_pkey PRIMARY KEY (id);

ALTER TABLE ONLY link_event
    ADD CONSTRAINT link_event_pkey PRIMARY KEY (id);

ALTER TABLE ONLY link_token
    ADD CONSTRAINT link_token_pkey PRIMARY KEY (id);

ALTER TABLE ONLY market_pack
    ADD CONSTRAINT market_pack_pkey PRIMARY KEY (market_code);

ALTER TABLE ONLY market_pack_version
    ADD CONSTRAINT market_pack_version_market_code_revision_pk PRIMARY KEY (market_code, revision);

ALTER TABLE ONLY membership_role
    ADD CONSTRAINT membership_role_pkey PRIMARY KEY (id);

ALTER TABLE ONLY orchestration_outbox
    ADD CONSTRAINT orchestration_outbox_pkey PRIMARY KEY (id);

ALTER TABLE ONLY price_book_rate
    ADD CONSTRAINT price_book_rate_pkey PRIMARY KEY (id);

ALTER TABLE ONLY price_book_version
    ADD CONSTRAINT price_book_version_pkey PRIMARY KEY (id);

ALTER TABLE ONLY proposal
    ADD CONSTRAINT proposal_pkey PRIMARY KEY (id);

ALTER TABLE ONLY proposal_share
    ADD CONSTRAINT proposal_share_pkey PRIMARY KEY (id);

ALTER TABLE ONLY proposal_template_settings
    ADD CONSTRAINT proposal_template_settings_pkey PRIMARY KEY (id);

ALTER TABLE ONLY proposal_version
    ADD CONSTRAINT proposal_version_pkey PRIMARY KEY (id);

ALTER TABLE ONLY saved_part
    ADD CONSTRAINT saved_part_pkey PRIMARY KEY (id);

ALTER TABLE ONLY site_weather
    ADD CONSTRAINT site_weather_pkey PRIMARY KEY (latitude, longitude, source, fact);

ALTER TABLE ONLY steel_frame
    ADD CONSTRAINT steel_frame_pkey PRIMARY KEY (id);

ALTER TABLE ONLY storm_point
    ADD CONSTRAINT storm_point_pkey PRIMARY KEY (storm_id, at);

ALTER TABLE ONLY tax_registration
    ADD CONSTRAINT tax_registration_pkey PRIMARY KEY (id);

ALTER TABLE ONLY tenant_catalog_item
    ADD CONSTRAINT tenant_catalog_item_pkey PRIMARY KEY (id);

ALTER TABLE ONLY tenant_catalog_override
    ADD CONSTRAINT tenant_catalog_override_pkey PRIMARY KEY (id);

ALTER TABLE ONLY tenant_counter
    ADD CONSTRAINT tenant_counter_pkey PRIMARY KEY (tenant_id, kind);

ALTER TABLE ONLY tenant_membership
    ADD CONSTRAINT tenant_membership_pkey PRIMARY KEY (id);

ALTER TABLE ONLY tenant
    ADD CONSTRAINT tenant_pkey PRIMARY KEY (id);

ALTER TABLE ONLY timeline_template
    ADD CONSTRAINT timeline_template_pkey PRIMARY KEY (id);

ALTER TABLE ONLY tranche_template_line
    ADD CONSTRAINT tranche_template_line_pkey PRIMARY KEY (id);

ALTER TABLE ONLY tranche_template
    ADD CONSTRAINT tranche_template_pkey PRIMARY KEY (id);

ALTER TABLE ONLY usage_event
    ADD CONSTRAINT usage_event_pkey PRIMARY KEY (id);

ALTER TABLE ONLY user_account
    ADD CONSTRAINT user_account_phone_e164_unique UNIQUE (phone_e164);

ALTER TABLE ONLY user_account
    ADD CONSTRAINT user_account_pkey PRIMARY KEY (id);

ALTER TABLE ONLY weather_table_load
    ADD CONSTRAINT weather_table_load_pkey PRIMARY KEY (table_name);

CREATE UNIQUE INDEX acceptance_record_one_per_version_key ON acceptance_record USING btree (tenant_id, proposal_version_id);

CREATE INDEX acceptance_record_tenant_proposal_idx ON acceptance_record USING btree (tenant_id, proposal_id);

CREATE INDEX audit_log_entry_tenant_occurred_idx ON audit_log_entry USING btree (tenant_id, occurred_at DESC NULLS LAST);

CREATE UNIQUE INDEX bom_item_tenant_thing_key ON bom_item USING btree (tenant_id, thing);

CREATE UNIQUE INDEX bom_rate_tenant_thing_key ON bom_rate USING btree (tenant_id, thing);

CREATE UNIQUE INDEX branding_settings_tenant_key ON branding_settings USING btree (tenant_id);

CREATE UNIQUE INDEX business_profile_tenant_key ON business_profile USING btree (tenant_id);

CREATE INDEX callback_request_tenant_link_idx ON callback_request USING btree (tenant_id, link_id, requested_at);

CREATE INDEX catalog_import_job_tenant_created_idx ON catalog_import_job USING btree (tenant_id, created_at DESC NULLS LAST);

CREATE UNIQUE INDEX catalog_import_job_tenant_creation_key ON catalog_import_job USING btree (tenant_id, creation_key) WHERE (creation_key IS NOT NULL);

CREATE INDEX catalog_import_row_tenant_job_outcome_idx ON catalog_import_row USING btree (tenant_id, job_id, outcome, row_number);

CREATE INDEX catalog_import_row_tenant_job_result_idx ON catalog_import_row USING btree (tenant_id, job_id, result, row_number);

CREATE UNIQUE INDEX catalog_import_row_tenant_job_row_key ON catalog_import_row USING btree (tenant_id, job_id, row_number);

CREATE INDEX catalog_item_kind_archived_idx ON catalog_item USING btree (component_kind, archived);

CREATE INDEX catalog_item_market_availability_market_idx ON catalog_item_market_availability USING btree (market_code, catalog_item_id);

CREATE UNIQUE INDEX catalog_item_natural_key ON catalog_item USING btree (component_kind, brand, model);

CREATE INDEX catalog_item_panel_technology_idx ON catalog_item USING btree (((spec ->> 'technology'::text))) WHERE (component_kind = 'panel'::component_kind);

CREATE INDEX catalog_item_panel_watt_idx ON catalog_item USING btree ((((spec ->> 'watt'::text))::numeric)) WHERE (component_kind = 'panel'::component_kind);

CREATE INDEX catalog_item_text_idx ON catalog_item USING gin (to_tsvector('simple'::regconfig, ((brand || ' '::text) || model)));

CREATE UNIQUE INDEX catalog_rate_entry_sequence_key ON catalog_rate_entry USING btree (sequence);

CREATE UNIQUE INDEX catalog_rate_entry_tenant_creation_key ON catalog_rate_entry USING btree (tenant_id, creation_key) WHERE (creation_key IS NOT NULL);

CREATE INDEX catalog_rate_entry_tenant_item_date_idx ON catalog_rate_entry USING btree (tenant_id, tenant_catalog_item_id, entry_date DESC NULLS LAST, sequence DESC NULLS LAST);

CREATE INDEX catalog_rate_entry_tenant_override_date_idx ON catalog_rate_entry USING btree (tenant_id, tenant_catalog_override_id, entry_date DESC NULLS LAST, sequence DESC NULLS LAST);

CREATE INDEX catalog_release_line_tenant_item_idx ON catalog_release_line USING btree (tenant_id, catalog_item_id);

CREATE INDEX catalog_release_line_tenant_own_item_idx ON catalog_release_line USING btree (tenant_id, tenant_catalog_item_id);

CREATE INDEX catalog_release_line_tenant_release_idx ON catalog_release_line USING btree (tenant_id, catalog_release_id);

CREATE UNIQUE INDEX catalog_release_tenant_creation_key ON catalog_release USING btree (tenant_id, creation_key) WHERE (creation_key IS NOT NULL);

CREATE UNIQUE INDEX catalog_release_tenant_label_key ON catalog_release USING btree (tenant_id, label);

CREATE INDEX catalog_release_tenant_published_idx ON catalog_release USING btree (tenant_id, published_at DESC NULLS LAST);

CREATE UNIQUE INDEX customer_link_one_for_the_customer_key ON customer_link USING btree (tenant_id, deal_id) WHERE ((status = 'active'::link_status) AND for_customer);

CREATE UNIQUE INDEX customer_link_one_per_contact_key ON customer_link USING btree (tenant_id, deal_id, contact_id) WHERE ((status = 'active'::link_status) AND (contact_id IS NOT NULL));

CREATE UNIQUE INDEX customer_link_tenant_creation_key ON customer_link USING btree (tenant_id, creation_key) WHERE (creation_key IS NOT NULL);

CREATE INDEX customer_link_tenant_deal_idx ON customer_link USING btree (tenant_id, deal_id);

CREATE INDEX customer_question_tenant_link_idx ON customer_question USING btree (tenant_id, link_id, asked_at);

CREATE INDEX deal_tenant_idx ON deal USING btree (tenant_id, id);

CREATE UNIQUE INDEX design_bom_rate_tenant_design_thing_key ON design_bom_rate USING btree (tenant_id, design_id, thing);

CREATE UNIQUE INDEX design_deal_ordinal_key ON design USING btree (tenant_id, deal_id, ordinal);

CREATE INDEX design_document_tenant_idx ON design_document USING btree (tenant_id, design_id);

CREATE UNIQUE INDEX design_one_recommended_per_deal_key ON design USING btree (tenant_id, deal_id) WHERE recommended;

CREATE UNIQUE INDEX design_paper_tenant_design_content_key ON design_paper USING btree (tenant_id, design_id, content_hash);

CREATE INDEX design_picture_file_tenant_picture_idx ON design_picture_file USING btree (tenant_id, picture_id, page);

CREATE UNIQUE INDEX design_picture_tenant_creation_key ON design_picture USING btree (tenant_id, creation_key) WHERE (creation_key IS NOT NULL);

CREATE INDEX design_picture_tenant_design_idx ON design_picture USING btree (tenant_id, design_id, added_at);

CREATE INDEX design_sign_ask_tenant_design_asked_idx ON design_sign_ask USING btree (tenant_id, design_id, asked_at);

CREATE INDEX design_sign_ask_tenant_person_idx ON design_sign_ask USING btree (tenant_id, asked_user_id, design_id);

CREATE INDEX design_sign_tenant_design_decided_idx ON design_sign USING btree (tenant_id, design_id, kind, decided_at);

CREATE INDEX design_stage_tenant_design_decided_idx ON design_stage USING btree (tenant_id, design_id, decided_at);

CREATE UNIQUE INDEX design_tenant_creation_key ON design USING btree (tenant_id, creation_key) WHERE (creation_key IS NOT NULL);

CREATE INDEX design_tenant_deal_idx ON design USING btree (tenant_id, deal_id, updated_at DESC NULLS LAST);

CREATE UNIQUE INDEX design_tenant_job_number_key ON design USING btree (tenant_id, job_number) WHERE (job_number IS NOT NULL);

CREATE UNIQUE INDEX design_version_drawings_tenant_version_content_key ON design_version_drawings USING btree (tenant_id, design_version_id, content_hash);

CREATE INDEX design_version_house_file_idx ON design_version_house USING btree (file_id);

CREATE UNIQUE INDEX design_version_house_tenant_version_picture_key ON design_version_house USING btree (tenant_id, design_version_id, picture);

CREATE UNIQUE INDEX design_version_sun_tenant_version_key ON design_version_sun USING btree (tenant_id, design_version_id);

CREATE UNIQUE INDEX design_version_tenant_design_content_key ON design_version USING btree (tenant_id, design_id, content_hash);

CREATE UNIQUE INDEX design_version_tenant_design_number_key ON design_version USING btree (tenant_id, design_id, number);

CREATE INDEX design_version_view_file_idx ON design_version_view USING btree (file_id);

CREATE UNIQUE INDEX design_version_view_tenant_version_view_key ON design_version_view USING btree (tenant_id, design_version_id, view);

CREATE UNIQUE INDEX energy_start_tenant_key ON energy_start USING btree (tenant_id);

CREATE UNIQUE INDEX file_tenant_creation_key ON file USING btree (tenant_id, creation_key) WHERE (creation_key IS NOT NULL);

CREATE UNIQUE INDEX file_tenant_provider_external_key ON file USING btree (tenant_id, provider, external_id);

CREATE INDEX file_tenant_subject_idx ON file USING btree (tenant_id, subject_kind, subject_ref);

CREATE INDEX link_event_tenant_link_idx ON link_event USING btree (tenant_id, link_id, occurred_at);

CREATE UNIQUE INDEX link_token_hash_key ON link_token USING btree (token_hash);

CREATE INDEX link_token_tenant_link_idx ON link_token USING btree (tenant_id, link_id);

CREATE INDEX market_pack_version_current_idx ON market_pack_version USING btree (market_code, published_at DESC NULLS LAST);

CREATE INDEX membership_role_membership_idx ON membership_role USING btree (membership_id);

CREATE UNIQUE INDEX membership_role_tenant_membership_preset_key ON membership_role USING btree (tenant_id, membership_id, role_preset);

CREATE INDEX membership_role_tenant_preset_idx ON membership_role USING btree (tenant_id, role_preset);

CREATE INDEX orchestration_outbox_tenant_created_idx ON orchestration_outbox USING btree (tenant_id, created_at);

CREATE INDEX orchestration_outbox_undispatched_idx ON orchestration_outbox USING btree (created_at) WHERE (dispatched_at IS NULL);

CREATE INDEX price_book_rate_tenant_version_idx ON price_book_rate USING btree (tenant_id, price_book_version_id);

CREATE UNIQUE INDEX price_book_version_tenant_creation_key ON price_book_version USING btree (tenant_id, creation_key) WHERE (creation_key IS NOT NULL);

CREATE UNIQUE INDEX price_book_version_tenant_number_key ON price_book_version USING btree (tenant_id, version_number);

CREATE UNIQUE INDEX proposal_one_draft_per_deal_key ON proposal USING btree (tenant_id, deal_id) WHERE ((status = 'draft'::proposal_status) AND (latest_version IS NULL));

CREATE INDEX proposal_share_tenant_proposal_idx ON proposal_share USING btree (tenant_id, proposal_id, shared_at);

CREATE UNIQUE INDEX proposal_template_settings_tenant_key ON proposal_template_settings USING btree (tenant_id);

CREATE UNIQUE INDEX proposal_tenant_creation_key ON proposal USING btree (tenant_id, creation_key) WHERE (creation_key IS NOT NULL);

CREATE INDEX proposal_tenant_creator_idx ON proposal USING btree (tenant_id, created_by, updated_at DESC NULLS LAST);

CREATE INDEX proposal_tenant_deal_idx ON proposal USING btree (tenant_id, deal_id);

CREATE INDEX proposal_tenant_design_version_idx ON proposal USING btree (tenant_id, design_version_id) WHERE (design_version_id IS NOT NULL);

CREATE UNIQUE INDEX proposal_tenant_number_key ON proposal USING btree (tenant_id, number) WHERE (number IS NOT NULL);

CREATE INDEX proposal_tenant_status_idx ON proposal USING btree (tenant_id, status, updated_at DESC NULLS LAST);

CREATE UNIQUE INDEX proposal_version_tenant_creation_key ON proposal_version USING btree (tenant_id, creation_key) WHERE (creation_key IS NOT NULL);

CREATE UNIQUE INDEX proposal_version_tenant_proposal_version_key ON proposal_version USING btree (tenant_id, proposal_id, version);

CREATE UNIQUE INDEX saved_part_tenant_creation_key ON saved_part USING btree (tenant_id, creation_key) WHERE (creation_key IS NOT NULL);

CREATE INDEX saved_part_tenant_kind_idx ON saved_part USING btree (tenant_id, kind, brand);

CREATE UNIQUE INDEX saved_part_tenant_kind_match_key ON saved_part USING btree (tenant_id, kind, match_key) WHERE (archived_at IS NULL);

CREATE UNIQUE INDEX steel_frame_tenant_creation_key ON steel_frame USING btree (tenant_id, creation_key) WHERE (creation_key IS NOT NULL);

CREATE INDEX steel_frame_tenant_name_idx ON steel_frame USING btree (tenant_id, name, id);

CREATE INDEX storm_point_cell_idx ON storm_point USING btree (cell);

CREATE UNIQUE INDEX tax_registration_tenant_type_key ON tax_registration USING btree (tenant_id, registration_type);

CREATE INDEX tenant_catalog_item_certifications_idx ON tenant_catalog_item USING gin (certifications jsonb_path_ops);

CREATE INDEX tenant_catalog_item_panel_technology_idx ON tenant_catalog_item USING btree (tenant_id, ((spec ->> 'technology'::text))) WHERE (component_kind = 'panel'::component_kind);

CREATE INDEX tenant_catalog_item_panel_watt_idx ON tenant_catalog_item USING btree (tenant_id, (((spec ->> 'watt'::text))::numeric)) WHERE (component_kind = 'panel'::component_kind);

CREATE UNIQUE INDEX tenant_catalog_item_tenant_creation_key ON tenant_catalog_item USING btree (tenant_id, creation_key) WHERE (creation_key IS NOT NULL);

CREATE INDEX tenant_catalog_item_tenant_kind_archived_idx ON tenant_catalog_item USING btree (tenant_id, component_kind, archived);

CREATE INDEX tenant_catalog_item_text_idx ON tenant_catalog_item USING gin (to_tsvector('simple'::regconfig, ((brand || ' '::text) || model)));

CREATE UNIQUE INDEX tenant_catalog_override_tenant_item_key ON tenant_catalog_override USING btree (tenant_id, catalog_item_id);

CREATE INDEX tenant_company_name_city_idx ON tenant USING btree (lower(company_name), lower(city));

CREATE INDEX tenant_created_at_idx ON tenant USING btree (created_at);

CREATE UNIQUE INDEX tenant_creation_key ON tenant USING btree (creation_key) WHERE (creation_key IS NOT NULL);

CREATE INDEX tenant_membership_tenant_status_active_idx ON tenant_membership USING btree (tenant_id, status, last_active_at);

CREATE UNIQUE INDEX tenant_membership_tenant_user_key ON tenant_membership USING btree (tenant_id, user_account_id);

CREATE INDEX tenant_membership_user_account_idx ON tenant_membership USING btree (user_account_id);

CREATE UNIQUE INDEX timeline_template_tenant_key ON timeline_template USING btree (tenant_id);

CREATE INDEX tranche_template_line_template_idx ON tranche_template_line USING btree (tranche_template_id);

CREATE UNIQUE INDEX tranche_template_line_tenant_template_position_key ON tranche_template_line USING btree (tenant_id, tranche_template_id, "position");

CREATE INDEX tranche_template_tenant_archived_default_idx ON tranche_template USING btree (tenant_id, archived, is_default);

CREATE UNIQUE INDEX tranche_template_tenant_creation_key ON tranche_template USING btree (tenant_id, creation_key) WHERE (creation_key IS NOT NULL);

CREATE UNIQUE INDEX tranche_template_tenant_default_key ON tranche_template USING btree (tenant_id) WHERE is_default;

CREATE UNIQUE INDEX usage_event_tenant_idempotency_key ON usage_event USING btree (tenant_id, meter, idempotency_key, period_key);

CREATE INDEX usage_event_tenant_meter_occurred_idx ON usage_event USING btree (tenant_id, meter, occurred_at);

ALTER TABLE ONLY usage_event
    ADD CONSTRAINT usage_event_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY acceptance_record
    ADD CONSTRAINT acceptance_record_link_id_customer_link_id_fk FOREIGN KEY (link_id) REFERENCES customer_link(id);

ALTER TABLE ONLY acceptance_record
    ADD CONSTRAINT acceptance_record_proposal_id_proposal_id_fk FOREIGN KEY (proposal_id) REFERENCES proposal(id);

ALTER TABLE ONLY acceptance_record
    ADD CONSTRAINT acceptance_record_proposal_version_id_proposal_version_id_fk FOREIGN KEY (proposal_version_id) REFERENCES proposal_version(id);

ALTER TABLE ONLY acceptance_record
    ADD CONSTRAINT acceptance_record_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY acceptance_record
    ADD CONSTRAINT acceptance_record_token_id_link_token_id_fk FOREIGN KEY (token_id) REFERENCES link_token(id);

ALTER TABLE ONLY audit_log_entry
    ADD CONSTRAINT audit_log_entry_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY bom_item
    ADD CONSTRAINT bom_item_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY bom_item
    ADD CONSTRAINT bom_item_updated_by_user_account_id_fk FOREIGN KEY (updated_by) REFERENCES user_account(id);

ALTER TABLE ONLY bom_rate
    ADD CONSTRAINT bom_rate_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY bom_rate
    ADD CONSTRAINT bom_rate_updated_by_user_account_id_fk FOREIGN KEY (updated_by) REFERENCES user_account(id);

ALTER TABLE ONLY branding_settings
    ADD CONSTRAINT branding_settings_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY branding_settings
    ADD CONSTRAINT branding_settings_updated_by_user_account_id_fk FOREIGN KEY (updated_by) REFERENCES user_account(id);

ALTER TABLE ONLY business_profile
    ADD CONSTRAINT business_profile_logo_file_id_file_id_fk FOREIGN KEY (logo_file_id) REFERENCES file(id);

ALTER TABLE ONLY business_profile
    ADD CONSTRAINT business_profile_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY callback_request
    ADD CONSTRAINT callback_request_deal_id_deal_id_fk FOREIGN KEY (deal_id) REFERENCES deal(id);

ALTER TABLE ONLY callback_request
    ADD CONSTRAINT callback_request_link_id_customer_link_id_fk FOREIGN KEY (link_id) REFERENCES customer_link(id);

ALTER TABLE ONLY callback_request
    ADD CONSTRAINT callback_request_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY catalog_import_job
    ADD CONSTRAINT catalog_import_job_file_id_file_id_fk FOREIGN KEY (file_id) REFERENCES file(id);

ALTER TABLE ONLY catalog_import_job
    ADD CONSTRAINT catalog_import_job_run_by_user_account_id_fk FOREIGN KEY (run_by) REFERENCES user_account(id);

ALTER TABLE ONLY catalog_import_job
    ADD CONSTRAINT catalog_import_job_started_by_user_account_id_fk FOREIGN KEY (started_by) REFERENCES user_account(id);

ALTER TABLE ONLY catalog_import_job
    ADD CONSTRAINT catalog_import_job_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY catalog_import_row
    ADD CONSTRAINT catalog_import_row_catalog_item_id_catalog_item_id_fk FOREIGN KEY (catalog_item_id) REFERENCES catalog_item(id);

ALTER TABLE ONLY catalog_import_row
    ADD CONSTRAINT catalog_import_row_created_item_id_tenant_catalog_item_id_fk FOREIGN KEY (created_item_id) REFERENCES tenant_catalog_item(id);

ALTER TABLE ONLY catalog_import_row
    ADD CONSTRAINT catalog_import_row_job_id_catalog_import_job_id_fk FOREIGN KEY (job_id) REFERENCES catalog_import_job(id);

ALTER TABLE ONLY catalog_import_row
    ADD CONSTRAINT catalog_import_row_rate_entry_id_catalog_rate_entry_id_fk FOREIGN KEY (rate_entry_id) REFERENCES catalog_rate_entry(id);

ALTER TABLE ONLY catalog_import_row
    ADD CONSTRAINT catalog_import_row_tenant_catalog_item_id_tenant_catalog_item_i FOREIGN KEY (tenant_catalog_item_id) REFERENCES tenant_catalog_item(id);

ALTER TABLE ONLY catalog_import_row
    ADD CONSTRAINT catalog_import_row_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY catalog_item_certification
    ADD CONSTRAINT catalog_item_certification_catalog_item_id_catalog_item_id_fk FOREIGN KEY (catalog_item_id) REFERENCES catalog_item(id);

ALTER TABLE ONLY catalog_item_market_availability
    ADD CONSTRAINT catalog_item_market_availability_catalog_item_id_catalog_item_i FOREIGN KEY (catalog_item_id) REFERENCES catalog_item(id);

ALTER TABLE ONLY catalog_item_market_availability
    ADD CONSTRAINT catalog_item_market_availability_market_code_market_pack_market FOREIGN KEY (market_code) REFERENCES market_pack(market_code);

ALTER TABLE ONLY catalog_rate_entry
    ADD CONSTRAINT catalog_rate_entry_entered_by_user_account_id_fk FOREIGN KEY (entered_by) REFERENCES user_account(id);

ALTER TABLE ONLY catalog_rate_entry
    ADD CONSTRAINT catalog_rate_entry_tenant_catalog_item_id_tenant_catalog_item_i FOREIGN KEY (tenant_catalog_item_id) REFERENCES tenant_catalog_item(id);

ALTER TABLE ONLY catalog_rate_entry
    ADD CONSTRAINT catalog_rate_entry_tenant_catalog_override_id_tenant_catalog_ov FOREIGN KEY (tenant_catalog_override_id) REFERENCES tenant_catalog_override(id);

ALTER TABLE ONLY catalog_rate_entry
    ADD CONSTRAINT catalog_rate_entry_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY catalog_release_line
    ADD CONSTRAINT catalog_release_line_catalog_item_id_catalog_item_id_fk FOREIGN KEY (catalog_item_id) REFERENCES catalog_item(id);

ALTER TABLE ONLY catalog_release_line
    ADD CONSTRAINT catalog_release_line_catalog_release_id_catalog_release_id_fk FOREIGN KEY (catalog_release_id) REFERENCES catalog_release(id);

ALTER TABLE ONLY catalog_release_line
    ADD CONSTRAINT catalog_release_line_tenant_catalog_item_id_tenant_catalog_item FOREIGN KEY (tenant_catalog_item_id) REFERENCES tenant_catalog_item(id);

ALTER TABLE ONLY catalog_release_line
    ADD CONSTRAINT catalog_release_line_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY catalog_release
    ADD CONSTRAINT catalog_release_published_by_user_account_id_fk FOREIGN KEY (published_by) REFERENCES user_account(id);

ALTER TABLE ONLY catalog_release
    ADD CONSTRAINT catalog_release_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY customer_link
    ADD CONSTRAINT customer_link_deal_id_deal_id_fk FOREIGN KEY (deal_id) REFERENCES deal(id);

ALTER TABLE ONLY customer_link
    ADD CONSTRAINT customer_link_minted_by_user_account_id_fk FOREIGN KEY (minted_by) REFERENCES user_account(id);

ALTER TABLE ONLY customer_link
    ADD CONSTRAINT customer_link_revoked_by_user_account_id_fk FOREIGN KEY (revoked_by) REFERENCES user_account(id);

ALTER TABLE ONLY customer_link
    ADD CONSTRAINT customer_link_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY customer_question
    ADD CONSTRAINT customer_question_deal_id_deal_id_fk FOREIGN KEY (deal_id) REFERENCES deal(id);

ALTER TABLE ONLY customer_question
    ADD CONSTRAINT customer_question_link_id_customer_link_id_fk FOREIGN KEY (link_id) REFERENCES customer_link(id);

ALTER TABLE ONLY customer_question
    ADD CONSTRAINT customer_question_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY deal
    ADD CONSTRAINT deal_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY design_bom_rate
    ADD CONSTRAINT design_bom_rate_design_id_design_id_fk FOREIGN KEY (design_id) REFERENCES design(id);

ALTER TABLE ONLY design_bom_rate
    ADD CONSTRAINT design_bom_rate_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY design_bom_rate
    ADD CONSTRAINT design_bom_rate_updated_by_user_account_id_fk FOREIGN KEY (updated_by) REFERENCES user_account(id);

ALTER TABLE ONLY design
    ADD CONSTRAINT design_created_by_user_account_id_fk FOREIGN KEY (created_by) REFERENCES user_account(id);

ALTER TABLE ONLY design
    ADD CONSTRAINT design_deal_id_deal_id_fk FOREIGN KEY (deal_id) REFERENCES deal(id);

ALTER TABLE ONLY design_document
    ADD CONSTRAINT design_document_design_id_design_id_fk FOREIGN KEY (design_id) REFERENCES design(id);

ALTER TABLE ONLY design_document
    ADD CONSTRAINT design_document_editor_id_user_account_id_fk FOREIGN KEY (editor_id) REFERENCES user_account(id);

ALTER TABLE ONLY design_document
    ADD CONSTRAINT design_document_saved_by_user_account_id_fk FOREIGN KEY (saved_by) REFERENCES user_account(id);

ALTER TABLE ONLY design_document
    ADD CONSTRAINT design_document_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY design
    ADD CONSTRAINT design_duplicated_from_design_id_fk FOREIGN KEY (duplicated_from) REFERENCES design(id);

ALTER TABLE ONLY design_paper
    ADD CONSTRAINT design_paper_created_by_user_account_id_fk FOREIGN KEY (created_by) REFERENCES user_account(id);

ALTER TABLE ONLY design_paper
    ADD CONSTRAINT design_paper_design_id_design_id_fk FOREIGN KEY (design_id) REFERENCES design(id);

ALTER TABLE ONLY design_paper
    ADD CONSTRAINT design_paper_design_version_id_design_version_id_fk FOREIGN KEY (design_version_id) REFERENCES design_version(id);

ALTER TABLE ONLY design_paper
    ADD CONSTRAINT design_paper_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY design_picture
    ADD CONSTRAINT design_picture_added_by_user_account_id_fk FOREIGN KEY (added_by) REFERENCES user_account(id);

ALTER TABLE ONLY design_picture
    ADD CONSTRAINT design_picture_design_id_design_id_fk FOREIGN KEY (design_id) REFERENCES design(id);

ALTER TABLE ONLY design_picture_file
    ADD CONSTRAINT design_picture_file_file_id_file_id_fk FOREIGN KEY (file_id) REFERENCES file(id);

ALTER TABLE ONLY design_picture_file
    ADD CONSTRAINT design_picture_file_picture_id_design_picture_id_fk FOREIGN KEY (picture_id) REFERENCES design_picture(id);

ALTER TABLE ONLY design_picture_file
    ADD CONSTRAINT design_picture_file_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY design_picture
    ADD CONSTRAINT design_picture_source_file_id_file_id_fk FOREIGN KEY (source_file_id) REFERENCES file(id);

ALTER TABLE ONLY design_picture
    ADD CONSTRAINT design_picture_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY design_sign_ask
    ADD CONSTRAINT design_sign_ask_asked_by_user_account_id_fk FOREIGN KEY (asked_by) REFERENCES user_account(id);

ALTER TABLE ONLY design_sign_ask
    ADD CONSTRAINT design_sign_ask_asked_user_id_user_account_id_fk FOREIGN KEY (asked_user_id) REFERENCES user_account(id);

ALTER TABLE ONLY design_sign_ask
    ADD CONSTRAINT design_sign_ask_design_id_design_id_fk FOREIGN KEY (design_id) REFERENCES design(id);

ALTER TABLE ONLY design_sign_ask
    ADD CONSTRAINT design_sign_ask_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY design_sign
    ADD CONSTRAINT design_sign_decided_by_user_account_id_fk FOREIGN KEY (decided_by) REFERENCES user_account(id);

ALTER TABLE ONLY design_sign
    ADD CONSTRAINT design_sign_design_id_design_id_fk FOREIGN KEY (design_id) REFERENCES design(id);

ALTER TABLE ONLY design_sign
    ADD CONSTRAINT design_sign_design_version_id_design_version_id_fk FOREIGN KEY (design_version_id) REFERENCES design_version(id);

ALTER TABLE ONLY design_sign
    ADD CONSTRAINT design_sign_paper_file_id_file_id_fk FOREIGN KEY (paper_file_id) REFERENCES file(id);

ALTER TABLE ONLY design_sign
    ADD CONSTRAINT design_sign_sent_to_user_account_id_fk FOREIGN KEY (sent_to) REFERENCES user_account(id);

ALTER TABLE ONLY design_sign
    ADD CONSTRAINT design_sign_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY design_stage
    ADD CONSTRAINT design_stage_construction_version_id_design_version_id_fk FOREIGN KEY (construction_version_id) REFERENCES design_version(id);

ALTER TABLE ONLY design_stage
    ADD CONSTRAINT design_stage_decided_by_user_account_id_fk FOREIGN KEY (decided_by) REFERENCES user_account(id);

ALTER TABLE ONLY design_stage
    ADD CONSTRAINT design_stage_design_id_design_id_fk FOREIGN KEY (design_id) REFERENCES design(id);

ALTER TABLE ONLY design_stage
    ADD CONSTRAINT design_stage_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY design
    ADD CONSTRAINT design_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY design
    ADD CONSTRAINT design_updated_by_user_account_id_fk FOREIGN KEY (updated_by) REFERENCES user_account(id);

ALTER TABLE ONLY design_version
    ADD CONSTRAINT design_version_created_by_user_account_id_fk FOREIGN KEY (created_by) REFERENCES user_account(id);

ALTER TABLE ONLY design_version
    ADD CONSTRAINT design_version_design_id_design_id_fk FOREIGN KEY (design_id) REFERENCES design(id);

ALTER TABLE ONLY design_version_drawings
    ADD CONSTRAINT design_version_drawings_created_by_user_account_id_fk FOREIGN KEY (created_by) REFERENCES user_account(id);

ALTER TABLE ONLY design_version_drawings
    ADD CONSTRAINT design_version_drawings_design_version_id_design_version_id_fk FOREIGN KEY (design_version_id) REFERENCES design_version(id);

ALTER TABLE ONLY design_version_drawings
    ADD CONSTRAINT design_version_drawings_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY design_version_house
    ADD CONSTRAINT design_version_house_created_by_user_account_id_fk FOREIGN KEY (created_by) REFERENCES user_account(id);

ALTER TABLE ONLY design_version_house
    ADD CONSTRAINT design_version_house_design_version_id_design_version_id_fk FOREIGN KEY (design_version_id) REFERENCES design_version(id);

ALTER TABLE ONLY design_version_house
    ADD CONSTRAINT design_version_house_file_id_file_id_fk FOREIGN KEY (file_id) REFERENCES file(id);

ALTER TABLE ONLY design_version_house
    ADD CONSTRAINT design_version_house_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY design_version_sun
    ADD CONSTRAINT design_version_sun_created_by_user_account_id_fk FOREIGN KEY (created_by) REFERENCES user_account(id);

ALTER TABLE ONLY design_version_sun
    ADD CONSTRAINT design_version_sun_design_version_id_design_version_id_fk FOREIGN KEY (design_version_id) REFERENCES design_version(id);

ALTER TABLE ONLY design_version_sun
    ADD CONSTRAINT design_version_sun_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY design_version
    ADD CONSTRAINT design_version_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY design_version_view
    ADD CONSTRAINT design_version_view_created_by_user_account_id_fk FOREIGN KEY (created_by) REFERENCES user_account(id);

ALTER TABLE ONLY design_version_view
    ADD CONSTRAINT design_version_view_design_version_id_design_version_id_fk FOREIGN KEY (design_version_id) REFERENCES design_version(id);

ALTER TABLE ONLY design_version_view
    ADD CONSTRAINT design_version_view_file_id_file_id_fk FOREIGN KEY (file_id) REFERENCES file(id);

ALTER TABLE ONLY design_version_view
    ADD CONSTRAINT design_version_view_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY energy_start
    ADD CONSTRAINT energy_start_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY energy_start
    ADD CONSTRAINT energy_start_updated_by_user_account_id_fk FOREIGN KEY (updated_by) REFERENCES user_account(id);

ALTER TABLE ONLY file
    ADD CONSTRAINT file_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY file
    ADD CONSTRAINT file_uploaded_by_user_account_id_fk FOREIGN KEY (uploaded_by) REFERENCES user_account(id);

ALTER TABLE ONLY link_event
    ADD CONSTRAINT link_event_link_id_customer_link_id_fk FOREIGN KEY (link_id) REFERENCES customer_link(id);

ALTER TABLE ONLY link_event
    ADD CONSTRAINT link_event_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY link_token
    ADD CONSTRAINT link_token_link_id_customer_link_id_fk FOREIGN KEY (link_id) REFERENCES customer_link(id);

ALTER TABLE ONLY link_token
    ADD CONSTRAINT link_token_minted_by_user_account_id_fk FOREIGN KEY (minted_by) REFERENCES user_account(id);

ALTER TABLE ONLY link_token
    ADD CONSTRAINT link_token_revoked_by_user_account_id_fk FOREIGN KEY (revoked_by) REFERENCES user_account(id);

ALTER TABLE ONLY link_token
    ADD CONSTRAINT link_token_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY market_pack_version
    ADD CONSTRAINT market_pack_version_market_code_market_pack_market_code_fk FOREIGN KEY (market_code) REFERENCES market_pack(market_code);

ALTER TABLE ONLY membership_role
    ADD CONSTRAINT membership_role_membership_id_tenant_membership_id_fk FOREIGN KEY (membership_id) REFERENCES tenant_membership(id);

ALTER TABLE ONLY membership_role
    ADD CONSTRAINT membership_role_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY orchestration_outbox
    ADD CONSTRAINT orchestration_outbox_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY price_book_rate
    ADD CONSTRAINT price_book_rate_price_book_version_id_price_book_version_id_fk FOREIGN KEY (price_book_version_id) REFERENCES price_book_version(id);

ALTER TABLE ONLY price_book_rate
    ADD CONSTRAINT price_book_rate_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY price_book_version
    ADD CONSTRAINT price_book_version_published_by_user_account_id_fk FOREIGN KEY (published_by) REFERENCES user_account(id);

ALTER TABLE ONLY price_book_version
    ADD CONSTRAINT price_book_version_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY proposal
    ADD CONSTRAINT proposal_created_by_user_account_id_fk FOREIGN KEY (created_by) REFERENCES user_account(id);

ALTER TABLE ONLY proposal
    ADD CONSTRAINT proposal_deal_id_deal_id_fk FOREIGN KEY (deal_id) REFERENCES deal(id);

ALTER TABLE ONLY proposal
    ADD CONSTRAINT proposal_design_version_id_design_version_id_fk FOREIGN KEY (design_version_id) REFERENCES design_version(id);

ALTER TABLE ONLY proposal
    ADD CONSTRAINT proposal_duplicated_from_proposal_id_fk FOREIGN KEY (duplicated_from) REFERENCES proposal(id);

ALTER TABLE ONLY proposal_share
    ADD CONSTRAINT proposal_share_proposal_id_proposal_id_fk FOREIGN KEY (proposal_id) REFERENCES proposal(id);

ALTER TABLE ONLY proposal_share
    ADD CONSTRAINT proposal_share_shared_by_user_account_id_fk FOREIGN KEY (shared_by) REFERENCES user_account(id);

ALTER TABLE ONLY proposal_share
    ADD CONSTRAINT proposal_share_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY proposal_template_settings
    ADD CONSTRAINT proposal_template_settings_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY proposal_template_settings
    ADD CONSTRAINT proposal_template_settings_updated_by_user_account_id_fk FOREIGN KEY (updated_by) REFERENCES user_account(id);

ALTER TABLE ONLY proposal
    ADD CONSTRAINT proposal_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY proposal
    ADD CONSTRAINT proposal_updated_by_user_account_id_fk FOREIGN KEY (updated_by) REFERENCES user_account(id);

ALTER TABLE ONLY proposal_version
    ADD CONSTRAINT proposal_version_generated_by_user_account_id_fk FOREIGN KEY (generated_by) REFERENCES user_account(id);

ALTER TABLE ONLY proposal_version
    ADD CONSTRAINT proposal_version_proposal_id_proposal_id_fk FOREIGN KEY (proposal_id) REFERENCES proposal(id);

ALTER TABLE ONLY proposal_version
    ADD CONSTRAINT proposal_version_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY saved_part
    ADD CONSTRAINT saved_part_created_by_user_account_id_fk FOREIGN KEY (created_by) REFERENCES user_account(id);

ALTER TABLE ONLY saved_part
    ADD CONSTRAINT saved_part_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY saved_part
    ADD CONSTRAINT saved_part_updated_by_user_account_id_fk FOREIGN KEY (updated_by) REFERENCES user_account(id);

ALTER TABLE ONLY steel_frame
    ADD CONSTRAINT steel_frame_created_by_user_account_id_fk FOREIGN KEY (created_by) REFERENCES user_account(id);

ALTER TABLE ONLY steel_frame
    ADD CONSTRAINT steel_frame_signed_by_user_user_account_id_fk FOREIGN KEY (signed_by_user) REFERENCES user_account(id);

ALTER TABLE ONLY steel_frame
    ADD CONSTRAINT steel_frame_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY steel_frame
    ADD CONSTRAINT steel_frame_updated_by_user_account_id_fk FOREIGN KEY (updated_by) REFERENCES user_account(id);

ALTER TABLE ONLY tax_registration
    ADD CONSTRAINT tax_registration_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY tenant_catalog_item
    ADD CONSTRAINT tenant_catalog_item_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY tenant_catalog_override
    ADD CONSTRAINT tenant_catalog_override_catalog_item_id_catalog_item_id_fk FOREIGN KEY (catalog_item_id) REFERENCES catalog_item(id);

ALTER TABLE ONLY tenant_catalog_override
    ADD CONSTRAINT tenant_catalog_override_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY tenant_counter
    ADD CONSTRAINT tenant_counter_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY tenant
    ADD CONSTRAINT tenant_market_code_market_pack_market_code_fk FOREIGN KEY (market_code) REFERENCES market_pack(market_code);

ALTER TABLE ONLY tenant_membership
    ADD CONSTRAINT tenant_membership_roles_set_by_user_id_user_account_id_fk FOREIGN KEY (roles_set_by_user_id) REFERENCES user_account(id);

ALTER TABLE ONLY tenant_membership
    ADD CONSTRAINT tenant_membership_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY tenant_membership
    ADD CONSTRAINT tenant_membership_user_account_id_user_account_id_fk FOREIGN KEY (user_account_id) REFERENCES user_account(id);

ALTER TABLE ONLY timeline_template
    ADD CONSTRAINT timeline_template_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY timeline_template
    ADD CONSTRAINT timeline_template_updated_by_user_account_id_fk FOREIGN KEY (updated_by) REFERENCES user_account(id);

ALTER TABLE ONLY tranche_template
    ADD CONSTRAINT tranche_template_changed_by_user_account_id_fk FOREIGN KEY (changed_by) REFERENCES user_account(id);

ALTER TABLE ONLY tranche_template_line
    ADD CONSTRAINT tranche_template_line_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE ONLY tranche_template_line
    ADD CONSTRAINT tranche_template_line_tranche_template_id_tranche_template_id_f FOREIGN KEY (tranche_template_id) REFERENCES tranche_template(id);

ALTER TABLE ONLY tranche_template
    ADD CONSTRAINT tranche_template_tenant_id_tenant_id_fk FOREIGN KEY (tenant_id) REFERENCES tenant(id);

ALTER TABLE acceptance_record ENABLE ROW LEVEL SECURITY;

CREATE POLICY acceptance_record_tenant ON acceptance_record TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE audit_log_entry ENABLE ROW LEVEL SECURITY;

CREATE POLICY audit_log_entry_tenant ON audit_log_entry TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE bom_item ENABLE ROW LEVEL SECURITY;

CREATE POLICY bom_item_tenant ON bom_item TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE bom_rate ENABLE ROW LEVEL SECURITY;

CREATE POLICY bom_rate_tenant ON bom_rate TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE branding_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY branding_settings_tenant ON branding_settings TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE business_profile ENABLE ROW LEVEL SECURITY;

CREATE POLICY business_profile_tenant ON business_profile TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE callback_request ENABLE ROW LEVEL SECURITY;

CREATE POLICY callback_request_tenant ON callback_request TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE catalog_import_job ENABLE ROW LEVEL SECURITY;

CREATE POLICY catalog_import_job_tenant ON catalog_import_job TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE catalog_import_row ENABLE ROW LEVEL SECURITY;

CREATE POLICY catalog_import_row_tenant ON catalog_import_row TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE catalog_rate_entry ENABLE ROW LEVEL SECURITY;

CREATE POLICY catalog_rate_entry_tenant ON catalog_rate_entry TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE catalog_release ENABLE ROW LEVEL SECURITY;

ALTER TABLE catalog_release_line ENABLE ROW LEVEL SECURITY;

CREATE POLICY catalog_release_line_tenant ON catalog_release_line TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

CREATE POLICY catalog_release_tenant ON catalog_release TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE customer_link ENABLE ROW LEVEL SECURITY;

CREATE POLICY customer_link_tenant ON customer_link TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE customer_question ENABLE ROW LEVEL SECURITY;

CREATE POLICY customer_question_tenant ON customer_question TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE deal ENABLE ROW LEVEL SECURITY;

CREATE POLICY deal_tenant ON deal TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE design ENABLE ROW LEVEL SECURITY;

ALTER TABLE design_bom_rate ENABLE ROW LEVEL SECURITY;

CREATE POLICY design_bom_rate_tenant ON design_bom_rate TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE design_document ENABLE ROW LEVEL SECURITY;

CREATE POLICY design_document_tenant ON design_document TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE design_paper ENABLE ROW LEVEL SECURITY;

CREATE POLICY design_paper_tenant ON design_paper TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE design_picture ENABLE ROW LEVEL SECURITY;

ALTER TABLE design_picture_file ENABLE ROW LEVEL SECURITY;

CREATE POLICY design_picture_file_tenant ON design_picture_file TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

CREATE POLICY design_picture_tenant ON design_picture TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE design_sign ENABLE ROW LEVEL SECURITY;

ALTER TABLE design_sign_ask ENABLE ROW LEVEL SECURITY;

CREATE POLICY design_sign_ask_tenant ON design_sign_ask TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

CREATE POLICY design_sign_tenant ON design_sign TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE design_stage ENABLE ROW LEVEL SECURITY;

CREATE POLICY design_stage_tenant ON design_stage TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

CREATE POLICY design_tenant ON design TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE design_version ENABLE ROW LEVEL SECURITY;

ALTER TABLE design_version_drawings ENABLE ROW LEVEL SECURITY;

CREATE POLICY design_version_drawings_tenant ON design_version_drawings TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE design_version_house ENABLE ROW LEVEL SECURITY;

CREATE POLICY design_version_house_tenant ON design_version_house TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE design_version_sun ENABLE ROW LEVEL SECURITY;

CREATE POLICY design_version_sun_tenant ON design_version_sun TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

CREATE POLICY design_version_tenant ON design_version TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE design_version_view ENABLE ROW LEVEL SECURITY;

CREATE POLICY design_version_view_tenant ON design_version_view TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE energy_start ENABLE ROW LEVEL SECURITY;

CREATE POLICY energy_start_tenant ON energy_start TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE file ENABLE ROW LEVEL SECURITY;

CREATE POLICY file_tenant ON file TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE link_event ENABLE ROW LEVEL SECURITY;

CREATE POLICY link_event_tenant ON link_event TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE link_token ENABLE ROW LEVEL SECURITY;

CREATE POLICY link_token_tenant ON link_token TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE membership_role ENABLE ROW LEVEL SECURITY;

CREATE POLICY membership_role_tenant ON membership_role TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE orchestration_outbox ENABLE ROW LEVEL SECURITY;

CREATE POLICY orchestration_outbox_tenant ON orchestration_outbox TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE price_book_rate ENABLE ROW LEVEL SECURITY;

CREATE POLICY price_book_rate_tenant ON price_book_rate TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE price_book_version ENABLE ROW LEVEL SECURITY;

CREATE POLICY price_book_version_tenant ON price_book_version TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE proposal ENABLE ROW LEVEL SECURITY;

ALTER TABLE proposal_share ENABLE ROW LEVEL SECURITY;

CREATE POLICY proposal_share_tenant ON proposal_share TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE proposal_template_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY proposal_template_settings_tenant ON proposal_template_settings TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

CREATE POLICY proposal_tenant ON proposal TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE proposal_version ENABLE ROW LEVEL SECURITY;

CREATE POLICY proposal_version_tenant ON proposal_version TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE saved_part ENABLE ROW LEVEL SECURITY;

CREATE POLICY saved_part_tenant ON saved_part TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE steel_frame ENABLE ROW LEVEL SECURITY;

CREATE POLICY steel_frame_tenant ON steel_frame TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE tax_registration ENABLE ROW LEVEL SECURITY;

CREATE POLICY tax_registration_tenant ON tax_registration TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE tenant ENABLE ROW LEVEL SECURITY;

ALTER TABLE tenant_catalog_item ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_catalog_item_tenant ON tenant_catalog_item TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE tenant_catalog_override ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_catalog_override_tenant ON tenant_catalog_override TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE tenant_counter ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_counter_tenant ON tenant_counter TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE tenant_membership ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_membership_tenant ON tenant_membership TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

CREATE POLICY tenant_own_row ON tenant FOR SELECT TO app_user USING ((id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE timeline_template ENABLE ROW LEVEL SECURITY;

CREATE POLICY timeline_template_tenant ON timeline_template TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE tranche_template ENABLE ROW LEVEL SECURITY;

ALTER TABLE tranche_template_line ENABLE ROW LEVEL SECURITY;

CREATE POLICY tranche_template_line_tenant ON tranche_template_line TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

CREATE POLICY tranche_template_tenant ON tranche_template TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE usage_event ENABLE ROW LEVEL SECURITY;

CREATE POLICY usage_event_tenant ON usage_event TO app_user USING ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)) WITH CHECK ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid));

ALTER TABLE user_account ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_account_tenant_members ON user_account FOR SELECT TO app_user USING ((EXISTS ( SELECT 1
   FROM tenant_membership m
  WHERE ((m.user_account_id = user_account.id) AND (m.tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::uuid)))));

GRANT SELECT,INSERT ON TABLE acceptance_record TO app_user;

GRANT SELECT,INSERT ON TABLE audit_log_entry TO app_user;

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE bom_item TO app_user;

GRANT SELECT,INSERT,UPDATE ON TABLE bom_rate TO app_user;

GRANT SELECT,INSERT,UPDATE ON TABLE branding_settings TO app_user;

GRANT SELECT,INSERT,UPDATE ON TABLE business_profile TO app_user;

GRANT SELECT,INSERT ON TABLE callback_request TO app_user;

GRANT SELECT,INSERT,UPDATE ON TABLE catalog_import_job TO app_user;

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE catalog_import_row TO app_user;

GRANT SELECT ON TABLE catalog_item TO app_user;

GRANT SELECT ON TABLE catalog_item_certification TO app_user;

GRANT SELECT ON TABLE catalog_item_market_availability TO app_user;

GRANT SELECT,INSERT ON TABLE catalog_rate_entry TO app_user;

GRANT SELECT,INSERT ON TABLE catalog_release TO app_user;

GRANT SELECT,INSERT ON TABLE catalog_release_line TO app_user;

GRANT SELECT ON TABLE coastline TO app_user;

GRANT SELECT,INSERT,UPDATE ON TABLE customer_link TO app_user;

GRANT SELECT,INSERT ON TABLE customer_question TO app_user;

GRANT SELECT,INSERT ON TABLE deal TO app_user;

GRANT SELECT,INSERT,UPDATE ON TABLE design TO app_user;

GRANT SELECT,INSERT,UPDATE ON TABLE design_bom_rate TO app_user;

GRANT SELECT,INSERT,UPDATE ON TABLE design_document TO app_user;

GRANT SELECT,INSERT ON TABLE design_paper TO app_user;

GRANT SELECT,INSERT,UPDATE ON TABLE design_picture TO app_user;

GRANT SELECT,INSERT ON TABLE design_picture_file TO app_user;

GRANT SELECT,INSERT ON TABLE design_sign TO app_user;

GRANT SELECT,INSERT ON TABLE design_sign_ask TO app_user;

GRANT SELECT,INSERT ON TABLE design_stage TO app_user;

GRANT SELECT,INSERT ON TABLE design_version TO app_user;

GRANT SELECT,INSERT ON TABLE design_version_drawings TO app_user;

GRANT SELECT,INSERT ON TABLE design_version_house TO app_user;

GRANT SELECT,INSERT ON TABLE design_version_sun TO app_user;

GRANT SELECT,INSERT ON TABLE design_version_view TO app_user;

GRANT SELECT ON TABLE energy_estimate TO app_user;

GRANT SELECT ON TABLE energy_plane_yield TO app_user;

GRANT SELECT,INSERT,UPDATE ON TABLE energy_start TO app_user;

GRANT SELECT,INSERT ON TABLE file TO app_user;

GRANT UPDATE(uploaded_at) ON TABLE file TO app_user;

GRANT SELECT,INSERT ON TABLE link_event TO app_user;

GRANT SELECT,INSERT,UPDATE ON TABLE link_token TO app_user;

GRANT SELECT ON TABLE market_pack TO app_user;

GRANT SELECT ON TABLE market_pack_version TO app_user;

GRANT SELECT,INSERT,DELETE ON TABLE membership_role TO app_user;

GRANT SELECT,INSERT ON TABLE orchestration_outbox TO app_user;

GRANT SELECT,INSERT ON TABLE price_book_rate TO app_user;

GRANT SELECT,INSERT ON TABLE price_book_version TO app_user;

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE proposal TO app_user;

GRANT SELECT,INSERT ON TABLE proposal_share TO app_user;

GRANT SELECT,INSERT,UPDATE ON TABLE proposal_template_settings TO app_user;

GRANT SELECT,INSERT ON TABLE proposal_version TO app_user;

GRANT SELECT,INSERT,UPDATE ON TABLE saved_part TO app_user;

GRANT SELECT ON TABLE site_weather TO app_user;

GRANT SELECT,INSERT,UPDATE ON TABLE steel_frame TO app_user;

GRANT SELECT ON TABLE storm_point TO app_user;

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE tax_registration TO app_user;

GRANT SELECT ON TABLE tenant TO app_user;

GRANT SELECT,INSERT,UPDATE ON TABLE tenant_catalog_item TO app_user;

GRANT SELECT,INSERT,UPDATE ON TABLE tenant_catalog_override TO app_user;

GRANT SELECT,INSERT,UPDATE ON TABLE tenant_counter TO app_user;

GRANT SELECT,UPDATE ON TABLE tenant_membership TO app_user;

GRANT SELECT,INSERT,UPDATE ON TABLE timeline_template TO app_user;

GRANT SELECT,INSERT,UPDATE ON TABLE tranche_template TO app_user;

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE tranche_template_line TO app_user;

GRANT SELECT ON TABLE usage_event TO app_user;

GRANT SELECT ON TABLE user_account TO app_user;

GRANT SELECT ON TABLE weather_table_load TO app_user;
