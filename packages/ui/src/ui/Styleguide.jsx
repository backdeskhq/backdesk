import React from "react";
import {
  Plus,
  Download,
  Trash2,
  MoreHorizontal,
  Search,
  ListFilter,
  Database,
  LayoutDashboard,
  UserPlus,
  Pencil,
  Copy,
} from "lucide-react";
import {
  Button,
  Input,
  InputWithIcon,
  Label,
  FieldError,
  Badge,
  CountBadge,
  StatusDot,
  Avatar,
  Kbd,
  Checkbox,
  Tooltip,
  TooltipProvider,
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  Tabs,
  TabsList,
  TabsTrigger,
  SegmentButton,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandFooter,
} from "@/ui";

// Living reference of the design system (same content as the "System" board of the mockup)
// Available on /_ui outside of production

const neutrals = [
  ["foreground", "#1B1B1F", "Text"],
  ["secondary", "#3F3F48", "Text 2"],
  ["subtle", "#5E5E6B", "Text 3"],
  ["muted", "#6E6E7A", "Muted"],
  ["disabled", "#B4B4BE", "Disabled"],
  ["border-strong", "#E2E2E8", "Border 2"],
  ["border", "#E9E9EE", "Border"],
  ["fill", "#F1F1F4", "Fill"],
  ["sidebar", "#F9F9FB", "Sidebar"],
  ["background", "#FFFFFF", "Surface"],
];

