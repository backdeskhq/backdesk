// Types of the public API of Backdesk. The reference of the options is the README of the package.
import type { IncomingMessage, ServerResponse } from 'http';

declare namespace backdesk {
  type BuiltInRole = 'admin' | 'member';
  /** `'admin'`, `'member'`, or the key of a custom role of the `roles` option (Pro). */
  type Role = BuiltInRole | (string & {});

  type Locale = 'en' | 'zh' | 'hi' | 'es' | 'fr' | 'ar' | 'bn' | 'pt' | 'ru' | 'ur';

  /** From the most open to the most closed. From `reveal` down, the value stays in the database. */
  type FieldAccess = 'write' | 'read' | 'reveal' | 'masked' | 'hidden';

  // Users and roles ---------------------------------------------------------------------

  interface User {
    email: string;
    role: Role;
    /** Plain text (from an environment variable) or a `scrypt$…` hash made with `npx backdesk hash`. */
    password?: string;
    /** Signs in with a 6-digit code sent by the `mailer`, alone or on top of the password. */
    emailCode?: boolean;
    firstname?: string;
    lastname?: string;
  }

  /** Who the visitor is, for the `auth` option. */
  interface Identity {
    email: string;
    role: Role;
    firstname?: string;
    lastname?: string;
  }

  type Section = 'data' | 'dashboard' | 'collaboration';

  interface ModelRights {
    create?: boolean;
    update?: boolean | string[];
    delete?: boolean;
    actions?: boolean | string[];
    segments?: boolean | string[];
  }

  interface RoleDefinition {
    name?: string;
    sections?: Section[];
    /** By model slug; `'*'` is the level of the models that are not listed. */
    models?: Record<string, 'read' | 'write' | false | ModelRights>;
    /** By dashboard slug; `'*'` for the others. Every dashboard is visible by default. */
    dashboards?: Record<string, boolean>;
  }

  interface MailerMessage {
    type: 'login_code';
    to: string;
    subject: string;
    text: string;
    html: string;
    code: string;
  }

  interface SsoProvider {
    clientId: string;
    clientSecret: string;
    tenant?: string;
    domain?: string;
    issuer?: string;
  }

  // Models, actions, segments -----------------------------------------------------------

  /** Who looks at the panel, as given to the actions and to the queries of the charts. */
  interface PanelUser {
    _id: string;
    email: string;
    firstname?: string;
    lastname?: string;
    role: Role;
  }

  interface ActionAttributes {
    /** Ids of the selected records. */
    ids: Array<string | number>;
    /** Values of the form of the action, if it has one. */
    data?: Record<string, unknown>;
    whereClause?: unknown;
    user?: PanelUser;
    agent?: unknown;
  }

  interface ActionResult {
    message?: string;
    reload?: boolean;
    [key: string]: unknown;
  }

  interface Action {
    label: string;
    code: string;
    target?: Array<'item' | 'bulk'>;
    /** When to offer the action on a record. */
    filter?: (record: any) => boolean;
    /** For AI agents: `'required'` (default) asks a person before it runs. */
    approval?: 'required' | 'none';
    handler: (
      attrs: ActionAttributes,
      success: (result?: ActionResult) => void,
      error: (result?: ActionResult) => void
    ) => unknown;
    [key: string]: unknown;
  }

  interface Segment {
    label: string;
    code: string;
    /** Mongoose: a filter. Sequelize and the `database` option: a where clause. */
    query: unknown;
  }

  interface ModelRightsOptions {
    canCreate?: boolean;
    canUpdate?: boolean;
    canDelete?: boolean;
  }

  interface ModelEntry {
    /** A Mongoose or Sequelize model. */
    model: unknown;
    slug?: string;
    actions?: Action[];
    segments?: Segment[];
    options?: ModelRightsOptions;
  }

  /** `tableOptions` of the `database` option: an entry of `models` without its model. */
  type TableOptions = Omit<ModelEntry, 'model'>;

  interface DatabaseSettings {
    /** `postgres://…`, `mysql://…`, `mariadb://…`, `sqlite:/path/to/file.sqlite`. */
    url: string;
    /** Only these tables. Default: all of them, minus the tables of migration tools. */
    tables?: string[];
    exclude?: string[];
    /** By table name. */
    tableOptions?: Record<string, TableOptions>;
    /** Options of the Sequelize constructor, such as `dialectOptions`. */
    options?: Record<string, unknown>;
  }

  // Display -----------------------------------------------------------------------------

  type FilterOperator =
    | 'is' | 'is_not' | 'is_one_of' | 'is_between'
    | 'is_greater_than' | 'is_less_than' | 'is_before' | 'is_after'
    | 'starts_with' | 'ends_with' | 'contains' | 'not_contains'
    | 'is_true' | 'is_false' | 'is_present' | 'is_blank'
    | 'is_today' | 'was_yesterday' | 'is_in_last_7_days' | 'is_in_last_30_days'
    | 'is_in_current_week' | 'is_in_current_month' | 'is_in_current_year'
    | 'was_in_previous_week' | 'was_in_previous_month' | 'was_in_previous_year';

  interface FilterRule {
    field: string;
    operator: FilterOperator;
    value?: unknown;
  }

  interface FilterGroup {
    operator: 'and' | 'or';
    list: Array<FilterRule | FilterGroup>;
  }

  interface QueryContext {
    user: PanelUser;
    timeframe?: string;
    /** In an overview: the record that is displayed. */
    record?: { model: string; id: string | number };
  }

  type KeyValue = { key: string | number; value: number; [series: string]: unknown };