const swatchClasses = {
  foreground: "bg-foreground",
  secondary: "bg-secondary",
  subtle: "bg-subtle",
  muted: "bg-muted",
  disabled: "bg-disabled",
  "border-strong": "bg-border-strong",
  border: "bg-border",
  fill: "bg-fill",
  sidebar: "bg-sidebar",
  background: "bg-background",
  "primary-hover": "bg-primary-hover",
  primary: "bg-primary",
  "primary-chart": "bg-primary-chart",
  "primary-avatar": "bg-primary-avatar",
  "primary-soft": "bg-primary-soft",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

const accents = [
  ["primary-hover", "#2F52C4", "Text, hover"],
  ["primary", "#3D63DD", "Primary"],
  ["primary-chart", "#9DB1EE", "Chart 2"],
  ["primary-avatar", "#D9E2FB", "Avatar"],
  ["primary-soft", "#EEF2FD", "Selection"],
];

const statuses = [
  ["success", "#2E9D5B", "Success"],
  ["warning", "#E08A2E", "Warning"],
  ["danger", "#D93F3F", "Danger"],
];

const Swatch = ({ token, hex, use }) => (
  <div>
    <div className={`h-11 rounded border border-solid border-border ${swatchClasses[token]}`} />
    <div className="mt-1 font-mono text-[10px] text-subtle">{hex}</div>
    <div className="text-2xs text-muted">{use}</div>
  </div>
);

const Section = ({ title, children, className = "" }) => (
  <section className={`flex flex-col gap-3.5 ${className}`}>
    <h2 className="m-0 text-md font-semibold">{title}</h2>
    {children}
  </section>
);

const Styleguide = () => {
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [checked, setChecked] = React.useState(true);
  const [segment, setSegment] = React.useState("all");

  React.useEffect(() => {
    document.title = "Design system";
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <TooltipProvider>
      <div className="min-h-screen overflow-auto bg-background">
        <div className="mx-auto flex max-w-[1312px] flex-col gap-10 px-8 py-14">
          <div>
            <h1 className="m-0 text-2xl font-semibold tracking-[-0.02em]">Design system</h1>
            <p className="m-0 mt-1.5 text-subtle">
              One set of tokens and components for every screen. Grey does the work, blue marks what is active or
              primary. Press <Kbd>⌘K</Kbd> to try the command palette.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
            <Section title="Colors">
              <div>
                <div className="mb-2 text-xs text-muted">Neutrals</div>
                <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                  {neutrals.map(([token, hex, use]) => (
                    <Swatch key={token} token={token} hex={hex} use={use} />
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <div className="mb-2 text-xs text-muted">Accent</div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {accents.map(([token, hex, use]) => (
                      <Swatch key={token} token={token} hex={hex} use={use} />
                    ))}
                  </div>
                </div>
                <div>
                  <div className="mb-2 text-xs text-muted">Status</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {statuses.map(([token, hex, use]) => (
                      <Swatch key={token} token={token} hex={hex} use={use} />
                    ))}
                  </div>
                </div>
              </div>
            </Section>

            <Section title="Typography · Inter, JetBrains Mono for data">
              <div className="flex flex-col rounded-lg border border-solid border-border">
                {[
                  [
                    "Page title",
                    <span key="sample" className="text-xl font-semibold tracking-[-0.01em]">
                      Teammates
                    </span>,
                    "20 / 600",
                  ],
                  [
                    "Section",
                    <span key="sample" className="text-md font-semibold">
                      New users per month
                    </span>,
                    "14 / 600",
                  ],
                  [
                    "Body",
                    <span key="sample" className="text-sm">
                      The default size of the whole app.
                    </span>,
                    "13 / 400–500",
                  ],
                  [
                    "Small",
                    <span key="sample" className="text-xs text-subtle">
                      Column headers, hints, footers
                    </span>,
                    "12 / 500",
                  ],
                  [
                    "Data",
                    <span key="sample" className="font-mono text-xs text-subtle">
                      6ade2383c5c6d902807eb2a9
                    </span>,
                    "Mono 12",
                  ],
                ].map(([label, sample, spec], index) => (
                  <div
                    key={label}
                    className={`flex items-baseline gap-4 px-4 py-3 ${
                      index < 4 ? "border-0 border-b border-solid border-fill" : ""
                    }`}
                  >
                    <span className="w-[110px] text-xs text-muted">{label}</span>
                    {sample}
                    <span className="ml-auto text-xs text-muted">{spec}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-6 text-xs text-subtle">
                <span>Radius 6 px (controls), 8 px (surfaces), 12 px (dialogs)</span>
                <span>Spacing on a 4 px grid</span>
                <span>Borders 1 px, no shadow except overlays</span>
              </div>
            </Section>
          </div>

          <div className="grid grid-cols-1 gap-12 lg:grid-cols-3">
            <Section title="Buttons">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="primary" size="lg">
                  Primary
                </Button>
                <Button size="lg">Secondary</Button>
                <Button variant="ghost" size="lg">
                  Ghost
                </Button>
                <Button variant="danger" size="lg">
                  Delete
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="primary">
                  <Plus /> New user
                </Button>
                <Button>
                  <Pencil /> Edit layout
                </Button>
                <Button variant="primary" size="sm">
                  Small
                </Button>
                <Button variant="primary" size="lg" disabled>
                  Disabled
                </Button>
                <Tooltip label="More actions">
                  <Button size="icon" aria-label="More actions">
                    <MoreHorizontal />
                  </Button>
                </Tooltip>
              </div>
            </Section>

            <Section title="Inputs">
              <Label>
                Email
                <Input type="email" defaultValue="grace2@example.com" />
              </Label>
              <Label>
                Error
                <Input defaultValue="grace2@" invalid />
                <FieldError>Enter a valid email address</FieldError>
              </Label>
              <InputWithIcon icon={Search} placeholder="Search users…" aria-label="Search users" />
            </Section>

            <Section title="Badges, menus, selection">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>early-adopter</Badge>
                <Badge variant="primary">3 new</Badge>
                <CountBadge>3</CountBadge>
                <StatusDot tone="success">Active</StatusDot>
                <StatusDot tone="warning">Pending</StatusDot>
                <Badge variant="code">{"{…} 4 keys"}</Badge>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button>Actions</Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem>
                      <Download /> Export CSV
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <UserPlus /> Grant access
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem tone="danger">
                      <Trash2 /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="danger">Delete…</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Delete this user?</DialogTitle>
                      <DialogDescription>Grace Hopper 2 will be deleted from your database.</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <DialogClose asChild>
                        <Button>Cancel</Button>
                      </DialogClose>
                      <Button variant="primary" className="bg-danger hover:bg-danger-text">
                        Delete
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox checked={checked} onCheckedChange={setChecked} /> Selected
                </label>
                <Avatar name="Marc Delalonde" tone="soft" />
                <Avatar initials="SM" shape="square" size="xs" tone="primary" />
              </div>
              <div className="flex items-center gap-1.5">
                <SegmentButton active={segment === "all"} onClick={() => setSegment("all")}>
                  All users
                </SegmentButton>
                <SegmentButton active={segment === "vip"} onClick={() => setSegment("vip")}>
                  VIP
                </SegmentButton>
              </div>
              <Tabs defaultValue="details">
                <TabsList>
                  <TabsTrigger value="details">Details</TabsTrigger>
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="relations">
                    Relations <Badge>1</Badge>
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </Section>
          </div>

          <Section title="Table rows · 32 px header, 36 px rows, hover and selection">
            <div className="overflow-hidden rounded-lg border border-solid border-border">
              <div className="flex h-8 items-center gap-6 border-0 border-b border-solid border-border px-4 text-xs font-medium text-muted">
                <span className="w-40">Name</span>
                <span className="w-56">Email</span>
                <span className="w-28">Created at</span>
                <span>State</span>
              </div>
              {[
                ["Grace Hopper 2", "grace2@example.com", "07 Oct 2026", "Default", ""],
                ["Grace Hopper 7", "grace7@example.com", "23 Aug 2026", "Hover", "bg-hover"],
                ["Grace Hopper 12", "grace12@example.com", "09 Jul 2026", "Selected", "bg-primary-soft"],
              ].map(([name, email, date, state, bg]) => (
                <div
                  key={name}
                  className={`flex h-9 items-center gap-6 border-0 border-b border-solid border-fill px-4 last:border-b-0 ${bg}`}
                >
                  <span className="w-40 font-medium">{name}</span>
                  <span className="w-56 text-secondary">{email}</span>
                  <span className="w-28 tabular-nums text-subtle">{date}</span>
                  <span className={state === "Selected" ? "text-primary-hover" : "text-muted"}>{state}</span>
                </div>
              ))}
            </div>
          </Section>
        </div>

        <CommandDialog open={paletteOpen} onOpenChange={setPaletteOpen}>
          <CommandInput placeholder="Search or type a command…" />
          <CommandList>
            <CommandEmpty>No results</CommandEmpty>
            <CommandGroup heading="Go to">
              <CommandItem>
                <Database /> Users
              </CommandItem>
              <CommandItem>
                <LayoutDashboard /> Dashboards › Overview
                <CommandShortcut>G then D</CommandShortcut>
              </CommandItem>
            </CommandGroup>
            <CommandGroup heading="Actions">
              <CommandItem>
                <Plus /> New user
                <CommandShortcut>
                  <Kbd>C</Kbd>
                </CommandShortcut>
              </CommandItem>
              <CommandItem>
                <Download /> Export users to CSV
              </CommandItem>
              <CommandItem>
                <Copy /> Copy the current URL
              </CommandItem>
              <CommandItem>
                <ListFilter /> Filter users
              </CommandItem>
            </CommandGroup>
          </CommandList>
          <CommandFooter>
            <span>
              <Kbd>↑</Kbd> <Kbd>↓</Kbd> navigate
            </span>
            <span>
              <Kbd>↵</Kbd> open
            </span>
            <span className="ml-auto">Searches the current app</span>
          </CommandFooter>
        </CommandDialog>
      </div>
    </TooltipProvider>
  );
};

export default Styleguide;