  interface BlockBase {
    title: string;
    description?: string;
    /** Width and height on a grid of 12 columns, and position. All optional. */
    w?: number;
    h?: number;
    x?: number;
    y?: number;
    /** Amounts shown as money (`'USD'`); `cents: true` when the numbers are in cents. */
    currency?: string;
    cents?: boolean;
    /** Seconds between two runs of the query while the page is visible (5 at least). */
    refresh?: number;
    /** Seconds a result is kept for everybody. */
    cache?: number;
  }

  type Query<Result> = (context: QueryContext) => Result | Promise<Result>;

  type Block =
    | (BlockBase & { type: 'number'; query: Query<number | null> })
    | (BlockBase & { type: 'objective'; target: number; query: Query<number | null> })
    | (BlockBase & { type: 'pie'; query: Query<KeyValue[] | Record<string, number>> })
    | (BlockBase & { type: 'ranking'; query: Query<Array<KeyValue & { model?: string; id?: string | number }>> })
    | (BlockBase & { type: 'line' | 'bar'; timeframes?: boolean; timeframe?: string; query: Query<Array<Record<string, unknown>>> })
    | (BlockBase & { type: 'map'; query: Query<Array<{ lat: number; lng: number; value?: number }>> })
    | (BlockBase & { type: 'list'; model: string; filters?: FilterGroup })
    | (BlockBase & { type: 'fields'; fields: string[] });

  interface Dashboard {
    name: string;
    slug?: string;
    blocks: Block[];
  }

  interface FieldSettings {
    name: string;
    display_name?: string;
    display_type?: 'image' | 'currency' | 'bytes' | 'tags' | 'text' | (string & {});
    currency_code?: string;
    amounts_in_cents?: boolean;
    access?: FieldAccess;
    [key: string]: unknown;
  }

  type ViewField = string | { type: 'field' | 'action'; name: string };

  interface ModelSettings {
    singular_name?: string;
    plural_name?: string;
    /** The fields that name an item, wherever it is referenced. */
    reference_fields?: string[];
    list_view_fields?: ViewField[];
    item_view_fields?: ViewField[];
    fields?: FieldSettings[];
    actions?: Array<{ code: string; is_inline?: boolean; inline_conf?: { variant?: string; label?: string }; [key: string]: unknown }>;
    overview?: Block[];
    [key: string]: unknown;
  }

  // Options -----------------------------------------------------------------------------

  interface CommonOptions {
    /** Name of the panel, shown in the sidebar, the login page and the browser tab. */
    name?: string;
    /** An `https://` URL or a `data:image/…` URL of 100 KB at most. */
    logo?: string;
    locale?: Locale;
    license?: string;
    users?: User[];
    roles?: Record<string, RoleDefinition>;
    /** Your own login instead of `users`: called on every request. `null` refuses the visitor. */
    auth?: (req: IncomingMessage & Record<string, any>) => Identity | null | Promise<Identity | null>;
    loginUrl?: string;
    logoutUrl?: string;
    mailer?: (message: MailerMessage) => unknown;
    /** 16 characters at least. Generated and stored in `_backdesk` when left out. */
    secret?: string;
    publicUrl?: string;
    sso?: Partial<Record<'google' | 'microsoft' | 'okta' | 'github' | 'oidc', SsoProvider>>;
    authorizedIps?: string[];
    store?: unknown;
    silent?: boolean;
    /** By model slug. */
    modelSettings?: Record<string, ModelSettings>;
    dashboards?: Dashboard[];
  }

  /** The data: your models, or the URL of your SQL database. Never both. */
  type DataSource =
    | { models: Array<unknown | ModelEntry>; database?: never }
    | { database: string | DatabaseSettings; models?: never };

  type Options = CommonOptions & DataSource;

  type WebOptions = Options & {
    /** The path the panel is served at, such as `'/admin'`. Default: the root. */
    basePath?: string;
    /** Express's `trust proxy`, to set behind a proxy or a platform. */
    trustProxy?: boolean | number | string | string[];
  };

  /** What `backdesk.config.js` exports, for `npx backdesk start`. */
  type Config = Options & {
    port?: number;
    host?: string;
    trustProxy?: boolean | number | string | string[];
  };

  interface Instance {
    /** Resolves with `true` when the panel is ready, `false` when it could not start. */
    ready: Promise<boolean>;
    store: unknown;
    getLicense: () => Promise<unknown>;
    /** With the `database` option: closes the connection it opened. */
    close?: () => Promise<void>;
  }

  /** An Express router. Typed without Express, which the hosts of `backdesk.web` do not have. */
  type PanelRouter = ((req: IncomingMessage & Record<string, any>, res: ServerResponse & Record<string, any>, next: (error?: any) => void) => void) & { backdesk: Instance };

  type WebHandler = ((request: Request) => Promise<Response>) & { readonly backdesk: Instance };
}

/** The panel as an Express router: `app.use('/admin', backdesk(options))`. */
declare function backdesk(options: backdesk.Options): backdesk.PanelRouter;

declare namespace backdesk {
  /** The panel as a fetch handler, for Next.js, Hono, Bun…: `async (Request) => Response`. */
  function web(options: WebOptions): WebHandler;
  /** A scrypt hash of a password, for `users[].password`. */
  function hashPassword(password: string): Promise<string>;
  /** A store that keeps everything in memory, for tests. */
  function memoryStore(): unknown;
  const license: { verify: (key: string) => unknown };
  const brand: Record<string, string>;
}

export = backdesk;
